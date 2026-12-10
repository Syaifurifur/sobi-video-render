import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { synthesizeSceneSpeech } from './tts.mjs';

const FPS = 30;
const INTER_SCENE_GAP_SEC = 0.14;
const OUTRO_TAIL_SEC = 1.4;
const SAMPLE_RATE = 48000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const VALID_ARCHETYPES = new Set([
  'RecruiterInbox',
  'WindingRoadmap',
  'FlipDeck3D',
  'SkillRadarChart',
  'BeforeAfterWipe',
  'BentoGrid',
  'SobiStageOutro',
  'StatCounterHero',
  'ChatMythBuster',
  'TerminalCommand',
  'PodiumRanking',
  'ChecklistTicket',
]);

const DEFAULT_BACKDROP_BY_ARCHETYPE = {
  RecruiterInbox: 'midnight-navy',
  WindingRoadmap: 'warm-campus',
  FlipDeck3D: 'ice-arch',
  SkillRadarChart: 'midnight-navy',
  BeforeAfterWipe: 'warm-campus',
  BentoGrid: 'ice-arch',
  SobiStageOutro: 'cobalt-studio',
  StatCounterHero: 'dark-grid',
  ChatMythBuster: 'soft-mesh',
  TerminalCommand: 'dark-grid',
  PodiumRanking: 'warm-campus',
  ChecklistTicket: 'soft-mesh',
};

const VALID_BACKDROPS = new Set([
  'midnight-navy',
  'warm-campus',
  'ice-arch',
  'cobalt-studio',
  'dark-grid',
  'soft-mesh',
]);

const VALID_THEMES = [
  'cobalt-pro',
  'emerald-growth',
  'sunset-creator',
  'violet-ai',
  'editorial-paper',
];

function pickDeterministicTheme(seedText) {
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  return VALID_THEMES[hash % VALID_THEMES.length];
}

function probeDurationSec(filePath) {
  const res = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  );
  if (res.status !== 0) {
    throw new Error(`ffprobe failed on ${filePath}: ${res.stderr}`);
  }
  return Number.parseFloat(res.stdout.trim());
}

function normalizeWordKey(word) {
  return word.toLowerCase().replace(/^[^a-z0-9%]+|[^a-z0-9%-]+$/g, '');
}

function buildWordTimings(captionText, durationSec, emphasisMap) {
  const tokens = captionText.trim().split(/\s+/);
  const weights = tokens.map((t) => {
    const base = Math.max(2, t.replace(/[^a-zA-Z0-9%]/g, '').length);
    const pause = /[.,!?]$/.test(t) ? 3.2 : 0;
    return base + pause;
  });
  const totalWeight = Math.max(1, weights.reduce((a, b) => a + b, 0));
  let cursor = 0.04;
  const usable = Math.max(0.5, durationSec - 0.1);

  return tokens.map((token, idx) => {
    const slice = (weights[idx] / totalWeight) * usable;
    const startSec = cursor;
    const endSec = cursor + slice;
    cursor = endSec;
    const key = normalizeWordKey(token);
    const rawEmph = emphasisMap?.[key];
    const emphasis = rawEmph === 'figma-box' || rawEmph === 'serif-italic' ? rawEmph : 'plain';
    return {
      text: token,
      startFrame: Math.max(0, Math.round(startSec * FPS)),
      endFrame: Math.max(1, Math.round(endSec * FPS)),
      emphasis,
    };
  });
}

