// 2027 chapters and goals. Edit freely: these are just labels and ids.
// Quarter assignments are suggestions; move any goal to a different chapter as you go.

export interface Goal { id: string; label: string; category: "Spiritual" | "Work" | "Financial" | "Family" | "Personal" }
export interface Chapter { id: string; title: string; subtitle: string; goals: Goal[] }

export const GOAL_CHAPTERS: Chapter[] = [
  {
    id: "q1",
    title: "Chapter I: Foundation",
    subtitle: "Q1 · Establish the non-negotiables",
    goals: [
      { id: "g-reconcile", label: "Reconciliation weekly", category: "Spiritual" },
      { id: "g-mass", label: "Mass weekly", category: "Spiritual" },
      { id: "g-wake", label: "Wake 5 AM on work days", category: "Work" },
      { id: "g-restaurant", label: "1 restaurant every working day", category: "Work" },
      { id: "g-manuals", label: "Read through all manuals", category: "Work" },
      { id: "g-thc", label: "Quit THC until June 2028", category: "Personal" },
      { id: "g-workout", label: "Workout 5x a week", category: "Personal" },
    ],
  },
  {
    id: "q2",
    title: "Chapter II: Build",
    subtitle: "Q2 · Reps, memory, and the Word",
    goals: [
      { id: "g-memorize", label: "Memorize 5 steps and 10 commitments", category: "Work" },
      { id: "g-bible-start", label: "Bible reading on pace (Fr. Mike podcast)", category: "Spiritual" },
      { id: "g-sugar", label: "No added sugar", category: "Personal" },
      { id: "g-cheat", label: "Mini cheat day weekly, major cheat every 14 days", category: "Personal" },
      { id: "g-save-q2", label: "Save toward $15,000 for the year", category: "Financial" },
      { id: "g-trip-1", label: "Plan the large trip with the kids", category: "Family" },
      { id: "g-mil", label: "Meet basic military physical entry requirements", category: "Personal" },
    ],
  },
  {
    id: "q3",
    title: "Chapter III: Expand",
    subtitle: "Q3 · Culture, relationships, and the trips",
    goals: [
      { id: "g-trip-large", label: "Take the large trip with the kids", category: "Family" },
      { id: "g-mini-1", label: "First mini trip with the kids", category: "Family" },
      { id: "g-relationships", label: "Relationship building with new markets", category: "Work" },
      { id: "g-prop-1k", label: "Prop trading: $1,000 month (follow the rules)", category: "Financial" },
      { id: "g-home", label: "Purchase home", category: "Financial" },
    ],
  },
  {
    id: "q4",
    title: "Chapter IV: Harvest",
    subtitle: "Q4 · Finish strong, plan 2028",
    goals: [
      { id: "g-bible-done", label: "Finish the Bible cover to cover", category: "Spiritual" },
      { id: "g-mini-2", label: "Second mini trip with the kids", category: "Family" },
      { id: "g-rental", label: "Purchase rental property", category: "Financial" },
      { id: "g-prop-site", label: "Create prop firm website", category: "Financial" },
      { id: "g-channel", label: "Create trading channel", category: "Financial" },
      { id: "g-future-talent", label: "Future talent pipeline in place", category: "Work" },
    ],
  },
];

export const WEEKLY_QUESTS = [
  { id: "w-mass", label: "Mass" },
  { id: "w-reconcile", label: "Reconciliation" },
  { id: "w-kids", label: "Call or FaceTime the kids" },
  { id: "w-workouts", label: "5 workouts this week" },
];
