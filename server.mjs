import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { runRenderJob } from './lib/pipeline.mjs';
import { getTtsStatus } from './lib/tts.mjs';

const ROOT = import.meta.dirname;
const PORT = Number(process.env.PORT || 3005);
const WORK_DIR = path.resolve(process.env.WORK_DIR || path.join(ROOT, 'tmp', 'jobs'));
const BUNDLE_DIR = path.resolve(process.env.BUNDLE_DIR || path.join(ROOT, 'build'));
const REMOTION_CLI = path.join(ROOT, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
const CONCURRENCY = Number(process.env.REMOTION_CONCURRENCY || 2);
const CHROME_PATH = process.env.CHROME_PATH || '';
const WORKER_API_KEY = process.env.WORKER_API_KEY || '';
const PUBLIC_WORKER_URL = (process.env.PUBLIC_WORKER_URL || `http://video-worker:${PORT}`).replace(/\/+$/, '');
const MAX_QUEUE = Number(process.env.MAX_QUEUE || 40);
const MAX_PER_CAMPUS_QUEUED = Number(process.env.MAX_PER_CAMPUS_QUEUED || 3);
const EST_MINUTES_PER_JOB = Number(process.env.EST_MINUTES_PER_JOB || 2.5);
const JOB_TTL_MS = 20 * 60 * 1000;

fs.mkdirSync(WORK_DIR, { recursive: true });

const queue = [];
let activeJob = null;
let activeCampusId = null;
const startedAt = Date.now();
const stats = {
  completed: 0,
  failed: 0,
  byCampus: {},
};

function ensureCampusStat(campusId) {
  if (!stats.byCampus[campusId]) {
    stats.byCampus[campusId] = { completed: 0, failed: 0 };
  }
  return stats.byCampus[campusId];
}

function jsonResponse(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > 2 * 1024 * 1024) {
        reject(new Error('Request payload too large (>2MB).'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(new Error(`Invalid JSON body: ${err.message}`));
      }
    });
    req.on('error', reject);
  });
}

function isAuthorized(req) {
  if (!WORKER_API_KEY) return true;
  const headerKey = req.headers['x-api-key'];
  const auth = req.headers.authorization;
  if (headerKey === WORKER_API_KEY) return true;
  if (auth === `Bearer ${WORKER_API_KEY}`) return true;
  return false;
}

async function postCallback(callbackUrl, body) {
  if (!callbackUrl) return;
  try {
    const res = await fetch(callbackUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      console.error(`Callback POST ${callbackUrl} returned HTTP ${res.status}`);
    }
  } catch (err) {
    console.error(`Callback POST ${callbackUrl} failed:`, err.message);
  }
}

async function processQueue() {
  if (activeJob || queue.length === 0) return;
  const job = queue.shift();
  activeJob = job.jobId;
  activeCampusId = job.campusId;
  console.log(
    `[job:${job.jobId}][${job.campusId}] Starting render (${job.plan?.scenes?.length ?? '?'} scenes)...`
  );

  try {
    const result = await runRenderJob({
      jobId: job.jobId,
      plan: job.plan,
      workDir: WORK_DIR,
      bundleDir: BUNDLE_DIR,
      remotionCliPath: REMOTION_CLI,
      port: PORT,
      concurrency: CONCURRENCY,
      chromeExecutable: CHROME_PATH || undefined,
      ttsProvider: job.ttsProvider,
    });

    stats.completed += 1;
    ensureCampusStat(job.campusId).completed += 1;

    console.log(
      `[job:${job.jobId}][${job.campusId}] Completed in ${((Date.now() - job.createdAt) / 1000).toFixed(1)}s (${(
        result.sizeBytes /
        1024 /
        1024
      ).toFixed(2)} MB)`
    );

    await postCallback(job.callbackUrl, {
      ok: true,
      jobId: job.jobId,
      campusId: job.campusId,
      campusName: result.campusName || job.campusName,
      chatId: job.chatId,
      title: result.title,
      brand: result.brand,
      durationSec: result.durationSec,
      sizeBytes: result.sizeBytes,
      videoUrl: `${PUBLIC_WORKER_URL}/jobs/${job.jobId}/final.mp4`,
      cleanupUrl: `${PUBLIC_WORKER_URL}/jobs/${job.jobId}`,
    });
  } catch (err) {
    stats.failed += 1;
    ensureCampusStat(job.campusId).failed += 1;
    console.error(`[job:${job.jobId}][${job.campusId}] Failed:`, err);
    fs.rmSync(path.join(WORK_DIR, job.jobId), { recursive: true, force: true });
    await postCallback(job.callbackUrl, {
      ok: false,
      jobId: job.jobId,
      campusId: job.campusId,
      campusName: job.campusName,
      chatId: job.chatId,
      error: err instanceof Error ? err.message : String(err),
    });
  } finally {
    activeJob = null;
    activeCampusId = null;
    setImmediate(processQueue);
  }
}

