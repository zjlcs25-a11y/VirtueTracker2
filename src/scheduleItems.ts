import { Sunrise, Sparkles, Shirt, Coffee, Car, Briefcase, Dumbbell, Moon, BookOpen, PenLine, UtensilsCrossed, Droplets, Footprints } from "lucide-react";
import { DayType } from "./Hero";

export const DONE_KEY = "vt_schedule_done";

export type Item = { id: string; time: string; title: string; icon: any };

export const MORNING: Item[] = [
  { id: "wake", time: "5:00 – 5:30 AM", title: "Wake up", icon: Sunrise },
  { id: "prayer", time: "Morning", title: "Morning prayers", icon: Sparkles },
  { id: "ready", time: "Morning", title: "Get ready for the day", icon: Shirt },
  { id: "breakfast", time: "Breakfast", title: "Yogurt with Grape-Nuts, a protein shake, or breakfast at First Watch", icon: Coffee },
  { id: "leave", time: "5:30 – 7:00 AM", title: "Leave for work", icon: Car },
  { id: "work", time: "Until 3:00 PM", title: "Work at First Watch", icon: Briefcase },
  { id: "gym", time: "By 3:30 PM", title: "Gym", icon: Dumbbell },
];

export const EVENING: Item[] = [
  { id: "read", time: "Evening", title: "Read for 30 minutes", icon: BookOpen },
  { id: "journal", time: "Evening", title: "Journal", icon: PenLine },
  { id: "dinner", time: "Evening", title: "Eat dinner", icon: UtensilsCrossed },
  { id: "skincare", time: "Evening", title: "Skincare routine", icon: Droplets },
];

export const itemsFor = (type: DayType): Item[] => {
  if (type === "work") return [...MORNING, ...EVENING];
  if (type === "off") return [{ id: "walk", time: "Anytime", title: "Walk outside at an easy pace", icon: Footprints }, ...EVENING];
  return [{ id: "sabbath", time: "All day", title: "Sabbath: worship, rest, and family", icon: Moon }, ...EVENING];
};

export const readDone = (dateKey: string): string[] => {
  try {
    const all = JSON.parse(localStorage.getItem(DONE_KEY) || "{}") as Record<string, string[]>;
    return all[dateKey] ?? [];
  } catch {
    return [];
  }
};

export const writeDone = (dateKey: string, ids: string[]) => {
  let all: Record<string, string[]> = {};
  try { all = JSON.parse(localStorage.getItem(DONE_KEY) || "{}"); } catch { /* start fresh */ }
  all[dateKey] = ids;
  localStorage.setItem(DONE_KEY, JSON.stringify(all));
};

