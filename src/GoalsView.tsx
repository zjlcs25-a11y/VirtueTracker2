// Your 2027 goals, shown as a constant reminder. Edit the text here to change them.
const GOALS: { heading: string; items: (string | string[])[] }[] = [
  {
    heading: "Spiritual",
    items: [
      "Get to Heaven",
      ["Follow Jesus' teaching"],
      "Read the Bible cover to cover in 2027. Do the Bible in a year podcast with Fr. Mike.",
      "Reconciliation weekly",
      "Mass weekly",
    ],
  },
  {
    heading: "Work",
    items: [
      "1 restaurant at least every single working day",
      ["Memorize 5 steps and 10 commitments", "Read through all manuals"],
      "2027 = Foundational Year",
      ["Relationships", "Culture", "Skill set = reps", "Future Talent"],
    ],
  },
  {
    heading: "Financial",
    items: [
      "Save $15,000 a year in non-risk investments",
      "Purchase home",
      "Purchase rental property",
      "Earn $1,000 in a month, prop trading",
      "Earn $2,000 in a month, prop trading",
      "Earn $5,000 in a month, prop trading",
      "Earn $10,000 in a month, prop trading",
      "Create prop firm website",
      "Create trading channel, etc.",
    ],
  },
  {
    heading: "Family",
    items: [
      "Plan 1 large trip with the kids for 2027",
      "Plan 2 mini trips with the kids for 2027",
      "Call and FaceTime with them every week",
    ],
  },
  {
    heading: "Physical / Mental",
    items: [
      "Workout 5x a week",
      "No added sugar",
      "1 mini cheat day once a week",
      "1 major cheat day every 14 days",
      "Read 1 book every 2 weeks",
      [
        "2 miles in 16 minutes",
        "50 push-ups in a row",
        "15 pull-ups in a row",
        "3-minute plank",
      ],
    ],
  },
];

export default function GoalsView() {
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-amber-400/10 to-slate-900/40 rounded-2xl border border-amber-400/30 p-6 shadow-xl">
        <p className="text-xs uppercase tracking-widest text-amber-300/80 font-mono">North star</p>
        <h2 className="text-2xl font-display font-bold text-white mt-1">I am here on earth preparing my soul for Heaven and eternal life with Jesus.</h2>
      </div>

      {GOALS.map(section => (
        <div key={section.heading} className="bg-slate-900/40 rounded-2xl border border-slate-800 p-6 shadow-xl">
          <h3 className="text-lg font-bold font-display text-white mb-4">{section.heading}</h3>
          <ul className="space-y-2">
            {section.items.map((item, i) =>
              Array.isArray(item) ? (
                <li key={i} className="ml-5">
                  <ul className="list-disc space-y-1.5 text-sm text-slate-400 pl-4">
                    {item.map(sub => <li key={sub}>{sub}</li>)}
                  </ul>
                </li>
              ) : (
                <li key={i} className="flex gap-3 text-sm text-slate-200">
                  <span className="mt-2 w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                  <span>{item}</span>
                </li>
              )
            )}
          </ul>
        </div>
      ))}
    </div>
  );
}
