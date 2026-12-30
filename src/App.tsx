import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Home,
  Calendar,
  Target,
  Sparkles,
  BookOpen,
  Settings,
  Bell,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  X,
  Play,
  Pause,
  Pencil,
  Leaf,
  Moon,
  Sun,
  GraduationCap,
  Briefcase,
  Heart,
  Repeat,
  MoreHorizontal,
  ArrowLeft,
  RotateCcw,
} from "lucide-react";

// ==========================================
// Types & Constants
// ==========================================

type TabId = "home" | "planner" | "goals" | "surrender" | "reflect";
type SubScreen = "none" | "habits" | "settings" | "guided";
type PlannerView = "month" | "week" | "day";
type SurrenderCategory = "control" | "influence" | "release";
type ThemeName = "sand" | "midnight" | "olive" | "mauve";
type ColorMode = "light" | "dark";
type Lang = "en" | "fr";

interface PriorityItem {
  id: string;
  title: string;
  category: "Academic" | "Spiritual" | "Professional" | "Personal";
  time: string;
  priority: "HIGH PRIORITY" | "MEDIUM PRIORITY" | "LOW PRIORITY";
  done: boolean;
}

interface CalendarEvent {
  id: string;
  day: number; // day of Jan 2027
  time: string;
  title: string;
  subtitle: string;
  color: string;
  readOnly?: boolean;
}

interface GoalItem {
  id: string;
  category: "ACADEMIC" | "PROFESSIONAL" | "SPIRITUAL" | "PERSONAL";
  title: string;
  current: number;
  total: number;
  unit: string;
  sublabel?: string;
}

interface HabitItem {
  id: string;
  name: string;
  category: "Spiritual" | "Academic" | "Personal" | "Reading";
  days: boolean[]; // length 7: M T W T F S S
}

interface SurrenderItems {
  control: string[];
  influence: string[];
  release: string[];
}

interface ReminderState {
  gentle: boolean;
  daily: boolean;
  weekly: boolean;
  monthly: boolean;
}

// LocalStorage helper hook with safe fallback
function useLocalStorage<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      if (typeof window === "undefined") return initialValue;
      const item = window.localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(key, JSON.stringify(storedValue));
      }
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue];
}

// Theme Palette Tokens
const THEMES: Record<
  ThemeName,
  { light: Record<string, string>; dark: Record<string, string>; label: string }
> = {
  sand: {
    label: "Sand",
    light: {
      "--bg": "#F6F1E9",
      "--surface": "#FBF8F3",
      "--inset": "#EAE0D1",
      "--hero": "#6B5744",
      "--hero-text": "#FBF8F3",
      "--hero-muted": "rgba(251, 248, 243, 0.78)",
      "--espresso": "#634F3D",
      "--accent": "#A88462",
      "--sage": "#5E6E58",
      "--sage-soft": "#E9ECE6",
      "--text": "#2F261E",
      "--muted": "#7D7063",
      "--border": "#E5DAC9",
      "--nav-bg": "rgba(251, 248, 243, 0.88)",
    },
    dark: {
      "--bg": "#1B1714",
      "--surface": "#25201C",
      "--inset": "#312A24",
      "--hero": "#4B3C2E",
      "--hero-text": "#F6F1E9",
      "--hero-muted": "rgba(246, 241, 233, 0.74)",
      "--espresso": "#C7A683",
      "--accent": "#B99470",
      "--sage": "#82987A",
      "--sage-soft": "#2A3227",
      "--text": "#F3ECE2",
      "--muted": "#A89B8E",
      "--border": "#3A322B",
      "--nav-bg": "rgba(37, 32, 28, 0.90)",
    },
  },
  midnight: {
    label: "Midnight",
    light: {
      "--bg": "#F1F3F6",
      "--surface": "#FFFFFF",
      "--inset": "#E2E6ED",
      "--hero": "#283548",
      "--hero-text": "#F8FAFC",
      "--hero-muted": "rgba(248, 250, 252, 0.75)",
      "--espresso": "#2D3C52",
      "--accent": "#6E85A3",
      "--sage": "#4F6D61",
      "--sage-soft": "#E4ECE8",
      "--text": "#1A222E",
      "--muted": "#647285",
      "--border": "#DCE2EA",
      "--nav-bg": "rgba(255, 255, 255, 0.88)",
    },
    dark: {
      "--bg": "#0E1116",
      "--surface": "#161B23",
      "--inset": "#1F2631",
      "--hero": "#222E3E",
      "--hero-text": "#F1F5F9",
      "--hero-muted": "rgba(241, 245, 249, 0.72)",
      "--espresso": "#9DB4D0",
      "--accent": "#7E98B8",
      "--sage": "#76A08E",
      "--sage-soft": "#1F2E28",
      "--text": "#EBF0F5",
      "--muted": "#92A0B2",
      "--border": "#262F3D",
      "--nav-bg": "rgba(22, 27, 35, 0.90)",
    },
  },
  olive: {
    label: "Olive",
    light: {
      "--bg": "#F3F4EE",
      "--surface": "#FAFAF6",
      "--inset": "#E3E6D8",
      "--hero": "#4A543E",
      "--hero-text": "#FAFBF7",
      "--hero-muted": "rgba(250, 251, 247, 0.78)",
      "--espresso": "#434C37",
      "--accent": "#8A946E",
      "--sage": "#5A6B4D",
      "--sage-soft": "#E6ECE0",
      "--text": "#252A1F",
      "--muted": "#6E7563",
      "--border": "#DCE0CE",
      "--nav-bg": "rgba(250, 250, 246, 0.88)",
    },
    dark: {
      "--bg": "#151812",
      "--surface": "#1E221A",
      "--inset": "#282E23",
      "--hero": "#36402C",
      "--hero-text": "#F1F4EC",
      "--hero-muted": "rgba(241, 244, 236, 0.75)",
      "--espresso": "#A8B892",
      "--accent": "#94A47E",
      "--sage": "#7D966E",
      "--sage-soft": "#242C20",
      "--text": "#ECEFE6",
      "--muted": "#9AA38D",
      "--border": "#30362A",
      "--nav-bg": "rgba(30, 34, 26, 0.90)",
    },
  },
  mauve: {
    label: "Mauve",
    light: {
      "--bg": "#F6F2F4",
      "--surface": "#FCF9FA",
      "--inset": "#E9DFE4",
      "--hero": "#5D4652",
      "--hero-text": "#FBF8F9",
      "--hero-muted": "rgba(251, 248, 249, 0.78)",
      "--espresso": "#563F4B",
      "--accent": "#A37E8E",
      "--sage": "#647261",
      "--sage-soft": "#E8ECE7",
      "--text": "#2C2127",
      "--muted": "#7A6A72",
      "--border": "#E3D6DC",
      "--nav-bg": "rgba(252, 249, 250, 0.88)",
    },
    dark: {
      "--bg": "#181316",
      "--surface": "#221C1F",
      "--inset": "#2E252A",
      "--hero": "#43313A",
      "--hero-text": "#F5EFF2",
      "--hero-muted": "rgba(245, 239, 242, 0.74)",
      "--espresso": "#C7A4B4",
      "--accent": "#B58E9F",
      "--sage": "#879B84",
      "--sage-soft": "#272E26",
      "--text": "#F2EBEE",
      "--muted": "#A8979F",
      "--border": "#382E33",
      "--nav-bg": "rgba(34, 28, 31, 0.90)",
    },
  },
};