function extractAmplitudesFromVo(voPath) {
  const ampRate = 16000;
  const ff = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-i', voPath, '-vn', '-ac', '1', '-ar', String(ampRate), '-f', 's16le', 'pipe:1'],
    { maxBuffer: 128 * 1024 * 1024 }
  );
  if (ff.status !== 0) {
    throw new Error(`ffmpeg amplitude extraction failed: ${ff.stderr?.toString('utf8') ?? ''}`);
  }
  const pcm = ff.stdout;
  const totalSamples = Math.floor(pcm.length / 2);
  const samplesPerFrame = ampRate / FPS;
  const frameCount = Math.ceil(totalSamples / samplesPerFrame);
  const rawRms = new Array(frameCount);
  let maxRms = 0;

  for (let f = 0; f < frameCount; f++) {
    const startSample = Math.floor(f * samplesPerFrame);
    const endSample = Math.min(totalSamples, Math.floor((f + 1) * samplesPerFrame));
    const count = Math.max(1, endSample - startSample);
    let sumSq = 0;
    for (let s = startSample; s < endSample; s++) {
      const sample = pcm.readInt16LE(s * 2) / 32768;
      sumSq += sample * sample;
    }
    const rms = Math.sqrt(sumSq / count);
    rawRms[f] = rms;
    if (rms > maxRms) maxRms = rms;
  }

  return rawRms.map((rms) => {
    if (maxRms <= 0) return 0;
    const norm = rms / maxRms;
    return norm < 0.05 ? 0 : Number(Math.min(1, norm).toFixed(3));
  });
}

function hashNoise(idx) {
  const x = Math.sin(idx * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function writeMonoWav(filePath, samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buffer);
}

function writeStereoWav(filePath, left, right) {
  const numSamples = left.length;
  const buffer = Buffer.alloc(44 + numSamples * 4);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 4, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(2, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 4, 40);
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buffer.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    buffer.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
  }
  fs.writeFileSync(filePath, buffer);
}

function generateBgmWav(filePath, durationSec) {
  const totalSamples = Math.ceil((durationSec + 2) * SAMPLE_RATE);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);
  const bpm = 108;
  const beatSec = 60 / bpm;
  const barSec = beatSec * 4;
  const chords = [
    [57, 60, 64, 67, 71],
    [53, 57, 60, 64, 67],
    [48, 55, 59, 62, 64],
    [55, 59, 62, 64, 69],
  ];
  const bassNotes = [45, 41, 36, 43];
  const arpScale = [72, 74, 76, 79, 81, 84];

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const barIdx = Math.floor(t / barSec) % chords.length;
    const barTime = t % barSec;
    const beatIdx = Math.floor(barTime / beatSec);
    const beatTime = barTime % beatSec;
    const sixteenth = barTime % (beatSec / 4);
    const eighth = barTime % (beatSec / 2);

    const chord = chords[barIdx];
    const chordEnv = Math.min(1, barTime / 0.03) * Math.exp(-barTime * 0.72);
    const trem = 0.92 + 0.08 * Math.sin(2 * Math.PI * 3.5 * t);
    let padL = 0;
    let padR = 0;
    for (let c = 0; c < chord.length; c++) {
      const hz = midiToHz(chord[c]);
      const val =
        (Math.sin(2 * Math.PI * hz * t) * 0.72 +
          Math.sin(2 * Math.PI * hz * 2 * t) * 0.16 * Math.exp(-barTime * 2.4)) *
        trem;
      const pan = (c / (chord.length - 1)) * 0.6 - 0.3;
      padL += val * (1 - pan);
      padR += val * (1 + pan);
    }
    padL = (padL / chord.length) * chordEnv * 0.28;
    padR = (padR / chord.length) * chordEnv * 0.28;

    const bassFreq = midiToHz(bassNotes[barIdx]);
    const bassBeat = beatIdx === 0 || beatIdx === 2 ? beatTime : 99;
    const bassEnv = bassBeat < 0.75 ? Math.min(1, bassBeat / 0.012) * Math.exp(-bassBeat * 3.8) : 0;
    const bass = Math.sin(2 * Math.PI * bassFreq * t) * bassEnv * 0.25;

    let kick = 0;
    if ((beatIdx === 0 || beatIdx === 2) && beatTime < 0.22) {
      const kFreq = 132 * Math.exp(-beatTime * 28) + 48;
      kick = Math.sin(2 * Math.PI * kFreq * beatTime) * Math.exp(-beatTime * 16) * 0.36;
    }

    let snare = 0;
    if ((beatIdx === 1 || beatIdx === 3) && beatTime < 0.13) {
      const sEnv = Math.exp(-beatTime * 32);
      snare = (hashNoise(i) * 0.58 + Math.sin(2 * Math.PI * 225 * beatTime) * 0.42) * sEnv * 0.18;
    }

    let hat = 0;
    const step16 = Math.floor(barTime / (beatSec / 4));
    if (sixteenth < 0.04) {
      const vel = step16 % 2 === 0 ? 0.065 : 0.03;
      hat = (hashNoise(i) - hashNoise(i - 1)) * 0.5 * Math.exp(-sixteenth * 90) * vel;
    }

    const step8 = Math.floor(barTime / (beatSec / 2));
    let pluck = 0;
    if (step8 % 2 === 1 && eighth < 0.22) {
      const pHz = midiToHz(arpScale[(barIdx * 3 + step8) % arpScale.length]);
      pluck =
        Math.sin(2 * Math.PI * pHz * eighth) *
        Math.min(1, eighth / 0.004) *
        Math.exp(-eighth * 13) *
        0.095;
    }

    const fadeStart = Math.max(0, durationSec - 1.0);
    const masterFade = t > fadeStart ? Math.max(0, 1 - (t - fadeStart) / 1.0) : 1;

    left[i] = (padL + bass + kick + snare + hat + pluck * 0.85) * masterFade;
    right[i] = (padR + bass + kick + snare + hat + pluck * 1.15) * masterFade;
  }

  writeStereoWav(filePath, left, right);
}

