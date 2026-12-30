import { useEffect, useState } from 'react';
import coursesJson from '../data/gomrok/courses.json';
import declarationBoxesJson from '../data/gomrok/declarationBoxes.json';
import scenariosJson from '../data/gomrok/declarationExamScenarios.json';
import glossaryJson from '../data/gomrok/glossary.json';
import quizzesJson from '../data/gomrok/quizzes.json';
import type { Course, DeclarationBoxGuide, GlossaryTerm, PracticalExamScenario, QuizSet } from './gomrokTypes';

export type PersianVoiceId = 'Kore' | 'Charon' | 'Zephyr' | 'Puck' | 'Fenrir';

export interface PersianVoiceOption {
  id: PersianVoiceId;
  label: string;
  desc: string;
}

export const PERSIAN_VOICES: PersianVoiceOption[] = [
  { id: 'Kore', label: 'گوینده خانم (شفاف)', desc: 'واضح و استاندارد برای آموزش رسمی' },
  { id: 'Charon', label: 'گوینده آقا (رسمی)', desc: 'لحن خبری و مستند گمرکی' },
  { id: 'Zephyr', label: 'گوینده آرام (آموزشی)', desc: 'ملایم و مناسب مطالعه طولانی' },
  { id: 'Puck', label: 'گوینده پرانرژی', desc: 'پویا و مناسب مرور سریع' },
  { id: 'Fenrir', label: 'گوینده بم (مستند)', desc: 'عمیق و رسمی برای مباحث حقوقی' },
];

export const DEFAULT_VOICE_ID: PersianVoiceId = 'Kore';
const VOICE_STORAGE_KEY = 'gomrok_selected_voice_v1';

const voiceListeners = new Set<(v: PersianVoiceId) => void>();

function loadInitialVoice(): PersianVoiceId {
  try {
    const raw = localStorage.getItem(VOICE_STORAGE_KEY);
    if (PERSIAN_VOICES.some((v) => v.id === raw)) return raw as PersianVoiceId;
  } catch {
    // ignore
  }
  return DEFAULT_VOICE_ID;
}

let currentGlobalVoice: PersianVoiceId = typeof window !== 'undefined' ? loadInitialVoice() : DEFAULT_VOICE_ID;

export function getGlobalVoice(): PersianVoiceId {
  return currentGlobalVoice;
}

export function setGlobalVoice(voice: PersianVoiceId): void {
  if (!PERSIAN_VOICES.some((v) => v.id === voice)) return;
  currentGlobalVoice = voice;
  try {
    localStorage.setItem(VOICE_STORAGE_KEY, voice);
  } catch {
    // ignore
  }
  voiceListeners.forEach((fn) => fn(voice));
}

export function subscribeGlobalVoice(fn: (v: PersianVoiceId) => void): () => void {
  voiceListeners.add(fn);
  return () => {
    voiceListeners.delete(fn);
  };
}

export function useGlobalVoice(): [PersianVoiceId, (v: PersianVoiceId) => void] {
  const [voice, setVoice] = useState<PersianVoiceId>(currentGlobalVoice);
  useEffect(() => {
    setVoice(currentGlobalVoice);
    return subscribeGlobalVoice(setVoice);
  }, []);
  return [voice, setGlobalVoice];
}

export interface GomrokAudioClipSpec {
  clipId: string;
  label: string;
  group: string;
  text: string;
}

export interface SerializedGomrokClip {
  clipId: string;
  voice?: PersianVoiceId;
  label: string;
  group: string;
  text: string;
  mime: string;
  sizeBytes: number;
  dataBase64: string;
  updatedAt: string;
}

const DB_NAME = 'gomrok_offline_audio_v1';
const DB_VERSION = 1;
const STORE_NAME = 'clips';
const MAX_CHUNK = 1800;

function makeStorageKey(voice: PersianVoiceId, clipId: string): string {
  return `${voice}::${clipId}`;
}

function splitText(raw: string): string[] {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= MAX_CHUNK) return [clean];
  const sentences = clean.split(/(?<=[.؟!؛:])\s+/);
  const chunks: string[] = [];
  let current = '';
  for (const s of sentences) {
    if (!current) current = s;
    else if (current.length + 1 + s.length <= MAX_CHUNK) current = `${current} ${s}`;
    else {
      chunks.push(current);
      current = s;
    }
  }
  if (current) chunks.push(current);
  return chunks.flatMap((c) => {
    if (c.length <= MAX_CHUNK) return [c];
    const parts: string[] = [];
    for (let i = 0; i < c.length; i += MAX_CHUNK) parts.push(c.slice(i, i + MAX_CHUNK));
    return parts;
  });
}

