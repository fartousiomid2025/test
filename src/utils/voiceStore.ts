import type { VoiceDownloadProgress, VoicePackJson, VoiceStatus } from '../types';
import { exportAllGomrokClips, importGomrokClips, type SerializedGomrokClip } from './gomrokAudio';

export const VOICE_DB_NAME = 'epl_offline_voice_v1';
export const VOICE_DB_VERSION = 1;
export const VOICE_STORE_NAME = 'assets';
export const VOICE_RUNTIME_KEY = 'vosk-runtime-js';
export const VOICE_MODEL_KEY = 'vosk-model-fa-0.42';
export const VOICE_META_KEY = 'vosk-meta-fa';
export const VOICE_MODEL_NAME = 'vosk-model-small-fa-0.42';

interface VoiceMetaRecord {
  modelName: string;
  lang: string;
  runtimeBytes: number;
  modelBytes: number;
  updatedAt: string;
}

interface VoskRecognizer {
  setWords?: (enable: boolean) => void;
  on: (event: 'result' | 'partialresult', cb: (msg: { result?: { text?: string; partial?: string } }) => void) => void;
  acceptWaveform: (buffer: AudioBuffer) => void;
  acceptWaveformFloat?: (buffer: Float32Array, sampleRate: number) => void;
  remove?: () => void;
}

interface VoskModel {
  KaldiRecognizer: new (sampleRate: number) => VoskRecognizer;
  terminate?: () => void;
}

interface VoskGlobal {
  createModel: (url: string) => Promise<VoskModel>;
}

declare global {
  interface Window {
    Vosk?: VoskGlobal;
  }
}

function openVoiceDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('مرورگر از حافظه آفلاین IndexedDB پشتیبانی نمی‌کند.'));
      return;
    }
    const req = indexedDB.open(VOICE_DB_NAME, VOICE_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(VOICE_STORE_NAME)) {
        db.createObjectStore(VOICE_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('خطا در باز کردن حافظه صوتی مرورگر.'));
  });
}

