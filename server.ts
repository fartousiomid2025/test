import express, { type Request, type Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

// Dedicated v1beta client for Gemini 3.8 TTS models
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const PERSIAN_TTS_VOICE_STYLES: Record<string, string> = {
  Kore: 'Clear, articulate, warm female Persian educator speaking standard formal Tehran Persian',
  Charon: 'Formal, authoritative male Persian news anchor and customs expert speaking clear standard Persian',
  Zephyr: 'Calm, gentle, measured Persian instructor suitable for extended study and careful listening',
  Puck: 'Energetic, engaging, crisp Persian tutor ideal for fast review and exam preparation',
  Fenrir: 'Deep, resonant, dignified documentary narrator voice in formal standard Persian',
};

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = fs.existsSync(path.resolve(__dirname, 'dist', 'index.html')) && __dirname.endsWith(`${path.sep}dist`)
  ? path.resolve(__dirname, '..')
  : __dirname;
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const CACHE_DIR = path.resolve(ROOT_DIR, '.voice-cache');

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production' || __dirname.endsWith(`${path.sep}dist`);

const VOSK_RUNTIME_URL = 'https://unpkg.com/vosk-browser@0.0.8/dist/vosk.js';
const VOSK_FA_MODEL_ZIP_URL = 'https://alphacephei.com/vosk/models/vosk-model-small-fa-0.42.zip';
const CHUNK_SIZE = 2 * 1024 * 1024; // 2 MB per chunk

const RUNTIME_FILE = path.resolve(CACHE_DIR, 'vosk.js');
const MODEL_ZIP_FILE = path.resolve(CACHE_DIR, 'vosk-model-small-fa-0.42.zip');
const MODEL_TAR_GZ_FILE = path.resolve(CACHE_DIR, 'vosk-model-small-fa-0.42.tar.gz');
const MODEL_EXTRACT_DIR = path.resolve(CACHE_DIR, 'model-extract');

function assertInsideCache(targetPath: string): string {
  const resolved = path.resolve(targetPath);
  if (resolved !== CACHE_DIR && !resolved.startsWith(CACHE_DIR + path.sep)) {
    throw new Error('مسیر فایل نامعتبر است.');
  }
  return resolved;
}

function assertInsideDist(targetPath: string): string {
  const resolved = path.resolve(targetPath);
  if (resolved !== DIST_DIR && !resolved.startsWith(DIST_DIR + path.sep)) {
    throw new Error('مسیر خروجی نامعتبر است.');
  }
  return resolved;
}

function ensureCacheDir(): void {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
}

interface ModelPrepState {
  status: 'idle' | 'preparing' | 'ready' | 'error';
  stage: 'idle' | 'downloading' | 'converting' | 'ready';
  error: string | null;
  inFlight: Promise<void> | null;
}

const modelState: ModelPrepState = {
  status: 'idle',
  stage: 'idle',
  error: null,
  inFlight: null,
};

let runtimeInFlight: Promise<void> | null = null;

async function downloadFileToPath(url: string, destPath: string): Promise<void> {
  const safeDest = assertInsideCache(destPath);
  const tmpPath = assertInsideCache(`${safeDest}.part`);
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') {
    throw new Error('فقط دانلود HTTPS مجاز است.');
  }

  const res = await fetch(url, {
    redirect: 'follow',
    headers: { 'User-Agent': 'EPL-Export-App/1.0' },
  });
  if (!res.ok) {
    throw new Error(`خطا در دانلود منبع صوتی (کد ${res.status})`);
  }

  const fileStream = fs.createWriteStream(tmpPath);
  try {
    if (!res.body) {
      const buf = Buffer.from(await res.arrayBuffer());
      await new Promise<void>((resolve, reject) => {
        fileStream.write(buf, (err) => (err ? reject(err) : fileStream.end(() => resolve())));
      });
    } else {
      const reader = res.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          const ok = fileStream.write(Buffer.from(value));
          if (!ok) {
            await new Promise<void>((resolve) => fileStream.once('drain', resolve));
          }
        }
      }
      await new Promise<void>((resolve, reject) => {
        fileStream.end((err?: Error | null) => (err ? reject(err) : resolve()));
      });
    }
    const stat = fs.statSync(tmpPath);
    if (stat.size < 1024) {
      throw new Error('فایل دریافت‌شده ناقص است.');
    }
    fs.renameSync(tmpPath, safeDest);
  } catch (err) {
    try {
      fileStream.destroy();
    } catch {
      // ignore
    }
    if (fs.existsSync(tmpPath)) {
      fs.rmSync(tmpPath, { force: true });
    }
    throw err;
  }
}

