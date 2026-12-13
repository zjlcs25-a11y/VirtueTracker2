import { Sunrise, Sparkles, Shirt, Coffee, Car, Briefcase } from "lucide-react";
import { isWorkDay } from "./Hero";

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

const greetingForHour = (h: number) => (h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening");

const dayOfYear = (d: Date) => {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86400000);
};

const SCHEDULE: { time: string; title: string; detail?: string; icon: any }[] = [
  { time: "5:00 – 5:30 AM", title: "Wake up", icon: Sunrise },
  { time: "Morning", title: "Morning prayers", icon: Sparkles },
  { time: "Morning", title: "Get ready for the day", icon: Shirt },
  {
    time: "Breakfast",
    title: "Yogurt with Grape-Nuts, a protein shake, or breakfast at First Watch",
    icon: Coffee,
  },
  { time: "5:30 – 7:00 AM", title: "Leave for work", icon: Car },
  { time: "Until 3:00 PM", title: "Work at First Watch", icon: Briefcase },
];

export default function DayHeader({ todayKey }: { todayKey: string }) {
  const now = new Date();
  const greeting = greetingForHour(now.getHours());
  const quote = QUOTES[dayOfYear(now) % QUOTES.length];
  const [y, m, d] = todayKey.split("-").map(Number);
  const workDay = isWorkDay(todayKey);
  const dateLabel = new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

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

      {/* Schedule */}
      <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-6 shadow-xl">
        <h3 className="text-lg font-bold font-display text-white">Today's Schedule</h3>
        {workDay ? (
          <ol className="mt-5 relative border-l border-slate-800 ml-3 space-y-5">
            {SCHEDULE.map((item, i) => {
              const Icon = item.icon;
              return (
                <li key={i} className="ml-6">
                  <span className="absolute -left-[13px] flex items-center justify-center w-6 h-6 rounded-full bg-slate-900 border border-emerald-500/50">
                    <Icon className="w-3.5 h-3.5 text-emerald-400" />
                  </span>
                  <p className="text-xs font-mono text-emerald-400/80">{item.time}</p>
                  <p className="text-slate-100 font-medium mt-0.5">{item.title}</p>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="mt-3 text-sm text-slate-400">No work schedule today.</p>
        )}
      </div>
    </div>
  );
}
