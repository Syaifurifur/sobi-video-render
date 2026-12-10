import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { runHyperFramesJob } from '../lib/hyperframes-pipeline.mjs';
import { runRenderJob } from '../lib/pipeline.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const WORK_DIR = path.resolve(process.env.WORK_DIR || path.join(ROOT, 'tmp', 'ci-jobs'));
const BUNDLE_DIR = path.resolve(process.env.BUNDLE_DIR || path.join(ROOT, 'build'));
const OUT_DIR = path.resolve(process.env.OUT_DIR || path.join(ROOT, 'out'));
const REMOTION_CLI = path.join(ROOT, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
const CONCURRENCY = Number(process.env.REMOTION_CONCURRENCY || 2);
const TELEGRAM_API_BASE = (process.env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/+$/, '');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getArgValue(prefix) {
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : '';
}

function redactTokens(str) {
  return String(str || '').replace(/bot\d+:[A-Za-z0-9_-]+/g, 'bot<REDACTED>');
}

function resolveTelegramToken(campusId, payloadToken) {
  let token = '';
  const mapRaw = (process.env.TELEGRAM_TOKENS_JSON || '').trim();
  if (mapRaw) {
    try {
      const parsed = JSON.parse(mapRaw);
      if (parsed && typeof parsed === 'object') {
        const candidate = parsed[campusId] || parsed.default || '';
        if (typeof candidate === 'string' && candidate.trim()) {
          token = candidate.trim();
        }
      }
    } catch {
      console.warn('[render-ci] Invalid JSON in TELEGRAM_TOKENS_JSON; ignoring map.');
    }
  }

  if (!token) {
    token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  }
  if (!token && typeof payloadToken === 'string') {
    token = payloadToken.trim();
  }

  if (token && process.env.GITHUB_ACTIONS === 'true') {
    console.log(`::add-mask::${token}`);
  }
  return token;
}

function detectChromeExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates =
    process.platform === 'linux'
      ? ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
      : ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

function buildManualTestPlan() {
  const topic = (process.env.MANUAL_TOPIC || 'Pentingnya kuliah di tempat yang tepat').trim();
  const campusName = (process.env.MANUAL_CAMPUS_NAME || 'UBSI Kampus Margonda').trim();
  const rawTheme = (process.env.MANUAL_THEME || 'auto').trim();
  const rawChatId = (process.env.MANUAL_CHAT_ID || '').trim();
  const manualEngine = String(process.env.MANUAL_ENGINE || 'remotion').trim().toLowerCase() === 'hyperframes'
    ? 'hyperframes'
    : 'remotion';

  if (manualEngine === 'hyperframes') {
    return {
      jobId: `hf-manual-${crypto.randomBytes(3).toString('hex')}`,
      engine: 'hyperframes',
      chatId: rawChatId || null,
      campusId: 'ubsi-margonda',
      campusName,
      campusCity: '',
      callbackUrl: '',
      callbackToken: '',
      telegramToken: '',
      socialMeta: null,
      ttsProvider: undefined,
      plan: {
        engine: 'hyperframes',
        title: topic,
        brand: 'Kuliahbsiaja',
        campusId: 'ubsi-margonda',
        campusName,
        showMascot: true,
        palette: {
          bg: '#090D1F',
          surface: '#131C3A',
          primary: '#38BDF8',
          accent: '#CCFF00',
          text: '#F8FAFC',
          muted: '#94A3B8',
          isDark: true,
        },
        scenes: [
          {
            id: 'hf-manual-1',
            captionText: `Kenapa ${topic}? Lihat perbedaan nyata lewat visual HyperFrames!`,
            ttsText: `Kenapa ${topic}? Lihat perbedaan nyata lewat visual HyperFrames!`,
            emphasis: { nyata: 'serif-italic', hyperframes: 'figma-box' },
            isDark: true,
            html: `<div class="hf-card-wrap">
              <div class="hf-pill">MODE BEBAS HTML + GSAP</div>
              <div class="hf-big-stat">3.2x</div>
              <div class="hf-sub">Peluang diterima kerja lebih cepat dengan portofolio praktik</div>
              <svg class="hf-spark" viewBox="0 0 680 180" fill="none">
                <path class="hf-line" d="M24 148 C 160 142, 260 112, 360 78 C 470 42, 560 32, 656 18" stroke="#CCFF00" stroke-width="8" stroke-linecap="round" />
                <circle class="hf-dot" cx="656" cy="18" r="12" fill="#38BDF8" stroke="#FFFFFF" stroke-width="4" />
              </svg>
            </div>`,
            css: `.hf-card-wrap { background: rgba(19, 28, 58, 0.92); border: 2px solid rgba(56,189,248,0.42); border-radius: 38px; padding: 48px 42px; text-align: center; box-shadow: 0 32px 70px rgba(0,0,0,0.45); }
            .hf-pill { display:inline-block; background:#CCFF00; color:#0F172A; font-weight:900; font-size:20px; padding:10px 24px; border-radius:999px; margin-bottom:28px; }
            .hf-big-stat { font-size: 136px; font-weight: 900; color: #FFFFFF; letter-spacing: -0.04em; line-height: 1; }
            .hf-sub { font-size: 30px; color: #CBD5E1; margin: 22px auto 30px; max-width: 700px; line-height: 1.4; }
            .hf-spark { width: 100%; height: 180px; }`,
            animations: [
              { target: '.hf-card-wrap', from: { opacity: 0, scale: 0.92, y: 30 }, to: { opacity: 1, scale: 1, y: 0 }, at: 0, duration: 0.55 },
              { target: '.hf-big-stat', from: { opacity: 0, scale: 0.7 }, to: { opacity: 1, scale: 1 }, at: 0.25, duration: 0.55, ease: 'back.out(1.6)' },
              { target: '.hf-dot', from: { scale: 0 }, to: { scale: 1.2 }, at: 0.65, duration: 0.45, ease: 'back.out(2)' },
            ],
          },
          {
            id: 'hf-manual-2',
            captionText: `Ketik KULIAH di DM untuk info lengkap ${campusName}!`,
            ttsText: `Ketik KULIAH di di-em untuk info lengkap ${campusName} bersama kuliah be es i aja!`,
            emphasis: { kuliah: 'figma-box', 'di-em': 'figma-box' },
            isDark: false,
            html: `<div class="hf-cta-box">
              <div class="hf-kicker">BEBAS TEMPLATE · HYPERFRAMES</div>
              <h2 class="hf-cta-title">Siap Bangun Karier di ${campusName}?</h2>
              <div class="hf-btn-row">
                <div class="hf-btn-follow">✓ Following</div>
                <div class="hf-btn-dm">Komen "KULIAH"</div>
              </div>
            </div>`,
            css: `.hf-cta-box { background:#FFFFFF; border: 2px solid #BFDBFE; border-radius: 38px; padding: 54px 44px; text-align:center; box-shadow: 0 32px 72px rgba(37,99,235,0.16); }
            .hf-kicker { display:inline-block; background:#EFF6FF; color:#1E40AF; border:1.5px solid #BFDBFE; border-radius:999px; padding:8px 22px; font-weight:800; font-size:20px; margin-bottom:26px; }
            .hf-cta-title { font-size: 48px; font-weight: 900; color: #0F172A; line-height: 1.2; margin-bottom: 36px; }
            .hf-btn-row { display:flex; gap:18px; }
            .hf-btn-follow { flex:1; background:#10B981; color:#fff; padding:24px; border-radius:22px; font-size:28px; font-weight:900; }
            .hf-btn-dm { flex:1.3; background:#CCFF00; color:#0F172A; border:3px solid #0F172A; padding:24px; border-radius:22px; font-size:28px; font-weight:900; }`,
            animations: [
              { target: '.hf-cta-box', from: { opacity: 0, y: 28 }, to: { opacity: 1, y: 0 }, at: 0, duration: 0.5 },
              { target: '.hf-btn-dm', from: { scale: 0.9 }, to: { scale: 1.04 }, at: 0.45, duration: 0.5, ease: 'back.out(1.7)' },
            ],
          },
        ],
      },
    };
  }

  return {
    jobId: `gh-manual-${crypto.randomBytes(3).toString('hex')}`,
    engine: 'remotion',
    chatId: rawChatId || null,
    campusId: 'ubsi-margonda',
    campusName,
    campusCity: '',
    callbackUrl: '',
    callbackToken: '',
    telegramToken: '',
    socialMeta: null,
    ttsProvider: undefined,
    plan: {
      engine: 'remotion',
      title: topic,
      brand: 'Kuliahbsiaja',
      ...(rawTheme && rawTheme !== 'auto' ? { theme: rawTheme } : {}),
      campusId: 'ubsi-margonda',
      campusName,
      showMascot: true,
      scenes: [
        {
          id: 'manual-1',
          archetype: 'ChatMythBuster',
          backdrop: 'soft-mesh',
          captionText: `Masih ragu soal ${topic}? Cek fakta dunia kerja sekarang!`,
          ttsText: `Masih ragu soal ${topic}? Cek fakta dunia kerja sekarang!`,
          emphasis: { fakta: 'serif-italic', sekarang: 'figma-box' },
          data: {
            contactName: 'Mentor Karier · Sobi',
            mythTag: 'MITOS',
            myth: '"Katanya kuliah cuma teori tanpa skill praktis yang dicari industri?"',
            reply: `Faktanya di ${campusName}, mahasiswa langsung bangun portofolio proyek nyata sejak semester awal!`,
            proofBadge: 'Fakta Terverifikasi · Dunia Kerja',
          },
        },
        {
          id: 'manual-2',
          archetype: 'SobiStageOutro',
          backdrop: 'cobalt-studio',
          captionText: `Ketik KULIAH di DM untuk info lengkap ${campusName}!`,
          ttsText: `Ketik KULIAH di di-em untuk info lengkap ${campusName} bersama kuliah be es i aja!`,
          emphasis: { kuliah: 'figma-box', 'di-em': 'figma-box' },
          data: {
            kicker: 'MULAI LANGKAH KAMU HARI INI',
            keyword: 'KULIAH',
            benefitLine: `Info beasiswa & pendaftaran ${campusName} langsung ke DM`,
            tagline: 'Tempat Tepat untuk Masa Depan Hebat',
          },
        },
      ],
    },
  };
}

function loadJobPayload() {
  const payloadFile = getArgValue('--payload=') || process.env.RENDER_PAYLOAD_FILE || '';
  if (payloadFile && fs.existsSync(payloadFile)) {
    try {
      const raw = fs.readFileSync(payloadFile, 'utf8').trim();
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.plan && Array.isArray(parsed.plan.scenes) && parsed.plan.scenes.length > 0) {
          const rawCampusId = String(parsed.campusId || parsed.plan.campusId || 'default').replace(
            /[^a-zA-Z0-9_-]/g,
            ''
          );
          const campusId = rawCampusId || 'default';
          const campusName = String(parsed.campusName || parsed.plan.campusName || '').trim();
          const campusCity = String(parsed.campusCity || parsed.plan.campusCity || '').trim();
          const jobId =
            (typeof parsed.jobId === 'string' && parsed.jobId.replace(/[^a-zA-Z0-9_-]/g, '')) ||
            `${campusId}-${crypto.randomBytes(4).toString('hex')}`;
          const manualChatId = (process.env.MANUAL_CHAT_ID || '').trim();
          const rawEngine = String(parsed.engine || parsed.plan.engine || process.env.MANUAL_ENGINE || 'remotion')
            .trim()
            .toLowerCase();
          const engine = rawEngine === 'hyperframes' ? 'hyperframes' : 'remotion';

          return {
            jobId,
            engine,
            chatId: parsed.chatId ?? (manualChatId || null),
            campusId,
            campusName,
            campusCity,
            callbackUrl: typeof parsed.callbackUrl === 'string' ? parsed.callbackUrl.trim() : '',
            callbackToken: typeof parsed.callbackToken === 'string' ? parsed.callbackToken.trim() : '',
            telegramToken: typeof parsed.telegramToken === 'string' ? parsed.telegramToken.trim() : '',
            socialMeta: parsed.socialMeta && typeof parsed.socialMeta === 'object' ? parsed.socialMeta : null,
            ttsProvider:
              typeof (parsed.ttsProvider || parsed.plan.ttsProvider) === 'string'
                ? String(parsed.ttsProvider || parsed.plan.ttsProvider).trim()
                : undefined,
            plan: {
              ...parsed.plan,
              campusId,
              ...(campusName ? { campusName } : {}),
              ...(campusCity ? { campusCity } : {}),
            },
          };
        }
      }
    } catch (err) {
      console.warn(
        `[render-ci] Failed parsing payload file "${payloadFile}": ${redactTokens(err.message)}. Falling back to manual plan.`
      );
    }
  }
  return buildManualTestPlan();
}

