import { useState, useEffect } from "react";
import { Shield, Sparkles, Swords, Gift, Lock, ArrowUpCircle } from "lucide-react";
import { DayProgress } from "./types";

// ---------- Settings you can change ----------
// Weekdays that count as work days (0 = Sunday ... 6 = Saturday).
export const WORK_WEEKDAYS = [0, 1, 2, 5, 6]; // Sun, Mon, Tue, Fri, Sat. Wed and Thu are off days.
export const WAKE_VIRTUE = "Wake Up 5 AM (Work Day)";
export const BIBLE_VIRTUE = "Bible Reading";

// Core quests: the chest opens once these are done. Wake-up only counts on work days.
export const CORE_VIRTUES = ["Pray", BIBLE_VIRTUE, WAKE_VIRTUE];

// Each virtue feeds one stat (a virtue can be in more than one).
export type StatKey = "spirit" | "vitality" | "mind";
export const STATS: Record<StatKey, { label: string; virtues: string[]; icon: any; color: string }> = {
  spirit: { label: "Spirit", virtues: ["Pray", BIBLE_VIRTUE], icon: Sparkles, color: "bg-amber-400" },
  vitality: { label: "Vitality", virtues: ["Workout", "Ate Healthy", WAKE_VIRTUE], icon: Swords, color: "bg-emerald-400" },
  mind: { label: "Mind", virtues: ["Daily Review", "Journal"], icon: Shield, color: "bg-sky-400" },
};

const GRACE_PER_VIRTUE = 5;
const CLEAN_DAY_BONUS = 5;      // core done and no vices logged
const GRACE_PER_CHARACTER_LEVEL = 100;
const STAT_XP_PER_LEVEL = 10;   // completions of a stat's virtues per stat level
const UPGRADE_BASE_COST = 30;   // cost of the next upgrade = base * (upgrades bought + 1)

const CHEST_REWARDS = [
  { label: "Pouch of Grace", grace: 15 },
  { label: "Grace Cache", grace: 25 },
  { label: "Rare Relic", grace: 40 },
  { label: "Title: Faithful Steward", grace: 10 },
];

export interface ChestRecord { label: string; grace: number }

// ---------- Helpers ----------
// Day types: work, off (walk), or sabbath. Each date uses its saved override if there is one,
// otherwise the default week: Wed = off, Thu = Sabbath, every other day = work.
export type DayType = "work" | "off" | "sabbath";
export const DAY_TYPES_KEY = "vt_day_types";

// Local calendar date as YYYY-MM-DD (never UTC, so evenings stay on today).
export const localDateKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const defaultDayType = (dateKey: string): DayType => {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dow = new Date(y, m - 1, d).getDay();
  if (dow === 3) return "off";
  if (dow === 4) return "sabbath";
  return "work";
};

export const getDayType = (dateKey: string): DayType => {
  try {
    const overrides = JSON.parse(localStorage.getItem(DAY_TYPES_KEY) || "{}") as Record<string, DayType>;
    return overrides[dateKey] ?? defaultDayType(dateKey);
  } catch {
    return defaultDayType(dateKey);
  }
};

export const isWorkDay = (dateKey: string): boolean => getDayType(dateKey) === "work";

export const requiredCore = (dateKey: string): string[] =>
  CORE_VIRTUES.filter(v => v !== WAKE_VIRTUE || isWorkDay(dateKey));

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

// Everything the hero shows is derived from your daily log, plus chests and upgrades.
export const computeHero = (
  dayProgress: DayProgress,
  chests: Record<string, ChestRecord>,
  upgrades: Record<StatKey, number>,
  startAtZero: boolean = false
) => {
  let earned = 0;
  const statXP: Record<StatKey, number> = { spirit: 0, vitality: 0, mind: 0 };

  Object.entries(dayProgress).forEach(([date, log]) => {
    log.virtues.forEach(v => {
      earned += GRACE_PER_VIRTUE;
      (Object.keys(STATS) as StatKey[]).forEach(k => {
        if (STATS[k].virtues.includes(v)) statXP[k]++;
      });
    });
    const coreDone = requiredCore(date).every(v => log.virtues.includes(v));
    if (coreDone && log.vices.length === 0) earned += CLEAN_DAY_BONUS;
  });

  Object.values(chests).forEach(c => { earned += c.grace; });

  let spent = 0;
  (Object.keys(upgrades) as StatKey[]).forEach(k => {
    const n = upgrades[k] || 0;
    spent += UPGRADE_BASE_COST * (n * (n + 1)) / 2;
  });

  const base = startAtZero ? 0 : 1;
  const characterLevel = base + Math.floor(earned / GRACE_PER_CHARACTER_LEVEL);
  const statLevels = (Object.keys(STATS) as StatKey[]).reduce((acc, k) => {
    acc[k] = {
      level: base + Math.floor(statXP[k] / STAT_XP_PER_LEVEL) + (upgrades[k] || 0),
      progress: (statXP[k] % STAT_XP_PER_LEVEL) / STAT_XP_PER_LEVEL,
      nextCost: UPGRADE_BASE_COST * ((upgrades[k] || 0) + 1),
    };
    return acc;
  }, {} as Record<StatKey, { level: number; progress: number; nextCost: number }>);

  return {
    available: earned - spent,
    characterLevel,
    levelProgress: (earned % GRACE_PER_CHARACTER_LEVEL) / GRACE_PER_CHARACTER_LEVEL,
    statLevels,
  };
};

