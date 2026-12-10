import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { buildVoiceAndMasterAudio } from './pipeline.mjs';

const FPS = 30;

function safeRmSync(targetPath) {
  try {
    fs.rmSync(targetPath, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch (err) {
    console.warn(`[hyperframes] Non-fatal cleanup warning on ${targetPath}: ${err.message}`);
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeCustomHtml(html) {
  if (typeof html !== 'string') return '';
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?(script|iframe|object|embed|meta|link|base)[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '');
}

function sanitizeCustomCss(css) {
  if (typeof css !== 'string') return '';
  return css
    .replace(/<\/?style[^>]*>/gi, '')
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(/expression\s*\(/gi, '')
    .replace(/javascript\s*:/gi, '');
}

function normalizePalette(raw) {
  const p = raw && typeof raw === 'object' ? raw : {};
  return {
    bg: typeof p.bg === 'string' && p.bg.trim() ? p.bg.trim() : '#0B1226',
    surface: typeof p.surface === 'string' && p.surface.trim() ? p.surface.trim() : '#111C38',
    primary: typeof p.primary === 'string' && p.primary.trim() ? p.primary.trim() : '#3B82F6',
    accent: typeof p.accent === 'string' && p.accent.trim() ? p.accent.trim() : '#CCFF00',
    text: typeof p.text === 'string' && p.text.trim() ? p.text.trim() : '#F8FAFC',
    muted: typeof p.muted === 'string' && p.muted.trim() ? p.muted.trim() : '#94A3B8',
    isDark: p.isDark !== false,
  };
}

function normalizeHyperFramesPlan(rawPlan) {
  if (!rawPlan || !Array.isArray(rawPlan.scenes) || rawPlan.scenes.length === 0) {
    throw new Error('HyperFrames plan must include a non-empty "scenes" array.');
  }

  const title = typeof rawPlan.title === 'string' && rawPlan.title.trim() ? rawPlan.title.trim() : 'Video Edukasi';
  const brand = typeof rawPlan.brand === 'string' && rawPlan.brand.trim() ? rawPlan.brand.trim() : 'Kuliahbsiaja';
  const rawCampusId = typeof rawPlan.campusId === 'string' ? rawPlan.campusId.replace(/[^a-zA-Z0-9_-]/g, '') : '';
  const campusId = rawCampusId || 'default';
  const campusName = typeof rawPlan.campusName === 'string' && rawPlan.campusName.trim() ? rawPlan.campusName.trim() : '';
  const campusCity = typeof rawPlan.campusCity === 'string' && rawPlan.campusCity.trim() ? rawPlan.campusCity.trim() : '';
  const showMascot = rawPlan.showMascot !== false;
  const palette = normalizePalette(rawPlan.palette);

  const scenes = rawPlan.scenes.slice(0, 10).map((sc, idx) => {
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
        const cleanKey = k.toLowerCase().replace(/^[^a-z0-9%]+|[^a-z0-9%-]+$/g, '');
        if (cleanKey) emphasis[cleanKey] = v;
      }
    }

    const animations = Array.isArray(sc.animations)
      ? sc.animations
          .filter((a) => a && typeof a.target === 'string' && a.target.trim())
          .slice(0, 16)
          .map((a) => ({
            target: a.target.trim(),
            from: a.from && typeof a.from === 'object' ? a.from : { opacity: 0, y: 24 },
            to: a.to && typeof a.to === 'object' ? a.to : { opacity: 1, y: 0 },
            at: typeof a.at === 'number' && Number.isFinite(a.at) ? Math.max(0, a.at) : 0,
            duration: typeof a.duration === 'number' && Number.isFinite(a.duration) ? Math.max(0.1, a.duration) : 0.65,
            ease: typeof a.ease === 'string' && a.ease.trim() ? a.ease.trim() : 'power3.out',
          }))
      : [];

    const fallbackHtml = `<div style="background:${palette.surface};border:2px solid ${palette.primary};border-radius:32px;padding:48px;color:${palette.text};text-align:center;">
      <div style="font-size:44px;font-weight:900;margin-bottom:18px;">${escapeHtml(brand)}</div>
      <div style="font-size:28px;line-height:1.45;color:${palette.muted};">${escapeHtml(captionText)}</div>
    </div>`;

    return {
      id: typeof sc.id === 'string' && sc.id.trim() ? sc.id.trim() : `hf-scene-${idx + 1}`,
      captionText,
      ttsText,
      emphasis,
      isDark: typeof sc.isDark === 'boolean' ? sc.isDark : palette.isDark,
      bgStyle: typeof sc.bgStyle === 'string' && sc.bgStyle.trim() ? sc.bgStyle.trim() : '',
      html: sanitizeCustomHtml(sc.html) || fallbackHtml,
      css: sanitizeCustomCss(sc.css),
      animations,
    };
  });

  return { title, brand, campusId, campusName, campusCity, showMascot, palette, scenes };
}

function buildBalancedCaptionPages(captionWords, sceneStartSec) {
  const words = captionWords.map((w) => ({
    text: w.text,
    emphasis: w.emphasis,
    startSec: Number((sceneStartSec + w.startFrame / FPS).toFixed(3)),
    endSec: Number((sceneStartSec + w.endFrame / FPS).toFixed(3)),
  }));
  const n = words.length;
  if (n <= 7) return [words];
  if (n <= 13) {
    const split = Math.ceil(n / 2);
    return [words.slice(0, split), words.slice(split)];
  }
  const perPage = Math.ceil(n / 3);
  return [
    words.slice(0, perPage),
    words.slice(perPage, perPage * 2),
    words.slice(perPage * 2),
  ].filter((p) => p.length > 0);
}

function buildAnchorHandlesHtml(borderCol) {
  const s = `position:absolute;width:8px;height:8px;background:#fff;border:1.8px solid ${borderCol};border-radius:1px;`;
  return `
    <span style="${s}top:-5px;left:-5px;"></span>
    <span style="${s}top:-5px;right:-5px;"></span>
    <span style="${s}bottom:-5px;left:-5px;"></span>
    <span style="${s}bottom:-5px;right:-5px;"></span>
  `;
}

function buildHyperFramesHtml({ normalized, builtScenes, totalDurSec, amplitudes }) {
  const { palette, brand, campusName, showMascot } = normalized;

  const sceneCssBlocks = builtScenes
    .map((sc, idx) => (sc.css ? `@scope (.hf-s${idx}) {\n${sc.css}\n}` : ''))
    .filter(Boolean)
    .join('\n');

  const scenesMeta = [];
  const scenesHtml = builtScenes
    .map((sc, idx) => {
      const pages = buildBalancedCaptionPages(sc.captionWords, sc.startSec).map((pg, pIdx, allPgs) => ({
        startSec: pIdx === 0 ? sc.startSec : pg[0].startSec,
        endSec: pIdx === allPgs.length - 1 ? sc.endSec : allPgs[pIdx + 1][0].startSec,
        words: pg,
      }));

      scenesMeta.push({
        idx,
        startSec: sc.startSec,
        endSec: sc.endSec,
        isDark: sc.isDark,
        animations: sc.animations,
        pages,
      });

      const bgInline = sc.bgStyle
        ? sc.bgStyle.replace(/"/g, "'")
        : sc.isDark
        ? `background: radial-gradient(circle at 20% 15%, rgba(59,130,246,0.28), transparent 55%), radial-gradient(circle at 82% 85%, rgba(16,185,129,0.20), transparent 55%), ${palette.bg};`
        : `background: radial-gradient(circle at 80% 18%, rgba(59,130,246,0.12), transparent 55%), radial-gradient(circle at 18% 82%, rgba(245,158,11,0.12), transparent 55%), #F8FAFC;`;

      const figmaBorder = sc.isDark ? '#93C5FD' : palette.primary;
      const pagesHtml = pages
        .map(
          (pg, pIdx) => `
          <div class="hf-cap-page" data-page-idx="${pIdx}" style="display:${pIdx === 0 ? 'flex' : 'none'};">
            ${pg.words
              .map((w, wIdx) => {
                const isSerif = w.emphasis === 'serif-italic';
                const isFigma = w.emphasis === 'figma-box';
                return `<span class="hf-word ${isSerif ? 'is-serif' : ''} ${isFigma ? 'is-figma' : ''}" data-word-idx="${wIdx}" data-start="${w.startSec}">
                  ${escapeHtml(w.text)}
                  ${isFigma ? `<span class="hf-handles" style="display:none;">${buildAnchorHandlesHtml(figmaBorder)}</span>` : ''}
                </span>`;
              })
              .join('')}
          </div>`
        )
        .join('');

      return `
      <section class="hf-scene ${sc.isDark ? 'is-dark' : 'is-light'}" data-scene-idx="${idx}" style="${bgInline}">
        <div class="hf-grid-overlay"></div>
        <div class="hf-caption-wrap" id="hf-cap-${idx}">
          ${pagesHtml}
        </div>
        <div class="hf-stage hf-s${idx}">
          ${sc.html}
        </div>
        ${
          idx === builtScenes.length - 1
            ? `<div class="hf-footer-brand">
                <div class="hf-brand-title">${escapeHtml(brand)}</div>
                ${campusName ? `<div class="hf-campus-pill">📍 ${escapeHtml(campusName)}</div>` : ''}
              </div>`
            : ''
        }
      </section>`;
    })
    .join('\n');

  const sobiHtml = showMascot
    ? `<div id="sobi-float">
        <img data-pose="closed" src="./sobi/sobi-closed.png" alt="Sobi" style="opacity:1" />
        <img data-pose="small" src="./sobi/sobi-small.png" alt="Sobi" style="opacity:0" />
        <img data-pose="medium" src="./sobi/sobi-medium.png" alt="Sobi" style="opacity:0" />
        <img data-pose="wide" src="./sobi/sobi-wide.png" alt="Sobi" style="opacity:0" />
        <img data-pose="smile" src="./sobi/sobi-smile.png" alt="Sobi" style="opacity:0" />
      </div>`
    : '';

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(normalized.title)}</title>
  <script src="./gsap.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1080px;
      height: 1920px;
      overflow: hidden;
      background: ${palette.bg};
      font-family: "Liberation Sans", "DejaVu Sans", Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    #root {
      position: relative;
      width: 1080px;
      height: 1920px;
      overflow: hidden;
    }
    .hf-scene {
      position: absolute;
      inset: 0;
      opacity: 0;
      visibility: hidden;
      overflow: hidden;
    }
    .hf-grid-overlay {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background-image:
        linear-gradient(rgba(148, 163, 184, 0.06) 1px, transparent 1px),
        linear-gradient(90deg, rgba(148, 163, 184, 0.06) 1px, transparent 1px);
      background-size: 60px 60px;
    }
    .hf-caption-wrap {
      position: absolute;
      top: 118px;
      left: 56px;
      right: 56px;
      z-index: 45;
    }
    .hf-cap-page {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: baseline;
      gap: 12px 15px;
      text-align: center;
      line-height: 1.24;
    }
    .hf-word {
      position: relative;
      display: inline-block;
      font-family: "Liberation Sans", "DejaVu Sans", Arial, sans-serif;
      font-weight: 700;
      font-size: 48px;
      letter-spacing: -0.02em;
      padding: 2px 2px;
      border: 2px solid transparent;
      border-radius: 6px;
      transform-origin: center center;
    }
    .hf-word.is-serif {
      font-family: "Liberation Serif", Georgia, "Times New Roman", serif;
      font-style: italic;
      font-weight: 600;
    }
    .hf-word.is-figma {
      padding: 2px 12px;
    }
    .hf-stage {
      position: absolute;
      top: 340px;
      left: 56px;
      width: 968px;
      height: 1200px;
      overflow: hidden;
      z-index: 20;
    }
    .hf-footer-brand {
      position: absolute;
      bottom: 125px;
      left: 56px;
      width: 720px;
      z-index: 35;
    }
    .hf-brand-title {
      font-size: 54px;
      font-weight: 900;
      letter-spacing: -0.03em;
      color: ${palette.accent};
    }
    .hf-scene.is-light .hf-brand-title {
      color: ${palette.primary};
    }
    .hf-campus-pill {
      display: inline-block;
      margin-top: 10px;
      padding: 8px 20px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.14);
      border: 1.5px solid rgba(255, 255, 255, 0.30);
      color: #FFFFFF;
      font-size: 22px;
      font-weight: 800;
    }
    .hf-scene.is-light .hf-campus-pill {
      background: #FFFFFF;
      border-color: #BFDBFE;
      color: #0F172A;
    }
    #sobi-float {
      position: absolute;
      right: 54px;
      bottom: 58px;
      width: 220px;
      height: 183px;
      z-index: 65;
      pointer-events: none;
      filter: drop-shadow(0 18px 28px rgba(37, 99, 235, 0.32));
    }
    #sobi-float img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    ${sceneCssBlocks}
  </style>
</head>
<body>
  <div
    id="root"
    data-composition-id="sobi-hf"
    data-start="0"
    data-duration="${totalDurSec.toFixed(3)}"
    data-width="1080"
    data-height="1920"
    data-fps="30"
  >
    ${scenesHtml}
    ${sobiHtml}
  </div>

  <script>
    (function () {
      const TOTAL_DUR = ${totalDurSec.toFixed(3)};
      const SCENES = ${JSON.stringify(scenesMeta)};
      const AMPLITUDES = ${JSON.stringify(amplitudes)};
      const PALETTE = ${JSON.stringify(palette)};

      const tl = gsap.timeline({ paused: true });
      tl.set({}, {}, TOTAL_DUR);

      const sceneNodes = Array.from(document.querySelectorAll('.hf-scene'));
      const sobiEl = document.getElementById('sobi-float');
      const sobiImgs = sobiEl
        ? {
            closed: sobiEl.querySelector('[data-pose="closed"]'),
            small: sobiEl.querySelector('[data-pose="small"]'),
            medium: sobiEl.querySelector('[data-pose="medium"]'),
            wide: sobiEl.querySelector('[data-pose="wide"]'),
            smile: sobiEl.querySelector('[data-pose="smile"]'),
          }
        : null;

      SCENES.forEach((sc, idx) => {
        const el = sceneNodes[idx];
        if (!el) return;

        // Scene crossfade entrance / exit
        tl.fromTo(
          el,
          { autoAlpha: 0, y: 18 },
          { autoAlpha: 1, y: 0, duration: 0.32, ease: 'power2.out' },
          sc.startSec
        );
        if (idx < SCENES.length - 1) {
          tl.to(
            el,
            { autoAlpha: 0, y: -10, duration: 0.24, ease: 'power2.in' },
            Math.max(sc.startSec + 0.35, sc.endSec - 0.24)
          );
        }

        // Custom declarative GSAP animations generated per scene
        const stage = el.querySelector('.hf-stage');
        if (stage && Array.isArray(sc.animations)) {
          sc.animations.forEach((anim) => {
            try {
              const targets = stage.querySelectorAll(anim.target);
              if (!targets || targets.length === 0) return;
              const startAt = Math.min(sc.endSec - 0.15, sc.startSec + (anim.at || 0));
              tl.fromTo(
                targets,
                anim.from || { opacity: 0, y: 24 },
                Object.assign({}, anim.to || { opacity: 1, y: 0 }, {
                  duration: anim.duration || 0.65,
                  ease: anim.ease || 'power3.out',
                }),
                startAt
              );
            } catch (_) {
              // Ignore invalid CSS selector from LLM safely
            }
          });
        }
      });

      function updateDeterministicState(t) {
        const frameIdx = Math.min(AMPLITUDES.length - 1, Math.max(0, Math.floor(t * 30)));

        // Caption word highlighting per active scene & page
        SCENES.forEach((sc, sIdx) => {
          if (t < sc.startSec - 0.05 || t > sc.endSec + 0.05) return;
          const sceneEl = sceneNodes[sIdx];
          if (!sceneEl) return;
          const pageEls = sceneEl.querySelectorAll('.hf-cap-page');
          const activeColor = sc.isDark ? '#FFFFFF' : '#0F172A';
          const inactiveColor = sc.isDark ? 'rgba(255,255,255,0.52)' : '#64748B';
          const serifColor = sc.isDark ? '#FDE68A' : '#C26D43';
          const figmaBorder = sc.isDark ? '#93C5FD' : PALETTE.primary;
          const figmaFill = sc.isDark ? 'rgba(147,197,253,0.22)' : 'rgba(59,130,246,0.13)';

          sc.pages.forEach((pg, pIdx) => {
            const pEl = pageEls[pIdx];
            if (!pEl) return;
            const isActivePage = t >= pg.startSec && (t < pg.endSec || pIdx === sc.pages.length - 1);
            pEl.style.display = isActivePage ? 'flex' : 'none';
            if (!isActivePage) return;

            const wordEls = pEl.querySelectorAll('.hf-word');
            wordEls.forEach((wEl) => {
              const wStart = Number.parseFloat(wEl.getAttribute('data-start') || '0');
              const spoken = t >= wStart;
              const isSerif = wEl.classList.contains('is-serif');
              const isFigma = wEl.classList.contains('is-figma');
              wEl.style.color = spoken ? (isSerif ? serifColor : activeColor) : inactiveColor;
              wEl.style.opacity = spoken ? '1' : '0.46';
              wEl.style.transform = spoken ? 'scale(1)' : 'scale(0.95)';
              if (isFigma) {
                wEl.style.backgroundColor = spoken ? figmaFill : 'transparent';
                wEl.style.borderColor = spoken ? figmaBorder : 'transparent';
                const handles = wEl.querySelector('.hf-handles');
                if (handles) handles.style.display = spoken ? 'inline' : 'none';
              }
            });
          });
        });

        // Deterministic Sobi lip-sync & gentle hover
        if (sobiEl && sobiImgs) {
          const prevA = AMPLITUDES[Math.max(0, frameIdx - 1)] || 0;
          const currA = AMPLITUDES[frameIdx] || 0;
          const nextA = AMPLITUDES[Math.min(AMPLITUDES.length - 1, frameIdx + 1)] || 0;
          const amp = (prevA + currA + nextA) / 3;
          const isHappyBlink = frameIdx % 115 >= 108;

          let pose = 'closed';
          if (amp < 0.08) pose = isHappyBlink ? 'smile' : 'closed';
          else if (amp < 0.28) pose = 'small';
          else if (amp < 0.56) pose = 'medium';
          else pose = 'wide';

          Object.keys(sobiImgs).forEach((k) => {
            if (sobiImgs[k]) sobiImgs[k].style.opacity = k === pose ? '1' : '0';
          });

          const bob = Math.sin(t * 3.6) * 7;
          const scale = 1 + amp * 0.045;
          const tilt = Math.sin(t * 8.4) * amp * 3.5;
          sobiEl.style.transform = 'translateY(' + bob.toFixed(2) + 'px) scale(' + scale.toFixed(4) + ') rotate(' + tilt.toFixed(2) + 'deg)';
        }
      }

      tl.eventCallback('onUpdate', function () {
        updateDeterministicState(tl.time());
      });
      updateDeterministicState(0);

      window.__timelines = window.__timelines || {};
      window.__timelines['sobi-hf'] = tl;
    })();
  </script>
</body>
</html>`;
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

export async function runHyperFramesJob({
  jobId,
  plan,
  workDir,
  rootDir,
  concurrency = 2,
  ttsProvider,
}) {
  const normalized = normalizeHyperFramesPlan(plan);
  const jobDir = path.join(workDir, jobId);
  const tmpDir = path.join(jobDir, 'tmp');
  const projectDir = path.join(tmpDir, 'hf-project');
  const sobiOutDir = path.join(projectDir, 'sobi');
  fs.mkdirSync(sobiOutDir, { recursive: true });

  // 1. Synthesize VO, amplitudes, ducked BGM, and SFX into master.m4a
  const masterM4a = path.join(jobDir, 'master.m4a');
  const { builtScenes, totalDurSec, amplitudes, providersUsed } =
    await buildVoiceAndMasterAudio({
      jobId,
      scenes: normalized.scenes,
      tmpDir,
      masterM4aPath: masterM4a,
      ttsProvider,
    });

  // 2. Copy local GSAP & Sobi assets into self-contained HyperFrames folder
  const gsapSrc = path.join(rootDir, 'node_modules', 'gsap', 'dist', 'gsap.min.js');
  if (!fs.existsSync(gsapSrc)) {
    throw new Error(`gsap.min.js not found at ${gsapSrc}. Run npm install.`);
  }
  fs.copyFileSync(gsapSrc, path.join(projectDir, 'gsap.min.js'));

  const sobiSrcDir = path.join(rootDir, 'public', 'sobi');
  for (const fname of ['sobi-closed.png', 'sobi-small.png', 'sobi-medium.png', 'sobi-wide.png', 'sobi-smile.png']) {
    fs.copyFileSync(path.join(sobiSrcDir, fname), path.join(sobiOutDir, fname));
  }

  const indexHtml = buildHyperFramesHtml({ normalized, builtScenes, totalDurSec, amplitudes });
  fs.writeFileSync(path.join(projectDir, 'index.html'), indexHtml, 'utf8');

  // 3. Render video frames deterministically via HyperFrames CLI
  const hfCli = path.join(rootDir, 'node_modules', 'hyperframes', 'bin', 'hyperframes.mjs');
  const rawMp4 = path.join(tmpDir, 'raw-hf.mp4');
  const hfArgs = [
    hfCli,
    'render',
    '--fps',
    String(FPS),
    '--quality',
    'looks',
    '--workers',
    String(concurrency),
    '--frames-cache-dir=off',
    '--no-browser-gpu',
    '--output',
    rawMp4,
    '.',
  ];

  console.log(`[job:${jobId}] Audio mixed (${totalDurSec.toFixed(2)}s), starting HyperFrames render...`);
  await runCommandAsync('node', hfArgs, projectDir);

  // 4. Mux HyperFrames silent video + master.m4a with +faststart
  const finalMp4 = path.join(jobDir, 'final.mp4');
  const ffMux = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      rawMp4,
      '-i',
      masterM4a,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-shortest',
      '-movflags',
      '+faststart',
      finalMp4,
    ],
    { encoding: 'utf8' }
  );
  if (ffMux.status !== 0) {
    throw new Error(`ffmpeg mux failed: ${ffMux.stderr}`);
  }

  safeRmSync(tmpDir);
  safeRmSync(masterM4a);

  const stat = fs.statSync(finalMp4);
  return {
    finalMp4Path: finalMp4,
    durationSec: Number(totalDurSec.toFixed(2)),
    sizeBytes: stat.size,
    title: normalized.title,
    brand: normalized.brand,
    campusId: normalized.campusId,
    campusName: normalized.campusName,
    ttsProviders: providersUsed,
  };
}
