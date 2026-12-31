import { useEffect, useState } from "react";
import { Activity, Moon, Heart, Save } from "lucide-react";
import { localDateKey } from "./Hero";

// Apple Watch numbers entered by hand for now. Keys are calendar dates (YYYY-MM-DD).
export interface HealthEntry {
  sleepHours?: number | null;
  sleepScore?: number | null;
  bedtime?: string;
  wakeTime?: string;
  move?: number | null;      // active calories (kcal)
  exercise?: number | null;  // exercise minutes
  stand?: number | null;     // stand hours
  restingHR?: number | null;
}
export interface HealthGoals { move: number; exercise: number; stand: number }

export const HEALTH_KEY = "vt_health";
export const HEALTH_GOALS_KEY = "vt_health_goals";
const DEFAULT_GOALS: HealthGoals = { move: 500, exercise: 30, stand: 12 };

export const readHealth = (): Record<string, HealthEntry> => {
  try { return JSON.parse(localStorage.getItem(HEALTH_KEY) || "{}"); } catch { return {}; }
};
export const readHealthGoals = (): HealthGoals => {
  try { return { ...DEFAULT_GOALS, ...JSON.parse(localStorage.getItem(HEALTH_GOALS_KEY) || "{}") }; } catch { return DEFAULT_GOALS; }
};

const yesterdayKey = () => {
  const d = new Date();
  return localDateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
};

const fmtLabel = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
};

// Three Apple-style rings: outer = Move, middle = Exercise, inner = Stand.
export function ActivityRings({ entry, goals }: { entry: HealthEntry; goals: HealthGoals }) {
  const ring = (r: number, value: number | null | undefined, goal: number, color: string) => {
    const C = 2 * Math.PI * r;
    const p = goal > 0 ? Math.min((value ?? 0) / goal, 1) : 0;
    return (
      <g>
        <circle cx="100" cy="100" r={r} fill="none" stroke="#1e293b" strokeWidth="14" />
        <circle cx="100" cy="100" r={r} fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - p)} transform="rotate(-90 100 100)"
          style={{ transition: "stroke-dashoffset 0.6s ease" }} />
      </g>
    );
  };
  return (
    <svg viewBox="0 0 200 200" className="w-44 h-44 shrink-0">
      {ring(90, entry.move, goals.move, "#f43f5e")}
      {ring(72, entry.exercise, goals.exercise, "#22c55e")}
      {ring(54, entry.stand, goals.stand, "#06b6d4")}
    </svg>
  );
}

const pct = (v: number | null | undefined, goal: number) => (goal > 0 ? Math.round(Math.min(((v ?? 0) / goal) * 100, 999)) : 0);

