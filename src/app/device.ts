import { useEffect, useState } from "react";

export function useSaved<T>(key: string, fallback: T) {
  const name = `surrender-${key}`;
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(name);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      const legacy = localStorage.getItem(name);
      return legacy !== null && validators[key]?.(legacy) ? (legacy as T) : fallback;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(name, JSON.stringify(value));
    } catch {
      // Ignore quota / storage errors
    }
  }, [name, value]);

  return [value, setValue] as const;
}

export const validators: Record<string, (value: unknown) => boolean> = {
  theme: (v) => ["midnight", "sand", "olive", "mauve"].includes(String(v)),
  mode: (v) => ["dark", "light", "system"].includes(String(v)),
  language: (v) => v === "en" || v === "fr",
  profile: (v) => typeof v === "string" && !!v.trim() && v.length <= 40,
  "light-day": (v) => typeof v === "boolean",
  written: (v) => typeof v === "string" && (v === "" || /^\d{4}-\d\d-\d\d$/.test(v)),
  "home-done": (v) => Array.isArray(v) && v.every((n) => [1, 2, 3].includes(Number(n))),
  "goal-done": (v) =>
    Array.isArray(v) && v.every((n) => Number.isInteger(n) && n >= 0 && n < 6),
  habits: (v) =>
    Array.isArray(v) &&
    v.length === 4 &&
    v.every((row) => Array.isArray(row) && row.length === 7 && row.every((n) => n === 0 || n === 1)),
  reminders: (v) => Array.isArray(v) && v.length === 4 && v.every((n) => typeof n === "boolean"),
  "day-states": (v) =>
    !!v &&
    typeof v === "object" &&
    !Array.isArray(v) &&
    Object.entries(v).every(([k, s]) => /^[0-3]$/.test(k) && ["", "done", "postponed"].includes(String(s))),
  plans: (v) =>
    Array.isArray(v) &&
    v.length <= 500 &&
    v.every(
      (p: any) =>
        p &&
        typeof p.id === "string" &&
        typeof p.title === "string" &&
        p.title.length <= 120 &&
        /^\d{4}-\d\d-\d\d$/.test(p.date) &&
        /^\d\d:\d\d$/.test(p.time)
    ),
};

export function exportBackup() {
  const data = Object.fromEntries(
    Object.keys(validators).flatMap((key) => {
      const value = localStorage.getItem(`surrender-${key}`);
      return value === null ? [] : [[key, value]];
    })
  );
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ app: "surrender", version: 1, data }, null, 2)], {
      type: "application/json",
    })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "surrender-2027.json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readBackup(file: File): Promise<[string, string][]> {
  if (file.size > 500_000) throw new Error("Invalid size");
  const backup = JSON.parse(await file.text());
  if (
    backup?.app !== "surrender" ||
    backup.version !== 1 ||
    !backup.data ||
    typeof backup.data !== "object" ||
    Array.isArray(backup.data)
  ) {
    throw new Error("Invalid backup");
  }
  const entries = Object.entries(backup.data);
  if (!entries.length) throw new Error("Empty backup");
  return entries.map(([key, raw]) => {
    if (typeof raw !== "string" || !Object.prototype.hasOwnProperty.call(validators, key)) {
      throw new Error("Invalid entry");
    }
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      value = raw;
    }
    if (!validators[key](value)) throw new Error("Invalid value");
    return [`surrender-${key}`, JSON.stringify(value)];
  });
}

type InstallPrompt = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
let installOffer: InstallPrompt | null = null;
let installed =
  typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches;

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installOffer = event as InstallPrompt;
    window.dispatchEvent(new Event("surrender-install"));
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    installOffer = null;
    window.dispatchEvent(new Event("surrender-install"));
  });
}

let registration: Promise<ServiceWorkerRegistration | undefined> | undefined;
function worker() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return Promise.resolve(undefined);
  }
  const swUrl = `${import.meta.env.BASE_URL}sw.js`;
  return (registration ??= navigator.serviceWorker.register(swUrl).catch(() => undefined));
}

if (import.meta.env.PROD) void worker();

export function useInstall() {
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((v) => v + 1);
    window.addEventListener("surrender-install", update);
    return () => window.removeEventListener("surrender-install", update);
  }, []);
  return {
    installed,
    available: !!installOffer,
    install: async () => {
      const offer = installOffer;
      if (!offer) return;
      try {
        await offer.prompt();
        installed ||= (await offer.userChoice).outcome === "accepted";
      } finally {
        installOffer = null;
        refresh((v) => v + 1);
      }
    },
  };
}

export async function notify(body: string) {
  const reg = await worker();
  if (!reg) throw new Error("Unavailable");
  await reg.showNotification("SURRENDER — 2027", {
    body,
    icon: `${import.meta.env.BASE_URL}surrender-icon.svg`,
    tag: "surrender-test",
  });
}

export function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}