function generateSfxFiles(dir) {
  const defs = {
    pop: () => {
      const s = new Float32Array(Math.floor(0.10 * SAMPLE_RATE));
      for (let i = 0; i < s.length; i++) {
        const t = i / SAMPLE_RATE;
        s[i] = Math.sin(2 * Math.PI * (360 + 680 * Math.exp(-t * 38)) * t) * Math.min(1, t / 0.003) * Math.exp(-t * 44) * 0.78;
      }
      return s;
    },
    click: () => {
      const s = new Float32Array(Math.floor(0.055 * SAMPLE_RATE));
      for (let i = 0; i < s.length; i++) {
        const t = i / SAMPLE_RATE;
        s[i] = (Math.sin(2 * Math.PI * 1850 * t) * 0.65 + hashNoise(i) * 0.35) * Math.exp(-t * 105) * 0.75;
      }
      return s;
    },
    whoosh: () => {
      const s = new Float32Array(Math.floor(0.22 * SAMPLE_RATE));
      let prev = 0;
      for (let i = 0; i < s.length; i++) {
        const t = i / SAMPLE_RATE;
        prev = prev * 0.84 + hashNoise(i) * 0.16;
        s[i] = prev * Math.sin((t / 0.22) * Math.PI) * 0.85;
      }
      return s;
    },
    chime: () => {
      const s = new Float32Array(Math.floor(0.36 * SAMPLE_RATE));
      for (let i = 0; i < s.length; i++) {
        const t = i / SAMPLE_RATE;
        s[i] =
          (Math.sin(2 * Math.PI * 1174.66 * t) * 0.55 + Math.sin(2 * Math.PI * 1760 * t) * 0.35) *
          Math.min(1, t / 0.006) *
          Math.exp(-t * 10) *
          0.68;
      }
      return s;
    },
    tick: () => {
      const s = new Float32Array(Math.floor(0.032 * SAMPLE_RATE));
      for (let i = 0; i < s.length; i++) {
        const t = i / SAMPLE_RATE;
        s[i] = Math.sin(2 * Math.PI * 2400 * t) * Math.exp(-t * 135) * 0.58;
      }
      return s;
    },
  };

  const out = {};
  for (const [k, fn] of Object.entries(defs)) {
    const p = path.join(dir, `sfx-${k}.wav`);
    writeMonoWav(p, fn());
    out[k] = p;
  }
  return out;
}