async function ensureVoskRuntime(): Promise<{ totalBytes: number; chunkSize: number; chunkCount: number }> {
  ensureCacheDir();
  if (!fs.existsSync(RUNTIME_FILE) || fs.statSync(RUNTIME_FILE).size < 10000) {
    if (!runtimeInFlight) {
      runtimeInFlight = downloadFileToPath(VOSK_RUNTIME_URL, RUNTIME_FILE).finally(() => {
        runtimeInFlight = null;
      });
    }
    await runtimeInFlight;
  }
  const totalBytes = fs.statSync(RUNTIME_FILE).size;
  return {
    totalBytes,
    chunkSize: CHUNK_SIZE,
    chunkCount: Math.ceil(totalBytes / CHUNK_SIZE),
  };
}

function getReadyModelMeta() {
  if (!fs.existsSync(MODEL_TAR_GZ_FILE)) return null;
  const stat = fs.statSync(MODEL_TAR_GZ_FILE);
  if (stat.size < 1_000_000) return null;
  return {
    totalBytes: stat.size,
    chunkSize: CHUNK_SIZE,
    chunkCount: Math.ceil(stat.size / CHUNK_SIZE),
  };
}

function startModelPreparation(forceRetry = false): void {
  const ready = getReadyModelMeta();
  if (ready) {
    modelState.status = 'ready';
    modelState.stage = 'ready';
    modelState.error = null;
    return;
  }
  if (modelState.inFlight) return;
  if (modelState.status === 'error' && !forceRetry) return;

  modelState.status = 'preparing';
  modelState.stage = 'downloading';
  modelState.error = null;

  modelState.inFlight = (async () => {
    try {
      ensureCacheDir();
      if (!fs.existsSync(MODEL_ZIP_FILE) || fs.statSync(MODEL_ZIP_FILE).size < 5_000_000) {
        modelState.stage = 'downloading';
        await downloadFileToPath(VOSK_FA_MODEL_ZIP_URL, MODEL_ZIP_FILE);
      }

      modelState.stage = 'converting';
      if (fs.existsSync(MODEL_EXTRACT_DIR)) {
        fs.rmSync(MODEL_EXTRACT_DIR, { recursive: true, force: true });
      }
      fs.mkdirSync(MODEL_EXTRACT_DIR, { recursive: true });

      await execFileAsync('unzip', ['-q', '-o', MODEL_ZIP_FILE, '-d', MODEL_EXTRACT_DIR], {
        maxBuffer: 10 * 1024 * 1024,
      });

      const entries = fs.readdirSync(MODEL_EXTRACT_DIR).filter((name) => !name.startsWith('.'));
      if (entries.length === 0) {
        throw new Error('محتوای بسته مدل فارسی خالی است.');
      }

      const tmpTar = assertInsideCache(`${MODEL_TAR_GZ_FILE}.part`);
      if (fs.existsSync(tmpTar)) {
        fs.rmSync(tmpTar, { force: true });
      }

      // Create clean gzipped tar archive with top-level model folder matching vosk-browser expectations
      await execFileAsync('tar', ['-czf', tmpTar, '-C', MODEL_EXTRACT_DIR, entries[0]], {
        maxBuffer: 10 * 1024 * 1024,
      });

      if (fs.statSync(tmpTar).size < 1_000_000) {
        throw new Error('تبدیل مدل صوتی فارسی ناقص انجام شد.');
      }

      fs.renameSync(tmpTar, MODEL_TAR_GZ_FILE);

      // Cleanup extracted directory and zip to save disk space
      fs.rmSync(MODEL_EXTRACT_DIR, { recursive: true, force: true });
      if (fs.existsSync(MODEL_ZIP_FILE)) {
        fs.rmSync(MODEL_ZIP_FILE, { force: true });
      }

      modelState.status = 'ready';
      modelState.stage = 'ready';
      modelState.error = null;
    } catch (err) {
      modelState.status = 'error';
      modelState.stage = 'idle';
      modelState.error = err instanceof Error ? err.message : 'خطا در آماده‌سازی مدل صوتی فارسی.';
    } finally {
      modelState.inFlight = null;
    }
  })();
}

