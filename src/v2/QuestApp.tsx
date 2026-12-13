import React, { useEffect, useRef, useState } from "react";
import {
  Shield, Sparkles, Gift, Lock, ArrowUpCircle, Check, X,
  House, ListChecks, Dumbbell, Route, MoreHorizontal, Download, Upload, Flame, ChevronRight,
} from "lucide-react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../firebase";
import { VIRTUES, VICES, DEFAULT_WORKOUTS, HSPU_LEVELS, MILESTONES, INITIAL_MINDSET_REVIEW } from "../data";
import { DayProgress, WorkoutDay, HspuLog, DayMindsetReviews, WholeLifeScores, MindsetReview } from "../types";
import { STATS, StatKey, ChestRecord, computeHero, requiredCore, WAKE_VIRTUE, BIBLE_VIRTUE, CORE_VIRTUES } from "../Hero";
import { GOAL_CHAPTERS, WEEKLY_QUESTS } from "./goals2027";

// ---------- Data shared with the v1 Virtue Tracker (same localStorage keys and cloud doc) ----------
interface AppData {
  dayProgress: DayProgress;
  exerciseWeights: Record<string, number>;
  completedSetsHistory: Record<string, Record<string, boolean[]>>;
  customWorkouts: WorkoutDay[];
  workoutDaySelections: Record<string, number>;
  hspuLog: HspuLog;
  mindsetReviews: DayMindsetReviews;
  wholeLifeScores: WholeLifeScores;
  initialStreaks: any;
  // v2-only (also stored by v1 hero panel for chests and upgrades)
  chests: Record<string, ChestRecord>;
  heroUpgrades: Record<StatKey, number>;
  weeklyLog: Record<string, string[]>;
  goalChecks: Record<string, boolean>;
}

const KEYS: Record<keyof AppData, string> = {
  dayProgress: "vt_day_progress",
  exerciseWeights: "vt_exercise_weights",
  completedSetsHistory: "vt_completed_sets",
  customWorkouts: "vt_custom_workouts",
  workoutDaySelections: "vt_workout_day_selections",
  hspuLog: "vt_hspu_log",
  mindsetReviews: "vt_mindset_reviews",
  wholeLifeScores: "vt_whole_life",
  initialStreaks: "vt_initial_streaks",
  chests: "vt_chests",
  heroUpgrades: "vt_hero_upgrades",
  weeklyLog: "vt_weekly_log",
  goalChecks: "vt_goal_checks",
};

const DEFAULT_DATA: AppData = {
  dayProgress: {},
  exerciseWeights: {},
  completedSetsHistory: {},
  customWorkouts: DEFAULT_WORKOUTS,
  workoutDaySelections: {},
  hspuLog: { totalSessions: 0, activeStreak: 0, completedMilestones: [], loggedDates: [] },
  mindsetReviews: {},
  wholeLifeScores: {
    health: null, mentalEmotional: null, partnerSignificantOther: null, family: null, friends: null,
    mission: null, experiences: null, spirit: null, finances: null, learning: null,
  },
  initialStreaks: null,
  chests: {},
  heroUpgrades: { spirit: 0, vitality: 0, mind: 0 },
  weeklyLog: {},
  goalChecks: {},
};

const loadData = (): AppData => {
  const d: any = { ...DEFAULT_DATA };
  (Object.keys(KEYS) as (keyof AppData)[]).forEach(k => {
    try {
      const raw = localStorage.getItem(KEYS[k]);
      if (raw !== null) d[k] = JSON.parse(raw);
    } catch { /* keep default */ }
  });
  return d as AppData;
};