setInterval(() => {
  try {
    const now = Date.now();
    for (const entry of fs.readdirSync(WORK_DIR, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === activeJob) continue;
      const full = path.join(WORK_DIR, entry.name);
      const st = fs.statSync(full);
      if (now - st.mtimeMs > JOB_TTL_MS) {
        fs.rmSync(full, { recursive: true, force: true });
      }
    }
  } catch {
    // Ignore transient fs errors
  }
}, 5 * 60 * 1000).unref();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const pathname = url.pathname;

  const audioMatch = pathname.match(/^\/job-media\/([a-zA-Z0-9_-]+)\/master\.m4a$/);
  if (req.method === 'GET' && audioMatch) {
    const audioPath = path.join(WORK_DIR, audioMatch[1], 'master.m4a');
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

  if (req.method === 'GET' && pathname === '/health') {
    jsonResponse(res, 200, {
      ok: true,
      bundleReady: fs.existsSync(BUNDLE_DIR),
      busy: activeJob !== null,
      activeJob,
      activeCampusId,
      queueLength: queue.length,
      maxQueue: MAX_QUEUE,
      uptimeSec: Math.round((Date.now() - startedAt) / 1000),
      tts: getTtsStatus(),
    });
    return;
  }

  if (!isAuthorized(req)) {
    jsonResponse(res, 401, { ok: false, error: 'Unauthorized' });
    return;
  }

  if (req.method === 'GET' && pathname === '/stats') {
    jsonResponse(res, 200, {
      ok: true,
      activeJob,
      activeCampusId,
      queueLength: queue.length,
      maxQueue: MAX_QUEUE,
      maxPerCampusQueued: MAX_PER_CAMPUS_QUEUED,
      queue: queue.map((j, idx) => ({
        position: (activeJob ? 1 : 0) + idx + 1,
        jobId: j.jobId,
        campusId: j.campusId,
        campusName: j.campusName,
        queuedSec: Math.round((Date.now() - j.createdAt) / 1000),
      })),
      stats,
    });
    return;
  }

  if (req.method === 'POST' && pathname === '/render') {
    try {
      if (!fs.existsSync(BUNDLE_DIR)) {
        jsonResponse(res, 503, { ok: false, error: 'Remotion bundle not built yet. Run npm run bundle.' });
        return;
      }
      const body = await readJsonBody(req);
      const rawPlan = body.plan ?? body;
      if (!rawPlan || !Array.isArray(rawPlan.scenes) || rawPlan.scenes.length === 0) {
        jsonResponse(res, 400, { ok: false, error: 'Missing plan.scenes array.' });
        return;
      }

      const rawCampusId = String(body.campusId || rawPlan.campusId || 'default').replace(/[^a-zA-Z0-9_-]/g, '');
      const campusId = rawCampusId || 'default';
      const campusName = String(body.campusName || rawPlan.campusName || '').trim();
      const campusCity = String(body.campusCity || rawPlan.campusCity || '').trim();

      if (queue.length >= MAX_QUEUE) {
        jsonResponse(res, 429, {
          ok: false,
          error: `Antrean render penuh (${MAX_QUEUE} job). Coba lagi beberapa menit lagi.`,
        });
        return;
      }

      const campusInFlight =
        (activeCampusId === campusId ? 1 : 0) + queue.filter((j) => j.campusId === campusId).length;
      if (campusInFlight >= MAX_PER_CAMPUS_QUEUED) {
        jsonResponse(res, 429, {
          ok: false,
          error: `Kampus "${campusId}" sudah memiliki ${campusInFlight} video dalam antrean (maks ${MAX_PER_CAMPUS_QUEUED}). Tunggu selesai dulu ya.`,
        });
        return;
      }

      const plan = {
        ...rawPlan,
        campusId,
        ...(campusName ? { campusName } : {}),
        ...(campusCity ? { campusCity } : {}),
      };

      const rawId = typeof body.jobId === 'string' ? body.jobId.replace(/[^a-zA-Z0-9_-]/g, '') : '';
      const jobId = rawId || `${campusId}-${crypto.randomBytes(4).toString('hex')}`;

      const ttsProvider =
        typeof (body.ttsProvider || rawPlan.ttsProvider) === 'string'
          ? String(body.ttsProvider || rawPlan.ttsProvider).trim()
          : undefined;

      queue.push({
        jobId,
        campusId,
        campusName,
        chatId: body.chatId ?? null,
        callbackUrl: typeof body.callbackUrl === 'string' ? body.callbackUrl : '',
        plan,
        ttsProvider,
        createdAt: Date.now(),
      });

      const queuePosition = (activeJob ? 1 : 0) + queue.length;
      const estimatedMinutes = Math.max(2, Math.ceil(queuePosition * EST_MINUTES_PER_JOB));
      setImmediate(processQueue);

      jsonResponse(res, 202, {
        ok: true,
        status: 'queued',
        jobId,
        campusId,
        campusName,
        queuePosition,
        estimatedMinutes,
      });
    } catch (err) {
      jsonResponse(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
    return;
  }

  const videoMatch = pathname.match(/^\/jobs\/([a-zA-Z0-9_-]+)\/final\.mp4$/);
  if (req.method === 'GET' && videoMatch) {
    const mp4Path = path.join(WORK_DIR, videoMatch[1], 'final.mp4');
    if (!fs.existsSync(mp4Path)) {
      jsonResponse(res, 404, { ok: false, error: 'Video not found or expired' });
      return;
    }
    const stat = fs.statSync(mp4Path);
    res.writeHead(200, {
      'Content-Type': 'video/mp4',
      'Content-Length': stat.size,
      'Content-Disposition': `attachment; filename="${videoMatch[1]}.mp4"`,
    });
    fs.createReadStream(mp4Path).pipe(res);
    return;
  }

  const cleanupMatch = pathname.match(/^\/jobs\/([a-zA-Z0-9_-]+)$/);
  if (req.method === 'DELETE' && cleanupMatch) {
    const jobDir = path.join(WORK_DIR, cleanupMatch[1]);
    fs.rmSync(jobDir, { recursive: true, force: true });
    jsonResponse(res, 200, { ok: true, deleted: cleanupMatch[1] });
    return;
  }

  jsonResponse(res, 404, { ok: false, error: 'Route not found' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`n8n-video-worker hub listening on http://0.0.0.0:${PORT}`);
  console.log(
    `Bundle: ${BUNDLE_DIR} | WorkDir: ${WORK_DIR} | Concurrency: ${CONCURRENCY} | MaxQueue: ${MAX_QUEUE} | MaxPerCampus: ${MAX_PER_CAMPUS_QUEUED}`
  );
  console.log(`TTS chain: ${getTtsStatus().chain.join(' -> ')}`);
});
