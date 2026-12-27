import {
  createBrowserRouter,
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router";
import { createContext, FormEvent, ReactNode, useContext, useEffect, useRef, useState } from "react";
import { dateKey, exportBackup, notify, readBackup, useInstall, useSaved } from "./device";

type IconName =
  | "home"
  | "calendar"
  | "target"
  | "spark"
  | "book"
  | "settings"
  | "bell"
  | "chevron"
  | "back"
  | "more"
  | "check"
  | "clock"
  | "plus"
  | "sun"
  | "briefcase"
  | "graduation"
  | "heart"
  | "moon"
  | "repeat"
  | "play"
  | "pause"
  | "edit"
  | "leaf"
  | "flag"
  | "close";

function Icon({ name, size = 20, stroke = 1.8 }: { name: IconName; size?: number; stroke?: number }) {
  const paths: Record<IconName, ReactNode> = {
    home: (
      <>
        <path d="m3.5 10 8.5-7 8.5 7v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-9Z" />
        <path d="M9 21v-7h6v7" />
      </>
    ),
    calendar: (
      <>
        <rect x="3.5" y="5" width="17" height="16" rx="3" />
        <path d="M8 3v4M16 3v4M3.5 10h17" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    spark: (
      <>
        <path d="M12 2.8c.7 5.3 2.2 6.8 7.4 7.5-5.2.7-6.7 2.2-7.4 7.5-.7-5.3-2.2-6.8-7.4-7.5 5.2-.7 6.7-2.2 7.4-7.5Z" />
        <path d="M19 16c.2 1.8.8 2.4 2.5 2.7-1.7.2-2.3.8-2.5 2.5-.3-1.7-.9-2.3-2.6-2.5 1.7-.3 2.3-.9 2.6-2.7Z" />
      </>
    ),
    book: (
      <>
        <path d="M4 5.5c3.5-.8 6.2.2 8 2v12c-1.8-1.8-4.5-2.8-8-2v-12ZM20 5.5c-3.5-.8-6.2.2-8 2v12c1.8-1.8 4.5-2.8 8-2v-12Z" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" />
      </>
    ),
    bell: (
      <>
        <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 8.5h18C21 16 18 16 18 9Z" />
        <path d="M9.8 21h4.4" />
      </>
    ),
    chevron: <path d="m9 6 6 6-6 6" />,
    back: <path d="m15 18-6-6 6-6" />,
    more: (
      <>
        <circle cx="5" cy="12" r=".8" fill="currentColor" />
        <circle cx="12" cy="12" r=".8" fill="currentColor" />
        <circle cx="19" cy="12" r=".8" fill="currentColor" />
      </>
    ),
    check: <path d="m5 12.5 4.2 4.2L19.5 6.5" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3.5 2" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    sun: (
      <>
        <circle cx="12" cy="12" r="3.5" />
        <path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
      </>
    ),
    briefcase: (
      <>
        <rect x="3" y="7" width="18" height="13" rx="2.5" />
        <path d="M9 7V4h6v3M3 12h18M10 12v2h4v-2" />
      </>
    ),
    graduation: (
      <>
        <path d="m2.5 9 9.5-5 9.5 5-9.5 5-9.5-5Z" />
        <path d="M6 11v5c3.6 2.6 8.4 2.6 12 0v-5M21.5 9v6" />
      </>
    ),
    heart: <path d="M20.5 9.2c0 5.6-8.5 10.3-8.5 10.3S3.5 14.8 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8Z" />,
    moon: <path d="M20.5 15.2A8.5 8.5 0 0 1 8.8 3.5 9 9 0 1 0 20.5 15.2Z" />,
    repeat: (
      <>
        <path d="m17 2.8 3.3 3.3L17 9.4" />
        <path d="M3.7 11V9.6a3.5 3.5 0 0 1 3.5-3.5h13M7 21.2l-3.3-3.3L7 14.6" />
        <path d="M20.3 13v1.4a3.5 3.5 0 0 1-3.5 3.5h-13" />
      </>
    ),
    play: <path d="m9 6 9 6-9 6V6Z" fill="currentColor" />,
    pause: (
      <>
        <path d="M9 7v10M15 7v10" />
      </>
    ),
    edit: (
      <>
        <path d="M13.5 5.5 18.5 10.5M4 20l3.2-.6L19.4 7.2a1.7 1.7 0 0 0 0-2.4l-.2-.2a1.7 1.7 0 0 0-2.4 0L4.6 16.8 4 20Z" />
      </>
    ),
    leaf: (
      <>
        <path d="M20 4.5C11 4.5 5.5 8 5.5 14a5.5 5.5 0 0 0 5.5 5.5c6 0 9-6 9-15Z" />
        <path d="M4 21c2.3-5.5 6.7-9.2 12.8-12" />
      </>
    ),
    flag: (
      <>
        <path d="M5 21V4M5 5h11l-2 3 2 3H5" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

const navItems = [
  { to: "/", label: "Home", icon: "home" as IconName },
  { to: "/planner/month", label: "Planner", icon: "calendar" as IconName },
  { to: "/goals", label: "Goals", icon: "target" as IconName },
  { to: "/surrender", label: "Surrender", icon: "spark" as IconName },
  { to: "/reflection", label: "Reflect", icon: "book" as IconName },
];

type ThemeName = "midnight" | "sand" | "olive" | "mauve";
type ModeName = "light" | "dark" | "system";
type Language = "en" | "fr";
type ThemeContextValue = {
  theme: ThemeName;
  mode: ModeName;
  setTheme: (theme: ThemeName) => void;
  setMode: (mode: ModeName) => void;
  language: Language;
  setLanguage: (value: Language) => void;
  profile: string;
  setProfile: (value: string) => void;
};
const ThemeContext = createContext<ThemeContextValue | null>(null);
function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("Theme context is unavailable");
  return value;
}

function useCopy() {
  const { language } = useTheme();
  return (en: string, fr: string) => (language === "fr" ? fr : en);
}

function StatusBar() {
  return (
    <div className="status-bar">
      <span>9:41</span>
      <div className="status-icons">
        <i className="signal" />
        <i className="wifi" />
        <i className="battery" />
      </div>
    </div>
  );
}

function AppHeader({
  eyebrow,
  title,
  back = false,
  action = "settings",
}: {
  eyebrow?: string;
  title: string;
  back?: boolean;
  action?: IconName | "none";
}) {
  const navigate = useNavigate();
  const t = useCopy();
  return (
    <header className="app-header">
      <div className="header-title">
        {back && (
          <button
            className="icon-button plain"
            onClick={() => navigate(-1)}
            aria-label={t("Go back", "Retour")}
          >
            <Icon name="back" />
          </button>
        )}
        <div>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1>{title}</h1>
        </div>
      </div>
      {action !== "none" && (
        <Link className="icon-button" to="/settings" aria-label={t("Settings", "Réglages")}>
          <Icon name={action} />
        </Link>
      )}
    </header>
  );
}

function Shell() {
  const location = useLocation();
  const hideNav = location.pathname === "/welcome" || location.pathname === "/reflection/guided";
  const [theme, setTheme] = useSaved<ThemeName>("theme", "midnight");
  const [mode, setMode] = useSaved<ModeName>("mode", "light");
  const [language, setLanguage] = useSaved<Language>("language", "en");
  const [profile, setProfile] = useSaved("profile", "Amina");
  const media = useRef(window.matchMedia("(prefers-color-scheme: dark)"));
  const [systemDark, setSystemDark] = useState(media.current.matches);
  const screen = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    screen.current?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  useEffect(() => {
    const query = media.current;
    const update = () => setSystemDark(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const effectiveMode = mode === "system" ? (systemDark ? "dark" : "light") : mode;

  return (
    <ThemeContext.Provider
      value={{ theme, mode, setTheme, setMode, language, setLanguage, profile, setProfile }}
    >
      <div className="app-stage">
        <div className="phone-shell" data-theme={theme} data-mode={effectiveMode}>
          <StatusBar />
          <div ref={screen} className={`screen ${hideNav ? "no-nav" : ""}`}>
            <Outlet />
          </div>
          {!hideNav && (
            <nav
              className="bottom-nav"
              aria-label={language === "fr" ? "Navigation principale" : "Main navigation"}
            >
              {navItems.map((item, i) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    isActive ||
                    (item.to !== "/" &&
                      location.pathname.startsWith(item.to.split("/").slice(0, 2).join("/"))) ||
                    (item.label === "Goals" && location.pathname === "/habits")
                      ? "active"
                      : ""
                  }
                >
                  <Icon name={item.icon} />
                  <span>
                    {language === "fr"
                      ? ["Accueil", "Agenda", "Objectifs", "Lâcher", "Bilan"][i]
                      : item.label}
                  </span>
                </NavLink>
              ))}
            </nav>
          )}
        </div>
      </div>
    </ThemeContext.Provider>
  );
}

function Welcome() {
  return (
    <main className="welcome">
      <div className="welcome-mark">
        <span className="orbit orbit-one" />
        <span className="orbit orbit-two" />
        <Icon name="spark" size={30} />
      </div>
      <div className="welcome-copy">
        <p className="eyebrow">Your year of intentional living</p>
        <h1>SURRENDER</h1>
        <div className="year-rule">
          <i />
          2027
          <i />
        </div>
        <p className="welcome-quote">
          “Do your part.
          <br />
          Trust Allah with the rest.”
        </p>
        <p className="welcome-note">
          A calm space to plan with intention, act with discipline, and release what was never yours
          to carry.
        </p>
      </div>
      <Link className="primary-button" to="/">
        Begin the year <Icon name="chevron" size={17} />
      </Link>
      <p className="privacy-note">Private by design · Just for you</p>
    </main>
  );
}

const prioritySeed = [
  {
    id: 1,
    label: "Complete research proposal outline",
    meta: "Academic · 10:00 AM",
    icon: "graduation" as IconName,
    tone: "blue",
  },
  {
    id: 2,
    label: "Review Surah Al-Mulk",
    meta: "Spiritual · After Maghrib",
    icon: "moon" as IconName,
    tone: "gold",
  },
  {
    id: 3,
    label: "30-minute portfolio session",
    meta: "Professional · 4:30 PM",
    icon: "briefcase" as IconName,
    tone: "sage",
  },
];
const initialHabitDays = [
  [1, 1, 1, 1, 0, 0, 0],
  [1, 1, 0, 1, 0, 0, 0],
  [0, 1, 1, 1, 0, 0, 0],
  [1, 0, 1, 0, 0, 0, 0],
];

function Home() {
  const [done, setDone] = useSaved<number[]>("home-done", [2]);
  const [light, setLight] = useSaved("light-day", false);
  const [habitDays] = useSaved("habits", initialHabitDays);
  const habitCount = habitDays.filter((row) => row[3]).length;
  const { profile, language } = useTheme();
  const t = useCopy();
  const today = new Date();
  return (
    <main>
      <AppHeader
        eyebrow={today.toLocaleDateString(language, {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}
        title={`${
          today.getHours() < 12
            ? t("Good morning", "Bonjour")
            : today.getHours() < 18
              ? t("Good afternoon", "Bonjour")
              : t("Good evening", "Bonsoir")
        }, ${profile}`}
      />
      <div className="flex items-center justify-end gap-3 mb-3">
        <span className="text-sm text-(--muted)">{t("Light day", "Journée légère")}</span>
        <Toggle on={light} setOn={setLight} label={t("Light day", "Journée légère")} />
      </div>
      {light ? (
        <>
          <section className="theme-card">
            <p>{t("Today’s intention", "L’intention du jour")}</p>
            <h2>
              {t("Move with focus, not force.", "Avancer avec attention, sans se forcer.")}
            </h2>
          </section>
          <section className="reminder-card">
            <Icon name="leaf" size={19} />
            <div>
              <p>{t("Tawakkul reminder", "Rappel de tawakkul")}</p>
              <blockquote>
                {t(
                  "Do your part. Trust Allah with the rest.",
                  "Fais ta part. Confie le reste à Allah."
                )}
              </blockquote>
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="theme-card">
            <div>
              <p>{t("Theme of the year", "Thème de l’année")}</p>
              <h2>
                SURRENDER <span>2027</span>
              </h2>
            </div>
            <blockquote>
              {t("Responsible for the effort.", "Responsable de mes efforts.")}
              <br />
              {t("At peace with the outcome.", "En paix avec le résultat.")}
            </blockquote>
            <div className="theme-progress" aria-hidden="true">
              <span style={{ width: "24%" }} />
            </div>
          </section>
          <SectionTitle
            title={t("Today’s priorities", "Priorités du jour")}
            action={t("3 gentle steps", "3 petits pas")}
          />
          <section className="task-list">
            {prioritySeed.map((task) => (
              <button
                aria-pressed={done.includes(task.id)}
                className={`task-row ${done.includes(task.id) ? "completed" : ""}`}
                key={task.id}
                onClick={() =>
                  setDone((v) =>
                    v.includes(task.id) ? v.filter((x) => x !== task.id) : [...v, task.id]
                  )
                }
              >
                <span className={`task-icon ${task.tone}`}>
                  <Icon name={task.icon} size={18} />
                </span>
                <span className="task-copy">
                  <strong>{task.label}</strong>
                  <small>{task.meta}</small>
                </span>
                <span className="check-circle">
                  {done.includes(task.id) && <Icon name="check" size={14} stroke={2.4} />}
                </span>
              </button>
            ))}
          </section>
          <div className="split-grid">
            <Link className="mini-card habit-mini" to="/habits">
              <div className="mini-heading">
                <span>
                  <Icon name="repeat" size={16} />
                </span>
                <small>{t("Habits", "Habitudes")}</small>
              </div>
              <div className="habit-ring">
                <svg viewBox="0 0 42 42" aria-hidden="true">
                  <circle cx="21" cy="21" r="17" />
                  <circle
                    className="fill"
                    cx="21"
                    cy="21"
                    r="17"
                    style={{ strokeDashoffset: 107 * (1 - habitCount / 4) }}
                  />
                </svg>
                <b>
                  {habitCount}
                  <small>/4</small>
                </b>
              </div>
              <p>{t("Check-ins", "Habitudes cochées")}</p>
            </Link>
            <Link className="mini-card" to="/planner/week">
              <div className="mini-heading">
                <span>
                  <Icon name="calendar" size={16} />
                </span>
                <small>{t("This week", "Cette semaine")}</small>
              </div>
              <div className="week-dots">
                {t("MTWTFSS", "LMMJVSS")
                  .split("")
                  .map((d, i) => (
                    <span className={i < 4 ? (i === 3 ? "today" : "filled") : ""} key={i}>
                      {d}
                      <i />
                    </span>
                  ))}
              </div>
              <p>{t("Weekly overview", "Vue de la semaine")}</p>
            </Link>
          </div>
          <section className="reminder-card">
            <Icon name="leaf" size={19} />
            <div>
              <p>{t("Today’s reminder", "Rappel du jour")}</p>
              <blockquote>
                {t(
                  "You are allowed to move with care, not urgency.",
                  "Tu peux avancer avec soin, sans te presser."
                )}
              </blockquote>
            </div>
          </section>
          <SectionTitle title={t("Coming up", "À venir")} />
          <Link className="upcoming" to="/planner/day">
            <span>
              <b>11:30</b>AM
            </span>
            <i />
            <div>
              <strong>{t("Statistics lecture", "Cours de statistiques")}</strong>
              <small>{t("Room B14 · 1 hour", "Salle B14 · 1 heure")}</small>
            </div>
          </Link>
        </>
      )}
    </main>
  );
}

function SectionTitle({ title, action }: { title: string; action?: string }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      {action && <span>{action}</span>}
    </div>
  );
}

type Plan = { id: string; title: string; date: string; time: string };
const sampleDate = "2027-01-14";
function PlannerHeader({ active }: { active: "month" | "week" | "day" }) {
  const t = useCopy();
  return (
    <>
      <AppHeader
        eyebrow={t("Make room for what matters", "Faire place à l’essentiel")}
        title={t("Planner", "Agenda")}
        action="bell"
      />
      <div className="segmented">
        <NavLink to="/planner/month" className={active === "month" ? "active" : ""}>
          {t("Month", "Mois")}
        </NavLink>
        <NavLink to="/planner/week" className={active === "week" ? "active" : ""}>
          {t("Week", "Semaine")}
        </NavLink>
        <NavLink to="/planner/day" className={active === "day" ? "active" : ""}>
          {t("Day", "Jour")}
        </NavLink>
      </div>
    </>
  );
}

function MonthPlanner() {
  const t = useCopy();
  const { language } = useTheme();
  const [selected, setSelected] = useState(new Date(2027, 0, 14));
  const [adding, setAdding] = useState(false);
  const [plans, setPlans] = useSaved<Plan[]>("plans", []);
  const year = selected.getFullYear(),
    month = selected.getMonth();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const monthDays = Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) =>
    i - offset + 1
  ).map((d) => (d >= 1 && d <= count ? d : null));
  const key = dateKey(selected),
    daily = plans.filter((p) => p.date === key).sort((a, b) => a.time.localeCompare(b.time));
  const move = (delta: number) => setSelected(new Date(year, month + delta, 1));
  return (
    <main>
      <PlannerHeader active="month" />
      <section className="calendar-card">
        <div className="calendar-head">
          <button onClick={() => move(-1)} aria-label={t("Previous month", "Mois précédent")}>
            <Icon name="back" size={18} />
          </button>
          <h2>
            {selected.toLocaleDateString(language, { month: "long" })} <span>{year}</span>
          </h2>
          <button onClick={() => move(1)} aria-label={t("Next month", "Mois suivant")}>
            <Icon name="chevron" size={18} />
          </button>
        </div>
        <div className="calendar-grid weekdays">
          {Array.from({ length: 7 }, (_, i) =>
            new Date(2027, 0, 11 + i).toLocaleDateString(language, { weekday: "short" })
          ).map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="calendar-grid days">
          {monthDays.map((day, i) =>
            day ? (
              <button
                key={i}
                aria-pressed={day === selected.getDate()}
                aria-label={new Date(year, month, day).toLocaleDateString(language, {
                  dateStyle: "full",
                })}
                onClick={() => setSelected(new Date(year, month, day))}
                className={day === selected.getDate() ? "selected" : ""}
              >
                {day}
                <span>
                  {(dateKey(new Date(year, month, day)) === sampleDate ||
                    plans.some((p) => p.date === dateKey(new Date(year, month, day)))) && (
                    <i className="gold" />
                  )}
                </span>
              </button>
            ) : (
              <span key={i} />
            )
          )}
        </div>
      </section>
      <div className="date-heading">
        <div>
          <p>{selected.toLocaleDateString(language, { weekday: "long" })}</p>
          <h2>{selected.toLocaleDateString(language, { month: "long", day: "numeric" })}</h2>
        </div>
        <button
          className="round-add"
          aria-expanded={adding}
          aria-label={t("Add a plan", "Ajouter une activité")}
          onClick={() => setAdding((v) => !v)}
        >
          <Icon name={adding ? "close" : "plus"} />
        </button>
      </div>
      {adding && (
        <form
          className="soft-form"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const title = String(data.get("title")).trim();
            if (!title) return;
            setPlans((v) => [
              ...v,
              { id: crypto.randomUUID(), title, date: key, time: String(data.get("time")) },
            ]);
            setAdding(false);
          }}
        >
          <input
            name="title"
            aria-label={t("Activity name", "Nom de l’activité")}
            placeholder={t("Activity name", "Nom de l’activité")}
            maxLength={120}
            required
            autoFocus
          />
          <input
            name="time"
            type="time"
            aria-label={t("Time", "Heure")}
            defaultValue="09:00"
            required
          />
          <button className="primary-button" type="submit">
            {t("Save", "Enregistrer")}
          </button>
        </form>
      )}
      <div className="agenda-list">
        {key === sampleDate && (
          <>
            <Agenda time="9:00" title="Research methods" meta="Academic · 1 hr 30 min" tone="blue" />
            <ImportedEvent />
            <Agenda
              time="12:30"
              title="Lunch & a quiet walk"
              meta="Personal · 45 min"
              tone="sage"
            />
            <Agenda
              time="16:30"
              title="Portfolio session"
              meta="Professional · 30 min"
              tone="gold"
            />
          </>
        )}
        {daily.map((p) => (
          <Agenda key={p.id} time={p.time} title={p.title} meta="SURRENDER" tone="gold" />
        ))}
        {key !== sampleDate && !daily.length && (
          <p className="kind-note">
            {t("Nothing planned here yet.", "Rien de prévu pour l’instant.")}
          </p>
        )}
      </div>
      <Link className="text-link" to={`/planner/day?date=${key}`}>
        {t("Open full day", "Ouvrir la journée")} <Icon name="chevron" size={15} />
      </Link>
    </main>
  );
}

function ImportedEvent() {
  const t = useCopy();
  return (
    <div className="agenda imported">
      <span>11:30</span>
      <i className="google" />
      <div>
        <strong>{t("Statistics lecture", "Cours de statistiques")}</strong>
        <small>Google Calendar · {t("Sample event", "Événement exemple")}</small>
      </div>
      <span className="read-only">{t("Read-only", "Lecture seule")}</span>
    </div>
  );
}

function Agenda({
  time,
  title,
  meta,
  tone,
}: {
  time: string;
  title: string;
  meta: string;
  tone: string;
}) {
  return (
    <div className="agenda">
      <span>{time}</span>
      <i className={tone} />
      <div>
        <strong>{title}</strong>
        <small>{meta}</small>
      </div>
      <Icon name="more" size={18} />
    </div>
  );
}

function WeekPlanner() {
  const days = [
    { d: "MON", n: 11 },
    { d: "TUE", n: 12 },
    { d: "WED", n: 13 },
    { d: "THU", n: 14 },
    { d: "FRI", n: 15 },
    { d: "SAT", n: 16 },
    { d: "SUN", n: 17 },
  ];
  return (
    <main>
      <PlannerHeader active="week" />
      <div className="week-switch">
        <button>
          <Icon name="back" size={18} />
        </button>
        <div>
          <p>Week 2</p>
          <h2>January 11—17</h2>
        </div>
        <button>
          <Icon name="chevron" size={18} />
        </button>
      </div>
      <div className="week-strip">
        {days.map((day, i) => (
          <button className={i === 3 ? "active" : ""} key={day.d}>
            <span>{day.d}</span>
            <b>{day.n}</b>
            <i className={i === 3 ? "has-many" : i === 1 || i === 5 ? "has-one" : ""} />
          </button>
        ))}
      </div>
      <section className="week-focus">
        <p>This week’s focus</p>
        <h2>Finish the proposal with calm, focused effort.</h2>
        <div>
          <span style={{ width: "62%" }} />
        </div>
        <small>5 of 8 meaningful steps complete</small>
      </section>
      <SectionTitle title="Thursday’s rhythm" action="3 priorities" />
      <div className="timeline-list">
        <div className="time-block">
          <span>08:00</span>
          <article className="blue">
            <small>FOCUS · 90 MIN</small>
            <strong>Research proposal</strong>
            <p>Literature review & outline</p>
          </article>
        </div>
        <ImportedEvent />
        <div className="time-block">
          <span>12:30</span>
          <article className="sage">
            <small>PERSONAL · 45 MIN</small>
            <strong>Lunch & quiet walk</strong>
            <p>No phone, just breathe</p>
          </article>
        </div>
        <div className="time-block">
          <span>16:30</span>
          <article className="gold">
            <small>PROFESSIONAL · 30 MIN</small>
            <strong>Portfolio session</strong>
            <p>Case study structure</p>
          </article>
        </div>
      </div>
    </main>
  );
}

function DayPlanner() {
  const [states, setStates] = useSaved<Record<number, string>>("day-states", { 2: "done" });
  const [plans] = useSaved<Plan[]>("plans", []);
  const { search } = useLocation(),
    navigate = useNavigate();
  const { language } = useTheme();
  const t = useCopy();
  const requested = new URLSearchParams(search).get("date");
  const picked =
    requested && /^\d{4}-\d\d-\d\d$/.test(requested)
      ? new Date(`${requested}T12:00:00`)
      : new Date(2027, 0, 14, 12);
  const date = Number.isNaN(picked.getTime()) ? new Date(2027, 0, 14, 12) : picked;
  const key = dateKey(date);
  const move = (delta: number) =>
    navigate(
      `/planner/day?date=${dateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta))}`
    );
  const tasks = [
    ["Draft research introduction", "Academic · Due today", "high"],
    ["Read 10 pages of current book", "Personal · Evening", "low"],
    ["Review Surah Al-Mulk", "Spiritual · After Maghrib", "medium"],
    ["Reply to internship email", "Professional · Before 4 PM", "high"],
  ];
  return (
    <main>
      <PlannerHeader active="day" />
      <div className="day-nav">
        <button onClick={() => move(-1)} aria-label={t("Previous day", "Jour précédent")}>
          <Icon name="back" size={18} />
        </button>
        <div>
          <p>{date.toLocaleDateString(language, { weekday: "long" })}</p>
          <h2>{date.toLocaleDateString(language, { dateStyle: "long" })}</h2>
        </div>
        <button onClick={() => move(1)} aria-label={t("Next day", "Jour suivant")}>
          <Icon name="chevron" size={18} />
        </button>
      </div>
      <section className="intention-strip">
        <Icon name="sun" size={18} />
        <div>
          <p>Today’s intention</p>
          <strong>Move with focus, not force.</strong>
        </div>
        <Icon name="edit" size={16} />
      </section>
      {key === sampleDate && (
        <>
          <SectionTitle title={t("Priorities", "Priorités")} />
          <div className="daily-tasks">
            {tasks.map((task, i) => (
              <div
                className={`daily-task ${
                  states[i] === "done" ? "done" : states[i] === "postponed" ? "postponed" : ""
                }`}
                key={task[0]}
              >
                <button
                  className="task-check"
                  onClick={() =>
                    setStates((s) => ({ ...s, [i]: s[i] === "done" ? "" : "done" }))
                  }
                >
                  {states[i] === "done" && <Icon name="check" size={14} />}
                </button>
                <div>
                  <strong>{task[0]}</strong>
                  <small>{task[1]}</small>
                  <span className={`priority ${task[2]}`}>{task[2]} priority</span>
                </div>
                <button
                  onClick={() =>
                    setStates((s) => ({ ...s, [i]: s[i] === "postponed" ? "" : "postponed" }))
                  }
                >
                  <Icon name="more" size={18} />
                </button>
              </div>
            ))}
          </div>
          <ImportedEvent />
        </>
      )}
      {plans
        .filter((p) => p.date === key)
        .sort((a, b) => a.time.localeCompare(b.time))
        .map((p) => (
          <Agenda key={p.id} time={p.time} title={p.title} meta="SURRENDER" tone="gold" />
        ))}
      <p className="kind-note">If today changes, your plan can change with it.</p>
    </main>
  );
}

const goals = [
  {
    title: "Complete my Master’s thesis",
    category: "Academic",
    progress: 42,
    tone: "blue",
    icon: "graduation" as IconName,
    meta: "4 of 9 milestones",
  },
  {
    title: "Build a thoughtful portfolio",
    category: "Professional",
    progress: 58,
    tone: "gold",
    icon: "briefcase" as IconName,
    meta: "7 of 12 steps",
  },
  {
    title: "Deepen my Qur’an practice",
    category: "Spiritual",
    progress: 35,
    tone: "sage",
    icon: "moon" as IconName,
    meta: "A gentle weekly rhythm",
  },
  {
    title: "Read 12 meaningful books",
    category: "Personal",
    progress: 17,
    tone: "rose",
    icon: "book" as IconName,
    meta: "2 of 12 books",
  },
];
function Goals() {
  const t = useCopy();
  const [done] = useSaved("goal-done", [0, 1, 2]);
  const progress = Math.round((done.length / 6) * 100);
  return (
    <main>
      <AppHeader
        eyebrow={t("Direction, not pressure", "Une direction, sans pression")}
        title={t("Goals & intentions", "Objectifs et intentions")}
      />
      <section className="intention-card">
        <div>
          <p>My intention for 2027</p>
          <h2>
            To become more grounded in faith, capable in my work, and gentle with myself.
          </h2>
        </div>
        <button>
          <Icon name="edit" size={17} />
        </button>
      </section>
      <div className="quarter-row">
        <div>
          <p>Current season</p>
          <h3>Quarter 1 · Foundation</h3>
        </div>
        <span>JAN—MAR</span>
      </div>
      <div className="quarter-progress">
        <i style={{ width: "36%" }} />
        <span>36% thoughtfully underway</span>
      </div>
      <SectionTitle title={t("Annual goals", "Objectifs annuels")} action="4 intentions" />
      <div className="goal-list">
        {goals.map((goal, i) => (
          <Link className="goal-card" to="/goals/masters" key={goal.title}>
            <span className={`goal-icon ${goal.tone}`}>
              <Icon name={goal.icon} />
            </span>
            <div className="goal-copy">
              <p>{goal.category}</p>
              <h3>{goal.title}</h3>
              <div>
                <i style={{ width: `${i === 0 ? progress : goal.progress}%` }} />
              </div>
              <small>
                {i === 0
                  ? t(`${done.length} of 6 milestones`, `${done.length} étapes sur 6`)
                  : goal.meta}
              </small>
            </div>
            <span className="goal-percent">{i === 0 ? progress : goal.progress}%</span>
          </Link>
        ))}
      </div>
      <Link className="secondary-button" to="/habits">
        <Icon name="repeat" size={18} />
        {t("View habits & routines", "Voir les habitudes")}
        <Icon name="chevron" size={16} />
      </Link>
    </main>
  );
}

function GoalDetail() {
  const [done, setDone] = useSaved("goal-done", [0, 1, 2]);
  const progress = Math.round((done.length / 6) * 100);
  const milestones = [
    "Define research question",
    "Complete literature map",
    "Submit proposal",
    "Conduct field research",
    "Analyze findings",
    "Write first draft",
  ];
  return (
    <main>
      <AppHeader eyebrow="Annual goal · Academic" title="Master’s thesis" back action="more" />
      <section className="goal-hero">
        <span className="goal-icon blue">
          <Icon name="graduation" size={22} />
        </span>
        <p>Intention</p>
        <h2>Contribute careful work without tying my worth to the outcome.</h2>
        <div className="goal-progress-big">
          <div>
            <i style={{ width: `${progress}%` }} />
          </div>
          <strong>{progress}%</strong>
        </div>
        <small>On your way · No need to rush</small>
      </section>
      <div className="goal-stats">
        <div>
          <strong>6</strong>
          <span>Milestones</span>
        </div>
        <div>
          <strong>Mar 31</strong>
          <span>Next review</span>
        </div>
        <div>
          <strong>Q1</strong>
          <span>Current focus</span>
        </div>
      </div>
      <SectionTitle title="Milestones" action={`${done.length} complete`} />
      <div className="milestones">
        {milestones.map((m, i) => (
          <button
            className={done.includes(i) ? "done" : ""}
            onClick={() =>
              setDone((v) => (v.includes(i) ? v.filter((x) => x !== i) : [...v, i]))
            }
            key={m}
          >
            <span>{done.includes(i) ? <Icon name="check" size={14} /> : i + 1}</span>
            <div>
              <strong>{m}</strong>
              <small>{i < 3 ? "Completed with care" : i === 3 ? "Next · February" : "Planned"}</small>
            </div>
            <Icon name="chevron" size={16} />
          </button>
        ))}
      </div>
      <button className="dashed-add">
        <Icon name="plus" size={17} /> Add an actionable step
      </button>
    </main>
  );
}

function Habits() {
  const t = useCopy();
  const habitData = [
    { name: "Morning Qur’an", icon: "moon" as IconName, tone: "gold", days: [1, 1, 1, 1, 0, 0, 0] },
    { name: "Focused study", icon: "graduation" as IconName, tone: "blue", days: [1, 1, 0, 1, 0, 0, 0] },
    { name: "Walk outside", icon: "leaf" as IconName, tone: "sage", days: [0, 1, 1, 1, 0, 0, 0] },
    { name: "Read before bed", icon: "book" as IconName, tone: "rose", days: [1, 0, 1, 0, 0, 0, 0] },
  ];
  const [habits, setHabits] = useSaved("habits", initialHabitDays);
  const [resuming, setResuming] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const toggle = (h: number, d: number) =>
    setHabits((v) =>
      v.map((row, i) => (i === h ? row.map((x, j) => (j === d ? (x ? 0 : 1) : x)) : row))
    );
  const days = Array.from({ length: 7 }, (_, i) => habits.some((row) => row[i]));
  const daysCount = days.filter(Boolean).length;
  const weekdays = t("Mon Tue Wed Thu Fri Sat Sun", "Lun Mar Mer Jeu Ven Sam Dim").split(" ");
  return (
    <main>
      <AppHeader
        eyebrow={t("Consistency, without pressure", "La régularité, sans pression")}
        title={t("Habits & routines", "Habitudes et routines")}
        back
        action="more"
      />
      <div className="week-switch compact justify-center!">
        <div>
          <p>{t("Planner week", "Semaine de l’agenda")}</p>
          <h2>{t("January 11—17", "11—17 janvier")}</h2>
        </div>
      </div>
      <section className="habit-overview">
        <Icon name="leaf" size={25} />
        <div>
          <p>{t("At your own pace", "À ton rythme")}</p>
          <h2>
            {daysCount
              ? t(
                  `${daysCount} ${daysCount === 1 ? "day" : "days"} this week`,
                  `${daysCount} jour${daysCount === 1 ? "" : "s"} cette semaine`
                )
              : t("Room for a fresh start", "Un nouveau départ est possible")}
          </h2>
          <span>{t("Every return counts.", "Chaque reprise compte.")}</span>
        </div>
      </section>
      <button
        className="dashed-add"
        onClick={() => {
          setResuming(true);
          const target =
            grid.current?.querySelector<HTMLElement>("button[aria-pressed=false]") ??
            grid.current?.querySelector<HTMLElement>("button");
          target?.scrollIntoView({ block: "nearest" });
          target?.focus({ preventScroll: true });
        }}
      >
        <Icon name="leaf" size={17} />
        {t("Resume gently", "Reprendre en douceur")}
      </button>
      {resuming && (
        <p className="kind-note" role="status">
          {t(
            "Choose one small habit when you’re ready. There’s nothing to catch up on.",
            "Choisis une petite habitude quand tu veux. Rien à rattraper."
          )}
        </p>
      )}
      <div className="habit-days">
        <span />
        {weekdays.map((d, i) => (
          <span key={d} className={i === 3 ? "today" : ""}>
            {d.slice(0, 1)}
          </span>
        ))}
      </div>
      <div ref={grid} className="habit-table">
        {habitData.map((h, hi) => (
          <div className="habit-row" key={h.name}>
            <div>
              <span className={h.tone}>
                <Icon name={h.icon} size={16} />
              </span>
              <strong>{h.name}</strong>
            </div>
            {habits[hi].map((x, di) => (
              <button
                aria-label={`${h.name} · ${weekdays[di]}`}
                aria-pressed={!!x}
                className={`${x ? "checked" : ""} ${di === 3 ? "today" : ""}`}
                onClick={() => toggle(hi, di)}
                key={di}
              >
                {x && <Icon name="check" size={12} stroke={2.5} />}
              </button>
            ))}
          </div>
        ))}
      </div>
      <aside className="gentle-note">
        <Icon name="heart" size={18} />
        <p>
          <strong>
            {t(
              "A missed day is not a broken promise.",
              "Une journée manquée n’est pas une promesse rompue."
            )}
          </strong>
          {t("Begin again whenever you are ready.", "Reprends quand tu seras prête.")}
        </p>
      </aside>
    </main>
  );
}

const surrenderData = {
  control: [
    "How I prepare for tomorrow’s presentation",
    "Whether I ask for help when I need it",
    "The care I bring to my prayers",
  ],
  influence: [
    "The outcome of my thesis proposal",
    "How a difficult conversation unfolds",
  ],
  release: [
    "Other people’s expectations of me",
    "The exact timing of future opportunities",
  ],
};
function Surrender() {
  const t = useCopy();
  const { language } = useTheme();
  const [active, setActive] = useState<keyof typeof surrenderData>("control");
  const [items, setItems] = useState(surrenderData);
  const [input, setInput] = useState("");
  const [closed, setClosed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(
    () => () => {
      if (canSpeak) window.speechSynthesis.cancel();
    },
    [canSpeak]
  );

  const close = () => {
    if (canSpeak) window.speechSynthesis.cancel();
    setPlaying(false);
    setInput("");
    setItems(surrenderData);
    setActive("control");
    setClosed(true);
  };

  const play = () => {
    if (!canSpeak) return;
    if (playing) {
      window.speechSynthesis.cancel();
      setPlaying(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      t(
        "Take a slow breath. Name what is on your mind. Notice what you can do today, and trust Allah with the rest.",
        "Respire lentement. Nomme ce qui te préoccupe. Fais ce que tu peux aujourd’hui, et confie le reste à Allah."
      )
    );
    utterance.lang = language;
    utterance.rate = 0.8;
    utterance.onend = utterance.onerror = () => setPlaying(false);
    setPlaying(true);
    window.speechSynthesis.speak(utterance);
  };

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    setItems((v) => ({ ...v, [active]: [...v[active], input.trim()] }));
    setInput("");
  };

  const meta = {
    control: [
      t("CONTROL", "CONTRÔLE"),
      t("I can act directly", "Je peux agir"),
      t("What is one small action I can take?", "Quel petit pas puis-je faire ?"),
      "navy",
    ],
    influence: [
      "INFLUENCE",
      t("I can contribute", "Je peux contribuer"),
      t(
        "How can I show up without controlling the result?",
        "Comment contribuer sans contrôler le résultat ?"
      ),
      "gold",
    ],
    release: [
      t("RELEASE", "LÂCHER"),
      t("I can entrust", "Je peux confier"),
      t(
        "What would soften if I stopped carrying this?",
        "Qu’est-ce qui s’allégerait si je le déposais ?"
      ),
      "sage",
    ],
  } as const;

  return (
    <main>
      <AppHeader
        eyebrow={t("A practice of clarity", "Un exercice de clarté")}
        title={t("Surrender practice", "Pratique du lâcher-prise")}
        action="more"
      />
      {closed ? (
        <section className="theme-card">
          <p role="status">{t("Session closed", "Séance terminée")}</p>
          <h2>{t("Leave the rest with Allah.", "Confie le reste à Allah.")}</h2>
          <blockquote>
            {t(
              "Your session has been cleared. You don’t have to carry it forward.",
              "La séance a été effacée. Tu n’as pas à en porter le poids."
            )}
          </blockquote>
          <button className="primary-button full" onClick={() => setClosed(false)}>
            {t("Begin again", "Recommencer")}
          </button>
        </section>
      ) : (
        <>
          <p className="page-intro">
            {t(
              "Place each concern where it belongs. Clarity makes room for peaceful action.",
              "Place chaque préoccupation là où elle appartient."
            )}
          </p>
          <div className="surrender-tabs">
            {(["control", "influence", "release"] as const).map((key, i) => (
              <button
                aria-pressed={active === key}
                onClick={() => setActive(key)}
                className={active === key ? "active" : ""}
                key={key}
              >
                <span>0{i + 1}</span>
                {t(key, ["Contrôle", "Influence", "Lâcher"][i])}
              </button>
            ))}
          </div>
          <section className={`practice-card ${meta[active][3]}`}>
            <div className="practice-symbol">
              {active === "control" ? (
                <Icon name="target" size={25} />
              ) : active === "influence" ? (
                <Icon name="spark" size={25} />
              ) : (
                <Icon name="leaf" size={25} />
              )}
            </div>
            <p>{meta[active][0]}</p>
            <h2>{meta[active][1]}</h2>
            <blockquote>{meta[active][2]}</blockquote>
          </section>
          <SectionTitle title={t("What belongs here", "Ce qui a sa place ici")} />
          <div className="surrender-list">
            {items[active].map((item, i) => (
              <div key={`${item}-${i}`}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <p>{item}</p>
                <button
                  onClick={() =>
                    setItems((v) => ({
                      ...v,
                      [active]: v[active].filter((_, j) => i !== j),
                    }))
                  }
                >
                  <Icon name="close" size={15} />
                </button>
              </div>
            ))}
          </div>
          <form className="add-thought" onSubmit={add}>
            <Icon name="plus" size={18} />
            <input
              aria-label={t("Add a concern", "Ajouter une préoccupation")}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("Add a concern…", "Ajouter une préoccupation…")}
            />
            <button>{t("Add", "Ajouter")}</button>
          </form>
          <section className="breath-card">
            <div className="breath-circle">
              <i />
              <Icon name="spark" size={17} />
            </div>
            <div>
              <p>{t("Audio pause", "Pause audio")}</p>
              <strong>{t("Breathe. Name it. Place it.", "Respire. Nomme. Dépose.")}</strong>
            </div>
            <button
              disabled={!canSpeak}
              aria-label={playing ? t("Stop audio", "Arrêter l’audio") : t("Play audio", "Écouter")}
              onClick={play}
            >
              <Icon name={playing ? "pause" : "play"} size={16} />
            </button>
          </section>
          <button className="dashed-add" onClick={close}>
            <Icon name="leaf" size={17} />
            {t("Close in peace", "Terminer en paix")}
          </button>
        </>
      )}
    </main>
  );
}

const reflections = [
  {
    cadence: "DAILY",
    title: "Evening release",
    duration: "5 min",
    when: "Today · 9:15 PM",
    prompt: "What did I accomplish today? What is outside my control?",
    tone: "navy",
  },
  {
    cadence: "WEEKLY",
    title: "Weekly review",
    duration: "15 min",
    when: "Sunday · 6:00 PM",
    prompt: "What went well? What needs adjusting? What can I stop worrying about?",
    tone: "gold",
  },
  {
    cadence: "MONTHLY",
    title: "January reflection",
    duration: "30 min",
    when: "January 31 · 10:00 AM",
    prompt: "What have I learned? What am I carrying unnecessarily?",
    tone: "sage",
  },
  {
    cadence: "QUARTERLY",
    title: "Alignment check",
    duration: "45 min",
    when: "March 28 · 10:00 AM",
    prompt: "Am I still aligned with my intentions?",
    tone: "rose",
  },
];
const promptPairs = [
  [
    "What did I do with care today? What can I leave with Allah?",
    "Qu’ai-je fait avec soin aujourd’hui ? Que puis-je confier à Allah ?",
  ],
  [
    "What is one quiet thing I’m grateful for today?",
    "Pour quelle petite chose suis-je reconnaissante aujourd’hui ?",
  ],
  [
    "Where did I make an effort without needing to control the result?",
    "Où ai-je fait un effort sans chercher à maîtriser le résultat ?",
  ],
  [
    "What could I make a little lighter tomorrow?",
    "Qu’est-ce que je pourrais alléger demain ?",
  ],
  [
    "What deserves my attention, and what can wait?",
    "Qu’est-ce qui mérite mon attention, et qu’est-ce qui peut attendre ?",
  ],
];
function dailyPromptIndex() {
  const d = new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % promptPairs.length;
}
function Reflection() {
  const t = useCopy();
  const { language } = useTheme();
  const today = new Date(),
    key = dateKey(today);
  const [offset, setOffset] = useState(0);
  const index = (dailyPromptIndex() + offset) % promptPairs.length;
  const [written, setWritten] = useSaved("written", "");
  return (
    <main>
      <AppHeader
        eyebrow={t("Return to what matters", "Revenir à l’essentiel")}
        title={t("Reflection schedule", "Temps de bilan")}
        action="bell"
      />
      <section className="not-journal">
        <Icon name="book" size={20} />
        <div>
          <p>{t("Your notebook holds the words.", "Les mots restent dans ton carnet.")}</p>
          <span>
            {t(
              "This space simply protects the time.",
              "Cet espace te réserve simplement un moment."
            )}
          </span>
        </div>
      </section>
      <section className="next-reflection">
        <div className="reflection-top">
          <span>
            {today.toLocaleDateString(language, { month: "long", day: "numeric" }).toUpperCase()}
          </span>
          <Icon name="moon" size={19} />
        </div>
        <h2>{t("Evening release", "Pause du soir")}</h2>
        <p aria-live="polite">{t(promptPairs[index][0], promptPairs[index][1])}</p>
        <div className="flex flex-wrap items-center justify-between gap-x-3 mt-3">
          <button
            className="min-h-11 text-sm underline underline-offset-4"
            onClick={() => setOffset((v) => v + 1)}
          >
            {t("Next prompt", "Question suivante")}
          </button>
          <label className="min-h-11 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-(--gold)"
              checked={written === key}
              onChange={(e) => setWritten(e.target.checked ? key : "")}
            />
            {t("Marked as written", "Écrit dans le carnet")}
          </label>
        </div>
        <Link className="primary-button mt-3" to={`/reflection/guided?prompt=${index}`}>
          <Icon name="play" size={16} />
          {t("Start reflection · 5 min", "Commencer · 5 min")}
        </Link>
      </section>
      <SectionTitle title="Your rhythm" action="Edit schedule" />
      <div className="reflection-list">
        {reflections.slice(1).map((r) => (
          <article key={r.title}>
            <span className={`reflection-icon ${r.tone}`}>
              <Icon
                name={r.tone === "gold" ? "sun" : r.tone === "sage" ? "calendar" : "target"}
                size={18}
              />
            </span>
            <div>
              <p>
                {r.cadence} · {r.duration}
              </p>
              <h3>{r.title}</h3>
              <small>{r.when}</small>
            </div>
            <Icon name="chevron" size={17} />
          </article>
        ))}
      </div>
      <aside className="gentle-note">
        <Icon name="leaf" size={18} />
        <p>
          <strong>These are invitations, not obligations.</strong>Reschedule or skip whenever life
          asks you to.
        </p>
      </aside>
    </main>
  );
}

function GuidedReflection() {
  const t = useCopy();
  const { search } = useLocation();
  const prompt =
    promptPairs[Number(new URLSearchParams(search).get("prompt") ?? dailyPromptIndex())] ??
    promptPairs[dailyPromptIndex()];
  const [seconds, setSeconds] = useState(300);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running || seconds === 0) return;
    const timer = window.setInterval(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearInterval(timer);
  }, [running, seconds]);
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0"),
    secs = String(seconds % 60).padStart(2, "0");
  return (
    <main className="guided">
      <AppHeader eyebrow="Daily · Evening release" title="A quiet five minutes" back action="none" />
      <div className="guided-rule">
        <span>Write in your physical notebook</span>
      </div>
      <section className="prompt-card">
        <p>{t("TONIGHT’S PROMPT", "QUESTION DU SOIR")}</p>
        <Icon name="spark" size={22} />
        <h2>{t(prompt[0], prompt[1])}</h2>
      </section>
      <div className={`timer ${running ? "running" : ""}`}>
        <svg viewBox="0 0 190 190">
          <circle cx="95" cy="95" r="84" />
          <circle
            className="timer-progress"
            cx="95"
            cy="95"
            r="84"
            style={{ strokeDashoffset: 528 - (528 * seconds) / 300 }}
          />
        </svg>
        <div>
          <span>
            {mins}:{secs}
          </span>
          <small>{running ? "Take your time" : "Ready when you are"}</small>
        </div>
      </div>
      <button className="timer-button" onClick={() => setRunning(!running)}>
        <Icon name={running ? "pause" : "play"} size={18} />
        {running ? "Pause timer" : "Begin 5 minutes"}
      </button>
      <button className="quiet-button" onClick={() => setSeconds(300)}>
        Reset
      </button>
      <p className="guided-note">
        No words are saved here. This moment belongs to you and your notebook.
      </p>
    </main>
  );
}