function startMediaServer(workDir) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const match = url.pathname.match(/^\/job-media\/([a-zA-Z0-9_-]+)\/master\.m4a$/);
    if (req.method === 'GET' && match) {
      const audioPath = path.join(workDir, match[1], 'master.m4a');
      if (!fs.existsSync(audioPath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const stat = fs.statSync(audioPath);
      res.writeHead(200, { 'Content-Type': 'audio/mp4', 'Content-Length': stat.size });
      fs.createReadStream(audioPath).pipe(res);
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Failed to bind ephemeral media server port.'));
        return;
      }
      resolve({ server, port: addr.port });
    });
  });
}

async function sendTelegramVideo({ token, chatId, mp4Path, jobId, caption }) {
  const mp4Buffer = fs.readFileSync(mp4Path);
  const url = `${TELEGRAM_API_BASE}/bot${token}/sendVideo`;
  const maxAttempts = 2;
  let lastErr;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('Telegram sendVideo timed out after 60000ms')), 60000);
    try {
      const form = new FormData();
      form.append('chat_id', String(chatId));
      form.append('caption', caption);
      form.append('supports_streaming', 'true');
      form.append('video', new Blob([mp4Buffer], { type: 'video/mp4' }), `${jobId}.mp4`);

      const res = await fetch(url, {
        method: 'POST',
        body: form,
        signal: controller.signal,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        const desc = json?.description || `HTTP ${res.status}`;
        throw new Error(`Telegram sendVideo failed: ${desc}`);
      }
      console.log(`[render-ci] Video delivered directly to Telegram chat ${chatId} (message_id=${json?.result?.message_id ?? '?'})`);
      return;
    } catch (err) {
      lastErr = err;
      console.warn(`[render-ci] Telegram sendVideo attempt ${attempt}/${maxAttempts} failed: ${redactTokens(err.message)}`);
      if (attempt < maxAttempts) {
        await sleep(1500);
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

async function sendTelegramMessage({ token, chatId, text }) {
  const url = `${TELEGRAM_API_BASE}/bot${token}/sendMessage`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('Telegram sendMessage timed out after 20000ms')), 20000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: String(chatId), text }),
      signal: controller.signal,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) {
      throw new Error(`Telegram sendMessage failed: ${json?.description || `HTTP ${res.status}`}`);
    }
  } finally {
    clearTimeout(timer);
  }
}

