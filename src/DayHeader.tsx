import { useState } from "react";
import { Sunrise, Sparkles, Shirt, Coffee, Car, Briefcase, Dumbbell, Moon, BookOpen, PenLine, UtensilsCrossed, Droplets, Footprints, Check } from "lucide-react";
import { getDayType, DayType } from "./Hero";

const QUOTES: { text: string; source: string }[] = [
  { text: "Be still, and know that I am God.", source: "Psalm 46:10" },
  { text: "Trust in the Lord with all your heart, and do not rely on your own insight.", source: "Proverbs 3:5" },
  { text: "Whatever you do, work at it with all your heart, as working for the Lord.", source: "Colossians 3:23" },
  { text: "You have made us for yourself, O Lord, and our heart is restless until it rests in you.", source: "St. Augustine, Confessions" },
  { text: "Come to me, all you who are weary and burdened, and I will give you rest.", source: "Matthew 11:28" },
  { text: "I can do all things through him who strengthens me.", source: "Philippians 4:13" },
  { text: "Blessed are the pure in heart, for they shall see God.", source: "Matthew 5:8" },
  { text: "The Lord is my shepherd; I shall not want.", source: "Psalm 23:1" },
  { text: "Do small things with great love.", source: "Mother Teresa" },
];

const NAME = "Chris";
const DONE_KEY = "vt_schedule_done";

type Item = { id: string; time: string; title: string; icon: any };

const MORNING: Item[] = [
  { id: "wake", time: "5:00 – 5:30 AM", title: "Wake up", icon: Sunrise },
  { id: "prayer", time: "Morning", title: "Morning prayers", icon: Sparkles },
  { id: "ready", time: "Morning", title: "Get ready for the day", icon: Shirt },
  { id: "breakfast", time: "Breakfast", title: "Yogurt with Grape-Nuts, a protein shake, or breakfast at First Watch", icon: Coffee },
  { id: "leave", time: "5:30 – 7:00 AM", title: "Leave for work", icon: Car },
  { id: "work", time: "Until 3:00 PM", title: "Work at First Watch", icon: Briefcase },
  { id: "gym", time: "By 3:30 PM", title: "Gym", icon: Dumbbell },
];

const EVENING: Item[] = [
  { id: "read", time: "Evening", title: "Read for 30 minutes", icon: BookOpen },
  { id: "journal", time: "Evening", title: "Journal", icon: PenLine },
  { id: "dinner", time: "Evening", title: "Eat dinner", icon: UtensilsCrossed },
  { id: "skincare", time: "Evening", title: "Skincare routine", icon: Droplets },
];

const itemsFor = (type: DayType): Item[] => {
  if (type === "work") return [...MORNING, ...EVENING];
  if (type === "off") return [{ id: "walk", time: "Anytime", title: "Walk outside at an easy pace", icon: Footprints }, ...EVENING];
  return [{ id: "sabbath", time: "All day", title: "Sabbath: worship, rest, and family", icon: Moon }, ...EVENING];
};

const readDone = (dateKey: string): string[] => {
  try {
    const all = JSON.parse(localStorage.getItem(DONE_KEY) || "{}") as Record<string, string[]>;
    return all[dateKey] ?? [];
  } catch {
    return [];
  }
};

const writeDone = (dateKey: string, ids: string[]) => {
  let all: Record<string, string[]> = {};
  try { all = JSON.parse(localStorage.getItem(DONE_KEY) || "{}"); } catch { /* start fresh */ }
  all[dateKey] = ids;
  localStorage.setItem(DONE_KEY, JSON.stringify(all));
};

const greetingForHour = (h: number) => (h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening");

const dayOfYear = (d: Date) => {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86400000);
};

export default function DayHeader({ todayKey }: { todayKey: string }) {
  const [, setTick] = useState(0);
  const now = new Date();
  const greeting = greetingForHour(now.getHours());
  const quote = QUOTES[dayOfYear(now) % QUOTES.length];
  const [y, m, d] = todayKey.split("-").map(Number);
  const dayType = getDayType(todayKey);
  const dateLabel = new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const items = itemsFor(dayType);
  const done = readDone(todayKey);

  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter(x => x !== id) : [...done, id];
    writeDone(todayKey, next);
    setTick(t => t + 1);
  };

  const headline = dayType === "work" ? "Today's Schedule" : dayType === "sabbath" ? "Sabbath Day" : "Off Day";

  return (
    <div className="space-y-6">
      {/* Greeting and quote */}
      <div className="bg-gradient-to-br from-slate-900/80 to-slate-900/30 rounded-2xl border border-slate-800 p-6 shadow-xl">
        <p className="text-xs uppercase tracking-widest text-emerald-400/80 font-mono">{dateLabel}</p>
        <h2 className="text-2xl font-display font-bold text-white mt-1">{greeting}, {NAME}.</h2>
        <blockquote className="mt-4 border-l-2 border-emerald-500/60 pl-4">
          <p className="text-slate-200 italic leading-relaxed">“{quote.text}”</p>
          <footer className="text-xs text-slate-500 mt-2 font-mono">{quote.source}</footer>
        </blockquote>
      </div>

      {/* Actionable schedule: tapping a step fills the green streak down the left */}
      <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-6 shadow-xl">
        <div className="flex items-baseline justify-between">
          <h3 className="text-lg font-bold font-display text-white">{headline}</h3>
          <span className="text-xs font-mono text-slate-500">{done.length}/{items.length}</span>
        </div>
        <p className="text-xs text-slate-500 mt-1">Tap each step as you finish it.</p>

        <ol className="mt-5 ml-3">
          {items.map((item, i) => {
            const isDone = done.includes(item.id);
            const Icon = item.icon;
            const isLast = i === items.length - 1;
            return (
              <li key={item.id} className="relative pl-9 pb-6 last:pb-0">
                {/* Line down to the next step: green once this step is done */}
                {!isLast && (
                  <span className={`absolute left-[11px] top-6 bottom-0 w-0.5 transition-colors duration-300 ${isDone ? "bg-emerald-500" : "bg-slate-800"}`} />
                )}
                <button onClick={() => toggle(item.id)} className="w-full text-left group">
                  <span className={`absolute left-0 top-0 flex items-center justify-center w-6 h-6 rounded-full border transition-colors duration-300 ${
                    isDone ? "bg-emerald-500 border-emerald-400" : "bg-slate-900 border-slate-600 group-hover:border-emerald-500/60"}`}>
                    {isDone ? <Check className="w-3.5 h-3.5 text-white stroke-[3]" /> : <Icon className="w-3.5 h-3.5 text-slate-400" />}
                  </span>
                  <p className="text-xs font-mono text-emerald-400/80">{item.time}</p>
                  <p className={`font-medium mt-0.5 transition-colors ${isDone ? "text-slate-500 line-through" : "text-slate-100"}`}>{item.title}</p>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