// ---------- Dates ----------
const fmt = (dt: Date) =>
  `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
const todayKey = () => fmt(new Date());
const parseKey = (k: string) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (k: string, n: number) => { const dt = parseKey(k); dt.setDate(dt.getDate() + n); return fmt(dt); };
const weekKeyOf = (k: string) => {
  const dt = parseKey(k);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
  return fmt(dt);
};
const daysUntil2027 = () => {
  const ms = new Date(2027, 0, 1).getTime() - new Date().setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil(ms / 86400000));
};

const CHEST_REWARDS = [
  { label: "Pouch of Grace", grace: 15 },
  { label: "Grace Cache", grace: 25 },
  { label: "Rare Relic", grace: 40 },
  { label: "Title: Faithful Steward", grace: 10 },
];

const HERO_TITLE = "Knight of the Narrow Road";

type Tab = "hero" | "quests" | "train" | "stages" | "more";
type MoreView = "menu" | "hspu" | "life" | "reflect" | "data";

// ---------- Cloud sync (same doc as v1) ----------
const useCloud = (data: AppData, setData: React.Dispatch<React.SetStateAction<AppData>>) => {
  const [user, setUser] = useState<User | null>(null);
  const loadedRef = useRef(false);
  const lastSyncedRef = useRef<string>("");

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    return onAuthStateChanged(auth, u => { setUser(u); loadedRef.current = false; });
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !user) return;
    const ref = doc(db, "users", user.uid, "appData", "state");
    return onSnapshot(ref, snap => {
      if (snap.exists()) {
        const cloud = snap.data() as any;
        const picked: Partial<AppData> = {};
        (Object.keys(KEYS) as (keyof AppData)[]).forEach(k => { if (cloud[k] !== undefined) (picked as any)[k] = cloud[k]; });
        setData(prev => {
          const next = { ...prev, ...picked };
          lastSyncedRef.current = JSON.stringify(next);
          return next;
        });
      }
      loadedRef.current = true;
    });
  }, [user, setData]);

  useEffect(() => {
    if (!isFirebaseConfigured || !user || !loadedRef.current) return;
    const json = JSON.stringify(data);
    if (json === lastSyncedRef.current) return;
    const t = setTimeout(() => {
      lastSyncedRef.current = json;
      setDoc(doc(db, "users", user.uid, "appData", "state"), { ...data, updatedAt: new Date().toISOString() }).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [data, user]);

  return user;
};

// ---------- App ----------
export default function QuestApp() {
  const [data, setData] = useState<AppData>(loadData);
  const [tab, setTab] = useState<Tab>("hero");
  const [moreView, setMoreView] = useState<MoreView>("menu");
  const today = todayKey();
  const user = useCloud(data, setData);

  // Persist every change locally so v1 and v2 stay in sync on this device (v1 reads on reload).
  useEffect(() => {
    (Object.keys(KEYS) as (keyof AppData)[]).forEach(k => localStorage.setItem(KEYS[k], JSON.stringify(data[k])));
  }, [data]);

  const update = <K extends keyof AppData>(key: K, value: AppData[K] | ((prev: AppData[K]) => AppData[K])) =>
    setData(prev => ({ ...prev, [key]: typeof value === "function" ? (value as any)(prev[key]) : value }));

  const hero = computeHero(data.dayProgress, data.chests, data.heroUpgrades);
  const todayLog = data.dayProgress[today] ?? { virtues: [], vices: [] };
  const coreList = requiredCore(today);
  const coreDone = coreList.every(v => todayLog.virtues.includes(v));
  const questsDone = todayLog.virtues.length;
  const chest = data.chests[today];

  const toggleVirtue = (v: string) => update("dayProgress", prev => {
    const cur = prev[today] ?? { virtues: [], vices: [] };
    const virtues = cur.virtues.includes(v) ? cur.virtues.filter(x => x !== v) : [...cur.virtues, v];
    return { ...prev, [today]: { ...cur, virtues } };
  });
  const toggleVice = (v: string) => update("dayProgress", prev => {
    const cur = prev[today] ?? { virtues: [], vices: [] };
    const vices = cur.vices.includes(v) ? cur.vices.filter(x => x !== v) : [...cur.vices, v];
    return { ...prev, [today]: { ...cur, vices } };
  });

  const openChest = () => {
    if (!coreDone || chest) return;
    const pick = CHEST_REWARDS[Math.floor(Math.random() * CHEST_REWARDS.length)];
    update("chests", prev => ({ ...prev, [today]: { label: pick.label, grace: pick.grace } }));
  };

  const buyUpgrade = (k: StatKey) => {
    if (hero.available < hero.statLevels[k].nextCost) return;
    update("heroUpgrades", prev => ({ ...prev, [k]: (prev[k] || 0) + 1 }));
  };

  // Stage track: last 14 days
  const track = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)).map(k => {
    const log = data.dayProgress[k];
    const v = log?.virtues ?? [];
    let status: "none" | "partial" | "chest" | "clean" = "none";
    if (v.length > 0) status = "partial";
    if (requiredCore(k).every(x => v.includes(x))) status = (log?.vices.length ?? 0) === 0 ? "clean" : "chest";
    return { k, status };
  });

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: "hero", label: "Hero", icon: House },
    { id: "quests", label: "Quests", icon: ListChecks },
    { id: "train", label: "Train", icon: Dumbbell },
    { id: "stages", label: "Stages", icon: Route },
    { id: "more", label: "More", icon: MoreHorizontal },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-28">
      <div className="max-w-xl mx-auto px-4 pt-6">
        {/* Top banner, like AFK Journey's daily limit bar */}
        <div className="flex items-center justify-between gap-3 mb-4 text-xs font-mono">
          <div className="px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-amber-300">
            Daily quests <span className="text-white font-bold">{questsDone}/{VIRTUES.length}</span>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-sky-300">
            2027 begins in <span className="text-white font-bold">{daysUntil2027()}d</span>
          </div>
        </div>

        {tab === "hero" && (
          <div className="space-y-5">
            {/* Portrait card */}
            <div className="relative rounded-3xl overflow-hidden border border-amber-400/30 bg-gradient-to-b from-sky-700/60 via-sky-900/60 to-slate-950 p-6 shadow-[0_0_40px_rgba(251,191,36,0.12)]">
              <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_50%_30%,rgba(253,230,138,0.5),transparent_60%)]" />
              <div className="relative flex flex-col items-center py-6">
                <p className="text-[11px] uppercase tracking-[0.3em] text-amber-200/80 font-mono">{HERO_TITLE}</p>
                <div className="my-5 w-44 h-44 rounded-full bg-gradient-to-br from-amber-300/30 via-sky-400/20 to-slate-900 border-2 border-amber-300/70 flex items-center justify-center shadow-[0_0_50px_rgba(251,191,36,0.35)]">
                  <Shield className="w-20 h-20 text-amber-100 drop-shadow-[0_0_12px_rgba(253,230,138,0.7)]" />
                </div>
                <h1 className="text-3xl font-display font-bold text-white tracking-wide">The Narrow Road</h1>
              </div>
              <div className="relative flex items-end justify-between">
                <div className="px-4 py-3 rounded-2xl bg-slate-950/70 border border-amber-400/40 text-center">
                  <p className="text-[10px] uppercase tracking-widest text-amber-200/80 font-mono">Season Level</p>
                  <p className="text-4xl font-display font-bold text-amber-300">{hero.characterLevel}</p>
                </div>
                <div className="px-3 py-2 rounded-2xl bg-slate-950/70 border border-slate-700 text-xs text-slate-300">
                  Grace <span className="text-white font-bold">{Math.max(0, hero.available)}</span>
                </div>
              </div>
            </div>

            {/* Resource bars */}
            <div className="grid grid-cols-1 gap-3">
              {(Object.keys(STATS) as StatKey[]).map(k => {
                const s = STATS[k];
                const sl = hero.statLevels[k];
                const Icon = s.icon;
                return (
                  <div key={k} className="flex items-center gap-3 p-3 rounded-2xl bg-slate-900/60 border border-slate-800">
                    <div className="p-2 rounded-xl bg-slate-800 text-amber-200"><Icon className="w-5 h-5" /></div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold text-slate-100">{s.label}</span>
                        <span className="font-mono text-amber-300">Lv {sl.level}</span>
                      </div>
                      <div className="mt-2 h-2.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className={`h-full ${s.color} transition-all`} style={{ width: `${sl.progress * 100}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Chest */}
            <div className="p-5 rounded-3xl bg-slate-900/60 border border-slate-800">
              <div className="flex items-center gap-2 mb-3">
                <Gift className="w-5 h-5 text-amber-300" />
                <h3 className="font-display font-bold text-white">Today's Chest</h3>
              </div>
              {chest ? (
                <p className="text-sm text-amber-200">Opened: <span className="font-bold">{chest.label}</span> (+{chest.grace} grace)</p>
              ) : coreDone ? (
                <button onClick={openChest} className="w-full py-4 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 font-bold shadow-[0_0_25px_rgba(251,191,36,0.4)] hover:brightness-110 transition">
                  Open Chest
                </button>
              ) : (
                <div className="flex items-start gap-2 text-sm text-slate-400">
                  <Lock className="w-4 h-4 mt-0.5 shrink-0" />
                  <p>Finish {coreList.filter(v => !todayLog.virtues.includes(v)).join(", ")} to unlock.</p>
                </div>
              )}
            </div>

            {/* Level up */}
            <div className="p-5 rounded-3xl bg-slate-900/60 border border-slate-800">
              <h3 className="font-display font-bold text-white mb-3">Level Up</h3>
              <div className="space-y-2">
                {(Object.keys(STATS) as StatKey[]).map(k => {
                  const can = hero.available >= hero.statLevels[k].nextCost;
                  return (
                    <button key={k} onClick={() => buyUpgrade(k)} disabled={!can}
                      className={`w-full flex items-center justify-between p-3 rounded-2xl border text-sm font-semibold transition ${
                        can ? "bg-amber-400/10 border-amber-400/50 text-amber-100 hover:bg-amber-400/20" : "bg-slate-800/40 border-slate-800 text-slate-500"
                      }`}>
                      <span>{STATS[k].label} to Lv {hero.statLevels[k].level + 1}</span>
                      <span className="flex items-center gap-1 font-mono"><ArrowUpCircle className="w-4 h-4" />{hero.statLevels[k].nextCost}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stage track */}
            <div className="p-5 rounded-3xl bg-slate-900/60 border border-slate-800">
              <h3 className="font-display font-bold text-white mb-1">Stage Track</h3>
              <p className="text-xs text-slate-500 mb-4">The last two weeks. Glowing nodes are days you cleared the core.</p>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {track.map(({ k, status }) => (
                  <div key={k} className="flex flex-col items-center gap-1 shrink-0">
                    <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-[10px] font-bold ${
                      status === "clean" ? "bg-amber-300 border-amber-200 text-slate-950 shadow-[0_0_14px_rgba(251,191,36,0.7)]"
                      : status === "chest" ? "bg-amber-500/40 border-amber-400 text-amber-100"
                      : status === "partial" ? "bg-sky-900 border-sky-500 text-sky-200"
                      : "bg-slate-800 border-slate-700 text-slate-500"}`}>
                      {status === "clean" ? <Flame className="w-4 h-4" /> : status === "none" ? "" : <Check className="w-3.5 h-3.5" />}
                    </div>
                    <span className="text-[9px] font-mono text-slate-500">{k.slice(8)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "quests" && (
          <div className="space-y-5">
            <Section title="Daily Quests" subtitle="Today only. Core quests unlock your chest.">
              <div className="space-y-2">
                {VIRTUES.map(v => {
                  const on = todayLog.virtues.includes(v);
                  const core = CORE_VIRTUES.includes(v);
                  const isWake = v === WAKE_VIRTUE;
                  const notWorkDay = isWake && !requiredCore(today).includes(WAKE_VIRTUE);
                  return (
                    <QuestRow key={v} label={v} on={on} tag={core ? "Core" : undefined} muted={notWorkDay ? "Not a work day" : undefined} onClick={() => toggleVirtue(v)} tone="emerald" />
                  );
                })}
              </div>
            </Section>

            <Section title="Guardrails" subtitle="Logging a vice doesn't cost points, but it cancels the clean-day bonus.">
              <div className="space-y-2">
                {VICES.map(v => (
                  <QuestRow key={v} label={v} on={todayLog.vices.includes(v)} onClick={() => toggleVice(v)} tone="rose" />
                ))}
              </div>
            </Section>

            <Section title="Weekly Quests" subtitle={`Week of ${weekKeyOf(today)}`}>
              <div className="space-y-2">
                {WEEKLY_QUESTS.map(q => {
                  const wk = weekKeyOf(today);
                  const on = (data.weeklyLog[wk] ?? []).includes(q.id);
                  return (
                    <QuestRow key={q.id} label={q.label} on={on} tag="Weekly" tone="amber"
                      onClick={() => update("weeklyLog", prev => {
                        const cur = prev[wk] ?? [];
                        return { ...prev, [wk]: cur.includes(q.id) ? cur.filter(x => x !== q.id) : [...cur, q.id] };
                      })} />
                  );
                })}
              </div>
            </Section>
          </div>
        )}

        {tab === "train" && <TrainView data={data} update={update} today={today} />}

        {tab === "stages" && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">2027 Stages</h2>
              <p className="text-sm text-slate-400">Clear each goal as it lands. Chapters open as the year moves.</p>
            </div>
            {GOAL_CHAPTERS.map((ch, ci) => (
              <div key={ch.id} className="relative">
                <div className="mb-3">
                  <p className="text-[11px] uppercase tracking-widest text-amber-300/80 font-mono">{ch.subtitle}</p>
                  <h3 className="font-display text-lg font-bold text-white">{ch.title}</h3>
                </div>
                <div className="relative pl-6 space-y-3 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                  {ch.goals.map(g => {
                    const done = !!data.goalChecks[g.id];
                    return (
                      <button key={g.id} onClick={() => update("goalChecks", prev => ({ ...prev, [g.id]: !prev[g.id] }))}
                        className={`relative w-full text-left p-4 rounded-2xl border transition ${
                          done ? "bg-amber-400/10 border-amber-400/50" : "bg-slate-900/60 border-slate-800 hover:border-slate-700"}`}>
                        <span className={`absolute -left-[18px] top-5 w-3 h-3 rounded-full border-2 ${done ? "bg-amber-300 border-amber-200" : "bg-slate-900 border-slate-600"}`} />
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className={`font-semibold ${done ? "text-amber-100" : "text-slate-100"}`}>{g.label}</p>
                            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mt-0.5">{g.category}</p>
                          </div>
                          {done && <Check className="w-5 h-5 text-amber-300 shrink-0" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {ci < GOAL_CHAPTERS.length - 1 && <div className="h-px bg-slate-800 mt-6" />}
              </div>
            ))}
          </div>
        )}

        {tab === "more" && <MoreView view={moreView} setView={setMoreView} data={data} update={update} today={today} user={user} />}
      </div>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 inset-x-0 bg-slate-950/95 backdrop-blur border-t border-slate-800 pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-xl mx-auto grid grid-cols-5">
          {tabs.map(t => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button key={t.id} onClick={() => { setTab(t.id); if (t.id === "more") setMoreView("menu"); }}
                className={`flex flex-col items-center gap-1 py-3 text-[11px] font-semibold transition ${active ? "text-amber-300" : "text-slate-500"}`}>
                <Icon className={`w-5 h-5 ${active ? "drop-shadow-[0_0_6px_rgba(251,191,36,0.7)]" : ""}`} />
                {t.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

// ---------- Small pieces ----------
function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="p-5 rounded-3xl bg-slate-900/60 border border-slate-800">
      <h3 className="font-display font-bold text-white text-lg">{title}</h3>
      {subtitle && <p className="text-xs text-slate-500 mb-4">{subtitle}</p>}
      {children}
    </div>
  );
}

function QuestRow({ label, on, tag, muted, onClick, tone }: { label: string; on: boolean; tag?: string; muted?: string; onClick: () => void; tone: "emerald" | "rose" | "amber" }) {
  const onStyle = tone === "emerald" ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-200"
    : tone === "rose" ? "bg-rose-500/10 border-rose-500/40 text-rose-200"
    : "bg-amber-400/10 border-amber-400/50 text-amber-100";
  const boxStyle = tone === "emerald" ? "bg-emerald-500 border-emerald-400" : tone === "rose" ? "bg-rose-500 border-rose-400" : "bg-amber-400 border-amber-300 text-slate-950";
  return (
    <button onClick={onClick} className={`w-full flex items-center justify-between p-4 rounded-2xl border transition ${on ? onStyle : "bg-slate-800/40 border-slate-800 text-slate-400 hover:border-slate-700"}`}>
      <div className="text-left">
        <span className="text-sm font-semibold">{label}</span>
        {tag && <span className="ml-2 text-[10px] font-mono uppercase tracking-wider text-amber-300/80">{tag}</span>}
        {muted && <p className="text-[11px] text-slate-500">{muted}</p>}
      </div>
      <div className={`w-6 h-6 rounded-lg border flex items-center justify-center ${on ? boxStyle : "border-slate-600"}`}>
        {on && (tone === "rose" ? <X className="w-4 h-4 stroke-[3]" /> : <Check className="w-4 h-4 stroke-[3]" />)}
      </div>
    </button>
  );
}

// ---------- Train ----------
function TrainView({ data, update, today }: { data: AppData; update: any; today: string }) {
  const workouts = data.customWorkouts;
  const dow = parseKey(today).getDay();
  const defaultIdx = workouts.length ? ((dow + 6) % 7) % workouts.length : 0;
  const idx = data.workoutDaySelections[today] ?? defaultIdx;
  const day: WorkoutDay | undefined = workouts[idx];
  const sets = data.completedSetsHistory[today] ?? {};

  const toggleSet = (exId: string, i: number, total: number) => update("completedSetsHistory", (prev: any) => {
    const dayMap = prev[today] ?? {};
    const cur: boolean[] = dayMap[exId] ?? Array(total).fill(false);
    const next = cur.map((b, j) => (j === i ? !b : b));
    return { ...prev, [today]: { ...dayMap, [exId]: next } };
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Training</h2>
        <p className="text-sm text-slate-400">Pick today's session. Set checkboxes save as you go.</p>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {workouts.map((w, i) => (
          <button key={i} onClick={() => update("workoutDaySelections", (prev: any) => ({ ...prev, [today]: i }))}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold border ${i === idx ? "bg-amber-400 text-slate-950 border-amber-300" : "bg-slate-900 border-slate-800 text-slate-400"}`}>
            {w.dayName}
          </button>
        ))}
      </div>
      {day && (
        <Section title={day.focusTitle} subtitle={`${day.dayName} · ${day.exercises.length} exercises`}>
          <div className="space-y-3">
            {day.exercises.map(ex => {
              const done: boolean[] = sets[ex.id] ?? Array(ex.sets).fill(false);
              const weight = data.exerciseWeights[ex.id] ?? ex.weight;
              return (
                <div key={ex.id} className="p-4 rounded-2xl bg-slate-800/40 border border-slate-800">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-100 text-sm">{ex.name}</p>
                    <span className="font-mono text-xs text-amber-300">{weight} lb</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mb-3">{ex.sets} sets · {ex.reps}</p>
                  <div className="flex gap-2 flex-wrap">
                    {Array.from({ length: ex.sets }).map((_, i) => (
                      <button key={i} onClick={() => toggleSet(ex.id, i, ex.sets)}
                        className={`w-10 h-10 rounded-xl border text-xs font-bold ${done[i] ? "bg-emerald-500 border-emerald-400 text-white" : "bg-slate-900 border-slate-700 text-slate-400"}`}>
                        {done[i] ? <Check className="w-4 h-4 mx-auto stroke-[3]" /> : i + 1}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      )}
    </div>
  );
}

// ---------- More ----------
function MoreView({ view, setView, data, update, today, user }: { view: MoreView; setView: (v: MoreView) => void; data: AppData; update: any; today: string; user: User | null }) {
  if (view === "menu") {
    const items: { id: MoreView; label: string; sub: string }[] = [
      { id: "hspu", label: "HSPU Trial", sub: "Handstand push-up progression" },
      { id: "life", label: "Whole Life Assessment", sub: "Ten areas, scored 1 to 10" },
      { id: "reflect", label: "Mindset Review", sub: "Morning and evening prompts" },
      { id: "data", label: "Data", sub: "Export, import, and sync status" },
    ];
    return (
      <div className="space-y-3">
        <h2 className="font-display text-2xl font-bold text-white mb-2">More</h2>
        {items.map(i => (
          <button key={i.id} onClick={() => setView(i.id)} className="w-full flex items-center justify-between p-4 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700">
            <div className="text-left">
              <p className="font-semibold text-slate-100">{i.label}</p>
              <p className="text-xs text-slate-500">{i.sub}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-500" />
          </button>
        ))}
      </div>
    );
  }
  const back = <button onClick={() => setView("menu")} className="text-xs text-amber-300 mb-3">← Back</button>;
  if (view === "hspu") return <>{back}<HspuView data={data} update={update} today={today} /></>;
  if (view === "life") return <>{back}<LifeView data={data} update={update} /></>;
  if (view === "reflect") return <>{back}<ReflectView data={data} update={update} today={today} /></>;
  return <>{back}<DataView data={data} update={update} user={user} /></>;
}

function HspuView({ data, update, today }: { data: AppData; update: any; today: string }) {
  const log = data.hspuLog;
  const loggedToday = log.loggedDates.includes(today);
  const logSession = () => {
    if (loggedToday) return;
    const dates = [today, ...log.loggedDates];
    const total = log.totalSessions + 1;
    // consecutive-day streak ending today
    const set = new Set(dates);
    let streak = 0; let cursor = today;
    while (set.has(cursor)) { streak++; cursor = addDays(cursor, -1); }
    update("hspuLog", { totalSessions: total, activeStreak: streak, completedMilestones: MILESTONES.filter(m => total >= m), loggedDates: dates });
  };
  return (
    <div className="space-y-5">
      <Section title="HSPU Trial" subtitle={`${log.totalSessions} sessions · ${log.activeStreak} day streak`}>
        <button onClick={logSession} disabled={loggedToday}
          className={`w-full py-4 rounded-2xl font-bold ${loggedToday ? "bg-slate-800 text-slate-500" : "bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950"}`}>
          {loggedToday ? "Session logged today" : "Log today's session"}
        </button>
        <div className="flex flex-wrap gap-2 mt-4">
          {MILESTONES.map(m => (
            <span key={m} className={`px-3 py-1 rounded-full text-xs font-mono border ${log.completedMilestones.includes(m) ? "bg-amber-400/20 border-amber-400/50 text-amber-200" : "bg-slate-900 border-slate-800 text-slate-500"}`}>{m} sessions</span>
          ))}
        </div>
      </Section>
      {HSPU_LEVELS.map(l => (
        <Section key={l.id} title={`Level ${l.level}: ${l.name}`} subtitle={`${l.weeks} · ${l.description}`}>
          <ul className="text-sm text-slate-300 list-disc pl-5 space-y-1">{l.exercises.map(e => <li key={e}>{e}</li>)}</ul>
        </Section>
      ))}
    </div>
  );
}

function LifeView({ data, update }: { data: AppData; update: any }) {
  const areas: { key: keyof WholeLifeScores; label: string }[] = [
    { key: "health", label: "Health" }, { key: "mentalEmotional", label: "Mental/Emotional" },
    { key: "partnerSignificantOther", label: "Partner/Significant Other" }, { key: "family", label: "Family" },
    { key: "friends", label: "Friends" }, { key: "mission", label: "Mission" }, { key: "experiences", label: "Experiences" },
    { key: "spirit", label: "Spirit" }, { key: "finances", label: "Finances" }, { key: "learning", label: "Learning" },
  ];
  return (
    <Section title="Whole Life Assessment" subtitle="Drag each area to score it. Scores are private to your devices and your cloud account.">
      <div className="space-y-4">
        {areas.map(a => {
          const val = data.wholeLifeScores[a.key];
          return (
            <div key={a.key}>
              <div className="flex justify-between text-sm"><span className="text-slate-200">{a.label}</span><span className="font-mono text-amber-300">{val ?? "–"}</span></div>
              <input type="range" min={1} max={10} value={val ?? 5}
                onChange={e => update("wholeLifeScores", (prev: WholeLifeScores) => ({ ...prev, [a.key]: Number(e.target.value) }))}
                className="w-full accent-amber-400" />
            </div>
          );
        })}
      </div>
    </Section>
  );
}

const MORNING_PROMPTS: [keyof MindsetReview["morningAnswers"], string][] = [
  ["excited", "What am I excited about today?"],
  ["person", "Who will I be today?"],
  ["needsMe", "Who needs me today?"],
  ["stressor", "What stressor am I expecting?"],
  ["handling", "How will I handle it?"],
  ["surprise", "What surprise might come my way?"],
  ["excellence", "What would excellence look like today?"],
  ["comfortZone", "Where am I tempted to stay in my comfort zone?"],
];
const EVENING_PROMPTS: [keyof MindsetReview["eveningAnswers"], string][] = [
  ["appreciated", "What did I get to appreciate?"],
  ["handledWell", "What did I handle well?"],
  ["learned", "What did I learn?"],
  ["madeBetter", "What could I have made better?"],
  ["connected", "Who did I connect with?"],
  ["therapistSays", "What would a wise friend say about today?"],
];
const SCORE_PROMPTS: [keyof MindsetReview["scorecard"], string][] = [
  ["clarity", "Clarity"], ["productivity", "Productivity"], ["energy", "Energy"],
  ["influence", "Influence"], ["necessity", "Necessity"], ["courage", "Courage"],
];

function ReflectView({ data, update, today }: { data: AppData; update: any; today: string }) {
  const review: MindsetReview = data.mindsetReviews[today] ?? JSON.parse(JSON.stringify(INITIAL_MINDSET_REVIEW));
  const set = (group: "morningAnswers" | "eveningAnswers" | "scorecard", key: string, value: string) =>
    update("mindsetReviews", (prev: DayMindsetReviews) => {
      const cur: MindsetReview = prev[today] ?? JSON.parse(JSON.stringify(INITIAL_MINDSET_REVIEW));
      return { ...prev, [today]: { ...cur, [group]: { ...(cur as any)[group], [key]: value } } };
    });
  const field = (label: string, value: string, onChange: (v: string) => void) => (
    <div key={label}>
      <label className="text-xs text-slate-400">{label}</label>
      <textarea value={value} onChange={e => onChange(e.target.value)} rows={2}
        className="w-full mt-1 p-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:border-amber-400/60 outline-none" />
    </div>
  );
  return (
    <div className="space-y-5">
      <Section title="Morning" subtitle="Set the day before it sets you.">
        <div className="space-y-4">{MORNING_PROMPTS.map(([k, label]) => field(label, review.morningAnswers[k], v => set("morningAnswers", k, v)))}</div>
      </Section>
      <Section title="Evening" subtitle="Review honestly, without punishing yourself.">
        <div className="space-y-4">{EVENING_PROMPTS.map(([k, label]) => field(label, review.eveningAnswers[k], v => set("eveningAnswers", k, v)))}</div>
      </Section>
      <Section title="Scorecard" subtitle="One line on each.">
        <div className="space-y-4">{SCORE_PROMPTS.map(([k, label]) => field(label, review.scorecard[k], v => set("scorecard", k, v)))}</div>
      </Section>
    </div>
  );
}

function DataView({ data, update, user }: { data: AppData; update: any; user: User | null }) {
  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `virtue-tracker-${todayKey()}.json`; a.click();
    URL.revokeObjectURL(url);
  };
  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const parsed = JSON.parse(String(ev.target?.result));
        Object.keys(KEYS).forEach(k => { if (parsed[k] !== undefined) update(k as keyof AppData, parsed[k]); });
        alert("Import complete.");
      } catch { alert("That file could not be read."); }
    };
    reader.readAsText(f);
  };
  return (
    <Section title="Data" subtitle="Your data lives on this device and syncs when you're signed in.">
      <p className="text-sm text-slate-300 mb-4">
        Cloud sync: <span className={user ? "text-emerald-300 font-semibold" : "text-slate-500"}>{user ? "on" : "off (sign in on the Virtue Tracker home page)"}</span>
      </p>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={exportData} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-slate-800 border border-slate-700 text-sm font-semibold"><Download className="w-4 h-4" />Export</button>
        <label className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-slate-800 border border-slate-700 text-sm font-semibold cursor-pointer"><Upload className="w-4 h-4" />Import<input type="file" accept="application/json" onChange={importData} className="hidden" /></label>
      </div>
      <p className="text-[11px] text-slate-500 mt-4 flex items-center gap-1"><Sparkles className="w-3 h-3" /> Stat XP, grace, and chests all come from the same logs as the v1 app.</p>
    </Section>
  );
}