export function buildAllGomrokAudioClips(): GomrokAudioClipSpec[] {
  const courses = coursesJson as Course[];
  const glossary = glossaryJson as GlossaryTerm[];
  const boxes = declarationBoxesJson as DeclarationBoxGuide[];
  const scenarios = scenariosJson as PracticalExamScenario[];
  const quizzesData = quizzesJson as { quizSets: QuizSet[]; finalQuiz: QuizSet };
  const specs: GomrokAudioClipSpec[] = [];

  const pushText = (baseId: string, label: string, group: string, rawText: string) => {
    const chunks = splitText(rawText);
    chunks.forEach((chunk, idx) => {
      specs.push({
        clipId: chunks.length > 1 ? `${baseId}__c${idx + 1}` : baseId,
        label: chunks.length > 1 ? `${label} (بخش ${idx + 1}/${chunks.length})` : label,
        group,
        text: chunk,
      });
    });
  };

  for (const course of courses) {
    pushText(
      `course-${course.id}`,
      `معرفی دوره ${course.shortTitle}`,
      course.shortTitle,
      `${course.title}. ${course.description}`
    );
    if (course.ntswTabs) {
      for (const tab of course.ntswTabs) {
        pushText(
          `ntsw-tab-${tab.id}`,
          `تب ${tab.tabName}`,
          course.shortTitle,
          `${tab.tabName}. ${tab.purpose}. زیرمنوها: ${tab.subMenus.join('، ')}. ورودی‌ها: ${tab.inputs}. خروجی: ${tab.outputs}. نکته: ${tab.note}`
        );
      }
    }
    for (const lesson of course.lessons) {
      const text = `${lesson.title}. ${lesson.summary}. ${lesson.points.join('. ')}. ${lesson.tip ? `نکته اجرایی: ${lesson.tip}` : ''}`;
      pushText(lesson.id, lesson.title, course.shortTitle, text);
    }
    pushText(`chk-${course.id}`, course.checklistTitle, course.shortTitle, `${course.checklistTitle}. ${course.checklist.join('. ')}`);
    pushText(`err-${course.id}`, `خطاهای رایج ${course.shortTitle}`, course.shortTitle, `خطاهای رایج ${course.shortTitle}. ${course.commonErrors.join('. ')}`);
  }

  for (const term of glossary) {
    pushText(`term-${term.id}`, term.termFa, 'اصطلاحات گمرکی', `${term.termFa}. ${term.definition}. مثال: ${term.example}`);
  }

  for (const box of boxes) {
    pushText(
      `decl-box-${box.boxNumber}`,
      `خانه شماره ${box.boxNumber}: ${box.titleFa}`,
      'راهنمای اظهارنامه',
      `خانه شماره ${box.boxNumber}، ${box.titleFa}. ${box.description}. مثال: ${box.example}. قانون کنترل: ${box.validationRule}. اشتباه رایج: ${box.mistake}`
    );
  }

  for (const scn of scenarios) {
    pushText(`scn-${scn.id}`, scn.title, 'سناریوهای آزمون عملی', `${scn.title}. ${scn.brief}`);
  }

  for (const qSet of quizzesData.quizSets) {
    for (const q of qSet.questions) {
      pushText(
        `quizq-${q.id}`,
        q.question.slice(0, 60),
        `سوالات ${qSet.title}`,
        `${q.question} گزینه‌ها: ${q.options.map((o, i) => `گزینه ${i + 1}: ${o}`).join('. ')}`
      );
    }
  }

  return specs;
}

interface StoredClipRecord {
  clipId: string; // storage key: `${voice}::${rawClipId}` (or legacy rawClipId)
  rawClipId?: string;
  voice?: PersianVoiceId;
  label: string;
  group: string;
  text: string;
  mime: string;
  blob: Blob;
  updatedAt: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('مرورگر از حافظه آفلاین IndexedDB پشتیبانی نمی‌کند.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'clipId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('خطا در باز کردن حافظه صوتی آموزش‌ها.'));
  });
}

