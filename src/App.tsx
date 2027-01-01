import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Home,
  Calendar,
  Target,
  Sparkles,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Check,
  Plus,
  Flag,
  RefreshCw,
  Play,
  Pause,
  RotateCcw,
  Sun,
  Moon,
  Globe,
  ShieldCheck,
  Palette,
  Download,
  Upload,
} from "lucide-react";

type TabId = "home" | "planner" | "goals" | "surrender" | "reflect";
type SubScreen =
  | "none"
  | "habits"
  | "settings"
  | "theme"
  | "calendar-access"
  | "calendar-settings";
type PlannerView = "month" | "week" | "day";
type ThemeName = "sand" | "midnight" | "olive" | "mauve";
type ColorMode = "light" | "dark";
type Lang = "en" | "fr";

interface ReviewItem {
  id: string;
  titleEn: string;
  titleFr: string;
  subtitleEn: string;
  subtitleFr: string;
  minutes: number;
}

interface SeasonEntry {
  id: string;
  label: string;
  focus: string;
  progress: number;
  archivedAt?: string;
}

interface ImportedEvent {
  id: string;
  title: string;
  start: string;
}

const THEME_OPTIONS: {
  id: ThemeName;
  label: string;
  desc: string;
  swatches: [string, string, string];
}[] = [
  {
    id: "midnight",
    label: "Midnight",
    desc: "Deep navy, champagne & ivory",
    swatches: ["#141e30", "#c7a66b", "#f3efe6"],
  },
  {
    id: "sand",
    label: "Sand",
    desc: "Warm beige, cream & brown",
    swatches: ["#5c4636", "#b88a5d", "#f4eee4"],
  },
  {
    id: "olive",
    label: "Olive",
    desc: "Forest green, sage & ivory",
    swatches: ["#263b30", "#8da186", "#f2efe7"],
  },
  {
    id: "mauve",
    label: "Mauve",
    desc: "Muted plum, dusty rose & cream",
    swatches: ["#4a3242", "#c49aa6", "#f5eff2"],
  },
];

const REVIEWS: ReviewItem[] = [
  {
    id: "daily",
    titleEn: "Daily evening release",
    titleFr: "Bilan du soir",
    subtitleEn: "Set down unfinished tasks before sleep.",
    subtitleFr: "Dépose les tâches inachevées avant de dormir.",
    minutes: 5,
  },
  {
    id: "weekly",
    titleEn: "Weekly review",
    titleFr: "Revue hebdomadaire",
    subtitleEn: "Reset priorities and clear carryover.",
    subtitleFr: "Recadre les priorités et allège le reste.",
    minutes: 15,
  },
  {
    id: "monthly",
    titleEn: "Monthly reflection",
    titleFr: "Réflexion mensuelle",
    subtitleEn: "Notice patterns without self-judgment.",
    subtitleFr: "Observe tes schémas sans jugement.",
    minutes: 25,
  },
];

const STORAGE_KEY = "surrender.2027.state.v1";

interface PersistedState {
  theme: ThemeName;
  mode: ColorMode;
  lang: Lang;
  surrenderClosed: boolean;
  surrenderNotes: string[];
  calendarGranted: boolean;
  calendarEnabled: boolean;
  showImportedEvents: boolean;
  calendarsToDisplay: { personal: boolean; university: boolean; work: boolean };
  exportOptions: {
    tasks: boolean;
    deadlines: boolean;
    study: boolean;
    reminders: boolean;
  };
  lastSyncedLabel: string;
  importedEvents: ImportedEvent[];
  habits: { id: string; label: string; done: boolean }[];
  goals: { id: string; title: string; progress: number }[];
  currentSeason: SeasonEntry;
  archivedSeasons: SeasonEntry[];
}