async function idbGet<T = unknown>(key: string): Promise<T | null> {
  const db = await openVoiceDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(VOICE_STORE_NAME, 'readonly');
    const req = tx.objectStore(VOICE_STORE_NAME).get(key);
    req.onsuccess = () => resolve((req.result as T) ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openVoiceDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(VOICE_STORE_NAME, 'readwrite');
    tx.objectStore(VOICE_STORE_NAME).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbClear(): Promise<void> {
  const db = await openVoiceDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(VOICE_STORE_NAME, 'readwrite');
    tx.objectStore(VOICE_STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getVoiceStatus(): Promise<VoiceStatus> {
  const supported = typeof indexedDB !== 'undefined' && typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
  if (!supported) {
    return {
      supported: false,
      runtimeCached: false,
      modelCached: false,
      ready: false,
      modelName: VOICE_MODEL_NAME,
      lang: 'fa',
      runtimeBytes: 0,
      modelBytes: 0,
      totalBytes: 0,
      updatedAt: null,
    };
  }
  try {
    const [runtime, model, meta] = await Promise.all([
      idbGet<Blob>(VOICE_RUNTIME_KEY),
      idbGet<Blob>(VOICE_MODEL_KEY),
      idbGet<VoiceMetaRecord>(VOICE_META_KEY),
    ]);
    const runtimeBytes = runtime instanceof Blob ? runtime.size : meta?.runtimeBytes || 0;
    const modelBytes = model instanceof Blob ? model.size : meta?.modelBytes || 0;
    const runtimeCached = runtime instanceof Blob && runtime.size > 10000;
    const modelCached = model instanceof Blob && model.size > 1_000_000;
    return {
      supported: true,
      runtimeCached,
      modelCached,
      ready: runtimeCached && modelCached,
      modelName: meta?.modelName || VOICE_MODEL_NAME,
      lang: meta?.lang || 'fa',
      runtimeBytes,
      modelBytes,
      totalBytes: runtimeBytes + modelBytes,
      updatedAt: meta?.updatedAt || null,
    };
  } catch {
    return {
      supported: true,
      runtimeCached: false,
      modelCached: false,
      ready: false,
      modelName: VOICE_MODEL_NAME,
      lang: 'fa',
      runtimeBytes: 0,
      modelBytes: 0,
      totalBytes: 0,
      updatedAt: null,
    };
  }
}

async function fetchChunkWithRetry(url: string, retries = 3): Promise<ArrayBuffer> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`کد وضعیت ${res.status}`);
      return await res.arrayBuffer();
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('خطا در دریافت قطعه فایل صوتی.');
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export async function downloadVoicePack(onProgress: (p: VoiceDownloadProgress) => void): Promise<VoiceStatus> {
  try {
    onProgress({ phase: 'runtime', percent: 4, message: 'در حال دریافت موتور صوتی Vosk...' });
    const rtMetaRes = await fetch('/api/vosk-runtime/meta', { cache: 'no-store' });
    if (!rtMetaRes.ok) {
      throw new Error('سرور موفق به دریافت موتور صوتی Vosk نشد.');
    }
    const rtMeta = (await rtMetaRes.json()) as { totalBytes: number; chunkCount: number };
    const rtParts: BlobPart[] = [];
    let rtLoaded = 0;
    for (let i = 0; i < rtMeta.chunkCount; i++) {
      const chunk = await fetchChunkWithRetry(`/api/vosk-runtime/chunk/${i}`);
      rtParts.push(chunk);
      rtLoaded += chunk.byteLength;
      const pct = 4 + Math.round((rtLoaded / Math.max(rtMeta.totalBytes, 1)) * 10);
      onProgress({
        phase: 'runtime',
        percent: Math.min(14, pct),
        message: 'در حال ذخیره موتور صوتی...',
        downloadedBytes: rtLoaded,
        totalBytes: rtMeta.totalBytes,
      });
    }
    const runtimeBlob = new Blob(rtParts, { type: 'application/javascript' });
    await idbSet(VOICE_RUNTIME_KEY, runtimeBlob);

    // Poll until server finishes downloading & converting Persian model archive
    let modelMeta: { totalBytes: number; chunkCount: number } | null = null;
    for (let poll = 0; poll < 180; poll++) {
      const url = poll === 0 ? '/api/voice-model/fa/status?retry=1' : '/api/voice-model/fa/status';
      const statusRes = await fetch(url, { cache: 'no-store' });
      if (!statusRes.ok) throw new Error('خطا در بررسی وضعیت مدل صوتی فارسی.');
      const statusJson = (await statusRes.json()) as {
        status: 'preparing' | 'ready' | 'error';
        stage: 'downloading' | 'converting' | 'ready' | 'idle';
        totalBytes?: number;
        chunkCount?: number;
        error?: string;
      };
      if (statusJson.status === 'error') {
        throw new Error(statusJson.error || 'خطا در آماده‌سازی مدل فارسی روی سرور.');
      }
      if (statusJson.status === 'ready' && statusJson.totalBytes && statusJson.chunkCount) {
        modelMeta = { totalBytes: statusJson.totalBytes, chunkCount: statusJson.chunkCount };
        break;
      }
      onProgress({
        phase: 'preparing',
        percent: statusJson.stage === 'converting' ? 24 : 18,
        message:
          statusJson.stage === 'converting'
            ? 'در حال تبدیل بسته زبان فارسی به فرمت آفلاین مرورگر...'
            : 'در حال دریافت بسته زبان فارسی روی سرور (ممکن است چند لحظه طول بکشد)...',
      });
      await sleep(1200);
    }

    if (!modelMeta) {
      throw new Error('زمان آماده‌سازی بسته زبان فارسی به پایان رسید.');
    }

    // Download model chunks into Blob
    const modelParts: BlobPart[] = [];
    let loaded = 0;
    for (let i = 0; i < modelMeta.chunkCount; i++) {
      const chunk = await fetchChunkWithRetry(`/api/voice-model/fa/chunk/${i}`);
      modelParts.push(chunk);
      loaded += chunk.byteLength;
      const pct = 26 + Math.round((loaded / Math.max(modelMeta.totalBytes, 1)) * 68);
      onProgress({
        phase: 'downloading',
        percent: Math.min(94, pct),
        message: `در حال انتقال مدل فارسی به حافظه مرورگر (${i + 1}/${modelMeta.chunkCount})...`,
        downloadedBytes: loaded,
        totalBytes: modelMeta.totalBytes,
      });
    }

    onProgress({ phase: 'saving', percent: 96, message: 'در حال ذخیره نهایی در حافظه آفلاین (IndexedDB)...' });
    const modelBlob = new Blob(modelParts, { type: 'application/gzip' });
    await idbSet(VOICE_MODEL_KEY, modelBlob);
    const meta: VoiceMetaRecord = {
      modelName: VOICE_MODEL_NAME,
      lang: 'fa',
      runtimeBytes: runtimeBlob.size,
      modelBytes: modelBlob.size,
      updatedAt: new Date().toISOString(),
    };
    await idbSet(VOICE_META_KEY, meta);

    // Reset any stale loaded model reference
    disposeCachedVoskModel();

    onProgress({ phase: 'ready', percent: 100, message: 'بسته صوتی فارسی با موفقیت ذخیره شد.' });
    return await getVoiceStatus();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'خطا در دانلود بسته صوتی فارسی.';
    onProgress({ phase: 'error', percent: 0, message: msg });
    throw err;
  }
}

// ---------- Chunked Voice Pack JSON Export / Import ----------

const B64_CHUNK_BYTES = 192 * 1024; // multiple of 3 so base64 chunks concatenate seamlessly without '=' padding in the middle

function uint8ToBase64(bytes: Uint8Array): string {
  const step = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

async function blobToBase64Parts(blob: Blob, onChunk?: (pct: number) => void): Promise<string[]> {
  const parts: string[] = [];
  let offset = 0;
  const total = Math.max(blob.size, 1);
  while (offset < blob.size) {
    const slice = blob.slice(offset, offset + B64_CHUNK_BYTES);
    const buf = await slice.arrayBuffer();
    parts.push(uint8ToBase64(new Uint8Array(buf)));
    offset += buf.byteLength;
    if (onChunk) onChunk(Math.min(100, Math.round((offset / total) * 100)));
  }
  return parts;
}

function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function isVoicePackJson(data: unknown): data is VoicePackJson {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const d = data as Partial<VoicePackJson>;
  return (
    d.type === 'epl-voice-pack' &&
    typeof d.runtime?.dataBase64 === 'string' &&
    typeof d.model?.dataBase64 === 'string'
  );
}

/**
 * Exports IndexedDB voice pack (runtime + Persian model) as a JSON file using chunked Blob assembly
 * to stay well below JS max string length limits even for ~55 MB models.
 */
export async function exportVoicePackJson(onProgress?: (label: string) => void): Promise<void> {
  const [runtimeBlob, modelBlob, meta] = await Promise.all([
    idbGet<Blob>(VOICE_RUNTIME_KEY),
    idbGet<Blob>(VOICE_MODEL_KEY),
    idbGet<VoiceMetaRecord>(VOICE_META_KEY),
  ]);

  if (!(runtimeBlob instanceof Blob) || !(modelBlob instanceof Blob)) {
    throw new Error('بسته صوتی فارسی هنوز دانلود نشده است.');
  }

  onProgress?.('در حال تبدیل موتور صوتی به JSON...');
  const runtimeParts = await blobToBase64Parts(runtimeBlob);

  onProgress?.('در حال تبدیل مدل فارسی به JSON (0%)...');
  const modelParts = await blobToBase64Parts(modelBlob, (pct) => {
    onProgress?.(`در حال تبدیل مدل فارسی به JSON (${pct}%)...`);
  });

  const exportedAt = new Date().toISOString();
  const modelName = meta?.modelName || VOICE_MODEL_NAME;

  const jsonBlobParts: BlobPart[] = [
    `{"type":"epl-voice-pack","version":1,"lang":"fa","modelName":${JSON.stringify(modelName)},"exportedAt":${JSON.stringify(exportedAt)},"runtime":{"mime":${JSON.stringify(runtimeBlob.type || 'application/javascript')},"sizeBytes":${runtimeBlob.size},"dataBase64":"`,
    ...runtimeParts,
    `"},"model":{"mime":${JSON.stringify(modelBlob.type || 'application/gzip')},"sizeBytes":${modelBlob.size},"dataBase64":"`,
    ...modelParts,
    `"}}`,
  ];

  const finalBlob = new Blob(jsonBlobParts, { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(finalBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `epl-voice-pack-fa-${exportedAt.slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Parses and imports a `epl-voice-pack` JSON file into IndexedDB using chunked base64 decoding.
 */
export async function importVoicePackJson(data: VoicePackJson): Promise<VoiceStatus> {
  if (!isVoicePackJson(data)) {
    throw new Error('ساختار فایل JSON بسته صوتی نامعتبر است.');
  }

  const runtimeBytesArr = base64ToUint8(data.runtime.dataBase64.replace(/\s+/g, ''));
  const runtimeBlob = new Blob([runtimeBytesArr.buffer as ArrayBuffer], {
    type: data.runtime.mime || 'application/javascript',
  });

  // Decode model in slices of 4-char aligned chunks (~1MB base64 per chunk) to avoid peak RAM spikes
  const rawModelB64 = data.model.dataBase64.replace(/\s+/g, '');
  const sliceLen = 4 * 256 * 1024; // 1,048,576 chars
  const modelParts: BlobPart[] = [];
  for (let i = 0; i < rawModelB64.length; i += sliceLen) {
    const chunk = rawModelB64.slice(i, i + sliceLen);
    const bytes = base64ToUint8(chunk);
    modelParts.push(bytes.buffer as ArrayBuffer);
  }
  const modelBlob = new Blob(modelParts, {
    type: data.model.mime || 'application/gzip',
  });

  if (runtimeBlob.size < 10000 || modelBlob.size < 1_000_000) {
    throw new Error('محتوای فایل JSON بسته صوتی ناقص یا خراب است.');
  }

  await idbSet(VOICE_RUNTIME_KEY, runtimeBlob);
  await idbSet(VOICE_MODEL_KEY, modelBlob);
  await idbSet(VOICE_META_KEY, {
    modelName: data.modelName || VOICE_MODEL_NAME,
    lang: data.lang || 'fa',
    runtimeBytes: runtimeBlob.size,
    modelBytes: modelBlob.size,
    updatedAt: new Date().toISOString(),
  } satisfies VoiceMetaRecord);

  disposeCachedVoskModel();
  return await getVoiceStatus();
}

export async function deleteVoicePack(): Promise<void> {
  stopAndReleaseMicStream();
  disposeCachedVoskModel();
  await idbClear();
}

// ---------- Unified Full Software Audio JSON Export / Import ----------

export interface FullAudioPackJson {
  type: 'epl-full-audio-pack';
  version: 2;
  exportedAt: string;
  vosk?: VoicePackJson | null;
  gomrokClips: SerializedGomrokClip[];
}

export function isFullAudioPackJson(data: unknown): data is FullAudioPackJson {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const d = data as Partial<FullAudioPackJson>;
  return d.type === 'epl-full-audio-pack' && Array.isArray(d.gomrokClips);
}

/**
 * Exports ALL sounds in the software: Vosk offline Persian voice pack (if downloaded)
 * AND all Gomrok educational audio clips cached in IndexedDB.
 */
export async function exportFullSoftwareAudioJson(
  onProgress?: (label: string) => void
): Promise<{ hasVosk: boolean; gomrokCount: number }> {
  const [runtimeBlob, modelBlob, meta] = await Promise.all([
    idbGet<Blob>(VOICE_RUNTIME_KEY),
    idbGet<Blob>(VOICE_MODEL_KEY),
    idbGet<VoiceMetaRecord>(VOICE_META_KEY),
  ]);

  onProgress?.('در حال جمع‌آوری صداهای آموزشی گمرک...');
  const gomrokClips = await exportAllGomrokClips();
  const hasVosk = runtimeBlob instanceof Blob && modelBlob instanceof Blob;

  if (!hasVosk && gomrokClips.length === 0) {
    throw new Error('هیچ فایل صوتی (نه بسته صوتی فارسی و نه صداهای آموزشی گمرک) هنوز دانلود نشده است.');
  }

  const exportedAt = new Date().toISOString();
  const parts: BlobPart[] = [
    `{"type":"epl-full-audio-pack","version":2,"exportedAt":${JSON.stringify(exportedAt)},"vosk":`,
  ];

  if (hasVosk) {
    onProgress?.('در حال تبدیل موتور صوتی Vosk به JSON...');
    const runtimeParts = await blobToBase64Parts(runtimeBlob);
    onProgress?.('در حال تبدیل مدل فارسی به JSON (0%)...');
    const modelParts = await blobToBase64Parts(modelBlob, (pct) => {
      onProgress?.(`در حال تبدیل مدل فارسی به JSON (${pct}%)...`);
    });
    const modelName = meta?.modelName || VOICE_MODEL_NAME;
    parts.push(
      `{"type":"epl-voice-pack","version":1,"lang":"fa","modelName":${JSON.stringify(modelName)},"exportedAt":${JSON.stringify(exportedAt)},"runtime":{"mime":${JSON.stringify(runtimeBlob.type || 'application/javascript')},"sizeBytes":${runtimeBlob.size},"dataBase64":"`,
      ...runtimeParts,
      `"},"model":{"mime":${JSON.stringify(modelBlob.type || 'application/gzip')},"sizeBytes":${modelBlob.size},"dataBase64":"`,
      ...modelParts,
      `"}}`
    );
  } else {
    parts.push('null');
  }

  onProgress?.('در حال نهایی‌سازی فایل JSON صدا...');
  parts.push(`,"gomrokClips":${JSON.stringify(gomrokClips)}}`);

  const finalBlob = new Blob(parts, { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(finalBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `epl-gomrok-all-audio-${exportedAt.slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);

  return { hasVosk, gomrokCount: gomrokClips.length };
}

export async function importFullSoftwareAudioJson(
  data: FullAudioPackJson
): Promise<{ status: VoiceStatus; gomrokCount: number }> {
  let status = await getVoiceStatus();
  if (data.vosk && isVoicePackJson(data.vosk)) {
    status = await importVoicePackJson(data.vosk);
  }
  const gomrokCount = await importGomrokClips(data.gomrokClips || []);
  return { status, gomrokCount };
}

// ---------- Persistent Single-Prompt Microphone + Vosk Engine ----------

let cachedStream: MediaStream | null = null;
let cachedAudioCtx: AudioContext | null = null;
let cachedSourceNode: MediaStreamAudioSourceNode | null = null;
let cachedVoskModel: VoskModel | null = null;
let cachedRuntimeLoaded = false;

export type MicPermState = 'granted' | 'prompt' | 'denied' | 'unsupported';

export async function getMicPermissionState(): Promise<MicPermState> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return 'unsupported';
  }
  // If we already hold a live stream, permission is definitely granted
  if (cachedStream && cachedStream.getAudioTracks().some((t) => t.readyState === 'live')) {
    return 'granted';
  }
  try {
    if (navigator.permissions?.query) {
      const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      if (status.state === 'granted' || status.state === 'prompt' || status.state === 'denied') {
        return status.state;
      }
    }
  } catch {
    // Permissions API might not support 'microphone' inside some iframes
  }
  return 'prompt';
}

/**
 * Requests microphone permission ONCE and keeps the MediaStream alive across stop/start cycles.
 * Only tracks are disabled/muted when paused so the browser never re-prompts on subsequent starts.
 */
export async function requestOrReuseMicStream(): Promise<MediaStream> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('مرورگر به میکروفون دسترسی ندارد.');
  }

  const isLive = cachedStream && cachedStream.getAudioTracks().some((t) => t.readyState === 'live');
  if (isLive && cachedStream) {
    cachedStream.getAudioTracks().forEach((t) => {
      t.enabled = true;
    });
    return cachedStream;
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1,
    },
  });
  cachedStream = stream;
  return stream;
}

export function muteMicStream(): void {
  if (cachedStream) {
    cachedStream.getAudioTracks().forEach((t) => {
      t.enabled = false;
    });
  }
}

export function stopAndReleaseMicStream(): void {
  if (cachedSourceNode) {
    try {
      cachedSourceNode.disconnect();
    } catch {
      // ignore
    }
    cachedSourceNode = null;
  }
  if (cachedAudioCtx) {
    try {
      void cachedAudioCtx.close();
    } catch {
      // ignore
    }
    cachedAudioCtx = null;
  }
  if (cachedStream) {
    cachedStream.getTracks().forEach((t) => {
      try {
        t.stop();
      } catch {
        // ignore
      }
    });
    cachedStream = null;
  }
}

function disposeCachedVoskModel(): void {
  if (cachedVoskModel) {
    try {
      cachedVoskModel.terminate?.();
    } catch {
      // ignore
    }
    cachedVoskModel = null;
  }
}

async function ensureVoskScriptLoaded(): Promise<VoskGlobal> {
  if (window.Vosk && cachedRuntimeLoaded) return window.Vosk;
  const rtBlob = await idbGet<Blob>(VOICE_RUNTIME_KEY);
  if (!(rtBlob instanceof Blob)) {
    throw new Error('موتور صوتی در حافظه مرورگر یافت نشد. ابتدا بسته صوتی را دانلود کنید.');
  }
  const url = URL.createObjectURL(rtBlob);
  try {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('بارگذاری موتور صوتی Vosk ناموفق بود.'));
      document.head.appendChild(script);
    });
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  if (!window.Vosk) {
    throw new Error('رابط Vosk پس از بارگذاری در دسترس نیست.');
  }
  cachedRuntimeLoaded = true;
  return window.Vosk;
}

async function ensureVoskModelLoaded(): Promise<VoskModel> {
  if (cachedVoskModel) return cachedVoskModel;
  const vosk = await ensureVoskScriptLoaded();
  const modelBlob = await idbGet<Blob>(VOICE_MODEL_KEY);
  if (!(modelBlob instanceof Blob)) {
    throw new Error('مدل زبان فارسی در حافظه مرورگر یافت نشد.');
  }
  const modelUrl = URL.createObjectURL(modelBlob);
  try {
    cachedVoskModel = await vosk.createModel(modelUrl);
  } catch (err) {
    throw new Error(
      err instanceof Error && err.message
        ? `بارگذاری مدل آفلاین فارسی ناموفق بود: ${err.message}`
        : 'بارگذاری مدل آفلاین فارسی در مرورگر ناموفق بود. لطفاً صفحه را تازه‌سازی کنید یا بسته صوتی را مجدداً دانلود کنید.'
    );
  } finally {
    setTimeout(() => URL.revokeObjectURL(modelUrl), 10000);
  }
  return cachedVoskModel;
}

export interface OfflineVoiceSession {
  stop: () => void;
}

export async function startOfflineVoiceSession(callbacks: {
  onStatus?: (msg: string) => void;
  onPartial?: (text: string) => void;
  onResult?: (text: string) => void;
  onError?: (err: string) => void;
}): Promise<OfflineVoiceSession> {
  callbacks.onStatus?.('در حال بررسی دسترسی میکروفون...');
  const stream = await requestOrReuseMicStream();

  callbacks.onStatus?.('در حال آماده‌سازی موتور آفلاین فارسی...');
  const model = await ensureVoskModelLoaded();

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!cachedAudioCtx || cachedAudioCtx.state === 'closed') {
    cachedAudioCtx = new AudioCtx();
    cachedSourceNode = cachedAudioCtx.createMediaStreamSource(stream);
  } else if (cachedAudioCtx.state === 'suspended') {
    await cachedAudioCtx.resume();
  }
  if (!cachedSourceNode) {
    cachedSourceNode = cachedAudioCtx.createMediaStreamSource(stream);
  }

  const recognizer = new model.KaldiRecognizer(cachedAudioCtx.sampleRate);
  recognizer.setWords?.(false);

  recognizer.on('result', (msg) => {
    const text = (msg?.result?.text || '').trim();
    if (text) callbacks.onResult?.(text);
  });
  recognizer.on('partialresult', (msg) => {
    const partial = (msg?.result?.partial || '').trim();
    callbacks.onPartial?.(partial);
  });

  // Use ScriptProcessorNode for widest compatibility with vosk-browser 0.0.8 inside iframes
  const processor = cachedAudioCtx.createScriptProcessor(4096, 1, 1);
  let active = true;

  processor.onaudioprocess = (event) => {
    if (!active) return;
    try {
      if (typeof recognizer.acceptWaveformFloat === 'function') {
        const input = event.inputBuffer.getChannelData(0);
        recognizer.acceptWaveformFloat(input, cachedAudioCtx!.sampleRate);
      } else {
        recognizer.acceptWaveform(event.inputBuffer);
      }
    } catch (err) {
      callbacks.onError?.(err instanceof Error ? err.message : 'خطا در پردازش صوت.');
    }
  };

  cachedSourceNode.connect(processor);
  processor.connect(cachedAudioCtx.destination);
  callbacks.onStatus?.('در حال گوش دادن...');

  return {
    stop: () => {
      active = false;
      try {
        processor.disconnect();
      } catch {
        // ignore
      }
      try {
        recognizer.remove?.();
      } catch {
        // ignore
      }
      // Mute tracks instead of stopping them so the browser NEVER re-prompts for mic permission
      muteMicStream();
    },
  };
}