export async function saveGomrokAudioClip(
  spec: GomrokAudioClipSpec,
  blob: Blob,
  voice: PersianVoiceId = getGlobalVoice()
): Promise<void> {
  const db = await openDb();
  const storageKey = makeStorageKey(voice, spec.clipId);
  const record: StoredClipRecord = {
    clipId: storageKey,
    rawClipId: spec.clipId,
    voice,
    label: spec.label,
    group: spec.group,
    text: spec.text,
    mime: blob.type || 'audio/wav',
    blob,
    updatedAt: new Date().toISOString(),
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getGomrokAudioClip(
  clipId: string,
  voice: PersianVoiceId = getGlobalVoice()
): Promise<StoredClipRecord | null> {
  try {
    const db = await openDb();
    const keyed = await new Promise<StoredClipRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(makeStorageKey(voice, clipId));
      req.onsuccess = () => resolve((req.result as StoredClipRecord) ?? null);
      req.onerror = () => reject(req.error);
    });
    if (keyed?.blob instanceof Blob) return keyed;
    if (voice !== DEFAULT_VOICE_ID) return null;
    // Legacy key fallback (no voice prefix, mapped to default voice)
    return await new Promise<StoredClipRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(clipId);
      req.onsuccess = () => resolve((req.result as StoredClipRecord) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function getGomrokAudioStats(voiceFilter?: PersianVoiceId): Promise<{
  count: number;
  totalBytes: number;
  clipIds: string[];
  perVoice: Record<PersianVoiceId, { count: number; bytes: number }>;
}> {
  const perVoice: Record<PersianVoiceId, { count: number; bytes: number }> = {
    Kore: { count: 0, bytes: 0 },
    Charon: { count: 0, bytes: 0 },
    Zephyr: { count: 0, bytes: 0 },
    Puck: { count: 0, bytes: 0 },
    Fenrir: { count: 0, bytes: 0 },
  };
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const rows = (req.result as StoredClipRecord[]) || [];
        let count = 0;
        let totalBytes = 0;
        const clipIds: string[] = [];
        for (const r of rows) {
          const size = r.blob instanceof Blob ? r.blob.size : 0;
          const v: PersianVoiceId =
            r.voice && PERSIAN_VOICES.some((p) => p.id === r.voice)
              ? r.voice
              : r.clipId.includes('::')
                ? (r.clipId.split('::')[0] as PersianVoiceId)
                : DEFAULT_VOICE_ID;
          const rawId = r.rawClipId || (r.clipId.includes('::') ? r.clipId.split('::').slice(1).join('::') : r.clipId);
          if (perVoice[v]) {
            perVoice[v].count += 1;
            perVoice[v].bytes += size;
          }
          if (!voiceFilter || v === voiceFilter) {
            count += 1;
            totalBytes += size;
            clipIds.push(rawId);
          }
        }
        resolve({ count, totalBytes, clipIds, perVoice });
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return { count: 0, totalBytes: 0, clipIds: [], perVoice };
  }
}

export async function clearGomrokAudioClips(voiceFilter?: PersianVoiceId): Promise<void> {
  const db = await openDb();
  if (!voiceFilter) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  const rows = await new Promise<StoredClipRecord[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as StoredClipRecord[]) || []);
    req.onerror = () => reject(req.error);
  });
  const toDelete = rows
    .filter((r) => (r.voice || (r.clipId.includes('::') ? r.clipId.split('::')[0] : DEFAULT_VOICE_ID)) === voiceFilter)
    .map((r) => r.clipId);
  if (toDelete.length === 0) return;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const k of toDelete) store.delete(k);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function uint8ToBase64(bytes: Uint8Array): string {
  const step = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export async function exportAllGomrokClips(): Promise<SerializedGomrokClip[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<StoredClipRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredClipRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    const out: SerializedGomrokClip[] = [];
    for (const r of rows) {
      if (!(r.blob instanceof Blob)) continue;
      const buf = new Uint8Array(await r.blob.arrayBuffer());
      const voice: PersianVoiceId =
        r.voice && PERSIAN_VOICES.some((p) => p.id === r.voice)
          ? r.voice
          : r.clipId.includes('::')
            ? (r.clipId.split('::')[0] as PersianVoiceId)
            : DEFAULT_VOICE_ID;
      const rawId = r.rawClipId || (r.clipId.includes('::') ? r.clipId.split('::').slice(1).join('::') : r.clipId);
      out.push({
        clipId: rawId,
        voice,
        label: r.label,
        group: r.group,
        text: r.text,
        mime: r.mime || r.blob.type || 'audio/wav',
        sizeBytes: r.blob.size,
        dataBase64: uint8ToBase64(buf),
        updatedAt: r.updatedAt,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export async function importGomrokClips(clips: SerializedGomrokClip[]): Promise<number> {
  if (!Array.isArray(clips) || clips.length === 0) return 0;
  let imported = 0;
  for (const c of clips) {
    if (!c || typeof c.clipId !== 'string' || typeof c.dataBase64 !== 'string') continue;
    try {
      const voice: PersianVoiceId =
        c.voice && PERSIAN_VOICES.some((p) => p.id === c.voice) ? c.voice : DEFAULT_VOICE_ID;
      const rawId = c.clipId.includes('::') ? c.clipId.split('::').slice(1).join('::') : c.clipId;
      const bytes = base64ToUint8(c.dataBase64.replace(/\s+/g, ''));
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: c.mime || 'audio/wav' });
      await saveGomrokAudioClip(
        {
          clipId: rawId,
          label: c.label || rawId,
          group: c.group || 'گمرک',
          text: c.text || '',
        },
        blob,
        voice
      );
      imported++;
    } catch {
      // skip invalid clip
    }
  }
  return imported;
}

export async function checkServerCachedClipIds(
  specs: GomrokAudioClipSpec[],
  voice: PersianVoiceId = getGlobalVoice()
): Promise<string[]> {
  try {
    const res = await fetch('/api/tts/check-cached', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        voice,
        items: specs.map((s) => ({ clipId: s.clipId, text: s.text })),
      }),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { cachedIds?: string[] };
    return Array.isArray(json.cachedIds) ? json.cachedIds : [];
  } catch {
    return [];
  }
}

export async function fetchAndCacheTtsClip(
  spec: GomrokAudioClipSpec,
  voice: PersianVoiceId = getGlobalVoice()
): Promise<Blob> {
  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: spec.text, lang: 'fa', voice }),
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    const err = new Error(errJson?.error || `خطا در دریافت فایل صوتی (کد ${res.status})`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  const blob = await res.blob();
  if (blob.size < 512) {
    throw new Error('فایل صوتی دریافت‌شده خالی است.');
  }
  await saveGomrokAudioClip(spec, blob, voice);
  return blob;
}

let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;

export function stopAnyGomrokAudio(): void {
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (activeAudioUrl) {
    try {
      URL.revokeObjectURL(activeAudioUrl);
    } catch {
      // ignore
    }
    activeAudioUrl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export async function playGomrokClip(
  spec: GomrokAudioClipSpec,
  onStateChange?: (state: 'loading' | 'playing' | 'stopped' | 'error', msg?: string) => void,
  voice: PersianVoiceId = getGlobalVoice()
): Promise<'cached' | 'downloaded' | 'speech'> {
  stopAnyGomrokAudio();
  onStateChange?.('loading');

  // 1) Try cached offline WAV in IndexedDB for this exact voice
  const cached = await getGomrokAudioClip(spec.clipId, voice);
  if (cached?.blob instanceof Blob && cached.blob.size > 512) {
    const url = URL.createObjectURL(cached.blob);
    activeAudioUrl = url;
    const audio = new Audio(url);
    activeAudioEl = audio;
    audio.onended = () => {
      stopAnyGomrokAudio();
      onStateChange?.('stopped');
    };
    audio.onerror = () => {
      stopAnyGomrokAudio();
      onStateChange?.('error', 'خطا در پخش فایل صوتی ذخیره‌شده.');
    };
    await audio.play();
    onStateChange?.('playing', 'پخش آفلاین');
    return 'cached';
  }

  // 2) If online, fetch real Gemini TTS WAV for selected voice and cache it in IndexedDB
  let serverErrMsg = '';
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const blob = await fetchAndCacheTtsClip(spec, voice);
      const url = URL.createObjectURL(blob);
      activeAudioUrl = url;
      const audio = new Audio(url);
      activeAudioEl = audio;
      audio.onended = () => {
        stopAnyGomrokAudio();
        onStateChange?.('stopped');
      };
      audio.onerror = () => {
        stopAnyGomrokAudio();
        onStateChange?.('error', 'خطا در پخش فایل صوتی.');
      };
      await audio.play();
      onStateChange?.('playing', 'دانلود و ذخیره شد');
      return 'downloaded';
    } catch (err) {
      serverErrMsg = err instanceof Error ? err.message : 'خطا در ارتباط با سرور صوتی.';
    }
  }

  // 3) Fallback to browser Web Speech Synthesis (only if Persian voice exists or offline)
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const voices = window.speechSynthesis.getVoices();
    const faVoice = voices.find((v) => v.lang.toLowerCase().startsWith('fa'));
    if (faVoice || !navigator.onLine) {
      return await new Promise((resolve, reject) => {
        try {
          const utt = new SpeechSynthesisUtterance(spec.text);
          utt.lang = 'fa-IR';
          utt.rate = 0.95;
          if (faVoice) utt.voice = faVoice;
          utt.onend = () => onStateChange?.('stopped');
          utt.onerror = () => {
            onStateChange?.('error', serverErrMsg || 'مرورگر از خواندن صوتی فارسی پشتیبانی نمی‌کند.');
            reject(new Error('TTS fallback failed'));
          };
          window.speechSynthesis.speak(utt);
          onStateChange?.('playing', 'خوانش مرورگر');
          resolve('speech');
        } catch (err) {
          onStateChange?.('error', serverErrMsg || 'پخش صوتی در این دستگاه پشتیبانی نمی‌شود.');
          reject(err);
        }
      });
    }
  }

  onStateChange?.('error', serverErrMsg || 'این فایل صوتی هنوز دانلود نشده و دسترسی به اینترنت هم وجود ندارد.');
  throw new Error(serverErrMsg || 'صدا در دسترس نیست.');
}
