import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const ALL_PROVIDERS = ['gemini', 'elevenlabs', 'minimax', 'edge', 'google'];
const EDGE_VOICE = 'id-ID-ArdiNeural';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function escapeXml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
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

function runFfmpeg(args) {
  const ff = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  if (ff.status !== 0) {
    throw new Error(`ffmpeg failed: ${ff.stderr || ff.stdout}`);
  }
}

function isConfigured(provider) {
  switch (provider) {
    case 'gemini':
      return Boolean((process.env.GEMINI_API_KEY || '').trim());
    case 'elevenlabs':
      return Boolean((process.env.ELEVENLABS_API_KEY || '').trim());
    case 'minimax':
      return Boolean((process.env.MINIMAX_API_KEY || '').trim());
    case 'edge':
    case 'google':
      return true;
    default:
      return false;
  }
}

function resolveProviderChain(preferredProvider) {
  const rawPreferred = String(preferredProvider || process.env.TTS_PROVIDER || 'auto')
    .trim()
    .toLowerCase();

  const configuredChain = ['edge'];
  if (isConfigured('gemini')) configuredChain.push('gemini');
  if (isConfigured('elevenlabs')) configuredChain.push('elevenlabs');
  if (isConfigured('minimax')) configuredChain.push('minimax');
  configuredChain.push('google');

  if (!rawPreferred || rawPreferred === 'auto') {
    return configuredChain;
  }

  if (!ALL_PROVIDERS.includes(rawPreferred)) {
    console.warn(`[tts] Unknown TTS_PROVIDER="${rawPreferred}", falling back to auto chain.`);
    return configuredChain;
  }

  if (!isConfigured(rawPreferred)) {
    console.warn(`[tts] Preferred provider "${rawPreferred}" has no API key configured; falling back to auto chain.`);
    return configuredChain;
  }

  return [rawPreferred, ...configuredChain.filter((p) => p !== rawPreferred)];
}

export function getTtsStatus() {
  const preferred = String(process.env.TTS_PROVIDER || 'auto').trim().toLowerCase() || 'auto';
  return {
    preferred,
    chain: resolveProviderChain(preferred),
    configured: {
      gemini: isConfigured('gemini'),
      elevenlabs: isConfigured('elevenlabs'),
      minimax: isConfigured('minimax'),
      edge: true,
      google: true,
    },
  };
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`Request timed out after ${timeoutMs}ms`)), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function synthesizeGemini(text, outMp3, tmpDir) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts').trim();
  const voiceName = (process.env.GEMINI_TTS_VOICE || 'Puck').trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetchWithTimeout(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Bacakan kalimat bahasa Indonesia berikut dengan gaya presenter edukasi yang ramah, jelas, natural, dan energik tanpa menambahkan kata lain:\n\n${text}`,
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName } },
          },
        },
      }),
    },
    25000
  );

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Gemini TTS HTTP ${res.status}: ${errBody.slice(0, 300)}`);
  }

  const json = await res.json();
  const parts = json?.candidates?.[0]?.content?.parts || [];
  const audioPart = parts.find((p) => p?.inlineData?.data);
  if (!audioPart) {
    throw new Error('Gemini TTS returned no inlineData audio.');
  }

  const { data, mimeType = '' } = audioPart.inlineData;
  const buf = Buffer.from(data, 'base64');
  if (buf.length < 500) {
    throw new Error(`Gemini TTS returned tiny audio (${buf.length} bytes).`);
  }

  const tag = crypto.randomBytes(4).toString('hex');
  if (/pcm|L16/i.test(mimeType)) {
    const rateMatch = /rate=(\d+)/i.exec(mimeType);
    const sampleRate = rateMatch ? rateMatch[1] : '24000';
    const rawPcm = path.join(tmpDir, `gemini-${tag}.pcm`);
    try {
      fs.writeFileSync(rawPcm, buf);
      runFfmpeg([
        '-y',
        '-f',
        's16le',
        '-ar',
        sampleRate,
        '-ac',
        '1',
        '-i',
        rawPcm,
        '-af',
        'atempo=1.06',
        '-c:a',
        'libmp3lame',
        '-b:a',
        '192k',
        outMp3,
      ]);
    } finally {
      fs.rmSync(rawPcm, { force: true });
    }
  } else {
    const ext = mimeType.includes('wav') ? 'wav' : mimeType.includes('ogg') ? 'ogg' : 'audio';
    const rawAudio = path.join(tmpDir, `gemini-${tag}.${ext}`);
    try {
      fs.writeFileSync(rawAudio, buf);
      runFfmpeg(['-y', '-i', rawAudio, '-c:a', 'libmp3lame', '-b:a', '192k', outMp3]);
    } finally {
      fs.rmSync(rawAudio, { force: true });
    }
  }
}

