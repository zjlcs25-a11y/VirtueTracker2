import { Sunrise, Sparkles, Shirt, Coffee, Car, Briefcase, Dumbbell, Moon } from "lucide-react";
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

const MORNING: { time: string; title: string; icon: any }[] = [
  { time: "5:00 – 5:30 AM", title: "Wake up", icon: Sunrise },
  { time: "Morning", title: "Morning prayers", icon: Sparkles },
  { time: "Morning", title: "Get ready for the day", icon: Shirt },
  { time: "Breakfast", title: "Yogurt with Grape-Nuts, a protein shake, or breakfast at First Watch", icon: Coffee },
  { time: "5:30 – 7:00 AM", title: "Leave for work", icon: Car },
];

const WORK: { time: string; title: string; icon: any }[] = [
  { time: "Until 3:00 PM", title: "Work at First Watch", icon: Briefcase },
  { time: "By 3:30 PM", title: "Gym", icon: Dumbbell },
];

const EVENING: string[] = ["Read for 30 minutes", "Journal", "Eat dinner", "Skincare routine"];

// Off-day labels for the two fixed days off each week (Wed = walk, Thu = Sabbath).
const OFF_DAY_LABEL: Record<number, string> = {
  3: "Walk day. Get outside at an easy pace.",
  4: "Sabbath. Worship, rest, and family. Nothing to train.",
};

const TimelineItem = ({ time, title, Icon }: { time: string; title: string; Icon: any }) => (
  <li className="ml-6">
    <span className="absolute -left-[13px] flex items-center justify-center w-6 h-6 rounded-full bg-slate-900 border border-emerald-500/50">
      <Icon className="w-3.5 h-3.5 text-emerald-400" />
    </span>
    <p className="text-xs font-mono text-emerald-400/80">{time}</p>
    <p className="text-slate-100 font-medium mt-0.5">{title}</p>
  </li>
);

export default function DayHeader({ todayKey }: { todayKey: string }) {
  const now = new Date();
  const greeting = greetingForHour(now.getHours());
  const quote = QUOTES[dayOfYear(now) % QUOTES.length];
  const [y, m, d] = todayKey.split("-").map(Number);
  const workDay = isWorkDay(todayKey);
  const weekday = new Date(y, m - 1, d).getDay();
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
            {MORNING.map((item, i) => <TimelineItem key={`m${i}`} time={item.time} title={item.title} Icon={item.icon} />)}
            {WORK.map((item, i) => <TimelineItem key={`w${i}`} time={item.time} title={item.title} Icon={item.icon} />)}
            <TimelineItem key="evening" time="5:00 – 10:00 PM" title="Evening" Icon={Moon} />
          </ol>
        ) : (
          <div className="mt-3">
            <p className="text-sm text-slate-300">{OFF_DAY_LABEL[weekday] ?? "Day off."}</p>
            <ol className="mt-5 relative border-l border-slate-800 ml-3 space-y-5">
              <TimelineItem time="5:00 – 10:00 PM" title="Evening" Icon={Moon} />
            </ol>
          </div>
        )}
        <ul className="mt-4 ml-9 space-y-1.5 text-sm text-slate-300 list-disc pl-4">
          {EVENING.map(e => <li key={e}>{e}</li>)}
        </ul>
      </div>
    </div>
  );
}
