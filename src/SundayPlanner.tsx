import { useState } from "react";
import { X, CalendarDays } from "lucide-react";
import { getDayType, DayType, DAY_TYPES_KEY, localDateKey } from "./Hero";

export const PLANNER_DISMISS_KEY = "vt_planner_dismissed";

const OPTIONS: { value: DayType; label: string }[] = [
  { value: "work", label: "Work" },
  { value: "off", label: "OFF" },
  { value: "sabbath", label: "Sabbath" },
];

// The coming week: the seven days starting tomorrow (Monday through the next Sunday).
const upcomingDays = (today: Date) => Array.from({ length: 7 }, (_, i) => {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i + 1);
  return localDateKey(d);
});

export default function SundayPlanner({ open, onClose, onSaved, todayKey }: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  todayKey: string;
}) {
  const [y, m, d] = todayKey.split("-").map(Number);
  const days = upcomingDays(new Date(y, m - 1, d));
  const [picks, setPicks] = useState<Record<string, DayType>>(() =>
    Object.fromEntries(days.map(k => [k, getDayType(k)])) as Record<string, DayType>
  );

  if (!open) return null;

  const save = () => {
    let saved: Record<string, DayType> = {};
    try { saved = JSON.parse(localStorage.getItem(DAY_TYPES_KEY) || "{}"); } catch { /* start fresh */ }
    days.forEach(k => { saved[k] = picks[k]; });
    localStorage.setItem(DAY_TYPES_KEY, JSON.stringify(saved));
    localStorage.setItem(PLANNER_DISMISS_KEY, todayKey);
    onSaved();
    onClose();
  };

  const dismiss = () => {
    localStorage.setItem(PLANNER_DISMISS_KEY, todayKey);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-emerald-400" />
            <h3 className="text-lg font-bold font-display text-white">Plan your week</h3>
          </div>
          <button onClick={dismiss} aria-label="Close" className="text-slate-500 hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-slate-400 mt-2">
          Choose Work, OFF, or Sabbath for each day of the coming week. Anything you leave alone keeps the default.
        </p>

        <div className="mt-5 space-y-2">
          {days.map(k => {
            const [yy, mm, dd] = k.split("-").map(Number);
            const label = new Date(yy, mm - 1, dd).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
            return (
              <div key={k} className="flex items-center gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="flex-1 text-sm text-slate-200">{label}</span>
                <select
                  value={picks[k]}
                  onChange={e => setPicks(prev => ({ ...prev, [k]: e.target.value as DayType }))}
                  className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-slate-100"
                >
                  {OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-600 mt-3">Default: Wednesday OFF, Thursday Sabbath, all other days Work.</p>

        <div className="mt-6 flex gap-3">
          <button onClick={dismiss} className="flex-1 py-3 rounded-xl bg-slate-800 border border-slate-700 text-sm font-semibold text-slate-300">Not now</button>
          <button onClick={save} className="flex-1 py-3 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 text-sm font-bold">Save week</button>
        </div>
      </div>
    </div>
  );
}


