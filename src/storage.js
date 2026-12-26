const STORAGE_KEY = 'surrender_2027_state_v1';
const LOCK_KEY = 'surrender_2027_lock_v1';

const memoryFallback = new Map();

function readRaw(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryFallback.get(key) ?? null;
  }
}

function writeRaw(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memoryFallback.set(key, value);
  }
}

function removeRaw(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    memoryFallback.delete(key);
  }
}

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultState() {
  const today = getTodayKey();
  return {
    version: 1,
    profile: { name: 'fzbrr' },
    preferences: {
      theme: 'midnight',
      colorMode: 'dark', // 'dark' | 'light' | 'system'
      language: 'en', // 'en' default, 'fr' optional
      lightDay: false,
      autoLockOnHide: true,
    },
    home: {
      intention: '',
      priority: '',
      tawakkulNote: '',
      updatedFor: today,
    },
    planner: {
      view: 'month', // 'month' | 'week' | 'day'
      selectedDate: today,
      items: [], // { id, date, title, time, done }
      importedReadOnly: [], // { id, date, title, time, source: 'ics' }
    },
    goals: {
      annual: [
        { id: 'g1', title: 'Consistent study & craft', progress: 35, pausedDays: 0 },
      ],
      habits: [
        { id: 'h1', title: 'Morning intention', daysThisWeek: 3, lastMomentum: '2d' },
      ],
    },
    surrender: {
      activePillar: 'control', // 'control' | 'influence' | 'release'
      concerns: {
        control: [],
        influence: [],
        release: [],
      },
      closedAt: null,
    },
    reflect: {
      cadence: 'daily',
      promptOffset: 0,
      writtenByDate: {}, // { 'YYYY-MM-DD': true } — no text stored
    },
  };
}

export function loadState() {
  const raw = readRaw(STORAGE_KEY);
  const base = createDefaultState();
  if (!raw) return base;

  try {
    const parsed = JSON.parse(raw);
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...(parsed.profile || {}) },
      preferences: { ...base.preferences, ...(parsed.preferences || {}) },
      home: { ...base.home, ...(parsed.home || {}) },
      planner: { ...base.planner, ...(parsed.planner || {}) },
      goals: {
        annual: Array.isArray(parsed.goals?.annual) ? parsed.goals.annual : base.goals.annual,
        habits: Array.isArray(parsed.goals?.habits) ? parsed.goals.habits : base.goals.habits,
      },
      surrender: {
        ...base.surrender,
        ...(parsed.surrender || {}),
        concerns: {
          ...base.surrender.concerns,
          ...(parsed.surrender?.concerns || {}),
        },
      },
      reflect: {
        ...base.reflect,
        ...(parsed.reflect || {}),
        writtenByDate: parsed.reflect?.writtenByDate || {},
      },
    };
  } catch {
    return base;
  }
}

export function saveState(state) {
  writeRaw(STORAGE_KEY, JSON.stringify(state));
}

export function exportStateJson(state) {
  // Explicitly omit lock credentials from exported backups
  const safeCopy = JSON.parse(JSON.stringify(state));
  return JSON.stringify(
    {
      app: 'SURRENDER — 2027',
      exportedAt: new Date().toISOString(),
      data: safeCopy,
    },
    null,
    2
  );
}

export function importStateJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  const payload = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
  const base = createDefaultState();

  const merged = {
    ...base,
    ...payload,
    profile: { ...base.profile, ...(payload.profile || {}) },
    preferences: { ...base.preferences, ...(payload.preferences || {}) },
    home: { ...base.home, ...(payload.home || {}) },
    planner: { ...base.planner, ...(payload.planner || {}) },
    surrender: {
      ...base.surrender,
      ...(payload.surrender || {}),
      concerns: {
        ...base.surrender.concerns,
        ...(payload.surrender?.concerns || {}),
      },
    },
    reflect: {
      ...base.reflect,
      ...(payload.reflect || {}),
      writtenByDate: payload.reflect?.writtenByDate || {},
    },
  };

  saveState(merged);
  return merged;
}

// --- App Lock (PBKDF2 + random salt via Web Crypto) ---

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function deriveHash(secret, saltHex, iterations = 120000) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(saltHex),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

export function getLockMeta() {
  const raw = readRaw(LOCK_KEY);
  if (!raw) return { enabled: false, type: 'pin' };
  try {
    const data = JSON.parse(raw);
    return { enabled: Boolean(data?.hash), type: data?.type || 'pin' };
  } catch {
    return { enabled: false, type: 'pin' };
  }
}

export async function setAppLock(secret, type = 'pin') {
  const trimmed = String(secret || '').trim();
  if (!trimmed) throw new Error('EMPTY_SECRET');
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const saltHex = bytesToHex(saltBytes);
  const iterations = 120000;
  const hash = await deriveHash(trimmed, saltHex, iterations);

  writeRaw(LOCK_KEY, JSON.stringify({ type, saltHex, iterations, hash }));
  return { enabled: true, type };
}

export async function verifyAppLock(secret) {
  const raw = readRaw(LOCK_KEY);
  if (!raw) return true;
  try {
    const data = JSON.parse(raw);
    if (!data?.hash || !data?.saltHex) return true;
    const candidate = await deriveHash(
      String(secret || '').trim(),
      data.saltHex,
      data.iterations || 120000
    );
    return candidate === data.hash;
  } catch {
    return false;
  }
}

export function resetAppLock() {
  removeRaw(LOCK_KEY);
}

// --- Read-only .ics calendar parser (one-way import) ---

export function parseReadOnlyIcs(icsText) {
  const events = [];
  const blocks = String(icsText || '').split('BEGIN:VEVENT').slice(1);

  for (const block of blocks) {
    const summaryMatch = block.match(/SUMMARY[^:]*:([^\r\n]+)/i);
    const startMatch = block.match(/DTSTART[^:]*:([^\r\n]+)/i);
    if (!summaryMatch || !startMatch) continue;

    const rawStart = startMatch[1].trim();
    const datePart = rawStart.slice(0, 8);
    if (!/^\d{8}$/.test(datePart)) continue;

    const date = `${datePart.slice(0, 4)}-${datePart.slice(4, 6)}-${datePart.slice(6, 8)}`;
    const timePart = rawStart.includes('T') ? rawStart.split('T')[1] : '';
    const time =
      timePart.length >= 4 ? `${timePart.slice(0, 2)}:${timePart.slice(2, 4)}` : '';

    events.push({
      id: `ics_${date}_${events.length}`,
      date,
      title: summaryMatch[1].trim(),
      time,
      source: 'ics',
    });
  }

  return events;
}