function normalizePlan(rawPlan, jobId = '') {
  if (!rawPlan || !Array.isArray(rawPlan.scenes) || rawPlan.scenes.length === 0) {
    throw new Error('Plan must include a non-empty "scenes" array.');
  }
  const title = typeof rawPlan.title === 'string' && rawPlan.title.trim() ? rawPlan.title.trim() : 'Video Edukasi';
  const brand = typeof rawPlan.brand === 'string' && rawPlan.brand.trim() ? rawPlan.brand.trim() : 'Kuliahbsiaja';
  const rawCampusId = typeof rawPlan.campusId === 'string' ? rawPlan.campusId.replace(/[^a-zA-Z0-9_-]/g, '') : '';
  const campusId = rawCampusId || 'default';
  const campusName = typeof rawPlan.campusName === 'string' && rawPlan.campusName.trim() ? rawPlan.campusName.trim() : '';
  const campusCity = typeof rawPlan.campusCity === 'string' && rawPlan.campusCity.trim() ? rawPlan.campusCity.trim() : '';
  const rawTheme = typeof rawPlan.theme === 'string' ? rawPlan.theme.trim() : '';
  const theme = VALID_THEMES.includes(rawTheme) ? rawTheme : pickDeterministicTheme(`${jobId}:${title}`);
  const showMascot = rawPlan.showMascot !== false;

  const scenes = rawPlan.scenes.slice(0, 10).map((sc, idx) => {
    const archetype = VALID_ARCHETYPES.has(sc.archetype)
      ? sc.archetype
      : idx === rawPlan.scenes.length - 1
      ? 'SobiStageOutro'
      : 'FlipDeck3D';
    const backdrop = VALID_BACKDROPS.has(sc.backdrop)
      ? sc.backdrop
      : DEFAULT_BACKDROP_BY_ARCHETYPE[archetype];
    const captionText =
      typeof sc.captionText === 'string' && sc.captionText.trim()
        ? sc.captionText.trim()
        : typeof sc.ttsText === 'string'
        ? sc.ttsText.trim()
        : 'Informasi penting untuk masa depanmu.';
    const ttsText = typeof sc.ttsText === 'string' && sc.ttsText.trim() ? sc.ttsText.trim() : captionText;

    const emphasis = {};
    if (sc.emphasis && typeof sc.emphasis === 'object') {
      for (const [k, v] of Object.entries(sc.emphasis)) {
        emphasis[normalizeWordKey(k)] = v;
      }
    }

    return {
      id: typeof sc.id === 'string' && sc.id.trim() ? sc.id.trim() : `scene-${idx + 1}`,
      archetype,
      backdrop,
      captionText,
      ttsText,
      emphasis,
      data: sc.data && typeof sc.data === 'object' ? sc.data : {},
    };
  });

  return { title, brand, campusId, campusName, campusCity, theme, showMascot, scenes };
}

function runCommandAsync(cmd, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d.toString()));
    child.stderr.on('data', (d) => (err += d.toString()));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve({ out, err });
      else reject(new Error(`${cmd} exited ${code}:\n${err || out}`));
    });
  });
}

function buildAtempoChain(factor) {
  const filters = [];
  let remaining = Math.max(0.5, factor);
  while (remaining > 2.0) {
    filters.push('atempo=2.0');
    remaining /= 2.0;
  }
  while (remaining < 0.5) {
    filters.push('atempo=0.5');
    remaining /= 0.5;
  }
  filters.push(`atempo=${remaining.toFixed(4)}`);
  return filters.join(',');
}