// Translation strings (EN / FR)
const COPY = {
  en: {
    dateHeader: "WEDNESDAY, DECEMBER 30",
    greeting: "Good afternoon",
    lightDay: "Light day",
    themeYear: "THEME OF THE YEAR",
    heroSub1: "Responsible for the effort.",
    heroSub2: "At peace with the outcome.",
    todaysPriorities: "Today’s priorities",
    gentleSteps: "gentle steps",
    habits: "Habits",
    checkIn: "Check in",
    thisWeek: "This week",
    weeklyOverview: "Weekly overview",
    navHome: "Home",
    navPlanner: "Planner",
    navGoals: "Goals",
    navSurrender: "Surrender",
    navReflect: "Reflect",
    plannerHeader: "MAKE ROOM FOR WHAT MATTERS",
    plannerTitle: "Planner",
    month: "Month",
    week: "Week",
    day: "Day",
    goalsHeader: "DIRECTION, NOT PRESSURE",
    goalsTitle: "Goals & intentions",
    intentionLabel: "MY INTENTION FOR 2027",
    currentSeason: "CURRENT SEASON",
    annualGoals: "Annual goals",
    viewHabits: "View habits & routines",
    surrenderHeader: "A PRACTICE OF CLARITY",
    surrenderTitle: "Surrender practice",
    surrenderSub: "Place each concern where it belongs. Clarity makes room for peaceful action.",
    whatBelongsHere: "What belongs here",
    addConcern: "Add a concern...",
    add: "Add",
    audioPause: "AUDIO PAUSE",
    audioSub: "Breathe. Name it. Place it.",
    closeInPeace: "Close in peace",
    reflectHeader: "RETURN TO WHAT MATTERS",
    reflectTitle: "Reflection schedule",
    notebookNoticeTitle: "Your notebook holds the words.",
    notebookNoticeSub: "This space simply protects the time.",
    eveningRelease: "Evening release",
    nextPrompt: "Next prompt",
    markedAsWritten: "Marked as written",
    startReflection: "Start reflection · 5 min",
    yourRhythm: "Your rhythm",
    editSchedule: "Edit schedule",
    settingsHeader: "YOUR SPACE, YOUR RHYTHM",
    settingsTitle: "Settings",
    personalization: "PERSONALIZATION & CONNECTIONS",
    themeCustomization: "Theme customization",
    androidCalendar: "Android calendar",
    connectionPreview: "Connection preview",
    language: "Language",
    reminders: "REMINDERS",
    gentleReminders: "Gentle reminders",
    gentleRemindersSub: "Kind nudges, never pressure",
    dailyReflection: "Daily reflection",
    weeklyReview: "Weekly review",
    monthlyReflection: "Monthly reflection",
    habitsHeader: "CONSISTENCY, WITHOUT PRESSURE",
    habitsTitle: "Habits & routines",
    atYourOwnPace: "AT YOUR OWN PACE",
    everyReturnCounts: "Every return counts.",
    resumeGently: "Resume gently",
    missedDayBanner: "A missed day is not a broken promise.",
    missedDaySub: "Begin again whenever you are ready.",
    quietFive: "A quiet five minutes",
    writeInNotebook: "WRITE IN YOUR PHYSICAL NOTEBOOK",
    tonightsPrompt: "TONIGHT'S PROMPT",
    readyWhenYouAre: "Ready when you are",
    beginFive: "Begin 5 minutes",
    pause: "Pause",
    reset: "Reset",
    noWordsSaved: "No words are saved here. This moment belongs to you and your notebook.",
  },
  fr: {
    dateHeader: "MERCREDI 30 DÉCEMBRE",
    greeting: "Bon après-midi",
    lightDay: "Journée douce",
    themeYear: "THÈME DE L'ANNÉE",
    heroSub1: "Responsable de l'effort.",
    heroSub2: "En paix avec le résultat.",
    todaysPriorities: "Priorités du jour",
    gentleSteps: "pas doux",
    habits: "Habitudes",
    checkIn: "Voir",
    thisWeek: "Cette semaine",
    weeklyOverview: "Aperçu",
    navHome: "Accueil",
    navPlanner: "Agenda",
    navGoals: "Objectifs",
    navSurrender: "Lâcher-prise",
    navReflect: "Bilan",
    plannerHeader: "FAIRE PLACE À L'ESSENTIEL",
    plannerTitle: "Agenda",
    month: "Mois",
    week: "Semaine",
    day: "Jour",
    goalsHeader: "DIRECTION, SANS PRESSION",
    goalsTitle: "Objectifs & intentions",
    intentionLabel: "MON INTENTION POUR 2027",
    currentSeason: "SAISON ACTUELLE",
    annualGoals: "Objectifs annuels",
    viewHabits: "Voir habitudes & routines",
    surrenderHeader: "UNE PRATIQUE DE CLARTÉ",
    surrenderTitle: "Lâcher-prise",
    surrenderSub: "Place chaque souci où il appartient. La clarté ouvre la voie à l'action apaisée.",
    whatBelongsHere: "Ce qui appartient ici",
    addConcern: "Ajouter un souci...",
    add: "Ajouter",
    audioPause: "PAUSE AUDIO",
    audioSub: "Respire. Nomme-le. Dépose-le.",
    closeInPeace: "Clore en paix",
    reflectHeader: "REVENIR À L'ESSENTIEL",
    reflectTitle: "Programme de bilan",
    notebookNoticeTitle: "Ton carnet garde les mots.",
    notebookNoticeSub: "Cet espace protège simplement le moment.",
    eveningRelease: "Relâchement du soir",
    nextPrompt: "Question suivante",
    markedAsWritten: "Marqué comme écrit",
    startReflection: "Démarrer · 5 min",
    yourRhythm: "Ton rythme",
    editSchedule: "Modifier",
    settingsHeader: "TON ESPACE, TON RYTHME",
    settingsTitle: "Réglages",
    personalization: "PERSONNALISATION & CONNEXIONS",
    themeCustomization: "Thème et couleurs",
    androidCalendar: "Calendrier Android",
    connectionPreview: "Aperçu de connexion",
    language: "Langue",
    reminders: "RAPPELS",
    gentleReminders: "Rappels doux",
    gentleRemindersSub: "Des signes bienveillants, jamais de pression",
    dailyReflection: "Bilan quotidien",
    weeklyReview: "Bilan hebdomadaire",
    monthlyReflection: "Bilan mensuel",
    habitsHeader: "CONSTANCE, SANS PRESSION",
    habitsTitle: "Habitudes & routines",
    atYourOwnPace: "À TON PROPRE RYTHME",
    everyReturnCounts: "Chaque retour compte.",
    resumeGently: "Reprendre en douceur",
    missedDayBanner: "Un jour manqué n'est pas une promesse brisée.",
    missedDaySub: "Recommence dès que tu es prête.",
    quietFive: "Cinq minutes au calme",
    writeInNotebook: "ÉCRIS DANS TON CARNET PAPIER",
    tonightsPrompt: "QUESTION DU SOIR",
    readyWhenYouAre: "Prête quand tu l'es",
    beginFive: "Lancer 5 minutes",
    pause: "Pause",
    reset: "Réinitialiser",
    noWordsSaved: "Aucun mot n'est enregistré ici. Ce moment appartient à toi et à ton carnet.",
  },
};

const PROMPTS = [
  "Where did I make an effort without needing to control the result?",
  "What small blessing or calm moment did I notice today?",
  "What expectation can I gently set down before sleep?",
  "Where did I respond with patience instead of urgency?",
];

const INITIAL_PRIORITIES: PriorityItem[] = [
  {
    id: "p1",
    title: "Complete research proposal outline",
    category: "Academic",
    time: "10:00 AM",
    priority: "HIGH PRIORITY",
    done: false,
  },
  {
    id: "p2",
    title: "Review Surah Al-Mulk",
    category: "Spiritual",
    time: "After Maghrib",
    priority: "MEDIUM PRIORITY",
    done: true,
  },
  {
    id: "p3",
    title: "30-minute portfolio session",
    category: "Professional",
    time: "4:30 PM",
    priority: "LOW PRIORITY",
    done: false,
  },
];

const INITIAL_EVENTS: CalendarEvent[] = [
  {
    id: "e1",
    day: 14,
    time: "9:00",
    title: "Research methods",
    subtitle: "Academic · 1 hr 30 min",
    color: "#6B82A8",
  },
  {
    id: "e2",
    day: 14,
    time: "11:30",
    title: "Statistics lecture",
    subtitle: "Google Calendar · Sample event",
    color: "#4A7CE8",
    readOnly: true,
  },
  {
    id: "e3",
    day: 14,
    time: "12:30",
    title: "Lunch & a quiet walk",
    subtitle: "Personal · 45 min",
    color: "#8A957A",
  },
];

const INITIAL_GOALS: GoalItem[] = [
  {
    id: "g1",
    category: "ACADEMIC",
    title: "Complete my Master’s thesis",
    current: 3,
    total: 6,
    unit: "milestones",
  },
  {
    id: "g2",
    category: "PROFESSIONAL",
    title: "Build a thoughtful portfolio",
    current: 7,
    total: 12,
    unit: "steps",
  },
  {
    id: "g3",
    category: "SPIRITUAL",
    title: "Deepen my Qur’an practice",
    current: 35,
    total: 100,
    unit: "%",
    sublabel: "A gentle weekly rhythm",
  },
  {
    id: "g4",
    category: "PERSONAL",
    title: "Read 12 meaningful books",
    current: 2,
    total: 12,
    unit: "books",
  },
];

const INITIAL_HABITS: HabitItem[] = [
  { id: "h1", name: "Morning Qur’an", category: "Spiritual", days: [true, true, true, true, false, false, false] },
  { id: "h2", name: "Focused study", category: "Academic", days: [true, true, false, true, false, false, false] },
  { id: "h3", name: "Walk outside", category: "Personal", days: [false, true, true, true, false, false, false] },
  { id: "h4", name: "Read before bed", category: "Reading", days: [true, false, true, false, false, false, false] },
];

const INITIAL_SURRENDER: SurrenderItems = {
  control: [
    "How I prepare for tomorrow’s presentation",
    "Whether I ask for help when I need it",
    "The care I bring to my prayers",
  ],
  influence: [
    "The tone I bring to difficult conversations",
    "Sharing my work steadily without rushing",
  ],
  release: [
    "How others interpret my best intentions",
    "The exact timeline of my next opportunity",
  ],
};

// Helper for category pastel square icons
function CategoryBadgeIcon({ category }: { category: string }) {
  switch (category) {
    case "Academic":
    case "ACADEMIC":
      return (
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#E8EEF7", color: "#58739B" }}>
          <GraduationCap className="w-5 h-5" strokeWidth={1.7} />
        </div>
      );
    case "Spiritual":
    case "SPIRITUAL":
      return (
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#F3ECE0", color: "#8B714E" }}>
          <Moon className="w-5 h-5" strokeWidth={1.7} />
        </div>
      );
    case "Professional":
    case "PROFESSIONAL":
      return (
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#E7EFEA", color: "#587162" }}>
          <Briefcase className="w-5 h-5" strokeWidth={1.7} />
        </div>
      );
    case "Reading":
    case "PERSONAL":
      return (
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#F1E8EC", color: "#856674" }}>
          <BookOpen className="w-5 h-5" strokeWidth={1.7} />
        </div>
      );
    default:
      return (
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#E9F0EA", color: "#5E6E58" }}>
          <Leaf className="w-5 h-5" strokeWidth={1.7} />
        </div>
      );
  }
}

// ==========================================
// Main App Component
// ==========================================