// ---------- Component ----------
export default function HeroPanel({ dayProgress, todayKey }: { dayProgress: DayProgress; todayKey: string }) {
  const [chests, setChests] = useState<Record<string, ChestRecord>>(() => readJson("vt_chests", {}));
  const [upgrades, setUpgrades] = useState<Record<StatKey, number>>(() =>
    readJson("vt_hero_upgrades", { spirit: 0, vitality: 0, mind: 0 })
  );

  useEffect(() => { localStorage.setItem("vt_chests", JSON.stringify(chests)); }, [chests]);
  useEffect(() => { localStorage.setItem("vt_hero_upgrades", JSON.stringify(upgrades)); }, [upgrades]);

  const hero = computeHero(dayProgress, chests, upgrades);
  const todayVirtues = dayProgress[todayKey]?.virtues ?? [];
  const coreList = requiredCore(todayKey);
  const missingCore = coreList.filter(v => !todayVirtues.includes(v));
  const coreDone = missingCore.length === 0;
  const chest = chests[todayKey];

  const openChest = () => {
    if (!coreDone || chest) return;
    const pick = CHEST_REWARDS[Math.floor(Math.random() * CHEST_REWARDS.length)];
    setChests(prev => ({ ...prev, [todayKey]: { label: pick.label, grace: pick.grace } }));
  };

  const buyUpgrade = (k: StatKey) => {
    const cost = hero.statLevels[k].nextCost;
    if (hero.available < cost) return;
    setUpgrades(prev => ({ ...prev, [k]: (prev[k] || 0) + 1 }));
  };

  return (
    <div className="space-y-6">
      {/* Avatar + level */}
      <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-6 shadow-xl">
        <div className="flex items-center gap-5">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-400/30 to-sky-500/30 border-2 border-amber-400/60 flex items-center justify-center shadow-[0_0_30px_rgba(251,191,36,0.25)]">
              <Shield className="w-12 h-12 text-amber-200" />
            </div>
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-slate-950 border border-amber-400/60 text-xs font-mono font-bold text-amber-300">
              Lv {hero.characterLevel}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs uppercase tracking-widest text-amber-300/80 font-mono">Knight of the Narrow Road</p>
            <p className="text-sm text-slate-400 mt-1">Grace available: <span className="text-white font-bold">{Math.max(0, hero.available)}</span></p>
            <div className="mt-3 h-2 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-amber-400 to-amber-200 transition-all" style={{ width: `${hero.levelProgress * 100}%` }} />
            </div>
            <p className="text-[11px] text-slate-500 mt-1 font-mono">to next level</p>
          </div>
        </div>
      </div>

      {/* Daily chest */}
      <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-3">
          <Gift className="w-5 h-5 text-amber-300" />
          <h3 className="text-lg font-bold font-display text-white">Today's Chest</h3>
        </div>
        {chest ? (
          <p className="text-sm text-amber-200">Opened: <span className="font-bold">{chest.label}</span> (+{chest.grace} grace)</p>
        ) : coreDone ? (
          <button
            onClick={openChest}
            className="w-full p-4 rounded-xl bg-amber-400/15 border border-amber-400/50 text-amber-200 font-bold hover:bg-amber-400/25 transition"
          >
            Open today's chest
          </button>
        ) : (
          <div className="flex items-start gap-2 text-sm text-slate-400">
            <Lock className="w-4 h-4 mt-0.5 shrink-0" />
            <p>Finish {missingCore.join(", ")} to open today's chest. Even a minimum day counts.</p>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="bg-slate-900/40 rounded-2xl border border-slate-800 p-6 shadow-xl">
        <h3 className="text-lg font-bold font-display text-white mb-4">Stats</h3>
        <div className="space-y-4">
          {(Object.keys(STATS) as StatKey[]).map(k => {
            const s = STATS[k];
            const sl = hero.statLevels[k];
            const canBuy = hero.available >= sl.nextCost;
            const Icon = s.icon;
            return (
              <div key={k} className="flex items-center gap-4">
                <div className="bg-slate-800/60 p-2 rounded-xl text-slate-200"><Icon className="w-5 h-5" /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-200 font-medium">{s.label}</span>
                    <span className="font-mono text-slate-300">Lv {sl.level}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div className={`h-full ${s.color} transition-all`} style={{ width: `${sl.progress * 100}%` }} />
                  </div>
                </div>
                <button
                  onClick={() => buyUpgrade(k)}
                  disabled={!canBuy}
                  className={`flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                    canBuy
                      ? "bg-amber-400/15 border-amber-400/50 text-amber-200 hover:bg-amber-400/25"
                      : "bg-slate-800/50 border-slate-800 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  <ArrowUpCircle className="w-4 h-4" /> {sl.nextCost}
                </button>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-500 mt-4">Stats grow as you complete their virtues. Grace buys extra levels.</p>
      </div>
    </div>
  );
}