async function synthesizeElevenLabs(text, outMp3) {
  const apiKey = (process.env.ELEVENLABS_API_KEY || '').trim();
  const voiceId = (process.env.ELEVENLABS_VOICE_ID || 'pNInz6obpgDQGcFmaJgB').trim();
  const modelId = (process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2').trim();
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`;

  const res = await fetchWithTimeout(
    url,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: modelId,
        voice_settings: {
          stability: 0.45,
          similarity_boost: 0.78,
          style: 0.25,
        },
      }),
    },
    25000
  );

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`ElevenLabs HTTP ${res.status}: ${errBody.slice(0, 300)}`);
  }

  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length <= 1000) {
    throw new Error(`ElevenLabs returned small audio (${buf.length} bytes).`);
  }
  fs.writeFileSync(outMp3, buf);
}

async function synthesizeMiniMax(text, outMp3) {
  const apiKey = (process.env.MINIMAX_API_KEY || '').trim();
  const groupId = (process.env.MINIMAX_GROUP_ID || '').trim();
  const base = (process.env.MINIMAX_API_BASE || 'https://api.minimax.io').replace(/\/+$/, '');
  const model = (process.env.MINIMAX_MODEL || 'speech-02-turbo').trim();
  const voiceId = (process.env.MINIMAX_VOICE_ID || 'male-qn-qingse').trim();
  const url = `${base}/v1/t2a_v2${groupId ? `?GroupId=${encodeURIComponent(groupId)}` : ''}`;

  const res = await fetchWithTimeout(
    url,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        text,
        stream: false,
        language_boost: 'Indonesian',
        voice_setting: {
          voice_id: voiceId,
          speed: 1.08,
          vol: 1.0,
          pitch: 0,
        },
        audio_setting: {
          sample_rate: 32000,
          bitrate: 128000,
          format: 'mp3',
          channel: 1,
        },
      }),
    },
    25000
  );

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`MiniMax HTTP ${res.status}: ${errBody.slice(0, 300)}`);
  }

  const json = await res.json();
  if (json?.base_resp?.status_code !== 0) {
    throw new Error(`MiniMax API error ${json?.base_resp?.status_code}: ${json?.base_resp?.status_msg || 'Unknown'}`);
  }
  const hex = json?.data?.audio;
  if (typeof hex !== 'string' || !hex) {
    throw new Error('MiniMax returned empty audio hex payload.');
  }
  const buf = Buffer.from(hex, 'hex');
  if (buf.length <= 1000) {
    throw new Error(`MiniMax returned small audio (${buf.length} bytes).`);
  }
  fs.writeFileSync(outMp3, buf);
}

async function synthesizeEdge(text, outMp3) {
  const escaped = escapeXml(text);
  const edgeRate = process.env.EDGE_TTS_RATE || '+14%';
  const edgePitch = process.env.EDGE_TTS_PITCH || '+3Hz';
  const attemptOpts = [
    { rate: edgeRate, pitch: edgePitch },
    { rate: edgeRate },
    {},
  ];
  const backoffs = [500, 1400];

  let lastErr;
  for (let attempt = 0; attempt < attemptOpts.length; attempt++) {
    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(EDGE_VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(escaped, attemptOpts[attempt]);
      const chunks = [];
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          reject(new Error('Edge TTS stream timed out after 15000ms'));
        }, 15000);
        const done = (fn, arg) => {
          clearTimeout(timer);
          fn(arg);
        };
        audioStream.on('data', (c) => chunks.push(c));
        audioStream.on('error', (err) => done(reject, err));
        audioStream.on('end', () => setTimeout(() => done(resolve), 40));
      });
      const buf = Buffer.concat(chunks);
      if (buf.length <= 500) {
        throw new Error(`Edge TTS returned tiny audio (${buf.length} bytes).`);
      }
      fs.writeFileSync(outMp3, buf);
      return;
    } catch (err) {
      lastErr = err;
      if (attempt < backoffs.length) {
        await sleep(backoffs[attempt]);
      }
    } finally {
      try {
        tts.close();
      } catch {
        // Ignore socket cleanup errors
      }
    }
  }
  throw lastErr;
}

function splitTextForGoogle(text, maxLen = 170) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return [clean];

  const chunks = [];
  const sentences = clean.split(/(?<=[.!?])\s+/);
  let current = '';

  for (const sentence of sentences) {
    if (current && (current + ' ' + sentence).length <= maxLen) {
      current += ' ' + sentence;
      continue;
    }
    if (current) {
      chunks.push(current);
      current = '';
    }
    if (sentence.length <= maxLen) {
      current = sentence;
      continue;
    }
    const words = sentence.split(' ');
    for (const word of words) {
      if (!current) {
        current = word;
      } else if ((current + ' ' + word).length <= maxLen) {
        current += ' ' + word;
      } else {
        chunks.push(current);
        current = word;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks.filter(Boolean);
}

async function synthesizeGoogleTranslate(text, outMp3, tmpDir) {
  const lang = (process.env.GOOGLE_TTS_LANG || 'id').trim();
  const tempo = (process.env.GOOGLE_TTS_TEMPO || '1.12').trim();
  const chunks = splitTextForGoogle(text, 170);
  const tag = crypto.randomBytes(4).toString('hex');
  const chunkPaths = [];
  const listPath = path.join(tmpDir, `gtts-${tag}.txt`);
  const mergedRaw = path.join(tmpDir, `gtts-${tag}-raw.mp3`);

  try {
    for (let i = 0; i < chunks.length; i++) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(chunks[i])}`;
      const res = await fetchWithTimeout(
        url,
        {
          method: 'GET',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          },
        },
        15000
      );
      if (!res.ok) {
        throw new Error(`Google TTS HTTP ${res.status}`);
      }
      const ctype = res.headers.get('content-type') || '';
      if (ctype && !/audio|octet-stream/i.test(ctype)) {
        throw new Error(`Google TTS unexpected content-type: ${ctype}`);
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 300) {
        throw new Error(`Google TTS chunk ${i} returned tiny payload (${buf.length} bytes).`);
      }
      const chunkPath = path.join(tmpDir, `gtts-${tag}-${i}.mp3`);
      fs.writeFileSync(chunkPath, buf);
      chunkPaths.push(chunkPath);
    }

    if (chunkPaths.length === 1) {
      runFfmpeg(['-y', '-i', chunkPaths[0], '-af', `atempo=${tempo}`, '-c:a', 'libmp3lame', '-b:a', '192k', outMp3]);
    } else {
      fs.writeFileSync(
        listPath,
        chunkPaths.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'),
        'utf8'
      );
      runFfmpeg(['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', mergedRaw]);
      runFfmpeg(['-y', '-i', mergedRaw, '-af', `atempo=${tempo}`, '-c:a', 'libmp3lame', '-b:a', '192k', outMp3]);
    }
  } finally {
    for (const p of chunkPaths) fs.rmSync(p, { force: true });
    fs.rmSync(listPath, { force: true });
    fs.rmSync(mergedRaw, { force: true });
  }
}