export async function buildVoiceAndMasterAudio({
  jobId,
  scenes,
  tmpDir,
  masterM4aPath,
  ttsProvider,
  maxDurationSec,
}) {
  // 1. Synthesize Indonesian VO per scene using Multi-TTS chain with per-job circuit breaker
  const sceneDurations = [];
  const paddedWavs = [];
  const sfxEvents = [];
  const builtScenes = [];
  const disabledProviders = new Set();
  const providersUsed = new Set();
  let cursorSec = 0;

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const rawMp3 = path.join(tmpDir, `vo-${i}.mp3`);
    const { provider, durationSec: spokenDur } = await synthesizeSceneSpeech({
      text: sc.ttsText,
      outMp3: rawMp3,
      tmpDir,
      preferredProvider: ttsProvider,
      disabledProviders,
      logPrefix: `[job:${jobId}] scene ${i + 1}/${scenes.length}`,
    });
    providersUsed.add(provider);
    console.log(
      `[job:${jobId}] TTS scene ${i + 1}/${scenes.length} via ${provider} (${spokenDur.toFixed(2)}s)`
    );
    sceneDurations.push(spokenDur);

    const padSec = i === scenes.length - 1 ? OUTRO_TAIL_SEC : INTER_SCENE_GAP_SEC;
    const paddedWav = path.join(tmpDir, `vo-${i}.wav`);
    const ffPad = spawnSync(
      'ffmpeg',
      ['-y', '-i', rawMp3, '-af', `apad=pad_dur=${padSec}`, '-ar', '48000', '-ac', '1', paddedWav],
      { encoding: 'utf8' }
    );
    if (ffPad.status !== 0) throw new Error(`ffmpeg pad failed: ${ffPad.stderr}`);
    paddedWavs.push(paddedWav);

    const exactDur = probeDurationSec(paddedWav);
    const startFrame = Math.round(cursorSec * FPS);
    const endFrame = Math.round((cursorSec + exactDur) * FPS);
    const durationFrames = Math.max(1, endFrame - startFrame);

    // Automatic beat SFX per scene
    const spokenFrames = Math.max(12, Math.round(spokenDur * FPS));
    sfxEvents.push({ frame: startFrame, type: 'whoosh', volume: 0.28 });
    sfxEvents.push({ frame: startFrame + Math.round(spokenFrames * 0.25), type: 'pop', volume: 0.30 });
    sfxEvents.push({ frame: startFrame + Math.round(spokenFrames * 0.55), type: 'pop', volume: 0.30 });
    sfxEvents.push({ frame: startFrame + Math.round(spokenFrames * 0.80), type: 'chime', volume: 0.34 });

    builtScenes.push({
      ...sc,
      startSec: Number(cursorSec.toFixed(3)),
      endSec: Number((cursorSec + exactDur).toFixed(3)),
      durationSec: Number(exactDur.toFixed(3)),
      spokenDurSec: Number(spokenDur.toFixed(3)),
      startFrame,
      endFrame,
      durationFrames,
      captionWords: buildWordTimings(sc.captionText, spokenDur, sc.emphasis),
    });
    cursorSec += exactDur;

    if (i < scenes.length - 1) {
      await sleep(200);
    }
  }

  // 2. Concat VO + extract amplitudes + mix master audio
  const concatList = path.join(tmpDir, 'concat.txt');
  fs.writeFileSync(concatList, paddedWavs.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
  const voMp3 = path.join(tmpDir, 'vo.mp3');
  const ffCat = spawnSync(
    'ffmpeg',
    ['-y', '-f', 'concat', '-safe', '0', '-i', concatList, '-c:a', 'libmp3lame', '-b:a', '192k', '-ar', '48000', voMp3],
    { encoding: 'utf8' }
  );
  if (ffCat.status !== 0) throw new Error(`ffmpeg concat failed: ${ffCat.stderr}`);

  const maxSec = Number(maxDurationSec || process.env.MAX_VIDEO_DURATION_SEC || 60);
  const rawTotalDurSec = probeDurationSec(voMp3);
  let activeVoMp3 = voMp3;
  let totalDurSec = rawTotalDurSec;

  if (Number.isFinite(maxSec) && maxSec > 0 && rawTotalDurSec > maxSec) {
    const targetSec = Math.max(2, maxSec - 0.5);
    const speedFactor = rawTotalDurSec / targetSec;
    const voFitMp3 = path.join(tmpDir, 'vo-fit.mp3');
    const ffFit = spawnSync(
      'ffmpeg',
      ['-y', '-i', voMp3, '-af', buildAtempoChain(speedFactor), '-c:a', 'libmp3lame', '-b:a', '192k', '-ar', '48000', voFitMp3],
      { encoding: 'utf8' }
    );
    if (ffFit.status !== 0) throw new Error(`ffmpeg atempo fit failed: ${ffFit.stderr}`);
    activeVoMp3 = voFitMp3;
    totalDurSec = probeDurationSec(activeVoMp3);

    const ratio = totalDurSec / rawTotalDurSec;
    let scaledCursor = 0;
    for (let i = 0; i < builtScenes.length; i++) {
      const sc = builtScenes[i];
      const newDur =
        i === builtScenes.length - 1
          ? Math.max(0.4, totalDurSec - scaledCursor)
          : sc.durationSec * ratio;
      const startSec = scaledCursor;
      const endSec = scaledCursor + newDur;
      const startFrame = i === 0 ? 0 : builtScenes[i - 1].endFrame;
      const endFrame = Math.max(startFrame + 1, Math.round(endSec * FPS));
      const durationFrames = endFrame - startFrame;
      sc.startSec = Number(startSec.toFixed(3));
      sc.endSec = Number(endSec.toFixed(3));
      sc.durationSec = Number(newDur.toFixed(3));
      sc.spokenDurSec = Number((sc.spokenDurSec * ratio).toFixed(3));
      sc.startFrame = startFrame;
      sc.endFrame = endFrame;
      sc.durationFrames = durationFrames;
      sc.captionWords = sc.captionWords.map((w) => {
        const ws = Math.min(durationFrames - 1, Math.max(0, Math.round(w.startFrame * ratio)));
        const we = Math.min(durationFrames, Math.max(ws + 1, Math.round(w.endFrame * ratio)));
        return { ...w, startFrame: ws, endFrame: we };
      });
      scaledCursor = endSec;
    }
    for (let i = 0; i < sfxEvents.length; i++) {
      sfxEvents[i].frame = Math.max(0, Math.round(sfxEvents[i].frame * ratio));
    }
    console.log(
      `[job:${jobId}] Auto-fitted duration ${rawTotalDurSec.toFixed(2)}s -> ${totalDurSec.toFixed(2)}s (max ${maxSec}s, speed ${speedFactor.toFixed(2)}x)`
    );
  }

  const totalFrames = builtScenes[builtScenes.length - 1].endFrame;
  const amplitudes = extractAmplitudesFromVo(activeVoMp3);

  const bgmWav = path.join(tmpDir, 'bgm.wav');
  generateBgmWav(bgmWav, totalDurSec);
  const sfxFiles = generateSfxFiles(tmpDir);

  const inputs = ['-y', '-i', activeVoMp3, '-i', bgmWav];
  for (const ev of sfxEvents) {
    inputs.push('-i', sfxFiles[ev.type] ?? sfxFiles.pop);
  }
  const filterParts = [
    `[0:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[vo_main][vo_sc]`,
    `[1:a]atrim=0:${totalDurSec.toFixed(3)},volume=0.25[bgm_lvl]`,
    `[bgm_lvl][vo_sc]sidechaincompress=threshold=0.025:ratio=6:attack=20:release=240[bgm_duck]`,
  ];
  const mixLabels = ['[vo_main]', '[bgm_duck]'];
  sfxEvents.forEach((ev, i) => {
    const ms = Math.max(0, Math.round((ev.frame / FPS) * 1000));
    const lbl = `[sfx${i}]`;
    filterParts.push(
      `[${i + 2}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${ms}|${ms},volume=${ev.volume.toFixed(2)}${lbl}`
    );
    mixLabels.push(lbl);
  });
  filterParts.push(
    `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[out]`
  );

  const ffMix = spawnSync(
    'ffmpeg',
    [...inputs, '-filter_complex', filterParts.join(';'), '-map', '[out]', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', masterM4aPath],
    { encoding: 'utf8' }
  );
  if (ffMix.status !== 0) throw new Error(`ffmpeg mix failed: ${ffMix.stderr}`);

  return {
    builtScenes,
    totalDurSec,
    totalFrames,
    amplitudes,
    providersUsed: [...providersUsed],
  };
}

export async function runRenderJob({
  jobId,
  plan,
  workDir,
  bundleDir,
  remotionCliPath,
  port,
  concurrency = 2,
  chromeExecutable,
  ttsProvider,
}) {
  const normalized = normalizePlan(plan, jobId);
  const jobDir = path.join(workDir, jobId);
  const tmpDir = path.join(jobDir, 'tmp');
  fs.mkdirSync(tmpDir, { recursive: true });

  const masterM4a = path.join(jobDir, 'master.m4a');
  const { builtScenes, totalDurSec, totalFrames, amplitudes, providersUsed } =
    await buildVoiceAndMasterAudio({
      jobId,
      scenes: normalized.scenes,
      tmpDir,
      masterM4aPath: masterM4a,
      ttsProvider,
    });

  // 3. Write Remotion props & render MP4 from pre-built bundle
  const propsJson = path.join(tmpDir, 'props.json');
  const propsPayload = {
    meta: {
      title: normalized.title,
      brand: normalized.brand,
      theme: normalized.theme,
      ...(normalized.campusName ? { campusName: normalized.campusName } : {}),
      ...(normalized.campusCity ? { campusCity: normalized.campusCity } : {}),
      fps: FPS,
      width: 1080,
      height: 1920,
      totalFrames,
    },
    audioUrl: `http://127.0.0.1:${port}/job-media/${jobId}/master.m4a`,
    showMascot: normalized.showMascot,
    amplitudes,
    scenes: builtScenes,
  };
  fs.writeFileSync(propsJson, JSON.stringify(propsPayload), 'utf8');

  const rawMp4 = path.join(tmpDir, 'raw.mp4');
  const renderArgs = [
    remotionCliPath,
    'render',
    bundleDir,
    'DynamicExplainer',
    rawMp4,
    `--props=${propsJson}`,
    '--codec=h264',
    '--crf=20',
    '--pixel-format=yuv420p',
    `--concurrency=${concurrency}`,
    '--disable-shared-memory-capture',
  ];
  if (process.platform === 'linux') {
    renderArgs.push(
      `--chromium-flags=${JSON.stringify({ 'disable-dev-shm-usage': true, 'no-sandbox': true })}`,
      '--gl=swangle'
    );
  }
  if (chromeExecutable) {
    renderArgs.push(`--browser-executable=${chromeExecutable}`);
  }
  console.log(`[job:${jobId}] Audio mixed (${totalDurSec.toFixed(2)}s), starting Remotion render...`);
  await runCommandAsync('node', renderArgs, path.dirname(bundleDir));

  // 4. Re-mux with +faststart & clean intermediate tmpDir
  const finalMp4 = path.join(jobDir, 'final.mp4');
  const ffFast = spawnSync(
    'ffmpeg',
    ['-y', '-i', rawMp4, '-c', 'copy', '-movflags', '+faststart', finalMp4],
    { encoding: 'utf8' }
  );
  if (ffFast.status !== 0) throw new Error(`ffmpeg faststart failed: ${ffFast.stderr}`);

  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.rmSync(masterM4a, { force: true });

  const stat = fs.statSync(finalMp4);
  return {
    finalMp4Path: finalMp4,
    durationSec: Number(totalDurSec.toFixed(2)),
    sizeBytes: stat.size,
    title: normalized.title,
    brand: normalized.brand,
    campusId: normalized.campusId,
    campusName: normalized.campusName,
    ttsProviders: [...providersUsed],
  };
}