export default function HealthTab() {
  const [health, setHealth] = useState<Record<string, HealthEntry>>(readHealth);
  const [goals, setGoals] = useState<HealthGoals>(readHealthGoals);
  const [draftDate, setDraftDate] = useState<string>(yesterdayKey);
  const [draft, setDraft] = useState<HealthEntry>({});
  const [savedNote, setSavedNote] = useState<string>("");

  useEffect(() => { localStorage.setItem(HEALTH_KEY, JSON.stringify(health)); }, [health]);
  useEffect(() => { localStorage.setItem(HEALTH_GOALS_KEY, JSON.stringify(goals)); }, [goals]);
  useEffect(() => { setDraft(health[draftDate] ?? {}); setSavedNote(""); }, [draftDate]); // eslint-disable-line react-hooks/exhaustive-deps

  const num = (v: string) => (v === "" ? null : Number(v));
  const save = () => {
    setHealth(prev => ({ ...prev, [draftDate]: draft }));
    setSavedNote("Saved");
    setTimeout(() => setSavedNote(""), 1500);
  };

  const shown = health[draftDate];
  const input = "w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:border-emerald-500/60 outline-none";
  const label = "text-xs text-slate-400";

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-display font-bold text-white">Health</h2>
            <p className="text-xs text-slate-500 mt-1">{fmtLabel(draftDate)}</p>
          </div>
          <input type="date" value={draftDate} max={localDateKey(new Date())}
            onChange={e => e.target.value && setDraftDate(e.target.value)}
            className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-200" />
        </div>

        {shown ? (
          <div className="mt-6 flex flex-col sm:flex-row items-center gap-6">
            <ActivityRings entry={shown} goals={goals} />
            <div className="space-y-3 w-full">
              <div className="flex items-center gap-3"><span className="w-3 h-3 rounded-full bg-rose-500" /><span className="text-sm text-slate-200">Move</span><span className="ml-auto font-mono text-sm text-slate-300">{shown.move ?? "–"} / {goals.move} kcal</span><span className="font-mono text-xs text-rose-300 w-12 text-right">{pct(shown.move, goals.move)}%</span></div>
              <div className="flex items-center gap-3"><span className="w-3 h-3 rounded-full bg-emerald-500" /><span className="text-sm text-slate-200">Exercise</span><span className="ml-auto font-mono text-sm text-slate-300">{shown.exercise ?? "–"} / {goals.exercise} min</span><span className="font-mono text-xs text-emerald-300 w-12 text-right">{pct(shown.exercise, goals.exercise)}%</span></div>
              <div className="flex items-center gap-3"><span className="w-3 h-3 rounded-full bg-cyan-500" /><span className="text-sm text-slate-200">Stand</span><span className="ml-auto font-mono text-sm text-slate-300">{shown.stand ?? "–"} / {goals.stand} hr</span><span className="font-mono text-xs text-cyan-300 w-12 text-right">{pct(shown.stand, goals.stand)}%</span></div>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">No health data saved for this day yet. Enter it below.</p>
        )}
      </div>

      <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-4"><Moon className="w-5 h-5 text-sky-300" /><h3 className="font-bold font-display text-white">Sleep</h3></div>
        {shown && (shown.sleepHours != null || shown.sleepScore != null) && (
          <div className="grid grid-cols-3 gap-3 mb-5 text-center">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800"><p className="text-[10px] uppercase font-mono text-slate-500">Hours</p><p className="text-lg font-bold text-white">{shown.sleepHours ?? "–"}</p></div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800"><p className="text-[10px] uppercase font-mono text-slate-500">Score</p><p className="text-lg font-bold text-white">{shown.sleepScore ?? "–"}</p></div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800"><p className="text-[10px] uppercase font-mono text-slate-500">Bed / Wake</p><p className="text-sm font-bold text-white">{shown.bedtime || "–"} / {shown.wakeTime || "–"}</p></div>
          </div>
        )}

        <h3 className="font-bold font-display text-white mb-4">Enter from Apple Watch</h3>
        <div className="grid grid-cols-2 gap-4">
          <div><label className={label}>Sleep hours</label><input className={input} type="number" step="0.1" value={draft.sleepHours ?? ""} onChange={e => setDraft({ ...draft, sleepHours: num(e.target.value) })} /></div>
          <div><label className={label}>Sleep score</label><input className={input} type="number" value={draft.sleepScore ?? ""} onChange={e => setDraft({ ...draft, sleepScore: num(e.target.value) })} /></div>
          <div><label className={label}>Bedtime</label><input className={input} type="time" value={draft.bedtime ?? ""} onChange={e => setDraft({ ...draft, bedtime: e.target.value })} /></div>
          <div><label className={label}>Wake time</label><input className={input} type="time" value={draft.wakeTime ?? ""} onChange={e => setDraft({ ...draft, wakeTime: e.target.value })} /></div>
          <div><label className={label}>Move (kcal)</label><input className={input} type="number" value={draft.move ?? ""} onChange={e => setDraft({ ...draft, move: num(e.target.value) })} /></div>
          <div><label className={label}>Exercise (min)</label><input className={input} type="number" value={draft.exercise ?? ""} onChange={e => setDraft({ ...draft, exercise: num(e.target.value) })} /></div>
          <div><label className={label}>Stand (hours)</label><input className={input} type="number" value={draft.stand ?? ""} onChange={e => setDraft({ ...draft, stand: num(e.target.value) })} /></div>
          <div><label className={label}>Resting heart rate</label><input className={input} type="number" value={draft.restingHR ?? ""} onChange={e => setDraft({ ...draft, restingHR: num(e.target.value) })} /></div>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <button onClick={save} className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 font-bold text-sm">
            <Save className="w-4 h-4" /> Save day
          </button>
          {savedNote && <span className="text-xs text-emerald-300 font-mono">{savedNote}</span>}
        </div>
      </div>

      <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-4"><Activity className="w-5 h-5 text-rose-400" /><h3 className="font-bold font-display text-white">Ring goals</h3></div>
        <div className="grid grid-cols-3 gap-3">
          <div><label className={label}>Move (kcal)</label><input className={input} type="number" value={goals.move} onChange={e => setGoals({ ...goals, move: Number(e.target.value) || 0 })} /></div>
          <div><label className={label}>Exercise (min)</label><input className={input} type="number" value={goals.exercise} onChange={e => setGoals({ ...goals, exercise: Number(e.target.value) || 0 })} /></div>
          <div><label className={label}>Stand (hr)</label><input className={input} type="number" value={goals.stand} onChange={e => setGoals({ ...goals, stand: Number(e.target.value) || 0 })} /></div>
        </div>
        <p className="text-[11px] text-slate-600 mt-3 flex items-center gap-1"><Heart className="w-3 h-3" /> Match these to your Apple Watch ring goals.</p>
      </div>
    </div>
  );
}