async function runProvider(provider, text, outMp3, tmpDir) {
  switch (provider) {
    case 'gemini':
      return synthesizeGemini(text, outMp3, tmpDir);
    case 'elevenlabs':
      return synthesizeElevenLabs(text, outMp3);
    case 'minimax':
      return synthesizeMiniMax(text, outMp3);
    case 'edge':
      return synthesizeEdge(text, outMp3);
    case 'google':
      return synthesizeGoogleTranslate(text, outMp3, tmpDir);
    default:
      throw new Error(`Unsupported TTS provider: ${provider}`);
  }
}

export async function synthesizeSceneSpeech({
  text,
  outMp3,
  tmpDir,
  preferredProvider,
  disabledProviders,
  logPrefix = '[tts]',
}) {
  const chain = resolveProviderChain(preferredProvider);
  const candidates = disabledProviders ? chain.filter((p) => !disabledProviders.has(p)) : chain;
  const effectiveChain = candidates.length > 0 ? candidates : chain;

  const errors = [];
  const failedThisCall = [];

  for (const provider of effectiveChain) {
    try {
      fs.rmSync(outMp3, { force: true });
      await runProvider(provider, text, outMp3, tmpDir);
      const durationSec = probeDurationSec(outMp3);
      if (!Number.isFinite(durationSec) || durationSec <= 0.2) {
        throw new Error(`${provider} produced invalid audio duration: ${durationSec}`);
      }
      if (disabledProviders && failedThisCall.length > 0) {
        for (const failed of failedThisCall) {
          disabledProviders.add(failed);
        }
        console.warn(
          `${logPrefix} Switched to ${provider}; disabled [${failedThisCall.join(', ')}] for remaining scenes in this job.`
        );
      }
      return { provider, durationSec };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${provider}: ${msg}`);
      failedThisCall.push(provider);
      console.warn(`${logPrefix} Provider ${provider} failed: ${msg}`);
    }
  }

  throw new Error(`All TTS providers failed (${errors.join(' | ')})`);
}
