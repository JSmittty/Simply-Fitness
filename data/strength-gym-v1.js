/* Workout Programmer, strength-gym v1 (30 Dec 2026). Load right after data/strength-bw-v1.js (needs goals-v1.1).
  * Gym Strength for "Pick for me": weighted multi-joint moves after their 4 learning sessions.
  * Rules: Researcher 30 Dec post + thread (Plotkin 2022, Hickmott 2022, NSCA 2-for-2, ACSM 2009; NASM as guidance).
  * Small, core, timed and bodyweight moves keep their rules. Learning sessions (2 x 8-10) and graduation stay as now. */
(function (D) {
  var X = D.exercises, G = D.goals, T = G.text, dose = G.dose;
  G.version = "1.3";

  /* ---------- 1. Settings ---------- */
  var S = G.strength.gym = {
    rep_range: [6, 8], restart_reps: 6, sets: 3, rest_s: [120, 180],
    hits: 2, misses: 2, miss_sets: 2,      // a miss = 2+ sets under 6
    reduce_pct: 10, reduce_aim: 8,          // rule 2: about 10% lighter, aim for 8
    caps: [{ max_pct: 10, cap: 8 }, { max_pct: 20, cap: 10 }, { max_pct: Infinity, cap: 12 }] // step size -> rep cap
  };
  /* Weights the gym usually has, in the person's units. My judgment: common racks and pin stacks.
     If the person sets their own next weight (it.next_w), that wins. */
  function seq(a, b, by) { var o = []; for (var v = a; v <= b + 1e-9; v += by) o.push(+v.toFixed(2)); return o; }
  G.racks = {
    dumbbell: { lb: [2, 3, 5, 8, 10, 12].concat(seq(15, 150, 5)), kg: seq(1, 10, 1).concat(seq(12.5, 70, 2.5)) },
    kettlebell: { lb: seq(5, 100, 5), kg: [4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 48] },
    pin: { lb: 10, kg: 5 },                                  // machines and cables: one pin
    barbell: { upper: { lb: 5, kg: 2.5 }, lower: { lb: 10, kg: 5 }, min: { lb: 5, kg: 2.5 } } // never more than 10% if a smaller step fits
  };

  /* ---------- 2. Wording ---------- */
  T.rec["gym.strength"] = "For strength: 3 sets of 6–8 with a weight that leaves 2–3 reps in the tank, rest 2–3 min. When you get 8 on every set two workouts in a row, add the smallest weight step and go back to 6. New to this move? Do 2 × 8–10 for your first 4 sessions.";
  T.sgym = {
    big_jump: "The next weight is a big jump, so we'll add reps first. At {cap}, we'll step up.",
    step_up: "{cap} on every set, twice in a row. Next time use {w}, and aim for 6 reps.",
    step_up_now: "Use {w} this time. Aim for 6 reps.",
    step_up_noweight: "{cap} on every set, twice in a row. Next time go up {step}, and aim for 6 reps.",
    lighter: "under 6 reps on 2+ sets, twice in a row. Next time use {w}, and aim for 8 reps.",
    lighter_now: "Use {w} this time. Aim for 8 reps.",
    lighter_noweight: "under 6 reps on 2+ sets, twice in a row. Go about 10% lighter next time, and aim for 8 reps.",
    lightest: "under 6 reps on 2+ sets, twice in a row. This is the lightest weight, so keep it, rest the full 3 minutes and aim for 8 reps.",
    lighter_swap: " Next weight up too big? The {name} has smaller steps.",
    plus1: "every set hit {r}, so next time aim for {n}.",
    hold_short: "a set fell short of {r}, so same weight and {r} reps next time.",
    hold_skip: "you skipped a set, so same again next time: {r} reps.",
    hold_cap: "{cap} on every set. Stay here until it happens twice in a row, then we step up.",
    hard: "felt too hard, so no step up. The usual Too hard rules apply."
  };
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }

  /* ---------- 3. Which moves ---------- */
  G.sgym = {};
  G.sgym.applies = function (id, goal, ctx) {
    return goal === "strength" && !!(ctx && ctx.gym) && !!X[id] && !!X[id].load && G.type(id) === "compound";
  };
  G.dose = function (id, goal, ctx) {
    var d = dose(id, goal, ctx);
    if (!d || d.timed || !G.sgym.applies(id, goal, ctx) || d.learning) return d;
    d.rep_range = [S.rep_range[0], S.rep_range[1]]; d.sets = S.sets; d.rest_s = [S.rest_s[0], S.rest_s[1]];
    d.progression = "strength_gym"; d.rec = T.rec["gym.strength"];
    return d;
  };

  /* ---------- 4. Weight steps (w in the person's units, unit "lb" | "kg") ---------- */
  function side(id) { return X[id].load_step === "lower" ? "lower" : "upper"; }
  G.sgym.next = function (id, w, unit, own) { // -> { w, pct, cap } or null if no weight logged
    if (!w) return null;
    var x = X[id], R = G.racks, n;
    if (own && own > w) n = own;
    else if (x.load === "machine") n = w + R.pin[unit];
    else if (x.load === "barbell") { var big = R.barbell[side(id)][unit]; n = w + (big / w > 0.10 ? R.barbell.min[unit] : big); }
    else { var r = R[x.load] && R[x.load][unit]; n = r ? r.filter(function (v) { return v > w + 1e-9; })[0] : null; }
    if (!n) n = w + (unit === "lb" ? 5 : 2.5); // past the end of the rack
    var pct = (n - w) / w * 100;
    return { w: +n.toFixed(2), pct: Math.round(pct), cap: S.caps.filter(function (c) { return pct <= c.max_pct + 1e-9; })[0].cap };
  };
  G.sgym.lighter = function (id, w, unit) { // about 10% lighter, rounded down to a weight the gym has
    if (!w) return null;
    var x = X[id], R = G.racks, aim = w * (1 - S.reduce_pct / 100), n;
    if (x.load === "machine") { var p = R.pin[unit]; n = Math.floor(aim / p + 1e-9) * p; if (n >= w) n = w - p; }
    else if (x.load === "barbell") { var b = R.barbell.min[unit]; n = Math.floor(aim / b + 1e-9) * b; if (n >= w) n = w - b; }
    else { var r = (R[x.load] && R[x.load][unit]) || []; n = r.filter(function (v) { return v <= aim + 1e-9; }).pop(); if (n == null) n = r.filter(function (v) { return v < w - 1e-9; }).pop(); }
    return n > 0 ? +n.toFixed(2) : null; // null = already the lightest: keep the weight, aim for 8
  };
  /* Swap suggested with a big jump: a machine or cable move from the same swap line (smaller steps). */
  G.sgym.smallStepSwap = function (id, ok) {
    return (X[id].alternatives || []).filter(function (a) { return X[a] && X[a].load === "machine" && G.type(a) === "compound" && (!ok || ok(a)); })[0] || null;
  };

  /* ---------- 5. Hit / miss tests for streak() ---------- */
  G.sgym.cap = function (it) { return it.cap || S.rep_range[1]; }; // cap saved on the item (8, 10 or 12)
  G.sgym.isTop = function (cap) { // soft hit, as agreed for Strength (Researcher 29 Dec): counts unless the last set got "No"
    return function (sets, e) { return e.rating !== "hard" && sets.every(function (x) { return x.reps >= cap; }) && sets[sets.length - 1].more2 !== false; };
  };
  G.sgym.isMiss = function (sets) { return sets.filter(function (x) { return x.reps < S.rep_range[0]; }).length >= S.miss_sets; };

  /* ---------- 6. Next-session rules, first match wins ----------
     c = { id, reps (today's target), sets: [reps...] today, full (all sets done), rating,
           w (today's weight, person's units, null if not logged), unit, own (it.next_w or null),
           cap (it.cap or null), tops: streak(isTop(cap)) incl. today, misses: streak(isMiss) incl. today,
           swap_ok: function (id) -> visible and allowed }
     -> { rule, text, set (merge into the saved item), bar, up, to } */
  G.sgym.plan = function (c) {
    var lo = S.rep_range[0], low = Math.min.apply(null, c.sets), nx = G.sgym.next(c.id, c.w, c.unit, c.own);
    var cap = nx ? nx.cap : S.rep_range[1];
    function show(v) { return v + " " + c.unit; }
    function r(rule, text, set, bar, up, to) { return { rule: rule, text: text, set: set || null, bar: !!bar, up: !!up, to: to || null }; }
    // 1. Too hard: no step up, the existing reduce rules (first-weeks stepDown, Easier week) run as now.
    if (c.rating === "hard") return r(1, T.sgym.hard);
    // 2. Under 6 on 2+ sets, two sessions in a row: about 10% lighter, aim for 8.
    if (c.misses >= S.misses) {
      var lw = G.sgym.lighter(c.id, c.w, c.unit), sw = G.sgym.smallStepSwap(c.id, c.swap_ok);
      if (!(nx && nx.pct > S.caps[0].max_pct)) sw = null; // offer the machine or cable only when the weight steps are big
      var t = lw ? fill(T.sgym.lighter, { w: show(lw) }) : c.w ? T.sgym.lightest : T.sgym.lighter_noweight;
      if (sw) t += fill(T.sgym.lighter_swap, { name: X[sw].name });
      var tip = lw ? fill(T.sgym.lighter_now, { w: show(lw) }) : c.w ? "Same weight this time. Aim for 8 reps." : "Go about 10% lighter this time. Aim for 8 reps.";
      return r(2, t, { reps: S.reduce_aim, next_w: null, cap: null, tip: tip }, true, false, sw);
    }
    // 3. Every set at the cap, twice in a row, last set not "No": one weight step, restart at 6.
    if (c.tops >= S.hits && low >= cap) {
      var st = nx ? fill(T.sgym.step_up, { cap: cap, w: show(nx.w) }) : fill(T.sgym.step_up_noweight, { cap: cap, step: G.load_steps[X[c.id].load === "machine" ? "machine" : X[c.id].load_step][c.unit] || G.load_steps.machine });
      return r(3, st, { reps: S.restart_reps, next_w: null, cap: null, tip: nx ? fill(T.sgym.step_up_now, { w: show(nx.w) }) : null }, true, true);
    }
    if (!c.full) return r(5, fill(T.sgym.hold_skip, { r: c.reps }), { cap: cap });
    // 4. Every set hit the target, not yet the cap: +1 rep. Past 8 only because the next weight is a big jump.
    if (low >= c.reps && low < cap) {
      var n = Math.min(cap, c.reps + 1), tx = fill(T.sgym.plus1, { r: c.reps, n: n });
      if (n > S.rep_range[1]) tx += " " + fill(T.sgym.big_jump, { cap: cap });
      return r(4, tx, { reps: n, cap: cap, tip: n > S.rep_range[1] ? fill(T.sgym.big_jump, { cap: cap }) : null }, false, true);
    }
    // 5. Anything else: hold weight and reps.
    if (low >= cap) return r(5, fill(T.sgym.hold_cap, { cap: cap }), { reps: cap, cap: cap });
    return r(5, fill(T.sgym.hold_short, { r: c.reps }), { cap: cap });
  };
  /* "I'll set my own": the recommendation line is T.rec["gym.strength"] (Researcher's wording). No auto changes. */

  /* ---------- 7. Small fixes (Chat & Safety, 29 Dec) ---------- */
  if (X.pullup && !(X.pullup.cues && X.pullup.cues.length)) X.pullup.cues = ["Hang from the bar, hands shoulder-width, palms away", "Pull your chest toward the bar, elbows down to your sides", "Lower slowly all the way. Step down before your grip goes"];
  ["rfe_split_squat", "one_leg_box_squat"].forEach(function (id) {
    if (X[id] && X[id].cues.indexOf("Chair against a wall, no wheels") < 0) X[id].cues.unshift("Chair against a wall, no wheels");
  });
})(window.SF_DATA);