function sendFileChunk(filePath: string, chunkIndexRaw: string, contentType: string, res: Response): void {
  const safePath = assertInsideCache(filePath);
  if (!fs.existsSync(safePath)) {
    res.status(404).json({ error: 'فایل صوتی هنوز آماده نیست.' });
    return;
  }
  if (!/^\d+$/.test(chunkIndexRaw)) {
    res.status(400).json({ error: 'شماره قطعه نامعتبر است.' });
    return;
  }
  const chunkIndex = Number(chunkIndexRaw);
  const stat = fs.statSync(safePath);
  const chunkCount = Math.ceil(stat.size / CHUNK_SIZE);
  if (!Number.isSafeInteger(chunkIndex) || chunkIndex < 0 || chunkIndex >= chunkCount) {
    res.status(400).json({ error: 'شماره قطعه خارج از محدوده است.' });
    return;
  }

  const start = chunkIndex * CHUNK_SIZE;
  const end = Math.min(stat.size - 1, start + CHUNK_SIZE - 1);
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Length', String(end - start + 1));
  res.setHeader('Cache-Control', 'no-store');
  const stream = fs.createReadStream(safePath, { start, end });
  stream.on('error', () => {
    if (!res.headersSent) {
      res.status(500).json({ error: 'خطا در خواندن قطعه فایل.' });
    } else {
      res.destroy();
    }
  });
  stream.pipe(res);
}

const ALLOWED_SNAPSHOT_KEYS = new Set([
  'dark',
  'declaration',
  'draftItem',
  'templateDeclaration',
  'templateDraftItem',
  'archive',
  'attempts',
  'customQuestions',
  'selectors',
  'gomrok',
  'exportedAt',
]);

function sanitizeSnapshotForHtmlExport(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('داده‌های ارسالی برای خروجی HTML نامعتبر است.');
  }
  const source = raw as Record<string, unknown>;
  const clean: Record<string, unknown> = {};
  for (const key of Object.keys(source)) {
    // Strictly exclude any voice/audio fields even if passed by a caller
    if (!ALLOWED_SNAPSHOT_KEYS.has(key)) continue;
    clean[key] = source[key];
  }
  clean.exportedAt = typeof clean.exportedAt === 'string' ? clean.exportedAt : new Date().toISOString();
  return clean;
}

function escapeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function injectBootstrapIntoHtml(html: string, snapshot: Record<string, unknown>): string {
  const scriptId = 'epl-bootstrap-data';
  const closeTag = '</scr' + 'ipt>';
  const payload = `<script id="${scriptId}">window.__EPL_STANDALONE__=true;window.__EPL_BOOTSTRAP__=${escapeJsonForScript(snapshot)};${closeTag}`;
  const openTag = `<script id="${scriptId}">`;
  const existingStart = html.indexOf(openTag);
  if (existingStart >= 0) {
    const existingEnd = html.indexOf(closeTag, existingStart);
    if (existingEnd >= 0) {
      return html.slice(0, existingStart) + payload + html.slice(existingEnd + closeTag.length);
    }
  }
  const headMatch = html.match(/<head\b[^>]*>/i);
  if (headMatch && typeof headMatch.index === 'number') {
    const idx = headMatch.index + headMatch[0].length;
    return html.slice(0, idx) + '\n' + payload + html.slice(idx);
  }
  return payload + '\n' + html;
}