function Toggle({
  on,
  setOn,
  label = "Enabled",
}: {
  on: boolean;
  setOn: (v: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`toggle ${on ? "on" : ""}`}
      onClick={() => setOn(!on)}
    >
      <i />
    </button>
  );
}
function Settings() {
  const { theme, mode, language, setLanguage, profile, setProfile } = useTheme();
  const t = useCopy();
  const [editing, setEditing] = useState(false);
  const [reminders, setReminders] = useSaved("reminders", [true, true, true, false]);
  const settingsRows = [
    [
      "bell",
      t("Gentle reminders", "Rappels bienveillants"),
      t("Kind nudges, never pressure", "Des rappels sans pression"),
    ],
    ["moon", t("Daily reflection", "Bilan quotidien"), "21:15"],
    [
      "calendar",
      t("Weekly review", "Bilan hebdomadaire"),
      t("Sunday · 6:00 PM", "Dimanche · 18:00"),
    ],
    [
      "target",
      t("Monthly reflection", "Bilan mensuel"),
      t("Last Sunday · 10:00 AM", "Dernier dimanche · 10:00"),
    ],
  ] as const;
  return (
    <main>
      <AppHeader
        eyebrow={t("Your space, your rhythm", "Ton espace, ton rythme")}
        title={t("Settings", "Réglages")}
        back
        action="none"
      />
      <section className="profile-card">
        <div className="avatar">{profile[0]?.toUpperCase()}</div>
        <div>
          <h2>{profile}</h2>
          <p>SURRENDER · 2027</p>
        </div>
        <button
          className="min-h-11 min-w-11 -ml-3 grid place-items-center"
          aria-label={t("Edit display name", "Modifier le prénom")}
          onClick={() => setEditing(!editing)}
        >
          <Icon name="edit" size={16} />
        </button>
      </section>
      {editing && (
        <form
          className="soft-form"
          onSubmit={(e) => {
            e.preventDefault();
            const name = String(new FormData(e.currentTarget).get("name")).trim();
            if (name) {
              setProfile(name);
              setEditing(false);
            }
          }}
        >
          <input
            name="name"
            aria-label={t("Display name", "Prénom")}
            defaultValue={profile}
            required
            maxLength={40}
            autoFocus
          />
          <button className="primary-button">{t("Save", "Enregistrer")}</button>
        </form>
      )}
      <p className="settings-label">
        {t("PERSONALIZATION & CONNECTIONS", "PERSONNALISATION ET CONNEXIONS")}
      </p>
      <div className="settings-group links">
        <Link to="/settings/theme">
          <span>
            <Icon name="sun" size={18} />
          </span>
          <div>
            <strong>{t("Theme customization", "Personnalisation du thème")}</strong>
            <small>
              {theme[0].toUpperCase() + theme.slice(1)} ·{" "}
              {mode === "dark"
                ? t("Dark", "Sombre")
                : mode === "light"
                  ? t("Light", "Clair")
                  : t("System", "Système")}
            </small>
          </div>
          <Icon name="chevron" size={16} />
        </Link>
        <Link to="/settings/calendar">
          <span>
            <Icon name="calendar" size={18} />
          </span>
          <div>
            <strong>{t("Android calendar", "Agenda Android")}</strong>
            <small>{t("Connection preview", "Aperçu de la connexion")}</small>
          </div>
          <Icon name="chevron" size={16} />
        </Link>
      </div>
      <div className="device-card flex flex-wrap items-center justify-between gap-2 mt-3">
        <strong>{t("Language", "Langue")}</strong>
        <div className="flex gap-1" role="group" aria-label={t("Language", "Langue")}>
          {(["en", "fr"] as const).map((code) => (
            <button
              className="device-action"
              key={code}
              aria-pressed={code === language}
              onClick={() => setLanguage(code)}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <p className="settings-label">{t("REMINDERS", "RAPPELS")}</p>
      <div className="settings-group">
        {settingsRows.map(([icon, label, detail], i) => (
          <div className="setting-row" key={icon}>
            <span>
              <Icon name={icon} size={18} />
            </span>
            <div>
              <strong>{label}</strong>
              <small>{detail}</small>
            </div>
            <Toggle
              label={label}
              on={reminders[i]}
              setOn={(v) =>
                setReminders((prev) => prev.map((value, index) => (index === i ? v : value)))
              }
            />
          </div>
        ))}
      </div>
      <DeviceSettings />
      <p className="settings-label">PREFERENCES</p>
      <div className="settings-group links">
        <button>
          <span>
            <Icon name="calendar" size={18} />
          </span>
          <div>
            <strong>Week starts on</strong>
            <small>Monday</small>
          </div>
          <Icon name="chevron" size={16} />
        </button>
        <button>
          <span>
            <Icon name="flag" size={18} />
          </span>
          <div>
            <strong>Priority categories</strong>
            <small>Academic, personal, professional, spiritual</small>
          </div>
          <Icon name="chevron" size={16} />
        </button>
      </div>
      <section className="philosophy-card">
        <Icon name="spark" size={19} />
        <p>
          “I am responsible for my efforts,
          <br />
          not for everything that happens.”
        </p>
      </section>
    </main>
  );
}

function DeviceSettings() {
  const t = useCopy();
  const install = useInstall();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(() =>
    typeof Notification === "undefined" ? "unsupported" : Notification.permission
  );
  const [message, setMessage] = useState("");
  const [backup, setBackup] = useState<[string, string][] | null>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const refresh = () =>
      setPermission(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  async function test() {
    try {
      if (typeof Notification === "undefined") return;
      const access =
        Notification.permission === "default"
          ? await Notification.requestPermission()
          : Notification.permission;
      setPermission(access);
      if (access !== "granted") {
        setMessage(t("No notification was sent.", "Aucune notification n’a été envoyée."));
        return;
      }
      await notify(
        t(
          "A quiet reminder: one small step is enough for now.",
          "Un rappel tout doux : un petit pas suffit pour l’instant."
        )
      );
      setMessage(t("Test reminder sent.", "Rappel de test envoyé."));
    } catch {
      setMessage(
        t(
          "This browser could not send a reminder.",
          "Ce navigateur n’a pas pu envoyer de rappel."
        )
      );
    }
  }

  return (
    <>
      <p className="settings-label">{t("ON THIS DEVICE", "SUR CET APPAREIL")}</p>
      <section className="device-card grid gap-4">
        {!install.installed && (
          <div>
            <button
              className="device-action"
              disabled={!install.available}
              onClick={() =>
                void install.install().catch(() =>
                  setMessage(t("Installation is unavailable here.", "Installation indisponible ici."))
                )
              }
            >
              {t("Install app", "Installer l’application")}
            </button>
            {!install.available && (
              <p>
                {t(
                  "Available when Android Chrome offers installation on the published app.",
                  "Disponible lorsque Chrome sur Android propose l’installation de l’application publiée."
                )}
              </p>
            )}
          </div>
        )}
        <div>
          <strong>{t("Notifications", "Notifications")}</strong>
          <p>
            {permission === "granted"
              ? t("Allowed", "Autorisées")
              : permission === "denied"
                ? t("Blocked in browser settings", "Bloquées par le navigateur")
                : permission === "default"
                  ? t("Not yet requested", "Pas encore demandées")
                  : t("Unavailable in this browser", "Indisponibles dans ce navigateur")}
          </p>
          <button
            className="device-action mt-2"
            disabled={permission === "unsupported" || permission === "denied"}
            onClick={() => void test()}
          >
            {t("Test reminder", "Tester un rappel")}
          </button>
        </div>
        <div>
          <strong>{t("Local backup", "Sauvegarde locale")}</strong>
          <p>
            {t(
              "Save or restore your settings and planner check-ins. No notebook entries are stored.",
              "Sauvegarde ou restaure tes réglages et ton suivi. Aucun texte de ton carnet n’est enregistré."
            )}
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            <button className="device-action" onClick={exportBackup}>
              {t("Export JSON", "Exporter JSON")}
            </button>
            <button className="device-action" onClick={() => file.current?.click()}>
              {t("Import JSON", "Importer JSON")}
            </button>
          </div>
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={async (e) => {
              const picked = e.target.files?.[0];
              e.target.value = "";
              if (!picked) return;
              setBackup(null);
              try {
                setBackup(await readBackup(picked));
                setMessage("");
              } catch {
                setMessage(
                  t(
                    "This isn’t a valid SURRENDER backup.",
                    "Ce fichier n’est pas une sauvegarde SURRENDER valide."
                  )
                );
              }
            }}
          />
        </div>
        {backup && (
          <div>
            <p>
              {t(
                "Restore these values? Matching data on this device will be replaced.",
                "Restaurer ces données ? Les données correspondantes seront remplacées."
              )}
            </p>
            <div className="flex gap-2 mt-2">
              <button
                className="device-action"
                onClick={() => {
                  try {
                    backup.forEach(([key, value]) => localStorage.setItem(key, value));
                    location.reload();
                  } catch {
                    setMessage(
                      t(
                        "Could not save the backup on this device.",
                        "Impossible de restaurer la sauvegarde sur cet appareil."
                      )
                    );
                  }
                }}
              >
                {t("Restore", "Restaurer")}
              </button>
              <button className="device-action" onClick={() => setBackup(null)}>
                {t("Cancel", "Annuler")}
              </button>
            </div>
          </div>
        )}
        {message && <p role="status">{message}</p>}
      </section>
    </>
  );
}

const themeOptions: {
  id: ThemeName;
  name: string;
  description: string;
  colors: string[];
}[] = [
  {
    id: "midnight",
    name: "Midnight",
    description: "Deep navy, champagne & ivory",
    colors: ["#17243A", "#C5A46D", "#F6F2EA"],
  },
  {
    id: "sand",
    name: "Sand",
    description: "Warm beige, cream & brown",
    colors: ["#6B5541", "#B9926E", "#F4EBDD"],
  },
  {
    id: "olive",
    name: "Olive",
    description: "Forest green, sage & ivory",
    colors: ["#263D33", "#8A9A7B", "#F4F1E7"],
  },
  {
    id: "mauve",
    name: "Mauve",
    description: "Muted plum, dusty rose & cream",
    colors: ["#503B4D", "#B88C91", "#F5ECE8"],
  },
];

function ThemeSettings() {
  const { theme, mode, setTheme, setMode } = useTheme();
  const t = useCopy();
  const [preview, setPreview] = useState<ThemeName>(theme);
  const apply = () => setTheme(preview);
  return (
    <main>
      <AppHeader
        eyebrow={t("Personalize your space", "Personnalise ton espace")}
        title={t("Theme customization", "Personnalisation du thème")}
        back
        action="none"
      />
      <p className="page-intro">
        Choose an atmosphere that feels supportive. Your planning tools and layout stay exactly the
        same.
      </p>
      <p className="settings-label">COLOR THEME</p>
      <div className="theme-picker">
        {themeOptions.map((option) => (
          <button
            aria-pressed={preview === option.id}
            className={`${preview === option.id ? "previewing" : ""} ${
              theme === option.id ? "applied" : ""
            }`}
            onClick={() => setPreview(option.id)}
            key={option.id}
          >
            <span className="theme-swatches">
              {option.colors.map((color) => (
                <i style={{ background: color }} key={color} />
              ))}
            </span>
            <span className="theme-option-copy">
              <strong>{option.name}</strong>
              <small>{option.description}</small>
            </span>
            <span className="theme-radio">{preview === option.id && <i />}</span>
          </button>
        ))}
      </div>
      <section className="theme-preview" data-preview={preview}>
        <div className="preview-top">
          <span>LIVE PREVIEW</span>
          <i>{preview === theme ? "CURRENT THEME" : "NOT APPLIED"}</i>
        </div>
        <div className="preview-card">
          <span className="preview-date">THURSDAY · JANUARY 14</span>
          <h2>
            Move with focus,
            <br />
            not force.
          </h2>
          <div className="preview-task">
            <i>
              <Icon name="check" size={12} />
            </i>
            <span>
              <strong>Today’s gentle priority</strong>
              <small>One meaningful step</small>
            </span>
          </div>
        </div>
      </section>
      <button className="primary-button full" onClick={apply} disabled={preview === theme}>
        {preview === theme
          ? "Theme applied"
          : `Apply ${themeOptions.find((opt) => opt.id === preview)?.name}`}
      </button>
      <p className="settings-label">APPEARANCE MODE</p>
      <div className="mode-picker">
        {(["light", "dark", "system"] as ModeName[]).map((item) => (
          <button
            aria-pressed={mode === item}
            className={mode === item ? "active" : ""}
            onClick={() => setMode(item)}
            key={item}
          >
            <Icon
              name={item === "light" ? "sun" : item === "dark" ? "moon" : "settings"}
              size={17}
            />
            <span>
              {item === "light"
                ? t("Light", "Clair")
                : item === "dark"
                  ? t("Dark", "Sombre")
                  : t("System", "Système")}
            </span>
            {mode === item && <Icon name="check" size={13} />}
          </button>
        ))}
      </div>
      <aside className="system-note">
        <Icon name="settings" size={16} />
        <p>System default follows your Android device appearance automatically.</p>
      </aside>
    </main>
  );
}

type ConnectionStage = "disconnected" | "permission" | "connecting" | "connected" | "error";
function CalendarIntegration() {
  const [stage, setStage] = useState<ConnectionStage>("disconnected");
  const [enabled, setEnabled] = useState(true);
  const [imported, setImported] = useState(true);
  const [calendars, setCalendars] = useState(["Personal"]);
  const [exports, setExports] = useState([
    "Scheduled tasks",
    "Deadlines",
    "Study sessions",
    "Reflection reminders",
  ]);
  const [synced, setSynced] = useState(false);
  const toggleList = (value: string, list: string[], setList: (v: string[]) => void) =>
    setList(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  const allow = () => {
    setStage("connecting");
    window.setTimeout(() => setStage("connected"), 850);
  };
  if (stage === "permission")
    return (
      <main>
        <AppHeader eyebrow="Android permission" title="Calendar access" back action="none" />
        <section className="permission-hero">
          <div>
            <Icon name="calendar" size={30} />
          </div>
          <p>SURRENDER would like to access your calendar</p>
          <span>
            This allows the app to view calendars on this Android device and add the activities you
            choose.
          </span>
        </section>
        <div className="permission-list">
          <div>
            <Icon name="check" size={16} />
            <p>
              <strong>Read calendar events</strong>
              <span>Display selected events beside your SURRENDER plans.</span>
            </p>
          </div>
          <div>
            <Icon name="plus" size={16} />
            <p>
              <strong>Add and update events</strong>
              <span>Export chosen activities without creating duplicates.</span>
            </p>
          </div>
        </div>
        <aside className="privacy-box">
          <Icon name="flag" size={17} />
          <p>Your calendar data stays on your device. SURRENDER never shares it.</p>
        </aside>
        <button className="primary-button full" onClick={allow}>
          Allow calendar access
        </button>
        <button className="quiet-wide" onClick={() => setStage("disconnected")}>
          Not now
        </button>
      </main>
    );
  if (stage === "connecting")
    return (
      <main>
        <AppHeader eyebrow="Google Calendar" title="Connecting…" back action="none" />
        <div className="connection-loading">
          <span className="sync-orbit">
            <Icon name="repeat" size={27} />
          </span>
          <h2>Preparing your calendars</h2>
          <p>
            Checking Android Calendar Provider permissions and looking for existing SURRENDER events.
          </p>
        </div>
      </main>
    );
  if (stage === "error")
    return (
      <main>
        <AppHeader eyebrow="Connection interrupted" title="Calendar not connected" back action="none" />
        <section className="error-state">
          <span>
            <Icon name="close" size={25} />
          </span>
          <h2>We couldn’t reach your calendar</h2>
          <p>
            Calendar permission may have been removed, or Google Calendar may be temporarily
            unavailable. Your SURRENDER plans are safe.
          </p>
          <button className="primary-button full" onClick={() => setStage("permission")}>
            Try again
          </button>
          <button className="quiet-wide" onClick={() => setStage("disconnected")}>
            Return to settings
          </button>
        </section>
      </main>
    );
  if (stage === "disconnected")
    return (
      <main>
        <AppHeader eyebrow="Settings · Connections" title="Android calendar" back action="none" />
        <section className="calendar-connect-hero">
          <div className="provider-mark">G</div>
          <p>GOOGLE CALENDAR · PROTOTYPE</p>
          <h2>
            See your whole day
            <br />
            in one calm view.
          </h2>
          <span>
            Preview the native Android connection flow. This PWA does not access or change your
            device calendar.
          </span>
        </section>
        <div className="connection-status">
          <span className="status-dot" />
          <div>
            <strong>Not connected</strong>
            <small>No calendar data is being accessed</small>
          </div>
        </div>
        <button className="primary-button full" onClick={() => setStage("permission")}>
          <Icon name="calendar" size={17} /> Connect Android Calendar
        </button>
        <button className="error-demo" onClick={() => setStage("error")}>
          Preview connection error
        </button>
        <div className="integration-capabilities">
          <div>
            <Icon name="plus" size={17} />
            <p>
              <strong>Export intentionally</strong>
              <span>Choose exactly which activity types leave the app.</span>
            </p>
          </div>
          <div>
            <Icon name="repeat" size={17} />
            <p>
              <strong>No duplicates</strong>
              <span>Event IDs are matched before creating or updating events.</span>
            </p>
          </div>
          <div>
            <Icon name="calendar" size={17} />
            <p>
              <strong>Clear source labels</strong>
              <span>Imported events remain visually distinct in the planner.</span>
            </p>
          </div>
        </div>
      </main>
    );
  return (
    <main>
      <AppHeader eyebrow="Settings · Connections" title="Android calendar" back action="none" />
      <section className="connected-banner">
        <div className="provider-mark">G</div>
        <div>
          <p>CONNECTED</p>
          <h2>Google Calendar</h2>
          <span>Last synced · Just now</span>
        </div>
        <span className="status-pill on">ACTIVE</span>
      </section>
      <div className="setting-row standalone">
        <span>
          <Icon name="repeat" size={18} />
        </span>
        <div>
          <strong>Calendar integration</strong>
          <small>Pause all importing and exporting</small>
        </div>
        <Toggle on={enabled} setOn={setEnabled} />
      </div>
      <p className="settings-label">CALENDARS TO DISPLAY</p>
      <div className="check-options">
        {["Personal", "University", "Work"].map((item) => (
          <button onClick={() => toggleList(item, calendars, setCalendars)} key={item}>
            <span className={`option-check ${calendars.includes(item) ? "checked" : ""}`}>
              {calendars.includes(item) && <Icon name="check" size={12} />}
            </span>
            <i className={item.toLowerCase()} />
            <div>
              <strong>{item}</strong>
              <small>
                {item === "Personal"
                  ? "amina@gmail.com"
                  : item === "University"
                    ? "Student calendar"
                    : "Professional calendar"}
              </small>
            </div>
          </button>
        ))}
      </div>
      <p className="settings-label">EXPORT FROM SURRENDER</p>
      <div className="check-options compact">
        {["Scheduled tasks", "Deadlines", "Study sessions", "Reflection reminders"].map((item) => (
          <button onClick={() => toggleList(item, exports, setExports)} key={item}>
            <span className={`option-check ${exports.includes(item) ? "checked" : ""}`}>
              {exports.includes(item) && <Icon name="check" size={12} />}
            </span>
            <div>
              <strong>{item}</strong>
            </div>
          </button>
        ))}
      </div>
      <div className="setting-row standalone import-toggle">
        <span>
          <Icon name="calendar" size={18} />
        </span>
        <div>
          <strong>Show imported events</strong>
          <small>Alongside SURRENDER activities in Planner</small>
        </div>
        <Toggle on={imported} setOn={setImported} />
      </div>
      <button
        className="secondary-button sync-button"
        onClick={() => {
          setSynced(true);
          window.setTimeout(() => setSynced(false), 1800);
        }}
      >
        <Icon name={synced ? "check" : "repeat"} size={17} />
        {synced ? "Everything is up to date" : "Sync now"}
        <span />
      </button>
      <aside className="dedupe-note">
        <Icon name="check" size={16} />
        <p>
          <strong>Duplicate protection is on.</strong>Previously exported activities are updated in
          place using their Android event ID.
        </p>
      </aside>
      <button className="disconnect-button" onClick={() => setStage("disconnected")}>
        Disconnect Google Calendar
      </button>
    </main>
  );
}

function NotFound() {
  return (
    <main>
      <AppHeader title="A quiet detour" back action="none" />
      <div className="empty-state">
        <Icon name="leaf" size={32} />
        <h2>This page has been released.</h2>
        <Link className="primary-button" to="/">
          Return home
        </Link>
      </div>
    </main>
  );
}

export const router = createBrowserRouter(
  [
    {
      path: "/",
      Component: Shell,
      children: [
        { index: true, Component: Home },
        { path: "welcome", Component: Welcome },
        { path: "planner/month", Component: MonthPlanner },
        { path: "planner/week", Component: WeekPlanner },
        { path: "planner/day", Component: DayPlanner },
        { path: "goals", Component: Goals },
        { path: "goals/masters", Component: GoalDetail },
        { path: "habits", Component: Habits },
        { path: "surrender", Component: Surrender },
        { path: "reflection", Component: Reflection },
        { path: "reflection/guided", Component: GuidedReflection },
        { path: "settings", Component: Settings },
        { path: "settings/theme", Component: ThemeSettings },
        { path: "settings/calendar", Component: CalendarIntegration },
        { path: "*", Component: NotFound },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL }
);