async function postCallbackWithRetry(callbackUrl, callbackToken, buildForm) {
  if (!callbackUrl) return;
  const maxAttempts = 2;
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('Callback upload timed out after 60000ms')), 60000);
    try {
      const headers = {};
      if (callbackToken) {
        headers['x-callback-token'] = callbackToken;
      }
      const res = await fetch(callbackUrl, {
        method: 'POST',
        headers,
        body: buildForm(),
        signal: controller.signal,
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        throw new Error(`Callback HTTP ${res.status}: ${txt.slice(0, 300)}`);
      }
      console.log(`[render-ci] Callback delivered to ${callbackUrl} (HTTP ${res.status})`);
      return;
    } catch (err) {
      lastErr = err;
      console.warn(`[render-ci] Callback attempt ${attempt}/${maxAttempts} failed: ${redactTokens(err.message)}`);
      if (attempt < maxAttempts) {
        await sleep(1500);
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

async function main() {
  fs.mkdirSync(WORK_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const job = loadJobPayload();
  const engine = job.engine === 'hyperframes' ? 'hyperframes' : 'remotion';
  if (engine === 'remotion' && !fs.existsSync(BUNDLE_DIR)) {
    throw new Error(`Remotion bundle directory not found at ${BUNDLE_DIR}. Run "npm run bundle" first.`);
  }

  const telegramToken = resolveTelegramToken(job.campusId, job.telegramToken);
  const chromeExecutable = detectChromeExecutable();
  console.log(
    `[render-ci] Starting job "${job.jobId}" | Engine: ${engine} (${job.plan.scenes.length} scenes) | Campus: ${job.campusName || job.campusId} | Browser: ${chromeExecutable || 'default'}`
  );

  let server = null;
  let port = 0;
  if (engine === 'remotion') {
    const media = await startMediaServer(WORK_DIR);
    server = media.server;
    port = media.port;
  }
  const jobWorkDir = path.join(WORK_DIR, job.jobId);

  try {
    const result =
      engine === 'hyperframes'
        ? await runHyperFramesJob({
            jobId: job.jobId,
            plan: job.plan,
            workDir: WORK_DIR,
            rootDir: ROOT,
            concurrency: CONCURRENCY,
            ttsProvider: job.ttsProvider,
          })
        : await runRenderJob({
            jobId: job.jobId,
            plan: job.plan,
            workDir: WORK_DIR,
            bundleDir: BUNDLE_DIR,
            remotionCliPath: REMOTION_CLI,
            port,
            concurrency: CONCURRENCY,
            chromeExecutable,
            ttsProvider: job.ttsProvider,
          });

    const outMp4 = path.join(OUT_DIR, 'final.mp4');
    fs.copyFileSync(result.finalMp4Path, outMp4);
    console.log(
      `[render-ci] Render complete: ${outMp4} (${(result.sizeBytes / 1024 / 1024).toFixed(2)} MB, ${result.durationSec}s)`
    );

    let deliveredAny = false;
    if (telegramToken && job.chatId) {
      try {
        await sendTelegramVideo({
          token: telegramToken,
          chatId: job.chatId,
          mp4Path: result.finalMp4Path,
          jobId: job.jobId,
          caption: `✅ [${result.campusName || job.campusId}] ${result.title} (${result.durationSec}s)`,
        });
        deliveredAny = true;
      } catch (tgErr) {
        if (!job.callbackUrl) throw tgErr;
        console.warn(`[render-ci] Telegram preview warning (continuing callback): ${redactTokens(tgErr.message)}`);
      }
    }

    if (job.callbackUrl) {
      const mp4Buffer = fs.readFileSync(result.finalMp4Path);
      await postCallbackWithRetry(job.callbackUrl, job.callbackToken, () => {
        const form = new FormData();
        form.append('ok', 'true');
        form.append('jobId', String(job.jobId));
        form.append('campusId', String(job.campusId));
        form.append('campusName', String(result.campusName || job.campusName || ''));
        form.append('chatId', job.chatId !== null && job.chatId !== undefined ? String(job.chatId) : '');
        form.append('title', String(result.title));
        form.append('brand', String(result.brand));
        form.append('durationSec', String(result.durationSec));
        form.append('sizeBytes', String(result.sizeBytes));
        form.append('socialMeta', JSON.stringify(job.socialMeta || {}));
        form.append('data', new Blob([mp4Buffer], { type: 'video/mp4' }), `${job.jobId}.mp4`);
        return form;
      });
      deliveredAny = true;
    }

    if (!deliveredAny) {
      console.log('[render-ci] No Telegram token/chatId or callbackUrl provided; saved MP4 as artifact only.');
    }
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const safeMsg = redactTokens(rawMsg);
    console.error(`[render-ci] Job "${job.jobId}" failed: ${safeMsg}`);
    if (telegramToken && job.chatId) {
      try {
        await sendTelegramMessage({
          token: telegramToken,
          chatId: job.chatId,
          text: `❌ [${job.campusName || job.campusId}] Render gagal: ${safeMsg.slice(0, 500)}`,
        });
      } catch (tgErr) {
        console.error('[render-ci] Failed sending Telegram error message:', redactTokens(tgErr.message));
      }
    }
    if (job.callbackUrl) {
      try {
        await postCallbackWithRetry(job.callbackUrl, job.callbackToken, () => {
          const form = new FormData();
          form.append('ok', 'false');
          form.append('jobId', String(job.jobId));
          form.append('campusId', String(job.campusId));
          form.append('campusName', String(job.campusName || ''));
          form.append('chatId', job.chatId !== null && job.chatId !== undefined ? String(job.chatId) : '');
          form.append('error', safeMsg);
          return form;
        });
      } catch (cbErr) {
        console.error('[render-ci] Failed reporting error to callback:', redactTokens(cbErr.message));
      }
    }
    process.exitCode = 1;
  } finally {
    if (server) server.close();
    try {
      fs.rmSync(jobWorkDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch (cleanErr) {
      console.warn(`[render-ci] Non-fatal cleanup warning: ${redactTokens(cleanErr.message)}`);
    }
  }
}

main().catch((err) => {
  console.error('[render-ci] Fatal error:', redactTokens(err instanceof Error ? err.message : String(err)));
  process.exit(1);
});