function inlineDistAssets(rawHtml: string): string {
  let html = rawHtml;

  // Inline local stylesheet links (<link rel="stylesheet" ... href="/assets/...">)
  html = html.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["'](\/[^"']+)["'][^>]*>/gi, (match, href: string) => {
    try {
      const safePath = assertInsideDist(path.join(DIST_DIR, href.replace(/^\/+/, '')));
      if (fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
        const css = fs.readFileSync(safePath, 'utf8').replace(/<\/style/gi, '<\\/style');
        return `<style>${css}</style>`;
      }
    } catch {
      // keep original tag if not local dist asset
    }
    return match;
  });

  // Inline local module script tags (<script type="module" ... src="/assets/..."></script>)
  html = html.replace(
    /<script\b[^>]*type=["']module["'][^>]*src=["'](\/[^"']+)["'][^>]*>\s*<\/script>/gi,
    (match, src: string) => {
      try {
        const safePath = assertInsideDist(path.join(DIST_DIR, src.replace(/^\/+/, '')));
        if (fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
          const js = fs.readFileSync(safePath, 'utf8').replace(/<\/script/gi, '<\\/script');
          return `<script type="module">${js}</script>`;
        }
      } catch {
        // keep original tag if not local dist asset
      }
      return match;
    }
  );

  // Strip modulepreload links pointing to removed external asset URLs
  html = html.replace(/<link\b[^>]*rel=["']modulepreload["'][^>]*>/gi, '');
  return html;
}

async function buildStandaloneHtml(snapshot: Record<string, unknown>): Promise<string> {
  const indexPath = assertInsideDist(path.join(DIST_DIR, 'index.html'));
  if (!fs.existsSync(indexPath)) {
    const viteBin = path.resolve(ROOT_DIR, 'node_modules', '.bin', 'vite');
    await execFileAsync(viteBin, ['build'], {
      cwd: ROOT_DIR,
      maxBuffer: 10 * 1024 * 1024,
    });
  }
  const distHtml = fs.readFileSync(indexPath, 'utf8');
  const inlined = inlineDistAssets(distHtml);
  return injectBootstrapIntoHtml(inlined, snapshot);
}

async function main() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Voice runtime metadata + chunks
  app.get('/api/vosk-runtime/meta', async (_req, res) => {
    try {
      const meta = await ensureVoskRuntime();
      res.setHeader('Cache-Control', 'no-store');
      res.json(meta);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'خطا در دریافت موتور صوتی Vosk.',
      });
    }
  });

  app.get('/api/vosk-runtime/chunk/:index', async (req, res) => {
    try {
      await ensureVoskRuntime();
      sendFileChunk(RUNTIME_FILE, req.params.index, 'application/javascript; charset=utf-8', res);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'خطا در دریافت قطعه موتور صوتی.',
      });
    }
  });

  // Persian offline voice model status + chunks
  app.get('/api/voice-model/fa/status', (req, res) => {
    const ready = getReadyModelMeta();
    res.setHeader('Cache-Control', 'no-store');
    if (ready) {
      res.json({ status: 'ready', stage: 'ready', ...ready });
      return;
    }
    const retry = req.query.retry === '1';
    if (modelState.status === 'idle' || (modelState.status === 'error' && retry)) {
      startModelPreparation(retry);
    }
    if (modelState.status === 'error') {
      res.json({ status: 'error', stage: 'idle', error: modelState.error || 'خطا در آماده‌سازی مدل.' });
      return;
    }
    res.json({
      status: 'preparing',
      stage: modelState.stage === 'converting' ? 'converting' : 'downloading',
    });
  });

  app.get('/api/voice-model/fa/chunk/:index', (req, res) => {
    const ready = getReadyModelMeta();
    if (!ready) {
      res.status(404).json({ error: 'بسته زبان فارسی هنوز آماده دانلود نیست.' });
      return;
    }
    sendFileChunk(MODEL_TAR_GZ_FILE, req.params.index, 'application/gzip', res);
  });

  // Standalone HTML export (strictly excludes any voice/audio model or runtime assets)
  app.post('/api/export-app-html', async (req: Request, res: Response) => {
    try {
      const snapshot = sanitizeSnapshotForHtmlExport(req.body?.snapshot);
      const html = await buildStandaloneHtml(snapshot);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-EPL-Voice-Excluded', 'true');
      res.send(html);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'خطا در تولید فایل HTML برنامه.',
      });
    }
  });

  // Check which TTS clips are already cached on server disk (zero API quota usage)
  app.post('/api/tts/check-cached', (req: Request, res: Response) => {
    try {
      const requestedVoice = typeof req.body?.voice === 'string' ? req.body.voice.trim() : 'Kore';
      const voice = requestedVoice in PERSIAN_TTS_VOICE_STYLES ? requestedVoice : 'Kore';
      const items = Array.isArray(req.body?.items) ? req.body.items : [];
      const ttsCacheDir = assertInsideCache(path.resolve(CACHE_DIR, 'tts'));
      if (!fs.existsSync(ttsCacheDir)) {
        res.json({ cachedIds: [] });
        return;
      }
      const cachedIds: string[] = [];
      for (const item of items.slice(0, 1000)) {
        const clipId = typeof item?.clipId === 'string' ? item.clipId : '';
        const rawText = typeof item?.text === 'string' ? item.text.trim() : '';
        if (!clipId || !rawText) continue;
        const text = rawText.replace(/\s+/g, ' ').slice(0, 2200);
        const cacheKey = crypto.createHash('sha256').update(`${voice}|${text}`).digest('hex').slice(0, 24);
        const cacheFile = assertInsideCache(path.resolve(ttsCacheDir, `${cacheKey}.wav`));
        if (fs.existsSync(cacheFile) && fs.statSync(cacheFile).size > 512) {
          cachedIds.push(clipId);
        }
      }
      res.setHeader('Cache-Control', 'no-store');
      res.json({ cachedIds });
    } catch {
      res.json({ cachedIds: [] });
    }
  });

  // Gemini 3.8 Flash Lite TTS endpoint supporting 5 distinct Persian voices + server disk cache
  app.post('/api/tts', async (req: Request, res: Response) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!rawText) {
        res.status(400).json({ error: 'متن برای تبدیل به صدا ارسال نشده است.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({ error: 'کلید سرویس صوتی روی سرور تنظیم نشده است.' });
        return;
      }

      const requestedVoice = typeof req.body?.voice === 'string' ? req.body.voice.trim() : 'Kore';
      const voice = requestedVoice in PERSIAN_TTS_VOICE_STYLES ? requestedVoice : 'Kore';
      const style = PERSIAN_TTS_VOICE_STYLES[voice];
      const text = rawText.replace(/\s+/g, ' ').slice(0, 2200);

      // Check persistent server disk cache inside .voice-cache/tts
      const ttsCacheDir = assertInsideCache(path.resolve(CACHE_DIR, 'tts'));
      if (!fs.existsSync(ttsCacheDir)) {
        fs.mkdirSync(ttsCacheDir, { recursive: true });
      }
      const cacheKey = crypto.createHash('sha256').update(`${voice}|${text}`).digest('hex').slice(0, 24);
      const cacheFile = assertInsideCache(path.resolve(ttsCacheDir, `${cacheKey}.wav`));

      if (fs.existsSync(cacheFile) && fs.statSync(cacheFile).size > 512) {
        const cachedBuf = fs.readFileSync(cacheFile);
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Content-Length', String(cachedBuf.length));
        res.setHeader('X-TTS-Cache', 'HIT');
        res.setHeader('X-TTS-Voice', voice);
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.send(cachedBuf);
        return;
      }

      const interaction = await audioAi.interactions.create(
        {
          model: 'gemini-3.8-flash-lite-tts',
          input: [
            {
              type: 'text',
              text,
              annotations: [
                {
                  type: 'speech_metadata',
                  style,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: 'fa-IR',
                voice,
              },
            ],
          },
          store: false,
        },
        { retries: { strategy: 'none' } } as unknown as Parameters<typeof audioAi.interactions.create>[1]
      );

      const audio = interaction.output_audio;
      if (!audio?.data) {
        throw new Error('پاسخ صوتی از سرور دریافت نشد.');
      }

      const wavBuffer = Buffer.from(audio.data, 'base64');
      if (wavBuffer.length < 512) {
        throw new Error('فایل صوتی تولیدشده ناقص است.');
      }

      try {
        fs.writeFileSync(cacheFile, wavBuffer);
      } catch {
        // non-fatal cache write error
      }

      res.setHeader('Content-Type', audio.mime_type || 'audio/wav');
      res.setHeader('Content-Length', String(wavBuffer.length));
      res.setHeader('X-TTS-Cache', 'MISS');
      res.setHeader('X-TTS-Voice', voice);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در تولید فایل صوتی آنلاین.';
      if (/429|RESOURCE_EXHAUSTED|Rate limit/i.test(msg)) {
        const retryMatch = msg.match(/retry in\s+([0-9a-z ]+?)(?:\s+or\s+|\.|$)/i);
        const waitNote = retryMatch ? ` (زمان مجاز بعدی: حدود ${retryMatch[1].trim()})` : '';
        res.status(429).json({
          error: `سهمیه روزانه تبدیل متن به گفتار آنلاین تکمیل شده است${waitNote}. فایل‌های صوتی قبلاً ذخیره‌شده بدون محدودیت و به‌صورت آفلاین پخش می‌شوند.`,
        });
        return;
      }
      if (/403|PERMISSION_DENIED/i.test(msg)) {
        res.status(403).json({ error: 'دسترسی به سرویس صوتی سرور مجاز نیست (خطای ۴۰۳).' });
        return;
      }
      if (/API_KEY_INVALID|401/i.test(msg)) {
        res.status(401).json({ error: 'کلید سرویس صوتی سرور نامعتبر است (خطای ۴۰۱).' });
        return;
      }
      res.status(502).json({ error: msg });
    }
  });

  if (isProduction && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'یافت نشد.' });
        return;
      }
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EPL server listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