const DEFAULT_STATE: PersistedState = {
  theme: "midnight",
  mode: "dark",
  lang: "en",
  surrenderClosed: false,
  surrenderNotes: [
    "Unfinished exam revision blocks",
    "External timelines I cannot control",
  ],
  calendarGranted: false,
  calendarEnabled: true,
  showImportedEvents: true,
  calendarsToDisplay: { personal: true, university: false, work: false },
  exportOptions: { tasks: true, deadlines: true, study: true, reminders: true },
  lastSyncedLabel: "Just now",
  importedEvents: [],
  habits: [
    { id: "h1", label: "Jump rope / morning movement", done: true },
    { id: "h2", label: "No phone before 07:00", done: true },
    { id: "h3", label: "Evening surrender note", done: false },
  ],
  goals: [
    { id: "g1", title: "Ship SURRENDER — 2027 PWA", progress: 75 },
    { id: "g2", title: "Consistent study rhythm", progress: 60 },
  ],
  currentSeason: {
    id: "winter-2027",
    label: "Winter 2027",
    focus: "Calm foundations & shipping",
    progress: 35,
  },
  archivedSeasons: [],
};

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      calendarsToDisplay: {
        ...DEFAULT_STATE.calendarsToDisplay,
        ...(parsed.calendarsToDisplay ?? {}),
      },
      exportOptions: {
        ...DEFAULT_STATE.exportOptions,
        ...(parsed.exportOptions ?? {}),
      },
      currentSeason: {
        ...DEFAULT_STATE.currentSeason,
        ...(parsed.currentSeason ?? {}),
      },
      archivedSeasons: Array.isArray(parsed.archivedSeasons)
        ? parsed.archivedSeasons
        : DEFAULT_STATE.archivedSeasons,
      importedEvents: Array.isArray(parsed.importedEvents)
        ? parsed.importedEvents
        : DEFAULT_STATE.importedEvents,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export default function App() {
  const [state, setState] = useState<PersistedState>(loadState);
  const [tab, setTab] = useState<TabId>("home");
  const [subScreen, setSubScreen] = useState<SubScreen>("none");
  const [plannerView, setPlannerView] = useState<PlannerView>("week");
  const [newSurrenderItem, setNewSurrenderItem] = useState("");
  const [newGoalTitle, setNewGoalTitle] = useState("");
  const [editingSeason, setEditingSeason] = useState(false);
  const [creatingSeason, setCreatingSeason] = useState(false);
  const [draftSeason, setDraftSeason] = useState({
    label: "",
    focus: "",
    progress: 0,
  });
  const [activeReview, setActiveReview] = useState<ReviewItem | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(5 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const icsInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", state.theme);
    document.documentElement.setAttribute("data-mode", state.mode);
    localStorage.setItem("surrender.theme", state.theme);
    localStorage.setItem("surrender.mode", state.mode);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const formattedTime = useMemo(() => {
    const m = Math.floor(secondsLeft / 60)
      .toString()
      .padStart(2, "0");
    const s = (secondsLeft % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }, [secondsLeft]);

  const openReview = (review: ReviewItem) => {
    setActiveReview(review);
    setSecondsLeft(review.minutes * 60);
    setTimerRunning(false);
  };

  const addSurrenderNote = () => {
    const trimmed = newSurrenderItem.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      surrenderNotes: [trimmed, ...prev.surrenderNotes],
    }));
    setNewSurrenderItem("");
  };

  const closeSessionInPeace = () => {
    setState((prev) => ({ ...prev, surrenderClosed: true }));
  };

  const beginAgain = () => {
    setState((prev) => ({ ...prev, surrenderClosed: false }));
  };

  const archiveCurrentSeason = () => {
    const archived: SeasonEntry = {
      ...state.currentSeason,
      archivedAt: new Date().toLocaleDateString(),
    };
    setState((prev) => {
      const remaining = prev.archivedSeasons.filter((s) => s.id !== archived.id);
      const nextActive = remaining[0] ?? {
        id: `season-${Date.now()}`,
        label: "Spring 2027",
        focus: "Gentle momentum",
        progress: 0,
      };
      return {
        ...prev,
        currentSeason: nextActive,
        archivedSeasons: [
          archived,
          ...remaining.filter((s) => s.id !== nextActive.id),
        ],
      };
    });
    setEditingSeason(false);
  };

  const switchToSeason = (seasonId: string) => {
    if (seasonId === state.currentSeason.id) return;
    setState((prev) => {
      const target = prev.archivedSeasons.find((s) => s.id === seasonId);
      if (!target) return prev;
      const previousAsArchive: SeasonEntry = {
        ...prev.currentSeason,
        archivedAt: prev.currentSeason.archivedAt ?? new Date().toLocaleDateString(),
      };
      const { archivedAt: _ignored, ...restored } = target;
      return {
        ...prev,
        currentSeason: restored,
        archivedSeasons: [
          previousAsArchive,
          ...prev.archivedSeasons.filter((s) => s.id !== seasonId),
        ],
      };
    });
    setEditingSeason(false);
  };

  const createNewSeason = () => {
    const label = draftSeason.label.trim();
    if (!label) return;
    const archivedCurrent: SeasonEntry = {
      ...state.currentSeason,
      archivedAt: new Date().toLocaleDateString(),
    };
    setState((prev) => ({
      ...prev,
      currentSeason: {
        id: `season-${Date.now()}`,
        label,
        focus: draftSeason.focus.trim() || "Steady focus",
        progress: draftSeason.progress,
      },
      archivedSeasons: [
        archivedCurrent,
        ...prev.archivedSeasons.filter((s) => s.id !== archivedCurrent.id),
      ],
    }));
    setDraftSeason({ label: "", focus: "", progress: 0 });
    setCreatingSeason(false);
    setEditingSeason(false);
  };

  const exportIcs = () => {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//SURRENDER 2027//EN",
    ];
    const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const items: string[] = [];
    if (state.exportOptions.tasks) items.push("SURRENDER: Scheduled task check-in");
    if (state.exportOptions.deadlines) items.push("SURRENDER: Season milestone review");
    if (state.exportOptions.study) items.push("SURRENDER: Deep study block");
    if (state.exportOptions.reminders) items.push("SURRENDER: Evening reflection");
    items.forEach((summary, idx) => {
      lines.push(
        "BEGIN:VEVENT",
        `UID:surrender-2027-${idx}@local`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${stamp}`,
        `SUMMARY:${summary}`,
        "END:VEVENT"
      );
    });
    lines.push("END:VCALENDAR");

    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "surrender-2027.ics";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportIcs = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const summaries = [...text.matchAll(/SUMMARY:(.+)/g)].map((m) =>
      m[1].trim()
    );
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    const parsedEvents: ImportedEvent[] = summaries.slice(0, 20).map((title, i) => ({
      id: `ics-${Date.now()}-${i}`,
      title,
      start: file.name,
    }));
    setState((prev) => ({
      ...prev,
      importedEvents: parsedEvents,
      lastSyncedLabel: nowLabel,
    }));
    e.target.value = "";
  };

  const syncNow = () => {
    const now = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    setState((prev) => ({ ...prev, lastSyncedLabel: now }));
  };

  const t = (en: string, fr: string) => (state.lang === "en" ? en : fr);

  return (
    <div
      className="min-h-screen flex justify-center"
      style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}
    >
      <div className="w-full max-w-[440px] min-h-screen flex flex-col pb-24 px-4 pt-5">
        {/* SUB-SCREEN: THEME CUSTOMIZATION */}
        {subScreen === "theme" && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSubScreen("settings")}
                className="p-2.5 rounded-full border"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
                aria-label="Back"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div>
                <p
                  className="text-[11px] tracking-[0.18em] uppercase"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {t("PERSONALIZE YOUR SPACE", "PERSONNALISE TON ESPACE")}
                </p>
                <h1 className="font-serif text-3xl leading-tight">
                  {t("Theme customization", "Personnalisation du thème")}
                </h1>
              </div>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              {t(
                "Choose an atmosphere that feels supportive. Your planning tools and layout stay exactly the same.",
                "Choisis une ambiance apaisante. Tes outils et ta mise en page restent identiques."
              )}
            </p>

            <div className="space-y-2.5">
              {THEME_OPTIONS.map((opt) => {
                const selected = state.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setState((prev) => ({ ...prev, theme: opt.id }))}
                    className="w-full rounded-3xl p-4 border flex items-center justify-between text-left transition"
                    style={{
                      backgroundColor: "var(--surface)",
                      borderColor: selected ? "var(--hero-accent)" : "var(--line)",
                    }}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex -space-x-2">
                        {opt.swatches.map((hex, i) => (
                          <span
                            key={hex}
                            className="w-7 h-10 rounded-xl border"
                            style={{
                              backgroundColor: hex,
                              borderColor: "var(--bg)",
                              zIndex: 3 - i,
                            }}
                          />
                        ))}
                      </div>
                      <div>
                        <p className="font-serif text-xl leading-tight">{opt.label}</p>
                        <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                          {opt.desc}
                        </p>
                      </div>
                    </div>
                    <span
                      className="w-5 h-5 rounded-full border flex items-center justify-center"
                      style={{
                        borderColor: selected ? "var(--hero-accent)" : "var(--line)",
                      }}
                    >
                      {selected && (
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: "var(--hero-accent)" }}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              className="rounded-3xl p-4 border space-y-3"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <div
                className="flex items-center justify-between text-[10px] tracking-[0.16em] uppercase"
                style={{ color: "var(--ink-muted)" }}
              >
                <span>LIVE PREVIEW</span>
                <span>CURRENT THEME</span>
              </div>
              <div
                className="rounded-2xl p-4 space-y-3"
                style={{ backgroundColor: "var(--surface-hero)" }}
              >
                <p
                  className="text-[10px] tracking-[0.16em] uppercase"
                  style={{ color: "var(--ink-muted)" }}
                >
                  THURSDAY · JANUARY 14
                </p>
                <p className="font-serif text-2xl leading-snug">
                  Move with focus,
                  <br />
                  not force.
                </p>
                <div className="rounded-2xl px-3.5 py-2.5 bg-[#f4efe6] text-[#1d242b] flex items-center gap-2.5">
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center text-white text-xs"
                    style={{ backgroundColor: "var(--sage)" }}
                  >
                    ✓
                  </span>
                  <div>
                    <p className="text-xs font-medium">Today&apos;s gentle priority</p>
                    <p className="text-[10px] opacity-70">One meaningful step</p>
                  </div>
                </div>
              </div>
              <p
                className="text-center text-xs font-medium py-1"
                style={{ color: "var(--ink-muted)" }}
              >
                Theme applied
              </p>
            </div>
          </div>
        )}

        {/* SUB-SCREEN: CALENDAR ACCESS PERMISSION */}
        {subScreen === "calendar-access" && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSubScreen("settings")}
                className="p-2 rounded-full"
                style={{ backgroundColor: "var(--surface)" }}
                aria-label="Back"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div>
                <p
                  className="text-[11px] tracking-[0.18em] uppercase"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {t("ANDROID PERMISSION", "AUTORISATION ANDROID")}
                </p>
                <h1 className="font-serif text-3xl leading-tight">
                  {t("Calendar access", "Accès calendrier")}
                </h1>
              </div>
            </div>

            <div
              className="rounded-3xl p-6 text-center space-y-3 border"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <div
                className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
                style={{
                  backgroundColor: "var(--surface-soft)",
                  color: "var(--hero-accent)",
                }}
              >
                <Calendar className="w-7 h-7" />
              </div>
              <h2 className="font-serif text-2xl leading-snug">
                {t(
                  "SURRENDER would like to access your calendar",
                  "SURRENDER souhaite accéder à votre agenda"
                )}
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                {t(
                  "This allows the app to view calendars on this Android device and add the activities you choose.",
                  "Permet d'afficher les agendas de cet appareil Android et d'ajouter les activités choisies."
                )}
              </p>
            </div>

            <div
              className="rounded-2xl border divide-y"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <div className="p-4 flex items-start gap-3">
                <Check className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "var(--sage)" }} />
                <div>
                  <p className="text-sm font-medium">
                    {t("Read calendar events", "Lire les événements")}
                  </p>
                  <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    {t(
                      "Display selected events beside your SURRENDER plans.",
                      "Affiche les événements choisis à côté de tes plans."
                    )}
                  </p>
                </div>
              </div>
              <div className="p-4 flex items-start gap-3">
                <Plus className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "var(--sage)" }} />
                <div>
                  <p className="text-sm font-medium">
                    {t("Add and update events", "Ajouter et mettre à jour")}
                  </p>
                  <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    {t(
                      "Export chosen activities without creating duplicates.",
                      "Exporte les activités choisies sans doublons."
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="rounded-2xl p-3.5 flex items-center gap-2.5 text-xs"
              style={{
                backgroundColor: "var(--surface-soft)",
                color: "var(--ink-muted)",
              }}
            >
              <Flag className="w-4 h-4 shrink-0" style={{ color: "var(--hero-accent)" }} />
              <span>
                {t(
                  "Your calendar data stays on your device. SURRENDER never shares it.",
                  "Tes données restent sur ton appareil. SURRENDER ne les partage jamais."
                )}
              </span>
            </div>

            <button
              onClick={() => {
                setState((prev) => ({
                  ...prev,
                  calendarGranted: true,
                  calendarEnabled: true,
                }));
                setSubScreen("calendar-settings");
              }}
              className="w-full py-3.5 rounded-2xl text-sm font-medium"
              style={{
                backgroundColor: "var(--surface-hero)",
                color: "var(--hero-text)",
              }}
            >
              {t("Allow calendar access", "Autoriser l'accès au calendrier")}
            </button>

            <button
              onClick={() => setSubScreen("settings")}
              className="w-full py-2 text-xs"
              style={{ color: "var(--ink-muted)" }}
            >
              {t("Not now", "Plus tard")}
            </button>
          </div>
        )}

        {/* SUB-SCREEN: ANDROID CALENDAR SETTINGS */}
        {subScreen === "calendar-settings" && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSubScreen("settings")}
                className="p-2 rounded-full"
                style={{ backgroundColor: "var(--surface)" }}
                aria-label="Back"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div>
                <p
                  className="text-[11px] tracking-[0.18em] uppercase"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {t("SETTINGS · CONNECTIONS", "RÉGLAGES · CONNEXIONS")}
                </p>
                <h1 className="font-serif text-3xl leading-tight">
                  {t("Android calendar", "Calendrier Android")}
                </h1>
              </div>
            </div>

            <div
              className="rounded-3xl p-5 flex items-center justify-between"
              style={{
                backgroundColor: "var(--surface-hero)",
                color: "var(--hero-text)",
              }}
            >
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-white text-[#111827] font-semibold flex items-center justify-center text-lg">
                  G
                </div>
                <div>
                  <p className="text-[10px] tracking-[0.16em] uppercase opacity-75">
                    {state.calendarGranted
                      ? t("CONNECTED", "CONNECTÉ")
                      : t("READ-ONLY PREVIEW", "APERÇU")}
                  </p>
                  <p className="font-serif text-xl">Google Calendar</p>
                  <p className="text-xs opacity-75">
                    {t("Last synced", "Dernière synchro")} · {state.lastSyncedLabel}
                  </p>
                </div>
              </div>
              <span
                className="text-[10px] font-medium px-2.5 py-1 rounded-full uppercase"
                style={{ backgroundColor: "var(--sage-soft)", color: "var(--ink)" }}
              >
                {state.calendarEnabled ? "ACTIVE" : "PAUSED"}
              </span>
            </div>

            <div
              className="rounded-2xl p-4 border flex items-center justify-between gap-3"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <div className="flex items-center gap-3">
                <RefreshCw className="w-4 h-4" style={{ color: "var(--hero-accent)" }} />
                <div>
                  <p className="text-sm font-medium">
                    {t("Calendar integration", "Intégration calendrier")}
                  </p>
                  <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    {t(
                      "Pause all importing and exporting",
                      "Met en pause l'import et l'export"
                    )}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={state.calendarEnabled}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    calendarEnabled: e.target.checked,
                  }))
                }
                className="w-5 h-5 accent-[#6d7c64]"
              />
            </div>

            <div className="space-y-2">
              <p
                className="text-[11px] tracking-[0.16em] uppercase px-1"
                style={{ color: "var(--ink-muted)" }}
              >
                {t("CALENDARS TO DISPLAY", "AGENDAS À AFFICHER")}
              </p>
              <div
                className="rounded-2xl border divide-y"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
              >
                {(
                  [
                    ["personal", "Personal", "primary@gmail.com", "#3b82f6"],
                    ["university", "University", "Student calendar", "#f59e0b"],
                    ["work", "Work", "Professional calendar", "#22c55e"],
                  ] as const
                ).map(([key, label, sub, dot]) => (
                  <label
                    key={key}
                    className="p-3.5 flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={state.calendarsToDisplay[key]}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            calendarsToDisplay: {
                              ...prev.calendarsToDisplay,
                              [key]: e.target.checked,
                            },
                          }))
                        }
                        className="w-4 h-4 accent-[#6d7c64]"
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: dot }}
                      />
                      <div>
                        <p className="text-sm font-medium">{label}</p>
                        <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                          {sub}
                        </p>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p
                className="text-[11px] tracking-[0.16em] uppercase px-1"
                style={{ color: "var(--ink-muted)" }}
              >
                {t("EXPORT FROM SURRENDER", "EXPORTER DEPUIS SURRENDER")}
              </p>
              <div
                className="rounded-2xl border divide-y"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
              >
                {(
                  [
                    ["tasks", "Scheduled tasks", "Tâches planifiées"],
                    ["deadlines", "Deadlines", "Échéances"],
                    ["study", "Study sessions", "Sessions d'étude"],
                    ["reminders", "Reflection reminders", "Rappels de réflexion"],
                  ] as const
                ).map(([key, enLabel, frLabel]) => (
                  <label key={key} className="p-3.5 flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.exportOptions[key]}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          exportOptions: {
                            ...prev.exportOptions,
                            [key]: e.target.checked,
                          },
                        }))
                      }
                      className="w-4 h-4 accent-[#6d7c64]"
                    />
                    <span className="text-sm">{t(enLabel, frLabel)}</span>
                  </label>
                ))}
              </div>
            </div>

            <div
              className="rounded-2xl p-4 border flex items-center justify-between gap-3"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4" style={{ color: "var(--hero-accent)" }} />
                <div>
                  <p className="text-sm font-medium">
                    {t("Show imported events", "Afficher les événements importés")}
                  </p>
                  <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    {t(
                      "Alongside SURRENDER activities in Planner",
                      "À côté des activités dans Planner"
                    )}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={state.showImportedEvents}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    showImportedEvents: e.target.checked,
                  }))
                }
                className="w-5 h-5 accent-[#6d7c64]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={exportIcs}
                className="py-3 rounded-2xl border text-xs font-medium flex items-center justify-center gap-1.5"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
              >
                <Download className="w-3.5 h-3.5" />
                {t("Export .ics", "Exporter .ics")}
              </button>
              <button
                onClick={() => icsInputRef.current?.click()}
                className="py-3 rounded-2xl border text-xs font-medium flex items-center justify-center gap-1.5"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
              >
                <Upload className="w-3.5 h-3.5" />
                {t("Import .ics", "Importer .ics")}
              </button>
              <input
                ref={icsInputRef}
                type="file"
                accept=".ics,text/calendar"
                onChange={handleImportIcs}
                className="hidden"
              />
            </div>

            <button
              onClick={syncNow}
              className="w-full py-3.5 rounded-2xl border text-sm font-medium flex items-center justify-center gap-2"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <RefreshCw className="w-4 h-4" />
              {t("Sync now", "Synchroniser maintenant")}
            </button>

            <div
              className="rounded-2xl p-3.5 flex items-start gap-2.5 text-xs"
              style={{
                backgroundColor: "var(--sage-soft)",
                color: "var(--ink-muted)",
              }}
            >
              <ShieldCheck
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: "var(--sage)" }}
              />
              <span>
                {t(
                  "Duplicate protection is on. Previously exported activities are updated in place using their Android event ID.",
                  "Protection anti-doublons active. Les événements exportés sont mis à jour sur place."
                )}
              </span>
            </div>

            <button
              onClick={() => {
                setState((prev) => ({ ...prev, calendarGranted: false }));
                setSubScreen("calendar-access");
              }}
              className="w-full py-2 text-xs"
              style={{ color: "var(--ink-muted)" }}
            >
              {t("Disconnect Google Calendar", "Déconnecter Google Calendar")}
            </button>
          </div>
        )}

        {/* SUB-SCREEN: HABITS */}
        {subScreen === "habits" && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSubScreen("none")}
                className="p-2 rounded-full"
                style={{ backgroundColor: "var(--surface)" }}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h1 className="font-serif text-3xl">
                {t("Habits & routines", "Habitudes & routines")}
              </h1>
            </div>
            <div
              className="rounded-2xl border divide-y"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              {state.habits.map((h) => (
                <label key={h.id} className="p-4 flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={h.done}
                    onChange={() =>
                      setState((prev) => ({
                        ...prev,
                        habits: prev.habits.map((item) =>
                          item.id === h.id ? { ...item, done: !item.done } : item
                        ),
                      }))
                    }
                    className="w-4 h-4 accent-[#6d7c64]"
                  />
                  <span className={h.done ? "line-through opacity-60 text-sm" : "text-sm"}>
                    {h.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* SUB-SCREEN: SETTINGS */}
        {subScreen === "settings" && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSubScreen("none")}
                className="p-2 rounded-full"
                style={{ backgroundColor: "var(--surface)" }}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h1 className="font-serif text-3xl">{t("Settings", "Réglages")}</h1>
            </div>

            <button
              onClick={() => setSubScreen("theme")}
              className="w-full rounded-2xl p-4 border flex items-center justify-between text-left"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <div className="flex items-center gap-3">
                <Palette className="w-4 h-4" style={{ color: "var(--hero-accent)" }} />
                <div>
                  <p className="text-sm font-medium">
                    {t("Theme customization", "Personnalisation du thème")}
                  </p>
                  <p className="text-xs capitalize" style={{ color: "var(--ink-muted)" }}>
                    {state.theme} · {state.mode}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4" style={{ color: "var(--ink-muted)" }} />
            </button>

            <div
              className="rounded-2xl p-4 border space-y-3"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <p
                className="text-xs uppercase tracking-[0.14em]"
                style={{ color: "var(--ink-muted)" }}
              >
                {t("Appearance mode", "Mode d'affichage")}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setState((prev) => ({ ...prev, mode: "light" }))}
                  className="flex-1 py-2 rounded-xl text-xs border flex items-center justify-center gap-1.5"
                  style={{
                    borderColor: state.mode === "light" ? "var(--hero-accent)" : "var(--line)",
                    backgroundColor:
                      state.mode === "light" ? "var(--surface-soft)" : "transparent",
                  }}
                >
                  <Sun className="w-3.5 h-3.5" /> Light
                </button>
                <button
                  onClick={() => setState((prev) => ({ ...prev, mode: "dark" }))}
                  className="flex-1 py-2 rounded-xl text-xs border flex items-center justify-center gap-1.5"
                  style={{
                    borderColor: state.mode === "dark" ? "var(--hero-accent)" : "var(--line)",
                    backgroundColor:
                      state.mode === "dark" ? "var(--surface-soft)" : "transparent",
                  }}
                >
                  <Moon className="w-3.5 h-3.5" /> Dark
                </button>
              </div>
            </div>

            <div
              className="rounded-2xl p-4 border flex items-center justify-between"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4" style={{ color: "var(--hero-accent)" }} />
                <span className="text-sm font-medium">{t("Language", "Langue")}</span>
              </div>
              <div className="flex gap-1.5">
                {(["en", "fr"] as Lang[]).map((l) => (
                  <button
                    key={l}
                    onClick={() => setState((prev) => ({ ...prev, lang: l }))}
                    className="px-3 py-1 rounded-lg text-xs uppercase border"
                    style={{
                      borderColor: state.lang === l ? "var(--hero-accent)" : "var(--line)",
                      backgroundColor:
                        state.lang === l ? "var(--surface-soft)" : "transparent",
                    }}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() =>
                setSubScreen(
                  state.calendarGranted ? "calendar-settings" : "calendar-access"
                )
              }
              className="w-full rounded-2xl p-4 border flex items-center justify-between text-left"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <div>
                <p className="text-sm font-medium">
                  {t("Android calendar", "Calendrier Android")}
                </p>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  {state.calendarGranted
                    ? t("Connected · Google Calendar", "Connecté · Google Calendar")
                    : t(
                        "Read-only preview · Tap to grant access",
                        "Aperçu lecture seule · Autoriser"
                      )}
                </p>
              </div>
              <span
                className="text-[10px] px-2.5 py-1 rounded-full uppercase"
                style={{ backgroundColor: "var(--surface-soft)" }}
              >
                {state.calendarGranted ? "ACTIVE" : "SETUP"}
              </span>
            </button>
          </div>
        )}

        {/* MAIN TABS */}
        {subScreen === "none" && tab === "home" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-serif tracking-[0.22em] text-sm uppercase">
                SURRENDER.
              </span>
              <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
                2027
              </span>
            </div>
            <div
              className="rounded-3xl p-6 space-y-2"
              style={{
                backgroundColor: "var(--surface-hero)",
                color: "var(--hero-text)",
              }}
            >
              <p className="text-[11px] tracking-[0.18em] uppercase opacity-75">
                {t("YOUR SPACE · 2027", "TON ESPACE · 2027")}
              </p>
              <h1 className="font-serif text-4xl leading-tight">
                {t("Welcome back.", "Bon retour.")}
              </h1>
              <p className="text-sm opacity-80">
                {t(
                  "Focus on what you can control. Release what you cannot.",
                  "Concentre-toi sur ce que tu maîtrises. Dépose le reste."
                )}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setSubScreen("habits")}
                className="rounded-2xl p-4 border text-left space-y-1"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
              >
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  {t("Routines", "Routines")}
                </p>
                <p className="font-serif text-xl">{t("Habits", "Habitudes")}</p>
              </button>
              <button
                onClick={() => setSubScreen("settings")}
                className="rounded-2xl p-4 border text-left space-y-1"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
              >
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  {t("Preferences", "Préférences")}
                </p>
                <p className="font-serif text-xl">{t("Settings", "Réglages")}</p>
              </button>
            </div>
          </div>
        )}

        {subScreen === "none" && tab === "planner" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="font-serif text-3xl">{t("Planner", "Agenda")}</h1>
              <div
                className="flex gap-1 p-1 rounded-xl"
                style={{ backgroundColor: "var(--surface-soft)" }}
              >
                {(["month", "week", "day"] as PlannerView[]).map((v) => (
                  <button
                    key={v}
                    onClick={() => setPlannerView(v)}
                    className="px-3 py-1 rounded-lg text-xs capitalize"
                    style={{
                      backgroundColor: plannerView === v ? "var(--surface)" : "transparent",
                    }}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <div
              className="rounded-2xl p-5 border space-y-2"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <p
                className="text-xs uppercase tracking-[0.14em]"
                style={{ color: "var(--ink-muted)" }}
              >
                {plannerView} view
              </p>
              <p className="font-serif text-2xl">
                {t("Calm blocks & deep work", "Blocs calmes & travail profond")}
              </p>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                {state.showImportedEvents && state.calendarEnabled
                  ? t(
                      "Imported Google Calendar events are visible.",
                      "Les événements Google Calendar importés sont affichés."
                    )
                  : t("Imported events hidden.", "Événements importés masqués.")}
              </p>
            </div>

            {state.showImportedEvents && state.importedEvents.length > 0 && (
              <div
                className="rounded-2xl border divide-y"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
              >
                {state.importedEvents.map((ev) => (
                  <div key={ev.id} className="p-3.5 text-sm flex justify-between gap-2">
                    <span>{ev.title}</span>
                    <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
                      {ev.start}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {subScreen === "none" && tab === "goals" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="font-serif text-3xl">{t("Goals", "Objectifs")}</h1>
              <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
                {t("Annual goals", "Objectifs annuels")}
              </span>
            </div>

            <div className="flex gap-2">
              <input
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newGoalTitle.trim()) {
                    setState((prev) => ({
                      ...prev,
                      goals: [
                        ...prev.goals,
                        {
                          id: `g-${Date.now()}`,
                          title: newGoalTitle.trim(),
                          progress: 0,
                        },
                      ],
                    }));
                    setNewGoalTitle("");
                  }
                }}
                placeholder={t("Add an annual goal...", "Ajouter un objectif annuel...")}
                className="flex-1 rounded-2xl px-4 py-2.5 text-sm border outline-none"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                  color: "var(--ink)",
                }}
              />
              <button
                onClick={() => {
                  if (!newGoalTitle.trim()) return;
                  setState((prev) => ({
                    ...prev,
                    goals: [
                      ...prev.goals,
                      {
                        id: `g-${Date.now()}`,
                        title: newGoalTitle.trim(),
                        progress: 0,
                      },
                    ],
                  }));
                  setNewGoalTitle("");
                }}
                className="px-4 rounded-2xl text-sm font-medium"
                style={{
                  backgroundColor: "var(--surface-hero)",
                  color: "var(--hero-text)",
                }}
              >
                {t("Add", "Ajouter")}
              </button>
            </div>

            <div className="space-y-3">
              {state.goals.map((g) => (
                <div
                  key={g.id}
                  className="rounded-2xl p-4 border space-y-2.5"
                  style={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--line)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <input
                      value={g.title}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          goals: prev.goals.map((item) =>
                            item.id === g.id ? { ...item, title: e.target.value } : item
                          ),
                        }))
                      }
                      className="bg-transparent font-medium flex-1 outline-none"
                    />
                    <span className="text-xs tabular-nums">{g.progress}%</span>
                    <button
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          goals: prev.goals.filter((item) => item.id !== g.id),
                        }))
                      }
                      className="text-xs opacity-60 hover:opacity-100"
                      aria-label="Delete goal"
                    >
                      ✕
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={g.progress}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        goals: prev.goals.map((item) =>
                          item.id === g.id
                            ? { ...item, progress: Number(e.target.value) }
                            : item
                        ),
                      }))
                    }
                    className="w-full accent-[#c7a66b]"
                  />
                </div>
              ))}
            </div>

            <div
              className="rounded-3xl p-4 border space-y-3"
              style={{
                backgroundColor: "var(--surface-hero)",
                borderColor: "var(--line)",
                color: "var(--hero-text)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] tracking-[0.18em] uppercase opacity-75">
                  {t("CURRENT SEASON", "SAISON EN COURS")}
                </p>
                <div className="flex items-center gap-3 text-xs">
                  <button
                    onClick={() => {
                      setCreatingSeason((v) => !v);
                      setEditingSeason(false);
                    }}
                    className="underline underline-offset-4"
                  >
                    {creatingSeason ? t("Cancel", "Annuler") : t("New", "Nouvelle")}
                  </button>
                  <button
                    onClick={() => {
                      setEditingSeason((v) => !v);
                      setCreatingSeason(false);
                    }}
                    className="underline underline-offset-4"
                  >
                    {editingSeason ? t("Done", "Valider") : t("Edit", "Modifier")}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={state.currentSeason.id}
                  onChange={(e) => switchToSeason(e.target.value)}
                  aria-label={t("Switch season", "Changer de saison")}
                  className="flex-1 rounded-xl px-3 py-2 text-xs border bg-black/25 outline-none"
                  style={{ borderColor: "var(--line)", color: "var(--hero-text)" }}
                >
                  <option value={state.currentSeason.id}>
                    {state.currentSeason.label} ({t("Active", "Active")})
                  </option>
                  {state.archivedSeasons.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} — {s.progress}%
                      {s.archivedAt ? ` · ${t("archived", "archivée")}` : ""}
                    </option>
                  ))}
                </select>
                <button
                  onClick={archiveCurrentSeason}
                  className="px-3 py-2 rounded-xl text-xs border shrink-0"
                  style={{ borderColor: "var(--line)" }}
                >
                  {t("Archive", "Archiver")}
                </button>
              </div>

              {creatingSeason && (
                <div className="space-y-2.5 pt-1">
                  <input
                    value={draftSeason.label}
                    onChange={(e) =>
                      setDraftSeason((d) => ({ ...d, label: e.target.value }))
                    }
                    placeholder={t(
                      "Season name (e.g. Spring 2027)",
                      "Nom (ex. Printemps 2027)"
                    )}
                    className="w-full rounded-xl px-3 py-2 text-sm border bg-black/20 outline-none"
                    style={{ borderColor: "var(--line)" }}
                  />
                  <input
                    value={draftSeason.focus}
                    onChange={(e) =>
                      setDraftSeason((d) => ({ ...d, focus: e.target.value }))
                    }
                    placeholder={t("Main focus", "Intention principale")}
                    className="w-full rounded-xl px-3 py-2 text-xs border bg-black/20 outline-none"
                    style={{ borderColor: "var(--line)" }}
                  />
                  <button
                    onClick={createNewSeason}
                    className="w-full py-2 rounded-xl text-xs font-medium border"
                    style={{ borderColor: "var(--hero-accent)" }}
                  >
                    {t("Archive current & start season", "Archiver l'actuelle et démarrer")}
                  </button>
                </div>
              )}

              {editingSeason ? (
                <div className="space-y-2.5">
                  <input
                    value={state.currentSeason.label}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        currentSeason: {
                          ...prev.currentSeason,
                          label: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-xl px-3 py-2 text-sm border bg-black/20 outline-none"
                    style={{ borderColor: "var(--line)" }}
                  />
                  <input
                    value={state.currentSeason.focus}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        currentSeason: {
                          ...prev.currentSeason,
                          focus: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-xl px-3 py-2 text-xs border bg-black/20 outline-none"
                    style={{ borderColor: "var(--line)" }}
                  />
                  <div className="flex items-center gap-3 text-xs">
                    <span>{state.currentSeason.progress}%</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={state.currentSeason.progress}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          currentSeason: {
                            ...prev.currentSeason,
                            progress: Number(e.target.value),
                          },
                        }))
                      }
                      className="flex-1 accent-[#c7a66b]"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <h2 className="font-serif text-2xl">{state.currentSeason.label}</h2>
                    <span className="text-xs tabular-nums">
                      {state.currentSeason.progress}%
                    </span>
                  </div>
                  <p className="text-xs opacity-80">{state.currentSeason.focus}</p>
                  <div
                    className="h-2 rounded-full overflow-hidden"
                    style={{ backgroundColor: "var(--surface-soft)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${state.currentSeason.progress}%`,
                        backgroundColor: "var(--hero-accent)",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {subScreen === "none" && tab === "surrender" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p
                  className="text-[11px] tracking-[0.18em] uppercase"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {t("A PRACTICE OF CLARITY", "UNE PRATIQUE DE CLARTÉ")}
                </p>
                <h1 className="font-serif text-3xl">
                  {t("Surrender practice", "Pratique du lâcher-prise")}
                </h1>
              </div>
              <button
                onClick={beginAgain}
                className="p-2.5 rounded-full border"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
                aria-label="More options"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>

            {state.surrenderClosed ? (
              <div
                className="rounded-3xl p-7 border space-y-4"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
              >
                <p
                  className="text-[11px] tracking-[0.2em] uppercase"
                  style={{ color: "var(--hero-accent)" }}
                >
                  SESSION CLOSED
                </p>
                <h2 className="font-serif text-4xl leading-tight">
                  Leave the rest with Allah.
                </h2>
                <p className="text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                  {t(
                    "Your session has been cleared. You don't have to carry it forward.",
                    "Ta session est clôturée. Tu n'as pas à la porter plus loin."
                  )}
                </p>
                <button
                  onClick={beginAgain}
                  className="pt-2 text-sm font-medium underline underline-offset-4"
                  style={{ color: "var(--hero-text)" }}
                >
                  {t("Begin again", "Recommencer")}
                </button>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <input
                    value={newSurrenderItem}
                    onChange={(e) => setNewSurrenderItem(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addSurrenderNote()}
                    placeholder={t("What are you releasing?", "Que veux-tu déposer ?")}
                    className="flex-1 rounded-2xl px-4 py-3 text-sm border outline-none"
                    style={{
                      backgroundColor: "var(--surface)",
                      borderColor: "var(--line)",
                      color: "var(--ink)",
                    }}
                  />
                  <button
                    onClick={addSurrenderNote}
                    className="px-4 rounded-2xl text-sm font-medium"
                    style={{
                      backgroundColor: "var(--surface-hero)",
                      color: "var(--hero-text)",
                    }}
                  >
                    {t("Add", "Ajouter")}
                  </button>
                </div>

                <div
                  className="rounded-2xl border divide-y"
                  style={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--line)",
                  }}
                >
                  {state.surrenderNotes.map((note, idx) => (
                    <div key={`${note}-${idx}`} className="p-4 text-sm">
                      {note}
                    </div>
                  ))}
                </div>

                <button
                  onClick={closeSessionInPeace}
                  className="w-full py-3.5 rounded-2xl text-sm font-medium"
                  style={{
                    backgroundColor: "var(--surface-hero)",
                    color: "var(--hero-text)",
                  }}
                >
                  {t("Close in peace", "Clore en paix")}
                </button>
              </>
            )}
          </div>
        )}

        {subScreen === "none" && tab === "reflect" && (
          <div className="space-y-4">
            <h1 className="font-serif text-3xl">{t("Reflect", "Réflexion")}</h1>

            {activeReview ? (
              <div
                className="rounded-3xl p-6 border space-y-5"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="text-xs uppercase tracking-[0.16em]"
                    style={{ color: "var(--hero-accent)" }}
                  >
                    {activeReview.minutes} MIN
                  </span>
                  <button
                    onClick={() => {
                      setTimerRunning(false);
                      setActiveReview(null);
                    }}
                    className="text-xs underline"
                  >
                    {t("Close", "Fermer")}
                  </button>
                </div>
                <h2 className="font-serif text-3xl">
                  {t(activeReview.titleEn, activeReview.titleFr)}
                </h2>
                <p className="font-serif text-5xl tabular-nums">{formattedTime}</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setTimerRunning((r) => !r)}
                    className="flex-1 py-3 rounded-2xl text-sm font-medium flex items-center justify-center gap-2"
                    style={{
                      backgroundColor: "var(--surface-hero)",
                      color: "var(--hero-text)",
                    }}
                  >
                    {timerRunning ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    {timerRunning ? t("Pause", "Pause") : t("Start", "Démarrer")}
                  </button>
                  <button
                    onClick={() => {
                      setTimerRunning(false);
                      setSecondsLeft(activeReview.minutes * 60);
                    }}
                    className="px-4 py-3 rounded-2xl border"
                    style={{ borderColor: "var(--line)" }}
                    aria-label="Reset"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {REVIEWS.map((rev) => (
                  <button
                    key={rev.id}
                    onClick={() => openReview(rev)}
                    className="w-full rounded-2xl p-4 border text-left flex items-center justify-between"
                    style={{
                      backgroundColor: "var(--surface)",
                      borderColor: "var(--line)",
                    }}
                  >
                    <div>
                      <p className="font-serif text-xl">{t(rev.titleEn, rev.titleFr)}</p>
                      <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                        {t(rev.subtitleEn, rev.subtitleFr)}
                      </p>
                    </div>
                    <span
                      className="text-xs px-2.5 py-1 rounded-full shrink-0"
                      style={{ backgroundColor: "var(--surface-soft)" }}
                    >
                      {rev.minutes}m
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* BOTTOM NAVIGATION */}
        <nav
          className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[408px] rounded-3xl border px-2 py-2 flex items-center justify-around backdrop-blur-md"
          style={{
            backgroundColor: "var(--nav-bg)",
            borderColor: "var(--line)",
          }}
        >
          {(
            [
              ["home", Home, "Home"],
              ["planner", Calendar, "Planner"],
              ["goals", Target, "Goals"],
              ["surrender", Sparkles, "Surrender"],
              ["reflect", BookOpen, "Reflect"],
            ] as const
          ).map(([id, Icon, label]) => {
            const active = subScreen === "none" && tab === id;
            return (
              <button
                key={id}
                onClick={() => {
                  setSubScreen("none");
                  setTab(id);
                }}
                className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-2xl text-[11px]"
                style={{
                  backgroundColor: active ? "var(--nav-active)" : "transparent",
                  color: active ? "var(--hero-accent)" : "var(--ink-muted)",
                }}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}