export default function App() {
  // Navigation state
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [subScreen, setSubScreen] = useState<SubScreen>("none");
  const [plannerView, setPlannerView] = useState<PlannerView>("month");
  const [surrenderCat, setSurrenderCat] = useState<SurrenderCategory>("control");

  // Persisted Preferences & Data
  const [userName, setUserName] = useLocalStorage("surrender_name", "Amina");
  const [theme, setTheme] = useLocalStorage<ThemeName>("surrender_theme", "sand");
  const [mode, setMode] = useLocalStorage<ColorMode>("surrender_mode", "light");
  const [lang, setLang] = useLocalStorage<Lang>("surrender_lang", "en");
  const [lightDay, setLightDay] = useLocalStorage("surrender_lightday", false);

  const [priorities, setPriorities] = useLocalStorage<PriorityItem[]>("surrender_priorities", INITIAL_PRIORITIES);
  const [events, setEvents] = useLocalStorage<CalendarEvent[]>("surrender_events", INITIAL_EVENTS);
  const [selectedDay, setSelectedDay] = useState<number>(14);
  const [dayIntention, setDayIntention] = useLocalStorage("surrender_day_intention", "Move with focus, not force.");
  const [yearIntention, setYearIntention] = useLocalStorage(
    "surrender_year_intention",
    "To become more grounded in faith, capable in my work, and gentle with myself."
  );
  const [goals, setGoals] = useLocalStorage<GoalItem[]>("surrender_goals", INITIAL_GOALS);
  const [habits, setHabits] = useLocalStorage<HabitItem[]>("surrender_habits", INITIAL_HABITS);
  const [surrenderItems, setSurrenderItems] = useLocalStorage<SurrenderItems>("surrender_items", INITIAL_SURRENDER);
  const [promptIndex, setPromptIndex] = useLocalStorage("surrender_prompt_idx", 0);
  const [markedWritten, setMarkedWritten] = useLocalStorage("surrender_written", false);
  const [reminders, setReminders] = useLocalStorage<ReminderState>("surrender_reminders", {
    gentle: true,
    daily: true,
    weekly: true,
    monthly: false,
  });

  // UI Temporary States
  const [newConcern, setNewConcern] = useState("");
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventTime, setNewEventTime] = useState("15:00");
  const [editingYearIntention, setEditingYearIntention] = useState(false);
  const [editingDayIntention, setEditingDayIntention] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Guided Timer State (5 minutes = 300s)
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const t = COPY[lang];
  const currentVars = THEMES[theme][mode];

  // Auto-scroll to top when changing screen
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
  }, [activeTab, subScreen]);

  // Timer countdown effect
  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) {
      if (secondsLeft === 0 && timerRunning) setTimerRunning(false);
      return;
    }
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  // Toggle Speech API / Calm breathing audio cue
  const toggleAudioPause = () => {
    if (isSpeaking) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        const utterance = new SpeechSynthesisUtterance(
          lang === "en"
            ? "Take a slow breath in. Name what weighs on your heart. Place it gently where it belongs. You are responsible for the effort, and at peace with the outcome."
            : "Prends une lente inspiration. Nomme ce qui pèse sur ton cœur. Dépose-le doucement là où il appartient. Tu es responsable de l'effort, et en paix avec le résultat."
        );
        utterance.rate = 0.85;
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      } catch {
        setTimeout(() => setIsSpeaking(false), 6000);
      }
    } else {
      setTimeout(() => setIsSpeaking(false), 6000);
    }
  };

  // Derived Metrics
  const completedHabitsToday = useMemo(() => habits.filter((h) => h.days[3]).length, [habits]);
  const totalHabitDays = useMemo(() => {
    const activeDayCols = [0, 1, 2, 3, 4, 5, 6].filter((col) => habits.some((h) => h.days[col]));
    return activeDayCols.length;
  }, [habits]);

  const togglePriority = (id: string) => {
    setPriorities((prev) => prev.map((p) => (p.id === id ? { ...p, done: !p.done } : p)));
  };

  const toggleHabitDay = (habitId: string, dayIdx: number) => {
    setHabits((prev) =>
      prev.map((h) =>
        h.id === habitId
          ? { ...h, days: h.days.map((d, idx) => (idx === dayIdx ? !d : d)) }
          : h
      )
    );
  };

  const handleAddConcern = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newConcern.trim();
    if (!clean) return;
    setSurrenderItems((prev) => ({
      ...prev,
      [surrenderCat]: [...prev[surrenderCat], clean],
    }));
    setNewConcern("");
  };

  const handleRemoveConcern = (idx: number) => {
    setSurrenderItems((prev) => ({
      ...prev,
      [surrenderCat]: prev[surrenderCat].filter((_, i) => i !== idx),
    }));
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newEventTitle.trim();
    if (!title) return;
    setEvents((prev) => [
      ...prev,
      {
        id: `e-${Date.now()}`,
        day: selectedDay,
        time: newEventTime || "15:00",
        title,
        subtitle: "Personal · 45 min",
        color: "var(--accent)",
      },
    ]);
    setNewEventTitle("");
    setShowAddEvent(false);
    showToast(lang === "en" ? "Event added gently" : "Événement ajouté");
  };

  const handleIncrementGoal = (id: string) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== id) return g;
        if (g.unit === "%") return { ...g, current: g.current >= 100 ? 0 : Math.min(100, g.current + 5) };
        return { ...g, current: g.current >= g.total ? 0 : g.current + 1 };
      })
    );
  };

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  // Calendar Grid for January 2027 (starts on Friday: 4 empty slots Mon-Thu)
  const janDays = Array.from({ length: 31 }, (_, i) => i + 1);
  const leadingBlanks = 4; // Jan 1, 2027 is a Friday

  const surrenderCardCopy: Record<
    SurrenderCategory,
    { label: string; headline: string; question: string; icon: React.ReactNode }
  > = {
    control: {
      label: lang === "en" ? "CONTROL" : "CONTRÔLE",
      headline: lang === "en" ? "I can act directly" : "Je peux agir directement",
      question: lang === "en" ? "What is one small action I can take?" : "Quelle petite action puis-je poser ?",
      icon: <Target className="w-6 h-6" strokeWidth={1.6} />,
    },
    influence: {
      label: lang === "en" ? "INFLUENCE" : "INFLUENCE",
      headline: lang === "en" ? "I can shape gently" : "Je peux influencer avec douceur",
      question: lang === "en" ? "How do I want to show up here?" : "Comment ai-je envie d'être présente ici ?",
      icon: <Sparkles className="w-6 h-6" strokeWidth={1.6} />,
    },
    release: {
      label: lang === "en" ? "RELEASE" : "LÂCHER-PRISE",
      headline: lang === "en" ? "Not mine to carry" : "Pas à moi de porter",
      question: lang === "en" ? "Can I place this in trust today?" : "Puis-je déposer ceci avec confiance ?",
      icon: <Leaf className="w-6 h-6" strokeWidth={1.6} />,
    },
  };

  const visiblePriorities = lightDay ? priorities.slice(0, 1) : priorities;

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center sm:py-6"
      style={{
        backgroundColor: mode === "light" ? "#EAE3D7" : "#0A0807",
        ...(currentVars as React.CSSProperties),
      }}
    >
      {/* Google Fonts & Custom Utility Styles */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Inter:wght@400;500;600&display=swap');
        .font-serif-display { font-family: 'Cormorant Garamond', Georgia, serif; }
        .font-sans-body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* Mobile App Frame (max-width 430px) */}
      <div
        className="font-sans-body relative w-full max-w-[430px] h-[100dvh] sm:h-[850px] sm:rounded-[38px] overflow-hidden flex flex-col shadow-2xl transition-colors duration-300"
        style={{
          backgroundColor: "var(--bg)",
          color: "var(--text)",
          border: "1px solid var(--border)",
        }}
      >
        {/* Scrollable Content Area */}
        <div
          ref={scrollRef}
          className={`flex-1 overflow-y-auto no-scrollbar px-5 pt-7 ${
            subScreen === "guided" ? "pb-10" : "pb-28"
          }`}
        >
          {/* Toast Feedback */}
          {toast && (
            <div
              className="fixed sm:absolute top-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-xs font-medium shadow-lg transition-all"
              style={{ backgroundColor: "var(--hero)", color: "var(--hero-text)" }}
            >
              {toast}
            </div>
          )}

          {/* ==========================================
              SUB-SCREEN: GUIDED 5-MINUTE REFLECTION
              ========================================== */}
          {subScreen === "guided" && (
            <div className="flex flex-col min-h-full justify-between">
              <div>
                {/* Header */}
                <div className="flex items-start gap-3 mb-7">
                  <button
                    onClick={() => {
                      setTimerRunning(false);
                      setSubScreen("none");
                    }}
                    className="p-2 -ml-2 mt-1 rounded-full transition-opacity hover:opacity-70"
                    style={{ color: "var(--espresso)" }}
                    aria-label="Back"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <p
                      className="text-[10.5px] font-semibold tracking-[0.14em] uppercase"
                      style={{ color: "var(--accent)" }}
                    >
                      DAILY · EVENING RELEASE
                    </p>
                    <h1 className="font-serif-display text-[32px] leading-tight mt-0.5">
                      {t.quietFive}
                    </h1>
                  </div>
                </div>

                {/* Divider Text */}
                <div className="flex items-center gap-3 mb-6">
                  <div className="h-[1px] flex-1" style={{ backgroundColor: "var(--border)" }} />
                  <span
                    className="text-[9.5px] font-semibold tracking-[0.16em] uppercase"
                    style={{ color: "var(--muted)" }}
                  >
                    {t.writeInNotebook}
                  </span>
                  <div className="h-[1px] flex-1" style={{ backgroundColor: "var(--border)" }} />
                </div>

                {/* Prompt Card */}
                <div
                  className="rounded-[24px] p-6 mb-10 border relative"
                  style={{
                    backgroundColor: "var(--inset)",
                    borderColor: "var(--border)",
                  }}
                >
                  <p
                    className="text-[10px] font-semibold tracking-[0.15em] uppercase text-center mb-3"
                    style={{ color: "var(--muted)" }}
                  >
                    {t.tonightsPrompt}
                  </p>
                  <Sparkles
                    className="w-4 h-4 absolute top-11 left-5"
                    style={{ color: "var(--accent)" }}
                  />
                  <p className="font-serif-display text-[22px] leading-snug text-center px-3">
                    {PROMPTS[promptIndex % PROMPTS.length]}
                  </p>
                </div>

                {/* Countdown Timer Ring */}
                <div className="flex flex-col items-center justify-center my-8">
                  <div className="relative w-52 h-52 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 180 180">
                      <circle
                        cx="90"
                        cy="90"
                        r="82"
                        fill="none"
                        stroke="var(--border)"
                        strokeWidth="2.5"
                      />
                      <circle
                        cx="90"
                        cy="90"
                        r="82"
                        fill="none"
                        stroke="var(--accent)"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 82}
                        strokeDashoffset={
                          2 * Math.PI * 82 * (1 - secondsLeft / 300)
                        }
                        className="transition-all duration-1000 ease-linear"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-serif-display text-[52px] tracking-tight leading-none">
                        {formatTimer(secondsLeft)}
                      </span>
                      <span className="text-xs mt-2" style={{ color: "var(--muted)" }}>
                        {secondsLeft === 0
                          ? lang === "en"
                            ? "Complete in peace"
                            : "Terminé en paix"
                          : timerRunning
                          ? lang === "en"
                            ? "Breathe & write..."
                            : "Respire & écris..."
                          : t.readyWhenYouAre}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-6 space-y-3 text-center">
                <button
                  onClick={() => {
                    if (secondsLeft === 0) setSecondsLeft(300);
                    setTimerRunning((r) => !r);
                  }}
                  className="w-full py-4 rounded-full font-medium text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.98] shadow-sm"
                  style={{
                    backgroundColor: "var(--hero)",
                    color: "var(--hero-text)",
                  }}
                >
                  {timerRunning ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" /> {t.pause}
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" /> {t.beginFive}
                    </>
                  )}
                </button>
                <button
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(300);
                  }}
                  className="text-xs font-medium py-1.5 px-4 transition-opacity hover:opacity-70"
                  style={{ color: "var(--muted)" }}
                >
                  {t.reset}
                </button>
                <p
                  className="text-[11px] leading-relaxed pt-3 px-4"
                  style={{ color: "var(--muted)" }}
                >
                  {t.noWordsSaved}
                </p>
              </div>
            </div>
          )}

          {/* ==========================================
              SUB-SCREEN: SETTINGS
              ========================================== */}
          {subScreen === "settings" && (
            <div className="space-y-6">
              <div className="flex items-start gap-3">
                <button
                  onClick={() => setSubScreen("none")}
                  className="p-2 -ml-2 mt-1 rounded-full hover:opacity-70"
                  style={{ color: "var(--espresso)" }}
                  aria-label="Back"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div>
                  <p
                    className="text-[10.5px] font-semibold tracking-[0.14em] uppercase"
                    style={{ color: "var(--accent)" }}
                  >
                    {t.settingsHeader}
                  </p>
                  <h1 className="font-serif-display text-[32px] leading-tight mt-0.5">
                    {t.settingsTitle}
                  </h1>
                </div>
              </div>

              {/* Profile Card */}
              <div
                className="rounded-[20px] p-4 border flex items-center justify-between"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--border)",
                }}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center font-serif-display text-2xl"
                    style={{
                      backgroundColor: "var(--hero)",
                      color: "var(--hero-text)",
                    }}
                  >
                    {(userName[0] || "A").toUpperCase()}
                  </div>
                  <div>
                    {editingName ? (
                      <input
                        autoFocus
                        value={userName}
                        onChange={(e) => setUserName(e.target.value)}
                        onBlur={() => setEditingName(false)}
                        onKeyDown={(e) => e.key === "Enter" && setEditingName(false)}
                        className="font-serif-display text-xl bg-transparent border-b outline-none w-36"
                        style={{ borderColor: "var(--accent)", color: "var(--text)" }}
                      />
                    ) : (
                      <p className="font-serif-display text-[22px] leading-tight">
                        {userName}
                      </p>
                    )}
                    <p
                      className="text-[10px] tracking-[0.14em] uppercase mt-0.5"
                      style={{ color: "var(--muted)" }}
                    >
                      SURRENDER · 2027
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setEditingName((v) => !v)}
                  className="p-2 rounded-full hover:opacity-70"
                  style={{ color: "var(--muted)" }}
                  aria-label="Edit name"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>

              {/* Personalization & Connections */}
              <div>
                <p
                  className="text-[10.5px] font-semibold tracking-[0.14em] uppercase mb-2.5 px-1"
                  style={{ color: "var(--accent)" }}
                >
                  {t.personalization}
                </p>
                <div
                  className="rounded-[20px] border overflow-hidden divide-y"
                  style={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                  }}
                >
                  {/* Theme Customization */}
                  <div className="p-4 space-y-3" style={{ borderColor: "var(--border)" }}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Sun className="w-4 h-4" style={{ color: "var(--accent)" }} />
                        <div>
                          <p className="text-sm font-medium">{t.themeCustomization}</p>
                          <p className="text-xs" style={{ color: "var(--muted)" }}>
                            {THEMES[theme].label} · {mode === "light" ? "Light" : "Dark"}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setMode((m) => (m === "light" ? "dark" : "light"))}
                        className="px-3 py-1 rounded-full text-[11px] font-medium border"
                        style={{
                          backgroundColor: "var(--inset)",
                          borderColor: "var(--border)",
                          color: "var(--espresso)",
                        }}
                      >
                        {mode === "light" ? "Light" : "Dark"}
                      </button>
                    </div>
                    <div className="flex gap-2">
                      {(Object.keys(THEMES) as ThemeName[]).map((th) => (
                        <button
                          key={th}
                          onClick={() => setTheme(th)}
                          className="flex-1 py-1.5 rounded-full text-xs font-medium border transition-all"
                          style={{
                            backgroundColor: theme === th ? "var(--hero)" : "transparent",
                            color: theme === th ? "var(--hero-text)" : "var(--muted)",
                            borderColor: theme === th ? "var(--hero)" : "var(--border)",
                          }}
                        >
                          {THEMES[th].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Android Calendar */}
                  <button
                    onClick={() => showToast(lang === "en" ? "Read-only sample calendar active" : "Calendrier aperçu actif")}
                    className="w-full p-4 flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Calendar className="w-4 h-4" style={{ color: "var(--accent)" }} />
                      <div>
                        <p className="text-sm font-medium">{t.androidCalendar}</p>
                        <p className="text-xs" style={{ color: "var(--muted)" }}>
                          {t.connectionPreview}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4" style={{ color: "var(--muted)" }} />
                  </button>
                </div>
              </div>

              {/* Language */}
              <div
                className="rounded-[20px] p-4 border flex items-center justify-between"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--border)",
                }}
              >
                <span className="text-sm font-medium">{t.language}</span>
                <div className="flex gap-1.5">
                  {(["en", "fr"] as Lang[]).map((l) => (
                    <button
                      key={l}
                      onClick={() => setLang(l)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold uppercase border transition-all"
                      style={{
                        backgroundColor: lang === l ? "var(--inset)" : "transparent",
                        borderColor: lang === l ? "var(--accent)" : "var(--border)",
                        color: lang === l ? "var(--espresso)" : "var(--muted)",
                      }}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reminders */}
              <div>
                <p
                  className="text-[10.5px] font-semibold tracking-[0.14em] uppercase mb-2.5 px-1"
                  style={{ color: "var(--accent)" }}
                >
                  {t.reminders}
                </p>
                <div
                  className="rounded-[20px] border divide-y overflow-hidden"
                  style={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                  }}
                >
                  {[
                    { key: "gentle" as const, icon: Bell, label: t.gentleReminders, sub: t.gentleRemindersSub },
                    { key: "daily" as const, icon: Moon, label: t.dailyReflection, sub: "21:15" },
                    { key: "weekly" as const, icon: Calendar, label: t.weeklyReview, sub: "Sunday · 6:00 PM" },
                    { key: "monthly" as const, icon: Target, label: t.monthlyReflection, sub: "Last Sunday · 10:00 AM" },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = reminders[item.key];
                    return (
                      <div
                        key={item.key}
                        className="p-4 flex items-center justify-between"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <div className="flex items-center gap-3">
                          <Icon className="w-4 h-4" style={{ color: "var(--accent)" }} />
                          <div>
                            <p className="text-sm font-medium">{item.label}</p>
                            <p className="text-xs" style={{ color: "var(--muted)" }}>
                              {item.sub}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() =>
                            setReminders((r) => ({ ...r, [item.key]: !r[item.key] }))
                          }
                          className="w-11 h-6 rounded-full p-0.5 transition-colors flex items-center"
                          style={{
                            backgroundColor: active ? "var(--sage)" : "var(--inset)",
                            justifyContent: active ? "flex-end" : "flex-start",
                          }}
                          aria-label={item.label}
                        >
                          <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==========================================
              SUB-SCREEN: HABITS & ROUTINES
              ========================================== */}
          {subScreen === "habits" && (
            <div className="space-y-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => setSubScreen("none")}
                    className="p-2 -ml-2 mt-1 rounded-full hover:opacity-70"
                    style={{ color: "var(--espresso)" }}
                    aria-label="Back"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <p
                      className="text-[10.5px] font-semibold tracking-[0.14em] uppercase"
                      style={{ color: "var(--accent)" }}
                    >
                      {t.habitsHeader}
                    </p>
                    <h1 className="font-serif-display text-[32px] leading-tight mt-0.5">
                      {t.habitsTitle}
                    </h1>
                  </div>
                </div>
                <button
                  onClick={() => setSubScreen("settings")}
                  className="w-10 h-10 rounded-full border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    color: "var(--espresso)",
                  }}
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>

              {/* Planner week title */}
              <div className="text-center">
                <p
                  className="text-[10px] font-semibold tracking-[0.15em] uppercase"
                  style={{ color: "var(--muted)" }}
                >
                  PLANNER WEEK
                </p>
                <p className="font-serif-display text-xl mt-0.5">January 11–17</p>
              </div>

              {/* Summary card */}
              <div
                className="rounded-[22px] p-5 border flex items-center gap-4"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--border)",
                }}
              >
                <Leaf className="w-6 h-6 shrink-0" style={{ color: "var(--espresso)" }} strokeWidth={1.6} />
                <div>
                  <p
                    className="text-[10px] font-semibold tracking-[0.14em] uppercase"
                    style={{ color: "var(--accent)" }}
                  >
                    {t.atYourOwnPace}
                  </p>
                  <p className="font-serif-display text-2xl mt-0.5">
                    {totalHabitDays} days this week
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                    {t.everyReturnCounts}
                  </p>
                </div>
              </div>

              {/* Resume gently button */}
              <button
                onClick={() => showToast(lang === "en" ? "Welcome back, gently." : "Bienvenue, en douceur.")}
                className="w-full py-3 rounded-2xl border border-dashed text-sm font-medium flex items-center justify-center gap-2 transition-opacity hover:opacity-80"
                style={{
                  borderColor: "var(--border)",
                  color: "var(--espresso)",
                  backgroundColor: "rgba(255,255,255,0.25)",
                }}
              >
                <Leaf className="w-4 h-4" /> {t.resumeGently}
              </button>

              {/* Weekly Grid */}
              <div className="space-y-2">
                {/* Day Headers */}
                <div className="grid grid-cols-[1fr_repeat(7,28px)] items-center gap-1 px-1 pb-1">
                  <div />
                  {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                    <div
                      key={i}
                      className="w-6 h-6 mx-auto rounded-full flex items-center justify-center text-[11px] font-medium"
                      style={{
                        backgroundColor: i === 3 ? "var(--hero)" : "transparent",
                        color: i === 3 ? "var(--hero-text)" : "var(--muted)",
                      }}
                    >
                      {d}
                    </div>
                  ))}
                </div>

                {/* Habit Rows */}
                <div className="divide-y" style={{ borderColor: "var(--border)" }}>
                  {habits.map((h) => (
                    <div
                      key={h.id}
                      className="grid grid-cols-[1fr_repeat(7,28px)] items-center gap-1 py-3.5"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <div className="flex items-center gap-2.5 pr-1 min-w-0">
                        <CategoryBadgeIcon category={h.category} />
                        <span className="text-[13px] font-medium truncate">{h.name}</span>
                      </div>
                      {h.days.map((done, i) => (
                        <button
                          key={i}
                          onClick={() => toggleHabitDay(h.id, i)}
                          className="w-6 h-6 mx-auto rounded-lg flex items-center justify-center transition-all active:scale-90 border"
                          style={{
                            backgroundColor: done ? "var(--sage)" : "transparent",
                            borderColor: done ? "var(--sage)" : "var(--border)",
                            color: "#fff",
                          }}
                          aria-label={`${h.name} day ${i + 1}`}
                        >
                          {done ? (
                            <Check className="w-3.5 h-3.5" strokeWidth={2.6} />
                          ) : (
                            <span
                              className="w-2.5 h-2.5 rounded-full border"
                              style={{ borderColor: "var(--border)" }}
                            />
                          )}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {/* Encouragement Banner */}
              <div
                className="rounded-[20px] p-4 flex items-start gap-3"
                style={{ backgroundColor: "var(--sage-soft)" }}
              >
                <Heart className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "var(--sage)" }} />
                <div>
                  <p className="text-xs font-semibold" style={{ color: "var(--text)" }}>
                    {t.missedDayBanner}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                    {t.missedDaySub}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ==========================================
              MAIN TAB 1: HOME
              ========================================== */}
          {subScreen === "none" && activeTab === "home" && (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <p
                    className="text-[10.5px] font-semibold tracking-[0.14em] uppercase"
                    style={{ color: "var(--accent)" }}
                  >
                    {t.dateHeader}
                  </p>
                  <h1 className="font-serif-display text-[32px] leading-tight mt-0.5">
                    {t.greeting}, {userName}
                  </h1>
                </div>
                <button
                  onClick={() => setSubScreen("settings")}
                  className="w-10 h-10 rounded-full border flex items-center justify-center shrink-0 transition-opacity hover:opacity-75"
                  style={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    color: "var(--espresso)",
                  }}
                  aria-label="Settings"
                >
                  <Settings className="w-4 h-4" strokeWidth={1.7} />
                </button>
              </div>

              {/* Light day toggle */}
              <div className="flex items-center justify-end gap-2.5 -mt-2">
                <span className="text-xs font-medium" style={{ color: "var(--muted)" }}>
                  {t.lightDay}
                </span>
                <button
                  onClick={() => setLightDay((v) => !v)}
                  className="w-11 h-6 rounded-full p-0.5 transition-colors flex items-center border"
                  style={{
                    backgroundColor: lightDay ? "var(--sage)" : "var(--inset)",
                    borderColor: "var(--border)",
                    justifyContent: lightDay ? "flex-end" : "flex-start",
                  }}
                  aria-label="Toggle Light day"
                >
                  <span className="w-4.5 h-4.5 rounded-full bg-white shadow-sm block w-[18px] h-[18px]" />
                </button>
              </div>

              {/* Dark Espresso Hero Card */}
              <div
                className="rounded-[28px] p-6 relative overflow-hidden shadow-md"
                style={{
                  backgroundColor: "var(--hero)",
                  color: "var(--hero-text)",
                }}
              >
                {/* Decorative concentric arcs top-right */}
                <svg
                  className="absolute -top-10 -right-10 w-44 h-44 pointer-events-none opacity-20"
                  viewBox="0 0 160 160"
                  fill="none"
                >
                  <circle cx="110" cy="50" r="46" stroke="currentColor" strokeWidth="14" />
                  <circle cx="110" cy="50" r="76" stroke="currentColor" strokeWidth="10" />
                </svg>

                <p
                  className="text-[10.5px] font-semibold tracking-[0.18em] uppercase"
                  style={{ color: "var(--hero-muted)" }}
                >
                  {t.themeYear}
                </p>
                <div className="flex items-baseline gap-2.5 mt-1.5">
                  <h2 className="font-serif-display text-[36px] tracking-[0.04em] leading-none">
                    SURRENDER
                  </h2>
                  <span
                    className="font-serif-display text-sm tracking-widest"
                    style={{ color: "var(--hero-muted)" }}
                  >
                    2027
                  </span>
                </div>

                <div className="font-serif-display text-[19px] leading-snug mt-5 space-y-0.5 opacity-95">
                  <p>{t.heroSub1}</p>
                  <p>{t.heroSub2}</p>
                </div>

                {/* Progress bar */}
                <div className="mt-6 h-[3px] w-full rounded-full overflow-hidden bg-white/15">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: "26%", backgroundColor: "var(--accent)" }}
                  />
                </div>
              </div>

              {/* Today's Priorities */}
              <div>
                <div className="flex items-baseline justify-between mb-3">
                  <h2 className="font-serif-display text-[26px] leading-none">
                    {t.todaysPriorities}
                  </h2>
                  <span className="text-xs" style={{ color: "var(--muted)" }}>
                    {visiblePriorities.length} {t.gentleSteps}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {visiblePriorities.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => togglePriority(p.id)}
                      className="w-full rounded-[20px] p-3.5 border flex items-center gap-3.5 text-left transition-all active:scale-[0.99]"
                      style={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                      }}
                    >
                      <CategoryBadgeIcon category={p.category} />
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-[14px] font-medium leading-snug truncate ${
                            p.done ? "line-through opacity-55" : ""
                          }`}
                        >
                          {p.title}
                        </p>
                        <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                          {p.category} · {p.time}
                        </p>
                      </div>
                      <div
                        className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors"
                        style={{
                          backgroundColor: p.done ? "var(--sage)" : "transparent",
                          borderColor: p.done ? "var(--sage)" : "var(--border)",
                          color: "#fff",
                        }}
                      >
                        {p.done && <Check className="w-3.5 h-3.5" strokeWidth={2.6} />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Bottom 2-Column Summary Cards */}
              {!lightDay && (
                <div className="grid grid-cols-2 gap-3.5">
                  {/* Habits Card */}
                  <button
                    onClick={() => setSubScreen("habits")}
                    className="rounded-[22px] p-4 border text-left flex flex-col items-center transition-transform active:scale-[0.98]"
                    style={{
                      backgroundColor: "var(--surface)",
                      borderColor: "var(--border)",
                    }}
                  >
                    <div className="w-full flex items-center gap-2 mb-3">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: "var(--inset)", color: "var(--espresso)" }}
                      >
                        <Repeat className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[13px] font-semibold">{t.habits}</span>
                    </div>
                    <div className="relative w-16 h-16 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          fill="none"
                          stroke="var(--inset)"
                          strokeWidth="4.5"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          fill="none"
                          stroke="var(--accent)"
                          strokeWidth="4.5"
                          strokeLinecap="round"
                          strokeDasharray={2 * Math.PI * 26}
                          strokeDashoffset={
                            2 * Math.PI * 26 * (1 - completedHabitsToday / 4)
                          }
                        />
                      </svg>
                      <span className="absolute font-serif-display text-lg">
                        {completedHabitsToday}/4
                      </span>
                    </div>
                    <span className="text-[11px] mt-2" style={{ color: "var(--muted)" }}>
                      {t.checkIn}
                    </span>
                  </button>

                  {/* This Week Card */}
                  <button
                    onClick={() => setActiveTab("planner")}
                    className="rounded-[22px] p-4 border text-left flex flex-col justify-between transition-transform active:scale-[0.98]"
                    style={{
                      backgroundColor: "var(--surface)",
                      borderColor: "var(--border)",
                    }}
                  >
                    <div className="w-full flex items-center gap-2">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: "var(--inset)", color: "var(--espresso)" }}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[13px] font-semibold">{t.thisWeek}</span>
                    </div>

                    <div className="grid grid-cols-7 gap-1 my-3 text-center">
                      {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                        <div key={i} className="flex flex-col items-center gap-1.5">
                          <span className="text-[10px]" style={{ color: "var(--muted)" }}>
                            {d}
                          </span>
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{
                              backgroundColor:
                                i < 3
                                  ? "var(--sage)"
                                  : i === 3
                                  ? "var(--hero)"
                                  : "transparent",
                              border: i > 3 ? "1px solid var(--border)" : "none",
                            }}
                          />
                        </div>
                      ))}
                    </div>

                    <span
                      className="text-[11px] text-center w-full"
                      style={{ color: "var(--muted)" }}
                    >
                      {t.weeklyOverview}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ==========================================
              MAIN TAB 2: PLANNER
              ========================================== */}
          {subScreen === "none" && activeTab === "planner" && (
            <div className="space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <p
                    className="text-[10.5px] font-semibold tracking-[0.14em] uppercase"
                    style={{ color: "var(--accent)" }}
                  >
                    {t.plannerHeader}
                  </p>
                  <h1 className="font-serif-display text-[34px] leading-tight mt-0.5">
                    {t.plannerTitle}
                  </h1>
                </div>
                <button
                  onClick={() => showToast(lang === "en" ? "Gentle reminders enabled" : "Rappels doux actifs")}
                  className="w-10 h-10 rounded-full border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    color: "var(--espresso)",
                  }}
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" strokeWidth={1.7} />
                </button>
              </div>

              {/* Segmented Control */}
              <div
                className="p-1 rounded-2xl grid grid-cols-3"
                style={{ backgroundColor: "var(--inset)" }}
              >
                {(["month", "week", "day"] as PlannerView[]).map((v) => (
                  <button
                    key={v}
                    onClick={() => setPlannerView(v)}
                    className="py-2 rounded-xl text-xs font-medium capitalize transition-all"
                    style={{
                      backgroundColor: plannerView === v ? "var(--surface)" : "transparent",
                      color: plannerView === v ? "var(--text)" : "var(--muted)",
                      boxShadow: plannerView === v ? "0 1px 3px rgba(0,0,0,0.06)" : "none",
                    }}
                  >
                    {t[v]}
                  </button>
                ))}
              </div>

              {/* MONTH VIEW */}
              {plannerView === "month" && (
                <>
                  <div
                    className="rounded-[24px] p-5 border"
                    style={{
                      backgroundColor: "var(--surface)",
                      borderColor: "var(--border)",
                    }}
                  >
                    <div className="flex items-center justify-between mb-5">
                      <button
                        onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
                        className="w-8 h-8 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: "var(--inset)", color: "var(--espresso)" }}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <div className="font-serif-display text-xl">
                        January <span className="text-sm font-sans-body" style={{ color: "var(--muted)" }}>2027</span>
                      </div>
                      <button
                        onClick={() => setSelectedDay((d) => Math.min(31, d + 1))}
                        className="w-8 h-8 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: "var(--inset)", color: "var(--espresso)" }}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-y-2 text-center">
                      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                        <span
                          key={d}
                          className="text-[11px] font-medium mb-1"
                          style={{ color: "var(--muted)" }}
                        >
                          {d}
                        </span>
                      ))}
                      {Array.from({ length: leadingBlanks }).map((_, i) => (
                        <div key={`blank-${i}`} />
                      ))}
                      {janDays.map((day) => {
                        const isSelected = day === selectedDay;
                        const hasEvent = events.some((e) => e.day === day);
                        return (
                          <button
                            key={day}
                            onClick={() => setSelectedDay(day)}
                            className="w-9 h-9 mx-auto rounded-xl flex flex-col items-center justify-center text-xs font-medium relative transition-all"
                            style={{
                              backgroundColor: isSelected ? "var(--hero)" : "transparent",
                              color: isSelected ? "var(--hero-text)" : "var(--text)",
                            }}
                          >
                            <span>{day}</span>
                            {hasEvent && (
                              <span
                                className="w-1 h-1 rounded-full absolute bottom-1"
                                style={{
                                  backgroundColor: isSelected ? "var(--accent)" : "var(--sage)",
                                }}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Selected Day Header + Add button */}
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <p
                        className="text-[10px] font-semibold tracking-[0.14em] uppercase"
                        style={{ color: "var(--accent)" }}
                      >
                        THURSDAY
                      </p>
                      <h2 className="font-serif-display text-2xl">January {selectedDay}</h2>
                    </div>
                    <button
                      onClick={() => setShowAddEvent((s) => !s)}
                      className="w-10 h-10 rounded-full flex items-center justify-center shadow-sm transition-transform active:scale-95"
                      style={{
                        backgroundColor: "var(--hero)",
                        color: "var(--hero-text)",
                      }}
                      aria-label="Add event"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Inline Add Event Form */}
                  {showAddEvent && (
                    <form
                      onSubmit={handleAddEvent}
                      className="rounded-2xl p-3.5 border flex items-center gap-2"
                      style={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                      }}
                    >
                      <input
                        value={newEventTime}
                        onChange={(e) => setNewEventTime(e.target.value)}
                        className="w-16 text-xs bg-transparent border-b outline-none py-1"
                        style={{ borderColor: "var(--border)", color: "var(--muted)" }}
                      />
                      <input
                        autoFocus
                        placeholder="Event title..."
                        value={newEventTitle}
                        onChange={(e) => setNewEventTitle(e.target.value)}
                        className="flex-1 text-sm bg-transparent outline-none"
                        style={{ color: "var(--text)" }}
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-xl text-xs font-medium"
                        style={{ backgroundColor: "var(--hero)", color: "var(--hero-text)" }}
                      >
                        {t.add}
                      </button>
                    </form>
                  )}

                  {/* Timeline Events */}
                  <div className="space-y-3">
                    {events
                      .filter((e) => e.day === selectedDay || (selectedDay !== 14 && e.readOnly))
                      .map((ev) => (
                        <div
                          key={ev.id}
                          className={`rounded-2xl p-3.5 flex items-center gap-3.5 ${
                            ev.readOnly ? "border border-dashed" : ""
                          }`}
                          style={{
                            backgroundColor: ev.readOnly ? "var(--inset)" : "var(--surface)",
                            borderColor: "var(--border)",
                          }}
                        >
                          <span
                            className="text-xs font-medium w-10 shrink-0"
                            style={{ color: "var(--muted)" }}
                          >
                            {ev.time}
                          </span>
                          <div
                            className="w-[3px] h-9 rounded-full shrink-0"
                            style={{ backgroundColor: ev.color }}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold truncate">{ev.title}</p>
                            <p className="text-xs truncate" style={{ color: "var(--muted)" }}>
                              {ev.subtitle}
                            </p>
                          </div>
                          {ev.readOnly ? (
                            <span
                              className="text-[10px] font-medium px-2.5 py-1 rounded-full border shrink-0"
                              style={{
                                borderColor: "var(--border)",
                                color: "var(--muted)",
                                backgroundColor: "var(--surface)",
                              }}
                            >
                              Read-only
                            </span>
                          ) : (
                            <MoreHorizontal className="w-4 h-4 shrink-0" style={{ color: "var(--muted)" }} />
                          )}
                        </div>
                      ))}
                  </div>
                </>
              )}

              {/* WEEK VIEW */}
              {plannerView === "week" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-7 gap-1.5">
                    {[11, 12, 13, 14, 15, 16, 17].map((day, idx) => (
                      <button
                        key={day}
                        onClick={() => setSelectedDay(day)}
                        className="py-3 rounded-2xl border flex flex-col items-center gap-1"
                        style={{
                          backgroundColor: selectedDay === day ? "var(--hero)" : "var(--surface)",
                          color: selectedDay === day ? "var(--hero-text)" : "var(--text)",
                          borderColor: "var(--border)",
                        }}
                      >
                        <span className="text-[10px] opacity-70">
                          {["M", "T", "W", "T", "F", "S", "S"][idx]}
                        </span>
                        <span className="text-sm font-semibold">{day}</span>
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2.5">
                    {events.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-2xl p-4 border flex items-center gap-3"
                        style={{
                          backgroundColor: "var(--surface)",
                          borderColor: "var(--border)",
                        }}
                      >
                        <div className="w-1 h-8 rounded-full" style={{ backgroundColor: ev.color }} />
                        <div className="flex-1">
                          <p className="text-sm font-semibold">{ev.title}</p>
                          <p className="text-xs" style={{ color: "var(--muted)" }}>
                            Jan {ev.day} · {ev.time} · {ev.subtitle}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* DAY VIEW */}
              {plannerView === "day" && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
                      className="w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: "var(--inset)", color: "var(--espresso)" }}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="text-center">
                      <p
                        className="text-[10px] font-semibold tracking-[0.14em] uppercase"
                        style={{ color: "var(--accent)" }}
                      >
                        THURSDAY
                      </p>
                      <p className="font-serif-display text-xl">January {selectedDay}, 2027</p>
                    </div>
                    <button
                      onClick={() => setSelectedDay((d) => Math.min(31, d + 1))}
                      className="w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: "var(--inset)", color: "var(--espresso)" }}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Today's Intention */}
                  <div
                    className="rounded-2xl p-4 border flex items-center justify-between gap-3"
                    style={{
                      backgroundColor: "var(--inset)",
                      borderColor: "var(--border)",
                    }}
                  >
                    <div className="flex items-start gap-3 flex-1">
                      <Sun className="w-4 h-4 mt-1 shrink-0" style={{ color: "var(--accent)" }} />
                      <div className="flex-1">
                        <p
                          className="text-[9.5px] font-semibold tracking-[0.14em] uppercase"
                          style={{ color: "var(--muted)" }}
                        >
                          TODAY'S INTENTION
                        </p>
                        {editingDayIntention ? (
                          <input
                            autoFocus
                            value={dayIntention}
                            onChange={(e) => setDayIntention(e.target.value)}
                            onBlur={() => setEditingDayIntention(false)}
                            onKeyDown={(e) => e.key === "Enter" && setEditingDayIntention(false)}
                            className="font-serif-display text-lg bg-transparent border-b outline-none w-full"
                            style={{ borderColor: "var(--accent)" }}
                          />
                        ) : (
                          <p className="font-serif-display text-lg mt-0.5">{dayIntention}</p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => setEditingDayIntention((v) => !v)}
                      style={{ color: "var(--muted)" }}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Priorities Checklist */}
                  <div>
                    <h2 className="font-serif-display text-2xl mb-3">Priorities</h2>
                    <div className="space-y-2.5">
                      {priorities.map((p) => {
                        const badgeColors =
                          p.priority === "HIGH PRIORITY"
                            ? { bg: "#F4EBF1", text: "#8C5D7A" }
                            : p.priority === "LOW PRIORITY"
                            ? { bg: "#E7F2F0", text: "#4F7D76" }
                            : { bg: "#F2EFE7", text: "#857A60" };
                        return (
                          <button
                            key={p.id}
                            onClick={() => togglePriority(p.id)}
                            className="w-full rounded-2xl p-3.5 border flex items-start gap-3 text-left"
                            style={{
                              backgroundColor: "var(--surface)",
                              borderColor: "var(--border)",
                            }}
                          >
                            <div
                              className="w-5 h-5 mt-0.5 rounded-md border flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: p.done ? "var(--sage)" : "transparent",
                                borderColor: p.done ? "var(--sage)" : "var(--border)",
                                color: "#fff",
                              }}
                            >
                              {p.done && <Check className="w-3 h-3" strokeWidth={3} />}
                            </div>
                            <div className="flex-1">
                              <p
                                className={`text-sm font-medium ${
                                  p.done ? "line-through opacity-55" : ""
                                }`}
                              >
                                {p.title}
                              </p>
                              <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                                {p.category} · {p.time}
                              </p>
                              <span
                                className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[9px] font-semibold tracking-wider"
                                style={{
                                  backgroundColor: badgeColors.bg,
                                  color: badgeColors.text,
                                }}
                              >
                                {p.priority}
                              </span>
                            </div>
                            <MoreHorizontal className="w-4 h-4 mt-1" style={{ color: "var(--muted)" }} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==========================================
              MAIN TAB 3: GOALS
              ========================================== */}
          {subScreen === "none" && activeTab === "goals" && (
            <div className="space-y-6">
              <div className="flex items-start justify-between">
                <div>
                  <p
                    className="text-[10.5px] font-semibold tracking-[0.14em] uppercase"
                    style={{ color: "var(--accent)" }}
                  >
                    {t.goalsHeader}
                  </p>
                  <h1 className="font-serif-display text-[32px] leading-tight mt-0.5">
                    {t.goalsTitle}
                  </h1>
                </div>
                <button
                  onClick={() => setSubScreen("settings")}
                  className="w-10 h-10 rounded-full border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    color: "var(--espresso)",
                  }}
                >
                  <Settings className="w-4 h-4" strokeWidth={1.7} />
                </button>
              </div>

              {/* My Intention Card */}
              <div
                className="rounded-[22px] p-5 border flex items-start justify-between gap-3"
                style={{
                  backgroundColor: "var(--inset)",
                  borderColor: "var(--border)",
                }}
              >
                <div className="flex-1">
                  <p
                    className="text-[10px] font-semibold tracking-[0.14em] uppercase mb-2"
                    style={{ color: "var(--muted)" }}
                  >
                    {t.intentionLabel}
                  </p>
                  {editingYearIntention ? (
                    <textarea
                      autoFocus
                      rows={3}
                      value={yearIntention}
                      onChange={(e) => setYearIntention(e.target.value)}
                      onBlur={() => setEditingYearIntention(false)}
                      className="w-full font-serif-display text-[19px] leading-snug bg-transparent border-b outline-none resize-none"
                      style={{ borderColor: "var(--accent)" }}
                    />
                  ) : (
                    <p className="font-serif-display text-[19px] leading-snug">
                      {yearIntention}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => setEditingYearIntention((v) => !v)}
                  className="p-1.5 mt-4"
                  style={{ color: "var(--accent)" }}
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>

              {/* Current Season */}
              <div>
                <p
                  className="text-[10px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: "var(--muted)" }}
                >
                  {t.currentSeason}
                </p>
                <div className="flex items-baseline justify-between mt-0.5 mb-2">
                  <h2 className="font-serif-display text-2xl">Quarter 1 · Foundation</h2>
                  <span
                    className="text-[10px] font-semibold tracking-wider"
                    style={{ color: "var(--muted)" }}
                  >
                    JAN–MAR
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: "var(--inset)" }}>
                  <div className="h-full rounded-full" style={{ width: "36%", backgroundColor: "var(--accent)" }} />
                </div>
                <p className="text-[11px] mt-1.5" style={{ color: "var(--muted)" }}>
                  36% thoughtfully underway
                </p>
              </div>

              {/* Annual Goals */}
              <div>
                <div className="flex items-baseline justify-between mb-3">
                  <h2 className="font-serif-display text-[26px]">{t.annualGoals}</h2>
                  <span className="text-xs" style={{ color: "var(--muted)" }}>
                    {goals.length} intentions
                  </span>
                </div>

                <div className="space-y-3">
                  {goals.map((g) => {
                    const pct =
                      g.unit === "%" ? g.current : Math.round((g.current / g.total) * 100);
                    return (
                      <button
                        key={g.id}
                        onClick={() => handleIncrementGoal(g.id)}
                        className="w-full rounded-[20px] p-4 border text-left transition-transform active:scale-[0.99]"
                        style={{
                          backgroundColor: "var(--surface)",
                          borderColor: "var(--border)",
                        }}
                      >
                        <div className="flex items-center gap-3.5">
                          <CategoryBadgeIcon category={g.category} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline justify-between">
                              <p
                                className="text-[9.5px] font-semibold tracking-[0.14em]"
                                style={{ color: "var(--muted)" }}
                              >
                                {g.category}
                              </p>
                              <span className="font-serif-display text-lg" style={{ color: "var(--espresso)" }}>
                                {pct}%
                              </span>
                            </div>
                            <p className="text-[14px] font-semibold truncate -mt-0.5">
                              {g.title}
                            </p>
                            <div
                              className="h-1 w-full rounded-full overflow-hidden mt-2"
                              style={{ backgroundColor: "var(--inset)" }}
                            >
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: "var(--accent)",
                                }}
                              />
                            </div>
                            <p className="text-[11px] mt-1.5" style={{ color: "var(--muted)" }}>
                              {g.sublabel ? g.sublabel : `${g.current} of ${g.total} ${g.unit}`}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* View Habits & Routines link */}
              <button
                onClick={() => setSubScreen("habits")}
                className="w-full rounded-2xl p-4 border flex items-center justify-between transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--border)",
                }}
              >
                <div className="flex items-center gap-3">
                  <Repeat className="w-4 h-4" style={{ color: "var(--espresso)" }} />
                  <span className="text-sm font-medium">{t.viewHabits}</span>
                </div>
                <ChevronRight className="w-4 h-4" style={{ color: "var(--muted)" }} />
              </button>
            </div>
          )}

          {/* ==========================================
              MAIN TAB 4: SURRENDER
              ========================================== */}
          {subScreen === "none" && activeTab === "surrender" && (
            <div className="space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <p
                    className="text-[10.5px] font-semibold tracking-[0.14em] uppercase"
                    style={{ color: "var(--accent)" }}
                  >
                    {t.surrenderHeader}
                  </p>
                  <h1 className="font-serif-display text-[32px] leading-tight mt-0.5">
                    {t.surrenderTitle}
                  </h1>
                </div>
                <button
                  onClick={() => setSubScreen("settings")}
                  className="w-10 h-10 rounded-full border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    color: "var(--espresso)",
                  }}
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs leading-relaxed -mt-2" style={{ color: "var(--muted)" }}>
                {t.surrenderSub}
              </p>

              {/* Segmented Control */}
              <div
                className="p-1 rounded-2xl grid grid-cols-3 text-[10.5px] font-semibold tracking-wider"
                style={{ backgroundColor: "var(--inset)" }}
              >
                {(
                  [
                    { id: "control", label: "01 CONTROL" },
                    { id: "influence", label: "02 INFLUENCE" },
                    { id: "release", label: "03 RELEASE" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setSurrenderCat(tab.id)}
                    className="py-2 rounded-xl transition-all"
                    style={{
                      backgroundColor: surrenderCat === tab.id ? "var(--surface)" : "transparent",
                      color: surrenderCat === tab.id ? "var(--espresso)" : "var(--muted)",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Dynamic Espresso Hero Card */}
              <div
                className="rounded-[26px] p-6 shadow-md"
                style={{ backgroundColor: "var(--hero)", color: "var(--hero-text)" }}
              >
                <div className="w-11 h-11 rounded-full border border-white/25 flex items-center justify-center mb-5 opacity-90">
                  {surrenderCardCopy[surrenderCat].icon}
                </div>
                <p
                  className="text-[10px] font-semibold tracking-[0.16em] uppercase"
                  style={{ color: "var(--hero-muted)" }}
                >
                  {surrenderCardCopy[surrenderCat].label}
                </p>
                <h2 className="font-serif-display text-[28px] leading-tight mt-1">
                  {surrenderCardCopy[surrenderCat].headline}
                </h2>
                <div className="h-[1px] w-full bg-white/15 my-4" />
                <p className="font-serif-display text-[17px] opacity-90">
                  {surrenderCardCopy[surrenderCat].question}
                </p>
              </div>

              {/* Numbered List */}
              <div>
                <h2 className="font-serif-display text-2xl mb-2">{t.whatBelongsHere}</h2>
                <div className="divide-y" style={{ borderColor: "var(--border)" }}>
                  {surrenderItems[surrenderCat].map((item, idx) => (
                    <div
                      key={`${surrenderCat}-${idx}`}
                      className="py-3.5 flex items-center gap-3.5"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <span className="font-serif-display text-sm w-5" style={{ color: "var(--muted)" }}>
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="text-[13.5px] flex-1">{item}</span>
                      <button
                        onClick={() => handleRemoveConcern(idx)}
                        className="p-1 opacity-50 hover:opacity-100"
                        aria-label="Remove item"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add Concern Form */}
              <form
                onSubmit={handleAddConcern}
                className="rounded-2xl p-2 pl-4 border border-dashed flex items-center gap-2"
                style={{ borderColor: "var(--border)" }}
              >
                <Plus className="w-4 h-4 shrink-0" style={{ color: "var(--muted)" }} />
                <input
                  value={newConcern}
                  onChange={(e) => setNewConcern(e.target.value)}
                  placeholder={t.addConcern}
                  className="flex-1 text-xs bg-transparent outline-none py-1.5"
                  style={{ color: "var(--text)" }}
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-medium"
                  style={{ backgroundColor: "var(--hero)", color: "var(--hero-text)" }}
                >
                  {t.add}
                </button>
              </form>

              {/* Soft Sage Audio Pause Card */}
              <div
                className="rounded-2xl p-4 flex items-center justify-between gap-3"
                style={{ backgroundColor: "var(--sage-soft)" }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-full border flex items-center justify-center ${
                      isSpeaking ? "animate-pulse" : ""
                    }`}
                    style={{ borderColor: "var(--sage)", color: "var(--sage)" }}
                  >
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <p
                      className="text-[10px] font-semibold tracking-[0.14em] uppercase"
                      style={{ color: "var(--sage)" }}
                    >
                      {t.audioPause}
                    </p>
                    <p className="font-serif-display text-sm mt-0.5">{t.audioSub}</p>
                  </div>
                </div>
                <button
                  onClick={toggleAudioPause}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: "var(--sage)" }}
                  aria-label="Play audio pause"
                >
                  {isSpeaking ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
              </div>

              {/* Close in peace */}
              <button
                onClick={() => showToast(lang === "en" ? "Closed in peace." : "Clôturé en paix.")}
                className="w-full py-3.5 rounded-2xl border border-dashed text-sm font-medium flex items-center justify-center gap-2 hover:opacity-80"
                style={{ borderColor: "var(--border)", color: "var(--espresso)" }}
              >
                <Leaf className="w-4 h-4" /> {t.closeInPeace}
              </button>
            </div>
          )}

          {/* ==========================================
              MAIN TAB 5: REFLECT
              ========================================== */}
          {subScreen === "none" && activeTab === "reflect" && (
            <div className="space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <p
                    className="text-[10.5px] font-semibold tracking-[0.14em] uppercase"
                    style={{ color: "var(--accent)" }}
                  >
                    {t.reflectHeader}
                  </p>
                  <h1 className="font-serif-display text-[32px] leading-tight mt-0.5">
                    {t.reflectTitle}
                  </h1>
                </div>
                <button
                  onClick={() => showToast(lang === "en" ? "Evening reminder set for 21:15" : "Rappel du soir réglé à 21:15")}
                  className="w-10 h-10 rounded-full border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    color: "var(--espresso)",
                  }}
                >
                  <Bell className="w-4 h-4" strokeWidth={1.7} />
                </button>
              </div>

              {/* Notice Card */}
              <div
                className="rounded-2xl p-4 border flex items-start gap-3"
                style={{
                  backgroundColor: "var(--inset)",
                  borderColor: "var(--border)",
                }}
              >
                <BookOpen className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "var(--accent)" }} />
                <div>
                  <p className="text-xs font-semibold">{t.notebookNoticeTitle}</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                    {t.notebookNoticeSub}
                  </p>
                </div>
              </div>

              {/* Dark Espresso Evening Release Card */}
              <div
                className="rounded-[26px] p-6 shadow-md"
                style={{ backgroundColor: "var(--hero)", color: "var(--hero-text)" }}
              >
                <div className="flex items-center justify-between mb-3">
                  <span
                    className="text-[10px] font-semibold tracking-[0.16em] uppercase"
                    style={{ color: "var(--accent)" }}
                  >
                    DECEMBER 30
                  </span>
                  <Moon className="w-4 h-4 opacity-70" />
                </div>
                <h2 className="font-serif-display text-[28px] leading-tight">
                  {t.eveningRelease}
                </h2>
                <p className="font-serif-display text-[19px] leading-snug mt-3 opacity-95">
                  {PROMPTS[promptIndex % PROMPTS.length]}
                </p>

                <div className="flex items-center justify-between mt-6 text-xs">
                  <button
                    onClick={() => setPromptIndex((i) => i + 1)}
                    className="underline underline-offset-4 opacity-85 hover:opacity-100"
                  >
                    {t.nextPrompt}
                  </button>
                  <button
                    onClick={() => setMarkedWritten((v) => !v)}
                    className="flex items-center gap-2"
                  >
                    <span
                      className="w-4 h-4 rounded border flex items-center justify-center"
                      style={{
                        backgroundColor: markedWritten ? "var(--sage)" : "#fff",
                        borderColor: markedWritten ? "var(--sage)" : "#fff",
                        color: "#fff",
                      }}
                    >
                      {markedWritten && <Check className="w-3 h-3" strokeWidth={3} />}
                    </span>
                    <span className="opacity-90">{t.markedAsWritten}</span>
                  </button>
                </div>

                <button
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(300);
                    setSubScreen("guided");
                  }}
                  className="w-full mt-5 py-3.5 rounded-2xl text-sm font-medium flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
                  style={{ backgroundColor: "var(--accent)", color: "#2F261E" }}
                >
                  <Play className="w-3.5 h-3.5 fill-current" /> {t.startReflection}
                </button>
              </div>

              {/* Your Rhythm */}
              <div>
                <div className="flex items-baseline justify-between mb-3">
                  <h2 className="font-serif-display text-[26px]">{t.yourRhythm}</h2>
                  <button
                    onClick={() => setSubScreen("settings")}
                    className="text-xs font-medium"
                    style={{ color: "var(--muted)" }}
                  >
                    {t.editSchedule}
                  </button>
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      tag: "WEEKLY · 15 min",
                      title: "Weekly review",
                      time: "Sunday · 6:00 PM",
                      bg: "#F3ECE0",
                      icon: <Sun className="w-4 h-4" style={{ color: "#8B714E" }} />,
                    },
                    {
                      tag: "MONTHLY · 30 min",
                      title: "January reflection",
                      time: "January 31 · 10:00 AM",
                      bg: "#E7EFEA",
                      icon: <Calendar className="w-4 h-4" style={{ color: "#587162" }} />,
                    },
                    {
                      tag: "QUARTERLY · 45 min",
                      title: "Season reset",
                      time: "March 31 · 6:00 PM",
                      bg: "#F1E8EC",
                      icon: <Sparkles className="w-4 h-4" style={{ color: "#856674" }} />,
                    },
                  ].map((item) => (
                    <div
                      key={item.tag}
                      className="rounded-2xl p-4 border flex items-center gap-3.5"
                      style={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                      }}
                    >
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: item.bg }}
                      >
                        {item.icon}
                      </div>
                      <div className="flex-1">
                        <p
                          className="text-[9.5px] font-semibold tracking-[0.14em]"
                          style={{ color: "var(--accent)" }}
                        >
                          {item.tag}
                        </p>
                        <p className="text-sm font-semibold">{item.title}</p>
                        <p className="text-xs" style={{ color: "var(--muted)" }}>
                          {item.time}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4" style={{ color: "var(--muted)" }} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ==========================================
            FIXED FLOATING BOTTOM NAVIGATION BAR
            (Hidden on Guided 5-minute Reflection screen)
            ========================================== */}
        {subScreen !== "guided" && (
          <nav
            className="absolute bottom-3 left-3 right-3 rounded-[28px] p-1.5 border backdrop-blur-md shadow-lg grid grid-cols-5 z-40"
            style={{
              backgroundColor: "var(--nav-bg)",
              borderColor: "var(--border)",
            }}
          >
            {(
              [
                { id: "home", label: t.navHome, icon: Home },
                { id: "planner", label: t.navPlanner, icon: Calendar },
                { id: "goals", label: t.navGoals, icon: Target },
                { id: "surrender", label: t.navSurrender, icon: Sparkles },
                { id: "reflect", label: t.navReflect, icon: BookOpen },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = subScreen === "none" && activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSubScreen("none");
                    setActiveTab(tab.id);
                  }}
                  className="py-2 rounded-[22px] flex flex-col items-center justify-center gap-1 transition-all"
                  style={{
                    backgroundColor: isActive ? "var(--inset)" : "transparent",
                    color: isActive ? "var(--espresso)" : "var(--muted)",
                  }}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.1 : 1.7} />
                  <span className={`text-[10.5px] leading-none ${isActive ? "font-semibold" : "font-medium"}`}>
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}