/* Workout Programmer, goals v1 (19 Dec 2026). Replaces data/goals-placeholder.js. Load after data/library-gym-v0.1.js.
  * Schemes and rules: Exercise Science Researcher, 19 Dec (ACSM 2009, ACSM 2026, Lopez 2021, Robinson 2024, Refalo 2023, Korakakis 2023).
  * Per-move data and the move types: Workout Programmer.
 *
  * The app asks D.goals.dose(id, goal, ctx) for each move instead of reading goals[goal] directly.
  *   ctx = { gym: true|false (move counted as loaded only if gym track AND move.load), sessions: Strength sessions logged on this move }
  *   returns null (goal doesn't apply: timed moves, cardio, stretches) or
  *   { type, sets, rep_range, start_reps, rest_s, effort, rec, learning, progression, step }
 */
(function (D) {
  var X = D.exercises;

  /* ---------- 1. Goal schemes (Researcher, 19 Dec, unchanged) ---------- */
  var G = D.goals = {
    placeholder: false,
    version: "1.0",
    list: ["hypertrophy", "strength"],
    hypertrophy: {
      name: "Muscle size", short: "Size",
      sets: 3, rep_range: [8, 12], start_reps: 10, rest_s: [60, 120],
      effort: "Stop with 2–3 reps left",
      learning: { sessions: 4, sets: 2 },
      bodyweight: { rep_range: [8, 20], start_reps: 10 },
      weekly_sets_per_muscle: [6, 10]
    },
    strength: {
      name: "Strength", short: "Strength",
      sets: 3, rep_range: [6, 8], start_reps: 6, rest_s: [120, 180],
      effort: "Stop with 2–3 reps left. Never grind out a rep",
      learning: { sessions: 4, sets: 2, rep_range: [8, 10], start_reps: 8 },
      bodyweight: { rep_range: [6, 10], start_reps: 8 }
    },
    rules: { up_reps_by: 1, hits_to_add_load: 2, misses_to_reduce: 2, reduce_pct: 10, layoff_days: 14, layoff_reduce_pct: 10 }
  };

  /* ---------- 2. Move types ----------
      * compound  multi-joint move: full scheme, Strength gets 6–8 after 4 learning sessions.
      * small     single-joint move (raises, rear delt, calves, leg extension/curl, chest fly, hip abduction, pullover,
      *           bodyweight T/Y/W raises, clamshell-type moves): Strength stays at 3 × 8–12 (Researcher: "multi-joint only").
      * core      every move whose main group is core: same as small.
      * timed     counted in seconds (planks, carries, wall sit): the goal doesn't change the dose.
      * none      cardio and stretches: the goal doesn't apply. */
  var SMALL = ("leg_extension leg_curl db_calf_raise hip_abduction pec_deck db_pullover db_side_raise db_front_raise " +
    "rear_delt_machine db_rear_fly calf_raise calf_raise_seated calf_raise_1leg standing_kickback standing_side_leg " +
    "clamshell side_lying_leg floor_t standing_t floor_y floor_w standing_w floor_pulldown towel_pulldown wall_slide side_arm_raise").split(" ");
  var LOWER = { legs: 1, glutes: 1 };
  function type(id) {
    var x = X[id]; if (!x || !x.defaults) return "none"; // helper moves (gym station change) have no dose (Programmer fix, 21 Dec)
    var g = x.muscle_groups[0];
    if (g === "cardio" || g === "mobility") return "none";
    if (x.defaults.mode !== "reps") return "timed";
    if (g === "core") return "core";
    return SMALL.indexOf(id) >= 0 || x.isolation ? "small" : "compound";
  }
  G.type = type;

  /* Per-move differences (Developer's shape: move.goal_defaults.<goal> = { sets, rep_range, start_reps?, rest_s? }) */
  var SMALL_STRENGTH = { sets: 3, rep_range: [8, 12], start_reps: 10, rest_s: [60, 120] };
  Object.keys(X).forEach(function (id) {
    var t = type(id), x = X[id];
    x.goal_type = t;
    if (t === "small" || t === "core") x.goal_defaults = { strength: SMALL_STRENGTH };
    if (t === "compound" || t === "small" || t === "core") x.load_step = x.load_step || (LOWER[x.muscle_groups[0]] ? "lower" : "upper");
  });
  /* Captain's chair (Researcher, 18 Dec reply): Harder, knees bent, back on the pad, no swinging, 2 × 6–10 under every goal. */
  if (X.knee_raise_chair) {
    X.knee_raise_chair.cues = ["Forearms on the pads, back on the pad", "Lift bent knees, no swinging", "Shoulders ache, or can't hold still for 20 s? Use the easier version"];
    X.knee_raise_chair.defaults = { sets: 2, mode: "reps", reps: 8, rep_range: [6, 10] };
    X.knee_raise_chair.goal_defaults = { hypertrophy: { sets: 2, rep_range: [6, 10], start_reps: 8 }, strength: { sets: 2, rep_range: [6, 10], start_reps: 8, rest_s: [60, 120] } };
  }

  /* ---------- 3. Progression steps ---------- */
  G.load_steps = { // smallest suggested step (Researcher: ACSM 2009; NASM 2–5% upper, 5–10% lower)
    machine: "one pin",
    upper: { lb: "2.5–5 lb", kg: "1–2.5 kg" },
    lower: { lb: "5–10 lb", kg: "2.5–5 kg" },
    kettlebell: { lb: "one kettlebell size (usually 8–9 lb)", kg: "one kettlebell size (usually 4 kg)" }
  };
  G.bodyweight_ladder = [ // each step resets reps to the bottom of the range
    { id: "reps", text: "Add a rep each time, up to the top of the range." },
    { id: "slow", text: "Lower for 3 seconds on every rep." },
    { id: "pause", text: "Add a 1–2 second pause at the hardest point." },
    { id: "harder", text: "Move to the harder version, back to normal speed." }
  ];
  G.timed = { // my judgment, not from the Researcher's post: holds keep their own time under every goal
    add_s: 5, max_s: 60,
    text: "Holds keep their own time. Add 5 seconds when every hold feels steady, up to 60 seconds, then try the harder version."
  };

  /* ---------- 4. Wording ---------- */
  G.text = {
    topped_out: "This move has topped out for Strength. Try a harder move or switch to Muscle size.",
    under5: "Under 5 reps is very heavy for a beginner. Try 6–8 with a lighter weight.",
    learning_warn: "New to lifting? Your first 4 Strength sessions use lighter sets of 8–10 so you can learn each move.",
    learning_done: "You've learned this move. Try one weight step up, and aim for 6 reps.",
    layoff: "It's been 2+ weeks. Start about 10% lighter this time.",
    rec: {
      "gym.hypertrophy": "Recommended for Muscle size: 3 × 8–12, rest 1–2 min. Stop with 2–3 reps left.",
      "gym.strength": "Recommended for Strength: 3 × 6–8, rest 2–3 min. Stop with 2–3 reps left. New to this move? Do 2 × 8–10 for your first 4 sessions.",
      "bw.hypertrophy": "Recommended for Muscle size: 3 × 8–20, rest 1–2 min. Easy at 20? Try the harder version.",
      "bw.strength": "Recommended for Strength: 3 × 6–10 of a version that feels hard by rep 10, rest 2–3 min.",
      "small.hypertrophy": "Recommended for Muscle size: 3 × 8–12, rest 1–2 min. Stop with 2–3 reps left.",
      "small.strength": "Recommended for Strength: 3 × 8–12, rest 1–2 min. Small muscles do best with moderate loads.",
      "core.hypertrophy": "Recommended for Muscle size: 3 × 8–12, rest 1–2 min. Slow and controlled.",
      "core.strength": "Recommended for Strength: 3 × 8–12, rest 1–2 min. Slow and controlled; core moves don't need heavy sets.",
      "chair": "Recommended: 2 × 6–10, rest 1–2 min. Knees bent, no swinging.",
      "timed": "Holds keep their own time for every goal. Add 5 seconds when every hold feels steady."
    }
  };

  /* ---------- 5. The one function the app calls ---------- */
  function rng(a) { return [a[0], a[1]]; }
  G.dose = function (id, goal, ctx) {
    var x = X[id], S = G[goal]; ctx = ctx || {};
    if (!x || !S) return null;
    var t = type(id);
    if (t === "none") return null;
    if (t === "timed") return { type: t, timed: true, rec: G.text.rec.timed, progression: "timed" };
    var loaded = !!(ctx.gym && x.load), sessions = ctx.sessions || 0;
    var d = { type: t, sets: S.sets, rep_range: rng(S.rep_range), start_reps: S.start_reps, rest_s: rng(S.rest_s), effort: S.effort,
      learning: false, progression: loaded ? "load" : "ladder", step: loaded ? (x.load === "machine" ? G.load_steps.machine : x.load_step) : null };
    if (!loaded && S.bodyweight && (t === "compound" || goal === "hypertrophy")) { /* no weight to add: wider range */ d.rep_range = rng(S.bodyweight.rep_range); d.start_reps = S.bodyweight.start_reps; }
    var o = x.goal_defaults && x.goal_defaults[goal];
    if (o) { if (o.sets) d.sets = o.sets; if (o.rep_range) d.rep_range = rng(o.rep_range); if (o.start_reps) d.start_reps = o.start_reps; if (o.rest_s) d.rest_s = rng(o.rest_s); }
    /* Learning sessions (Researcher): the first 4 sessions of a move under a goal use 2 sets.
       Loaded multi-joint Strength moves also use 8–10 reps until then. */
    if (sessions < S.learning.sessions && id !== "knee_raise_chair") {
      d.learning = true; d.sets = S.learning.sets;
      if (goal === "strength" && t === "compound" && loaded) { d.rep_range = rng(S.learning.rep_range); d.start_reps = S.learning.start_reps; }
    }
    /* Start where the move already is: never above its usual reps, never below the bottom of the range. */
    var usual = x.defaults.reps || d.start_reps;
    d.start_reps = Math.max(d.rep_range[0], Math.min(d.start_reps, d.rep_range[1], Math.max(usual, d.rep_range[0])));
    var key = id === "knee_raise_chair" ? "chair" : !loaded && goal === "hypertrophy" ? "bw.hypertrophy" : t === "core" ? "core." + goal : t === "small" ? "small." + goal : (loaded ? "gym." : "bw.") + goal;
    d.rec = x.goal_rec || G.text.rec[key];
    if (!loaded && goal === "strength" && t === "compound" && !x.harder) d.note = "No harder version: Strength tops out at " + d.rep_range[1] + " reps with a 3-second lowering.";
    return d;
  };
})(window.SF_DATA);
