import React, { useEffect, useMemo, useRef, useState } from 'react';
import { THEMES, getPalette } from './theme';
import { TRANSLATIONS, getDailyPrompt } from './i18n';
import {
  exportStateJson,
  getLockMeta,
  getTodayKey,
  importStateJson,
  loadState,
  parseReadOnlyIcs,
  resetAppLock,
  saveState,
  setAppLock,
  verifyAppLock,
} from './storage';

const TABS = ['home', 'planner', 'goals', 'surrender', 'reflect'];

function buildMonthDays(dateStr) {
  const [y, m] = dateStr.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const lastDay = new Date(y, m, 0).getDate();
  const startOffset = (first.getDay() + 6) % 7; // Monday-first
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= lastDay; d++) {
    cells.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return cells;
}

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [activeTab, setActiveTab] = useState('home');
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true
  );

  // App Lock state
  const [lockMeta, setLockMeta] = useState(() => getLockMeta());
  const [isUnlocked, setIsUnlocked] = useState(() => !getLockMeta().enabled);
  const [unlockInput, setUnlockInput] = useState('');
  const [unlockError, setUnlockError] = useState(false);
  const [newLockSecret, setNewLockSecret] = useState('');
  const [newLockType, setNewLockType] = useState(() => getLockMeta().type || 'pin');

  // PWA install & notifications
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  // Ephemeral UI inputs
  const [newPlanText, setNewPlanText] = useState('');
  const [newConcern, setNewConcern] = useState('');
  const [timerSeconds, setTimerSeconds] = useState(0);
  const fileInputRef = useRef(null);
  const icsInputRef = useRef(null);

  const todayKey = getTodayKey();
  const lang = state.preferences.language || 'en';
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const { tokens } = useMemo(
    () => getPalette(state.preferences.theme, state.preferences.colorMode, systemDark),
    [state.preferences.theme, state.preferences.colorMode, systemDark]
  );

  // Persist state
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Watch system theme
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Auto-lock when tab/app goes to background
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && lockMeta.enabled && state.preferences.autoLockOnHide) {
        setIsUnlocked(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [lockMeta.enabled, state.preferences.autoLockOnHide]);

  // Android PWA install prompt
  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    if (standalone) setIsInstalled(true);

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // 5-min quiet timer in Reflect
  useEffect(() => {
    if (timerSeconds <= 0) return undefined;
    const id = setInterval(() => {
      setTimerSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timerSeconds]);

  const cardStyle = {
    backgroundColor: tokens.surface,
    border: `1px solid ${tokens.border}`,
    borderRadius: 18,
    padding: 16,
  };

  const buttonStyle = (primary = false) => ({
    backgroundColor: primary ? tokens.accent : tokens.surfaceAlt,
    color: primary ? tokens.accentText : tokens.text,
    border: `1px solid ${primary ? tokens.accent : tokens.border}`,
    borderRadius: 12,
    padding: '10px 14px',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
  });

  const inputStyle = {
    backgroundColor: tokens.surfaceAlt,
    color: tokens.text,
    border: `1px solid ${tokens.border}`,
    borderRadius: 12,
    padding: '10px 12px',
    fontSize: 14,
    width: '100%',
    boxSizing: 'border-box',
    outline: 'none',
  };

  // Handlers
  const handleUnlock = async (e) => {
    e.preventDefault();
    const ok = await verifyAppLock(unlockInput);
    if (ok) {
      setIsUnlocked(true);
      setUnlockInput('');
      setUnlockError(false);
    } else {
      setUnlockError(true);
    }
  };

  const handleSaveLock = async () => {
    if (!newLockSecret.trim()) return;
    const meta = await setAppLock(newLockSecret, newLockType);
    setLockMeta(meta);
    setNewLockSecret('');
    setIsUnlocked(true);
  };

  const handleResetLock = () => {
    resetAppLock();
    setLockMeta({ enabled: false, type: 'pin' });
    setIsUnlocked(true);
  };

  const handleInstallApp = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setIsInstalled(true);
    setDeferredPrompt(null);
  };

  const handleRequestNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    const res = await Notification.requestPermission();
    setNotifPermission(res);
  };

  const handleTestReminder = () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(t.appName, { body: t.home.tawakkulDefault });
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([exportStateJson(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `surrender-2027-backup-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const next = importStateJson(String(reader.result || ''));
        setState(next);
      } catch {
        // Ignore malformed JSON silently
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImportIcs = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const events = parseReadOnlyIcs(String(reader.result || ''));
      setState((prev) => ({
        ...prev,
        planner: { ...prev.planner, importedReadOnly: events },
      }));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const addPlanItem = () => {
    const title = newPlanText.trim();
    if (!title) return;
    setState((prev) => ({
      ...prev,
      planner: {
        ...prev.planner,
        items: [
          ...prev.planner.items,
          { id: `p_${Date.now()}`, date: prev.planner.selectedDate, title, time: '', done: false },
        ],
      },
    }));
    setNewPlanText('');
  };

  const addConcern = () => {
    const text = newConcern.trim();
    if (!text) return;
    const pillar = state.surrender.activePillar;
    setState((prev) => ({
      ...prev,
      surrender: {
        ...prev.surrender,
        closedAt: null,
        concerns: {
          ...prev.surrender.concerns,
          [pillar]: [...(prev.surrender.concerns[pillar] || []), { id: `c_${Date.now()}`, text }],
        },
      },
    }));
    setNewConcern('');
  };

  const removeConcern = (pillar, id) => {
    setState((prev) => ({
      ...prev,
      surrender: {
        ...prev.surrender,
        concerns: {
          ...prev.surrender.concerns,
          [pillar]: (prev.surrender.concerns[pillar] || []).filter((c) => c.id !== id),
        },
      },
    }));
  };

  const closeSurrenderInPeace = () => {
    setState((prev) => ({
      ...prev,
      surrender: {
        ...prev.surrender,
        concerns: { control: [], influence: [], release: [] },
        closedAt: new Date().toISOString(),
      },
    }));
  };

  const dailyPrompt = getDailyPrompt(lang, state.reflect.promptOffset);
  const markedToday = Boolean(state.reflect.writtenByDate[todayKey]);
  const monthCells = buildMonthDays(state.planner.selectedDate);
  const dayItems = state.planner.items.filter((i) => i.date === state.planner.selectedDate);
  const dayReadOnly = state.planner.importedReadOnly.filter(
    (i) => i.date === state.planner.selectedDate
  );

  // --- Lock screen ---
  if (lockMeta.enabled && !isUnlocked) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          backgroundColor: tokens.bg,
          color: tokens.text,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <form onSubmit={handleUnlock} style={{ ...cardStyle, width: '100%', maxWidth: 360 }}>
          <h2 style={{ margin: '0 0 8px', fontSize: 20 }}>{t.settings.unlockTitle}</h2>
          <p style={{ margin: '0 0 16px', color: tokens.muted, fontSize: 14 }}>{t.appName}</p>
          <input
            type="password"
            inputMode={lockMeta.type === 'pin' ? 'numeric' : 'text'}
            value={unlockInput}
            onChange={(e) => {
              setUnlockInput(e.target.value);
              setUnlockError(false);
            }}
            placeholder={t.settings.unlockPlaceholder}
            style={{ ...inputStyle, marginBottom: 12 }}
          />
          {unlockError && (
            <p style={{ color: '#D97777', fontSize: 13, margin: '0 0 12px' }}>
              {t.settings.unlockError}
            </p>
          )}
          <button type="submit" style={{ ...buttonStyle(true), width: '100%' }}>
            {t.settings.unlockAction}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        backgroundColor: tokens.bg,
        color: tokens.text,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 20px 12px',
          borderBottom: `1px solid ${tokens.border}`,
        }}
      >
        <div>
          <div style={{ fontSize: 12, letterSpacing: '0.08em', color: tokens.muted }}>
            {t.appName}
          </div>
          <div style={{ fontSize: 18, fontWeight: 600 }}>
            {activeTab === 'settings' ? t.tabs.settings : t.tabs[activeTab]}
          </div>
        </div>
        <button
          onClick={() => setActiveTab(activeTab === 'settings' ? 'home' : 'settings')}
          style={buttonStyle(activeTab === 'settings')}
          aria-label={t.tabs.settings}
        >
          {t.tabs.settings}
        </button>
      </header>

      {/* Main Content */}
      <main style={{ flex: 1, padding: '16px 16px 96px', maxWidth: 520, width: '100%', margin: '0 auto', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* HOME */}
        {activeTab === 'home' && (
          <>
            <div style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 13, color: tokens.muted }}>
                  {state.profile.name ? `Salam, ${state.profile.name}` : 'Salam'}
                </div>
                <div style={{ fontSize: 15, fontWeight: 600, marginTop: 2 }}>
                  {state.preferences.lightDay ? t.home.lightDayOn : t.home.lightDay}
                </div>
              </div>
              <button
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    preferences: { ...prev.preferences, lightDay: !prev.preferences.lightDay },
                  }))
                }
                style={buttonStyle(state.preferences.lightDay)}
              >
                {t.home.lightDay}
              </button>
            </div>

            {/* Always visible even in Light day mode: Intention + Priority + Tawakkul */}
            <div style={cardStyle}>
              <label style={{ display: 'block', fontSize: 12, color: tokens.muted, marginBottom: 6 }}>
                {t.home.intentionLabel}
              </label>
              <input
                value={state.home.intention}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    home: { ...prev.home, intention: e.target.value, updatedFor: todayKey },
                  }))
                }
                placeholder="..."
                style={{ ...inputStyle, marginBottom: 12 }}
              />
              <label style={{ display: 'block', fontSize: 12, color: tokens.muted, marginBottom: 6 }}>
                {t.home.priorityLabel}
              </label>
              <input
                value={state.home.priority}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    home: { ...prev.home, priority: e.target.value, updatedFor: todayKey },
                  }))
                }
                placeholder="..."
                style={inputStyle}
              />
            </div>

            <div style={{ ...cardStyle, backgroundColor: tokens.surfaceAlt }}>
              <div style={{ fontSize: 12, color: tokens.muted, marginBottom: 4 }}>
                {t.home.tawakkulLabel}
              </div>
              <div style={{ fontSize: 15, lineHeight: 1.5 }}>
                {state.home.tawakkulNote || t.home.tawakkulDefault}
              </div>
            </div>

            {!state.preferences.lightDay && (
              <>
                <div style={cardStyle}>
                  <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>{t.home.habits}</div>
                  {state.goals.habits.map((h) => (
                    <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '6px 0' }}>
                      <span>{h.title}</span>
                      <span style={{ color: tokens.muted }}>
                        {t.goals.pacingWeek.replace('{count}', String(h.daysThisWeek))}
                      </span>
                    </div>
                  ))}
                </div>
                <div style={cardStyle}>
                  <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>{t.home.comingUp}</div>
                  {dayReadOnly.length === 0 ? (
                    <div style={{ fontSize: 13, color: tokens.muted }}>{t.planner.empty}</div>
                  ) : (
                    dayReadOnly.map((ev) => (
                      <div key={ev.id} style={{ fontSize: 14, padding: '4px 0', color: tokens.readOnlyText }}>
                        {ev.time ? `${ev.time} — ` : ''}{ev.title} ({t.planner.readOnly})
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </>
        )}

        {/* PLANNER */}
        {activeTab === 'planner' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {['month', 'week', 'day'].map((v) => (
                <button
                  key={v}
                  onClick={() =>
                    setState((prev) => ({ ...prev, planner: { ...prev.planner, view: v } }))
                  }
                  style={buttonStyle(state.planner.view === v)}
                >
                  {t.planner[v]}
                </button>
              ))}
            </div>

            {state.planner.view === 'month' && (
              <div style={cardStyle}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, textAlign: 'center' }}>
                  {monthCells.map((cell, idx) =>
                    cell ? (
                      <button
                        key={cell}
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            planner: { ...prev.planner, selectedDate: cell },
                          }))
                        }
                        style={{
                          padding: '8px 0',
                          borderRadius: 10,
                          border: `1px solid ${cell === state.planner.selectedDate ? tokens.accent : 'transparent'}`,
                          backgroundColor:
                            cell === state.planner.selectedDate ? tokens.accent : 'transparent',
                          color: cell === state.planner.selectedDate ? tokens.accentText : tokens.text,
                          fontSize: 13,
                          cursor: 'pointer',
                        }}
                      >
                        {Number(cell.slice(-2))}
                      </button>
                    ) : (
                      <div key={`e_${idx}`} />
                    )
                  )}
                </div>
              </div>
            )}

            <div style={cardStyle}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                <input
                  value={newPlanText}
                  onChange={(e) => setNewPlanText(e.target.value)}
                  placeholder={`${state.planner.selectedDate}...`}
                  style={inputStyle}
                />
                <button onClick={addPlanItem} style={buttonStyle(true)}>
                  {t.planner.addItem}
                </button>
              </div>

              {dayReadOnly.map((ev) => (
                <div
                  key={ev.id}
                  style={{
                    backgroundColor: tokens.readOnlyBg,
                    color: tokens.readOnlyText,
                    borderRadius: 10,
                    padding: '8px 10px',
                    fontSize: 13,
                    marginBottom: 8,
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>{ev.time ? `${ev.time} · ` : ''}{ev.title}</span>
                  <span>{t.planner.readOnly}</span>
                </div>
              ))}

              {dayItems.length === 0 && dayReadOnly.length === 0 ? (
                <div style={{ fontSize: 13, color: tokens.muted }}>{t.planner.empty}</div>
              ) : (
                dayItems.map((item) => (
                  <label
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 0',
                      borderTop: `1px solid ${tokens.border}`,
                      fontSize: 14,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() =>
                        setState((prev) => ({
                          ...prev,
                          planner: {
                            ...prev.planner,
                            items: prev.planner.items.map((p) =>
                              p.id === item.id ? { ...p, done: !p.done } : p
                            ),
                          },
                        }))
                      }
                    />
                    <span style={{ textDecoration: item.done ? 'line-through' : 'none' }}>
                      {item.title}
                    </span>
                  </label>
                ))
              )}
            </div>
          </>
        )}

        {/* GOALS */}
        {activeTab === 'goals' && (
          <>
            <div style={{ ...cardStyle, backgroundColor: tokens.surfaceAlt, fontSize: 14 }}>
              {t.goals.nonGuiltNote}
            </div>

            <div style={cardStyle}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 10 }}>{t.goals.annualGoals}</div>
              {state.goals.annual.map((g) => (
                <div key={g.id} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 6 }}>
                    <span>{g.title}</span>
                    <span style={{ color: tokens.muted }}>{g.progress}%</span>
                  </div>
                  <div style={{ height: 8, backgroundColor: tokens.surfaceAlt, borderRadius: 99, overflow: 'hidden' }}>
                    <div style={{ width: `${g.progress}%`, height: '100%', backgroundColor: tokens.accent }} />
                  </div>
                  <button
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        goals: {
                          ...prev.goals,
                          annual: prev.goals.annual.map((x) =>
                            x.id === g.id ? { ...x, progress: Math.min(100, x.progress + 5) } : x
                          ),
                        },
                      }))
                    }
                    style={{ ...buttonStyle(false), marginTop: 8, padding: '6px 10px', fontSize: 12 }}
                  >
                    {t.goals.resumeGently}
                  </button>
                </div>
              ))}
            </div>

            <div style={cardStyle}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 10 }}>{t.goals.habitsRoutines}</div>
              {state.goals.habits.map((h) => (
                <div
                  key={h.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 0',
                    borderTop: `1px solid ${tokens.border}`,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 14 }}>{h.title}</div>
                    <div style={{ fontSize: 12, color: tokens.muted }}>
                      {t.goals.pacingWeek.replace('{count}', String(h.daysThisWeek))}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        goals: {
                          ...prev.goals,
                          habits: prev.goals.habits.map((x) =>
                            x.id === h.id
                              ? { ...x, daysThisWeek: Math.min(7, x.daysThisWeek + 1) }
                              : x
                          ),
                        },
                      }))
                    }
                    style={{ ...buttonStyle(false), padding: '6px 10px', fontSize: 12 }}
                  >
                    +1
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* SURRENDER */}
        {activeTab === 'surrender' && (
          <>
            {state.surrender.closedAt ? (
              <div style={{ ...cardStyle, textAlign: 'center', padding: 28 }}>
                <div style={{ fontSize: 20, fontWeight: 600, marginBottom: 6 }}>
                  {t.surrender.closedTitle}
                </div>
                <div style={{ fontSize: 14, color: tokens.muted, marginBottom: 18 }}>
                  {t.surrender.closedSubtitle}
                </div>
                <button
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      surrender: { ...prev.surrender, closedAt: null },
                    }))
                  }
                  style={buttonStyle(true)}
                >
                  {t.surrender.beginAgain}
                </button>
              </div>
            ) : (
              <>
                {/* Clean equal-width 3-segment pill bar (refined layout) */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 8,
                    marginBottom: 4,
                  }}
                >
                  {['control', 'influence', 'release'].map((pillar) => {
                    const active = state.surrender.activePillar === pillar;
                    return (
                      <button
                        key={pillar}
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            surrender: { ...prev.surrender, activePillar: pillar },
                          }))
                        }
                        style={{
                          ...buttonStyle(active),
                          borderRadius: 999,
                          padding: '10px 8px',
                          textAlign: 'center',
                        }}
                      >
                        {t.surrender[pillar]}
                      </button>
                    );
                  })}
                </div>

                {/* Focus card with breathing room */}
                <div style={{ ...cardStyle, marginTop: 4 }}>
                  <div style={{ fontSize: 12, color: tokens.muted, marginBottom: 6 }}>
                    {t.surrender[state.surrender.activePillar]}
                  </div>
                  <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 14 }}>
                    {t.surrender.whatBelongsHere}
                  </div>

                  {(state.surrender.concerns[state.surrender.activePillar] || []).map((c) => (
                    <div
                      key={c.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 0',
                        borderBottom: `1px solid ${tokens.border}`,
                        fontSize: 14,
                      }}
                    >
                      <span>{c.text}</span>
                      <button
                        onClick={() => removeConcern(state.surrender.activePillar, c.id)}
                        style={{
                          background: 'transparent',
                          color: tokens.muted,
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: 16,
                        }}
                        aria-label="Remove"
                      >
                        ×
                      </button>
                    </div>
                  ))}

                  {/* Aligned input + Add button on the same horizontal row */}
                  <div style={{ display: 'flex', gap: 8, marginTop: 14, alignItems: 'center' }}>
                    <input
                      value={newConcern}
                      onChange={(e) => setNewConcern(e.target.value)}
                      placeholder={t.surrender.addConcernPlaceholder}
                      style={{ ...inputStyle, flex: 1 }}
                    />
                    <button onClick={addConcern} style={buttonStyle(true)}>
                      {t.surrender.add}
                    </button>
                  </div>
                </div>

                {/* Audio pause compact bar */}
                <div
                  style={{
                    ...cardStyle,
                    backgroundColor: tokens.audioBg,
                    color: tokens.audioAccent,
                    padding: '12px 16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{t.surrender.audioPause}</span>
                  <span style={{ fontSize: 12 }}>Ready</span>
                </div>

                <button
                  onClick={closeSurrenderInPeace}
                  style={{ ...buttonStyle(true), width: '100%', padding: '14px 16px' }}
                >
                  {t.surrender.closeInPeace}
                </button>
              </>
            )}
          </>
        )}

        {/* REFLECT (Paper notebook companion — no text input stored) */}
        {activeTab === 'reflect' && (
          <>
            <div style={cardStyle}>
              <div style={{ fontSize: 12, color: tokens.muted, marginBottom: 8 }}>
                {t.reflect.paperNote}
              </div>
              <div style={{ fontSize: 19, lineHeight: 1.45, fontWeight: 500, marginBottom: 16 }}>
                {dailyPrompt.text}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      reflect: {
                        ...prev.reflect,
                        promptOffset: prev.reflect.promptOffset + 1,
                      },
                    }))
                  }
                  style={buttonStyle(false)}
                >
                  {t.reflect.shuffle}
                </button>
                <button
                  onClick={() => setTimerSeconds(timerSeconds > 0 ? 0 : 300)}
                  style={buttonStyle(timerSeconds > 0)}
                >
                  {timerSeconds > 0
                    ? `${Math.floor(timerSeconds / 60)}:${String(timerSeconds % 60).padStart(2, '0')}`
                    : t.reflect.timer5Min}
                </button>
              </div>
            </div>

            <label
              style={{
                ...cardStyle,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={markedToday}
                onChange={() =>
                  setState((prev) => ({
                    ...prev,
                    reflect: {
                      ...prev.reflect,
                      writtenByDate: {
                        ...prev.reflect.writtenByDate,
                        [todayKey]: !prev.reflect.writtenByDate[todayKey],
                      },
                    },
                  }))
                }
              />
              <span style={{ fontSize: 15, fontWeight: 500 }}>{t.reflect.markedAsWritten}</span>
            </label>
          </>
        )}

        {/* SETTINGS */}
        {activeTab === 'settings' && (
          <>
            <div style={cardStyle}>
              <label style={{ display: 'block', fontSize: 12, color: tokens.muted, marginBottom: 6 }}>
                {t.settings.profileName}
              </label>
              <input
                value={state.profile.name}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, name: e.target.value },
                  }))
                }
                style={inputStyle}
              />
            </div>

            <div style={cardStyle}>
              <div style={{ fontSize: 13, color: tokens.muted, marginBottom: 8 }}>{t.settings.theme}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginBottom: 12 }}>
                {Object.values(THEMES).map((th) => (
                  <button
                    key={th.id}
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        preferences: { ...prev.preferences, theme: th.id },
                      }))
                    }
                    style={buttonStyle(state.preferences.theme === th.id)}
                  >
                    {th.label[lang]}
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 13, color: tokens.muted, marginBottom: 8 }}>{t.settings.colorMode}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
                {['dark', 'light', 'system'].map((m) => (
                  <button
                    key={m}
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        preferences: { ...prev.preferences, colorMode: m },
                      }))
                    }
                    style={buttonStyle(state.preferences.colorMode === m)}
                  >
                    {t.settings.modes[m]}
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 13, color: tokens.muted, marginBottom: 8 }}>{t.settings.language}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                {['en', 'fr'].map((l) => (
                  <button
                    key={l}
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        preferences: { ...prev.preferences, language: l },
                      }))
                    }
                    style={buttonStyle(lang === l)}
                  >
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Android PWA Install */}
            {!isInstalled && deferredPrompt && (
              <div style={cardStyle}>
                <button onClick={handleInstallApp} style={{ ...buttonStyle(true), width: '100%' }}>
                  {t.settings.installApp}
                </button>
              </div>
            )}

            {/* Notifications */}
            <div style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{t.settings.notifications}</span>
                <span style={{ fontSize: 12, color: tokens.muted }}>
                  {t.settings.notifStatus[notifPermission] || t.settings.notifStatus.unsupported}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {notifPermission === 'default' && (
                  <button onClick={handleRequestNotifications} style={buttonStyle(true)}>
                    {t.settings.notifStatus.default}
                  </button>
                )}
                <button onClick={handleTestReminder} style={buttonStyle(false)}>
                  {t.settings.testReminder}
                </button>
              </div>
            </div>

            {/* App Lock (PIN / Password) */}
            <div style={cardStyle}>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>{t.settings.appLock}</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
                <button
                  onClick={() => setNewLockType('pin')}
                  style={buttonStyle(newLockType === 'pin')}
                >
                  {t.settings.lockTypePin}
                </button>
                <button
                  onClick={() => setNewLockType('password')}
                  style={buttonStyle(newLockType === 'password')}
                >
                  {t.settings.lockTypePassword}
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="password"
                  inputMode={newLockType === 'pin' ? 'numeric' : 'text'}
                  value={newLockSecret}
                  onChange={(e) => setNewLockSecret(e.target.value)}
                  placeholder={t.settings.unlockPlaceholder}
                  style={inputStyle}
                />
                <button onClick={handleSaveLock} style={buttonStyle(true)}>
                  {t.settings.setLock}
                </button>
              </div>
              {lockMeta.enabled && (
                <button
                  onClick={handleResetLock}
                  style={{ ...buttonStyle(false), marginTop: 10, width: '100%' }}
                >
                  {t.settings.resetLock}
                </button>
              )}
            </div>

            {/* Read-only .ics + JSON backup */}
            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button onClick={() => icsInputRef.current?.click()} style={buttonStyle(false)}>
                {t.settings.calendarImport}
              </button>
              <input ref={icsInputRef} type="file" accept=".ics" hidden onChange={handleImportIcs} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button onClick={handleExportJson} style={buttonStyle(false)}>
                  {t.settings.exportJson}
                </button>
                <button onClick={() => fileInputRef.current?.click()} style={buttonStyle(false)}>
                  {t.settings.importJson}
                </button>
              </div>
              <input ref={fileInputRef} type="file" accept="application/json" hidden onChange={handleImportJson} />
            </div>
          </>
        )}
      </main>

      {/* Bottom Tab Navigation */}
      <nav
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: tokens.surface,
          borderTop: `1px solid ${tokens.border}`,
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          padding: '8px 6px calc(8px + env(safe-area-inset-bottom))',
        }}
      >
        {TABS.map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                background: 'transparent',
                border: 'none',
                color: active ? tokens.accent : tokens.muted,
                fontSize: 12,
                fontWeight: active ? 700 : 500,
                padding: '6px 2px',
                cursor: 'pointer',
              }}
            >
              {t.tabs[tab]}
            </button>
          );
        })}
      </nav>
    </div>
  );
}