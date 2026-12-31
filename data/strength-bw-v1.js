/* Workout Programmer, strength-bw v1 (29 Dec 2026). Load right after data/first-weeks-v1.js (needs goals-v1.1).
  * Bodyweight Strength for Build your own (Researcher 29 Dec: Refalo 2021, Calatayud 2015, Kotarsky 2018, ACSM 2009; NASM as guidance).
  * Applies to bodyweight compound moves under Strength. Moves with their own rep_range (pull-up line) keep their rules. */
(function (D) {
  var X = D.exercises, G = D.goals, T = G.text, dose = G.dose;
  G.version = "1.2";

  /* ---------- 1. Two one-leg moves: the "heavier" step for legs ---------- */
  X.rfe_split_squat = {
    name: "Split squat, back foot on a chair",
    cues: ["Back foot on a chair seat, laces down", "Front foot far enough that the knee stays over the toes", "Drop the back knee straight down. Hold a wall if you wobble"],
    easier: "split_squat", harder: "one_leg_box_squat",
    muscle_groups: ["legs", "glutes"], position: "standing", level: "harder", equipment: ["sturdy chair"],
    sides: "switch", defaults: { sets: 2, mode: "reps", reps: 6 }, suggested_rest_s: 120,
    on_back: false, helpers: ["glutes"],
    alternatives: [], gym_alternatives: ["db_split_squat", "db_reverse_lunge", "db_step_up"]
  };
  X.one_leg_box_squat = {
    name: "One-leg sit to chair",
    cues: ["Chair behind you, stand on one leg", "Sit down slowly on that leg, then stand up on it", "Hold a wall or doorframe for balance. Higher seat = easier"],
    easier: "rfe_split_squat", harder: null,
    muscle_groups: ["legs", "glutes"], position: "standing", level: "harder", equipment: ["sturdy chair"],
    sides: "switch", defaults: { sets: 2, mode: "reps", reps: 5 }, suggested_rest_s: 120,
    on_back: false, helpers: ["glutes"],
    alternatives: [], gym_alternatives: ["db_split_squat", "db_step_up", "leg_press"]
  };
  ["rfe_split_squat", "one_leg_box_squat"].forEach(function (id) { X[id].goal_type = "compound"; X[id].load_step = "lower"; });
  X.reverse_lunge.harder = "rfe_split_squat";
  X.pause_squat.harder = "rfe_split_squat";
  [ // swaps both ways, keeping the old ones
    "rfe_split_squat one_leg_box_squat split_squat reverse_lunge supported_split_squat pause_squat squat"
  ].forEach(function (line) {
    var ids = line.split(" ").filter(function (id) { return X[id]; });
    ids.forEach(function (a) { X[a].alternatives = X[a].alternatives || []; ids.forEach(function (b) { if (a !== b && X[a].alternatives.indexOf(b) < 0) X[a].alternatives.push(b); }); });
  });
  /* Strength skips the reverse lunge (about the same load as a split squat). Guided keeps split squat -> reverse lunge. */
  X.split_squat.strength_harder = "rfe_split_squat";
  var S = G.strength.bodyweight = {
    rep_range: [4, 8], start_reps: 6, rest_s: [120, 180], sets: 3,
    first_weeks_sets: 2,   // Researcher: 2 sets in the first 2 weeks (on top of the 4 learning sessions per move)
    restart_reps: 5,       // after a harder version or a new ladder rung ("restart at 4-5")
    miss_reps: 6,          // after going back a version or a rung
    miss_sets: 2,          // a miss = 2+ sets under the bottom of the range
    hits: 2, misses: 2
  };
  G.strength_ladder = [ // Strength only: no rep step, the ladder makes each rep harder
    { id: "normal", text: "" },
    { id: "slow", text: "Lower for 3 seconds on every rep." },
    { id: "pause", text: "Add a 2-second pause at the hardest point." }
  ];
  T.rec["bw.strength"] = "For strength without weights: pick a version you can only do 4–8 times, 3 sets, 2–3 min rest. When 8 feels easy twice, move to the harder version.";
  T.topped_out_bw = "You've topped out this move for Strength. Keep it, or switch to Muscle size for more reps.";

  function own(id) { return !!(X[id] && X[id].defaults && X[id].defaults.rep_range); } // pull-up line keeps its own ranges
  function applies(id, goal, ctx) { return goal === "strength" && X[id] && G.type(id) === "compound" && !(ctx && ctx.gym && X[id].load) && !own(id); }
  G.sbw = { applies: applies };
  G.sbw.next = function (id) { return X[id] ? X[id].strength_harder || X[id].harder || null : null; };

  /* ctx gains firstWeeks: true inside the first 14 days (app.firstWeeks()). */
  G.dose = function (id, goal, ctx) {
    var d = dose(id, goal, ctx);
    if (!d || d.timed || !applies(id, goal, ctx)) return d;
    var usual = X[id].defaults.reps || S.start_reps;
    d.rep_range = [S.rep_range[0], S.rep_range[1]];
    d.start_reps = Math.max(S.rep_range[0], Math.min(S.start_reps, usual));
    d.rest_s = [S.rest_s[0], S.rest_s[1]];
    if (!d.learning) d.sets = S.sets;
    if (ctx && ctx.firstWeeks) d.sets = Math.min(d.sets, S.first_weeks_sets);
    d.progression = "strength_ladder";
    d.rec = T.rec["bw.strength"];
    d.note = G.sbw.next(id) ? null : "No harder version: after 8 reps with a 3 s lowering and then a 2 s pause, this move tops out for Strength.";
    return d;
  };
  /* ---------- 3. Next-session rules (Strength, bodyweight) ----------
     Use these two tests in streak() for these moves instead of isTop / isMiss: */
  G.sbw.isTop = function (sets, e) { return e.rating !== "hard" && sets.every(function (x) { return x.reps >= S.rep_range[1]; }) && sets[sets.length - 1].more2 !== false; };
  G.sbw.isMiss = function (sets) { return sets.filter(function (x) { return x.reps < S.rep_range[0]; }).length >= S.miss_sets; };
  /* c = { id, reps (today's target), rung (0-2), sets: [reps...] today, full (all sets done), rating,
           tops: streak(isTop) incl. today, misses: streak(isMiss) incl. today,
           harder: usable G.sbw.next(id) (visible, allowed, unlocked) or null, locked: a harder version exists but is locked,
           offered: harder was offered last time and they stayed on this move, easier: usable easier id or null }
     -> { rule, text, set (merge into the saved item), to (offer only, never swap), bar, up } */
  G.sbw.plan = function (c) {
    var lo = S.rep_range[0], hi = S.rep_range[1], rung = c.rung || 0, L = G.strength_ladder;
    var low = Math.min.apply(null, c.sets), name = X[c.id].name;
    function r(rule, text, set, bar, to, up) { return { rule: rule, text: text, set: set || null, to: to || null, bar: !!bar, up: !!up }; }
    if (c.rating === "hard") return r(1, "felt too hard, so no step up. The usual Too hard rules apply.");
    if (c.misses >= S.misses) {
      var why = "under " + lo + " reps on " + S.miss_sets + "+ sets, twice in a row. ";
      if (rung) return r(2, why + "We'll take away " + (rung === 2 ? "the pause" : "the slow lowering") + ". Aim for " + S.miss_reps + " reps.", { reps: S.miss_reps, rung: rung - 1, tip: null }, true);
      if (c.easier) return r(2, why + "Use the easier version, " + X[c.easier].name + ", for " + S.miss_reps + " reps.", { reps: S.miss_reps, tip: null }, true, c.easier);
      return r(2, why + "Rest the full 3 minutes and aim for " + lo + " reps.", { reps: lo, tip: "Rest the full 3 minutes between sets." }, true);
    }
    if (c.tops >= S.hits) {
      var top = "8 on every set, twice in a row. ";
      if (c.harder && !c.offered) return r(3, top + "You're ready for the harder version, " + X[c.harder].name + ". Start at " + S.restart_reps + " reps.", { reps: hi, tip: null }, false, c.harder, true);
      if (rung < 2) return r(4, top + "Next time: " + L[rung + 1].text.replace(/^./, function (x) { return x.toLowerCase(); }) + " Back to " + S.restart_reps + " reps.", { reps: S.restart_reps, rung: rung + 1, tip: null }, true, null, true);
      if (c.locked) return r(4, top + "The harder version opens at step 5 of the guided workouts. Until then, stay at " + hi + " reps with the pause.", { reps: hi, tip: null });
      return r(4, T.topped_out_bw, { reps: hi, tip: null });
    }
    if (c.full && low >= c.reps && low < hi) return r(5, "every set hit " + c.reps + ", so next time aim for " + (c.reps + 1) + ".", { reps: c.reps + 1, tip: null }, false, null, true);
    if (c.full && low >= hi) return r(6, "8 on every set. Stay at 8 until it happens twice in a row.", { reps: hi, tip: null });
    return r(6, (c.full ? "a set fell short of " + c.reps : "you skipped a set") + ", so same again next time: " + c.reps + " reps.");
  };
  /* When they take the harder version: the new move starts at restart_reps, rung 0 (Developer: on the "Use X" tap). */
  G.sbw.onSwap = function () { return { reps: S.restart_reps, rung: 0, tip: null }; };

  /* ---------- 4. Researcher's wording for the first-2-weeks effort line (28 Dec thread) ---------- */
  if (D.first_weeks) D.first_weeks.text.effort = "Stop when you could do about 4 more. You should still be able to talk.";
})(window.SF_DATA);