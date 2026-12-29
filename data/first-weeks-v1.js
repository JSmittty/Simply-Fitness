/* Workout Programmer, first-weeks v1 (28 Dec 2026). Load right after data/easier-week-v1.js (needs goals-v1.1).
  * Researcher 28 Dec: first 2 weeks = default 30 min, effort 5-6/10, one "Too hard" moves the next session down a step. */
(function (D) {
  var G = D.goals, DAY = 864e5;
  D.first_weeks = {
    days: 14,              // counted from the first logged workout, guided or custom
    guided_minutes: 30,    // preselected on the start screen; 45 and 60 stay one tap away, never blocked
    easier_week_skip: ["too_hard_in_a_row", "no_hit_in_a_row"], // in the window each Too hard already steps down; very sore still offers it
    text: {
      start_hint: "Your first 2 weeks: 30 minutes is plenty. Finish feeling you could do a bit more.",
      effort: "Stop with about 4 reps left (effort 5–6 out of 10)", // replaces goal.effort in Build your own during the window
      hard_guided: "Next time we'll keep it to 30 minutes too.",   // added after the step-down line, non-plan users
      hard_auto: "Because it felt too hard, next time is one step easier:",
      hard_own: "First 2 weeks tip: next time go about 10% lighter, do 2 fewer reps, or use the easier version."
    },
    /* firstDate: ISO date of the oldest history entry (or null). now: ms. */
    on: function (firstDate, now) { return !firstDate || now - new Date(firstDate).getTime() < this.days * DAY; },
    /* "Pick for me", rated Too hard inside the window. Call after afterRating() has taken back today's increases.
       it = the saved item { id, reps | time_s, rung }. ctx = { loaded, lo (bottom of today's rep range),
       easier (visible, allowed easier id or null), reduce_pct: GOALS.rules.reduce_pct }.
       Returns { set (merge into the saved item, like plan()), text (after the move name), to (offer only, never auto-swap) } */
    stepDown: function (it, ctx) {
      if (it.time_s) {
        var h = G.hold(it.id), min = 10 * (h.add_s / 5), t = Math.max(min, it.time_s - h.add_s);
        return t < it.time_s ? { set: { time_s: t }, text: t + " s next time" + (h.add_s > 5 ? " (" + t / 2 + " s each side)." : "."), to: null }
                             : { set: null, text: "same time next time, and rest a little longer.", to: null };
      }
      if (ctx.loaded) return { set: { reps: it.reps, tip: "Go about " + ctx.reduce_pct + "% lighter this time." },
                               text: "about " + ctx.reduce_pct + "% lighter next time, same " + it.reps + " reps.", to: null };
      if (it.rung) return { set: { rung: it.rung - 1, reps: it.reps, tip: null },
                            text: "we'll take away " + (it.rung === 2 ? "the pause" : "the slow lowering") + ". Same " + it.reps + " reps.", to: null };
      if (it.reps - 2 >= ctx.lo) return { set: { reps: it.reps - 2, tip: null }, text: (it.reps - 2) + " reps next time.", to: null };
      if (ctx.easier) return { set: { reps: ctx.lo, tip: null }, text: ctx.lo + " reps next time, or try the easier version.", to: ctx.easier };
      return { set: { reps: ctx.lo, tip: "Rest a little longer between sets." }, text: ctx.lo + " reps next time, with a little more rest.", to: null };
    }
  };
})(window.SF_DATA);
