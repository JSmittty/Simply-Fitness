/* App Developer, 18 Dec 2026: PLACEHOLDER goal schemes for "Pick for me" / "I'll set my own" in Build your own.
 * Every number here is a stand-in until the Exercise Science Researcher posts the real schemes and the
 * Workout Programmer turns them into per-move data. The app labels them "placeholder" on screen while
 * `placeholder: true`. Replace this file (or override SF_DATA.goals after it) with the real data.
 *
 * Shape the app reads:
 *   goals.<id> = { name, blurb, sets, rep_range: [lo, hi], rest_s: [lo, hi], effort, start_reps }
 *     Applies to moves counted in reps whose main group isn't cardio or mobility. Timed moves keep their own dose.
 *   goals.rules = the adjustment after each session (the app's logic follows these keys):
 *     up_reps_by        reps added to the target when every set reached it
 *     hits_to_add_load  sessions in a row at the top of the range with "2+ more reps: yes" before suggesting more weight / a harder version
 *     misses_to_reduce  sessions in a row below the bottom of the range before suggesting less weight / an easier version
 * Weight is never raised automatically: the app only suggests it (Researcher, 18 Dec). */
(function (D) {
  D.goals = {
    placeholder: true,
    list: ["hypertrophy", "strength"],
    hypertrophy: { name: "Hypertrophy (muscle size)", short: "Muscle size", sets: 2, rep_range: [8, 12], start_reps: 10, rest_s: [60, 90],
      effort: "Stop with 2 to 3 good reps left" },
    strength: { name: "Strength", short: "Strength", sets: 3, rep_range: [6, 8], start_reps: 6, rest_s: [120, 180],
      effort: "Start light. Stop with 2 to 3 good reps left" },
    rules: { up_reps_by: 1, hits_to_add_load: 2, misses_to_reduce: 2 }
  };
})(window.SF_DATA);
