/* Workout Programmer, goals v1.1 (21 Dec 2026). Load right after data/goals-v1.js.
  * Adds: plank cap, hold steps, new small-move Strength text, warm-up sets (Researcher, 20 Dec). */
(function (D) {
  var X = D.exercises, G = D.goals, T = G.text, dose = G.dose;
  G.version = "1.1";
  T.rec["small.strength"] = "Recommended for Strength: 3 × 8–12, rest 1–2 min. Heavy sets are saved for your big lifts.";

  /* ---------- Holds: seconds are per side. time_s in the app is the total, so side-switching moves count double ---------- */
  var PLANK = "kneeling_plank incline_plank full_plank side_plank_wall side_plank_knees side_plank".split(" ");
  var AFTER = { full_plank: "plank_shoulder_tap" }; // full plank has no harder version; NASM adds shoulder taps
  T.steady_prompt = "Did every hold feel steady?";
  T.rec.plank = "Stop the hold when your form slips. Add 5 seconds when every hold feels steady. Once you can hold 45 seconds, try the harder version.";
  T.rec.timed = "Keep the time you can hold steadily. Add 5 seconds when every hold feels steady, up to 60 seconds.";
  G.timed = { add_s: 5, max_s: 60, plank_max_s: 45, text: T.rec.timed };
  G.hold = function (id) {
    var p = PLANK.indexOf(id) >= 0, m = X[id].sides === "switch" ? 2 : 1;
    return { add_s: 5 * m, max_s: (p ? 45 : 60) * m, next: X[id].harder || AFTER[id] || null, rec: p ? T.rec.plank : T.rec.timed };
  };
  /* steady = every set reached its time AND the person said yes to steady_prompt. Returns { time_s, next }; next = a move to suggest, never swap in. */
  G.nextHold = function (id, time_s, steady) {
    var h = G.hold(id);
    if (!steady) return { time_s: time_s, next: null };
    if (time_s >= h.max_s) return { time_s: time_s, next: h.next };
    return { time_s: Math.min(h.max_s, time_s + h.add_s), next: null };
  };
  G.dose = function (id, goal, ctx) {
    var d = dose(id, goal, ctx);
    if (d && d.timed) { var h = G.hold(id); d.rec = h.rec; d.add_s = h.add_s; d.max_s = h.max_s; d.next = h.next; }
    /* Programmer 27 Dec: no "Try the harder version" on moves that have none (pause side lunge, pause squat). */
    if (d && !d.timed && d.rec === G.text.rec["bw.hypertrophy"] && X[id] && !X[id].harder) d.rec = "Recommended for Muscle size: 3 × 8–20, rest 1–2 min. Easy at 20? Slow the lowering to 3 seconds.";
    return d;
  };

  /* ---------- Warm-up sets: only for the first big move per area ---------- */
  var AREA = { legs: "legs", glutes: "legs", push: "push", shoulders: "push", pull: "pull" };
  var NO_WARMUP = ["wall_shoulder_tap", "knee_shoulder_tap", "plank_shoulder_tap"];
  G.warmup = { rest_s: 60, round_to: { lb: 5, kg: 2.5 }, text: "Warm-up set. Easy reps, doesn't count toward your sets." };
  /* items: the workout's items in order. ctx = { gym, sessions: function (id) -> sessions logged under this goal }.
     Returns [{ i, id, sets: [{ id, reps, pct, rest_s, text }] }]. pct null = bodyweight. */
  G.warmups = function (items, goal, ctx) {
    var pick = {}, out = [];
    if (!G[goal]) return out;
    items.forEach(function (it, i) {
      var x = X[it.id]; if (!x || it.mode !== "reps" || G.type(it.id) !== "compound" || NO_WARMUP.indexOf(it.id) >= 0) return;
      var a = AREA[x.muscle_groups[0]], loaded = !!(ctx.gym && x.load);
      if (!a || (!loaded && !x.easier)) return; // already the easiest version: no warm-up set needed
      if (!pick[a] || (loaded && !pick[a].loaded)) pick[a] = { i: i, id: it.id, loaded: loaded }; // a weighted move wins over a bodyweight one
    });
    Object.keys(pick).forEach(function (a) {
      var p = pick[a], r = G.warmup.rest_s, s = [];
      if (p.loaded) {
        s.push({ id: p.id, reps: 8, pct: 50, rest_s: r, text: "8 easy reps at about half your weight" });
        if (goal === "strength" && ctx.sessions(p.id) >= G.strength.learning.sessions) s.push({ id: p.id, reps: 3, pct: 75, rest_s: r, text: "3 reps at about three-quarters of your weight" });
      } else s.push({ id: X[p.id].easier, reps: 6, pct: null, rest_s: r, text: "6–8 easy reps of the easier version" });
      out.push({ i: p.i, id: p.id, sets: s });
    });
    return out.sort(function (a, b) { return a.i - b.i; });
  };
  /* Weight in the person's units, rounded down. null = no weight logged yet, or too light to halve: show only the text. */
  G.warmupWeight = function (w, pct, unit) {
    var step = G.warmup.round_to[unit];
    return w ? Math.floor(w * pct / 100 / step + 1e-9) * step || null : null;
  };
})(window.SF_DATA);
