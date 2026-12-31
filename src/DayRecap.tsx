import { Check, X, Flame, Target, Moon } from "lucide-react";
import { DayProgress } from "./types";
import { requiredCore, getDayType, localDateKey, CORE_VIRTUES } from "./Hero";
import { itemsFor, readDone } from "./scheduleItems";
import { readHealth } from "./HealthTab";
import { VIRTUES } from "./data";

// Yesterday at a glance, plus one line that moves you toward today.
export default function DayRecap({ dayProgress, todayKey }: { dayProgress: DayProgress; todayKey: string }) {
  const [y, m, d] = todayKey.split("-").map(Number);
  const yKey = localDateKey(new Date(y, m - 1, d - 1));
  const yLabel = new Date(y, m - 1, d - 1).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  const log = dayProgress[yKey];
  const virtues = log?.virtues ?? [];
  const vices = log?.vices ?? [];
  const coreYesterday = requiredCore(yKey);
  const coreDone = coreYesterday.every(v => virtues.includes(v));
  const clean = coreDone && vices.length === 0;

  const items = itemsFor(getDayType(yKey));
  const scheduleDone = readDone(yKey).filter(id => items.some(i => i.id === id)).length;
  const health = readHealth()[yKey];

  const hasData = virtues.length > 0 || scheduleDone > 0 || !!health;

  // The first thing to do today: first core quest not yet on today's log, else first virtue.
  const todayLog = dayProgress[todayKey]?.virtues ?? [];
  const nextCore = requiredCore(todayKey).find(v => !todayLog.includes(v));
  const nextStep = nextCore ?? VIRTUES.find(v => !todayLog.includes(v)) ?? "Pray";

  let message: string;
  if (!hasData) {
    message = `No entries for yesterday, and that's okay. Today is a fresh start. Begin with: ${nextStep}.`;
  } else if (clean) {
    message = "Clean day yesterday. Carry that same standard into today.";
  } else if (coreDone) {
    message = "You finished your core quests yesterday. Today, aim for a clean day with no vices logged.";
  } else {
    const missingCore = coreYesterday.filter(v => !virtues.includes(v));
    message = `You completed ${virtues.length} of ${VIRTUES.length} virtues. Missed core: ${missingCore.join(", ")}. Start today with: ${nextStep}.`;
  }

  const Pill = ({ ok, text }: { ok: boolean; text: string }) => (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${
      ok ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-200" : "bg-slate-800/50 border-slate-700 text-slate-400"}`}>
      {ok ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
      {text}
    </span>
  );

  return (
    <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-6 shadow-xl">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-widest text-amber-300/80 font-mono">Yesterday</p>
        <p className="text-xs text-slate-500">{yLabel}</p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-slate-700 bg-slate-800/50 text-slate-200">
          <Target className="w-3.5 h-3.5 text-amber-300" /> {virtues.length}/{VIRTUES.length} virtues
        </span>
        <Pill ok={coreDone} text={coreDone ? "Core done" : `Core ${CORE_VIRTUES.length - coreYesterday.filter(v => !virtues.includes(v)).length}/${coreYesterday.length}`} />
        <Pill ok={vices.length === 0 && hasData} text={vices.length === 0 ? "No vices" : `${vices.length} vice${vices.length > 1 ? "s" : ""} logged`} />
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-slate-700 bg-slate-800/50 text-slate-200">
          Schedule {scheduleDone}/{items.length}
        </span>
        {health?.sleepHours != null && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-sky-500/40 bg-sky-500/10 text-sky-200">
            <Moon className="w-3.5 h-3.5" /> {health.sleepHours} hr sleep
          </span>
        )}
        {clean && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-amber-400/50 bg-amber-400/10 text-amber-200">
            <Flame className="w-3.5 h-3.5" /> Clean day
          </span>
        )}
      </div>

      <p className="mt-4 text-sm text-slate-300 leading-relaxed">{message}</p>
    </div>
  );
}
