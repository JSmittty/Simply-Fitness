// Workout Programmer, reduce-guards v1 (31 Dec 2026). Load right after data/strength-gym-v1.js.
// Guards on the "2 misses in a row -> go lighter / back a step" rule, both goals, both tracks (Pick for me only).
// Rules: Researcher 31 Dec post + thread (Mitter 2022, Grgic 2020, IES 2014, Zhang 2021; NASM as guidance).
// The existing cuts (10% lighter, back one rung, easier version offered) don't change. This file decides when they may run.
(function (D) {
  var X = D.exercises, G = D.goals;
  G.version = "1.4";
  var S = G.guards = {
    miss_sets: 2,        // a miss = 2+ sets under the bottom of today's range (one short set is normal day-to-day swing)
    bad_day_moves: 3,    // 3+ moves miss in one workout -> hold everything, no per-move cuts
    after_cut: 2,        // a miss within 2 sessions of a cut -> no second automatic cut, offer instead
    back_days: (G.rules && G.rules.layoff_days) || 14
  };
  G.text.guards = {
    first_miss: "Short today? That's normal. Same target next time.",
    bad_day: "rough day (3+ moves came up short), so same target next time.",
    bad_day_tip: "Same as last time. Sleep and food make a big difference.",
    after_cut: "still short after we eased it back, so no further cut for now. Same {what} next time, rest the full time between sets.",
    after_cut_offer: " Or try {name} instead.",
    after_cut_tip: "Still tough? Check sleep, stress, and form, or try the easier version."
  };
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  function setsOf(e, id) { return e.kind === "custom" && e.sets ? e.sets.filter(function (x) { return x.id === id; }) : []; }

  // A miss: 2+ sets under lo. sets = logged sets ({reps}) or plain numbers.
  S.isMiss = function (sets, lo) { return sets.filter(function (x) { return (x && x.reps != null ? x.reps : x) < lo; }).length >= S.miss_sets; };

  // Sessions that never count as a miss (Researcher rule 1). Saved on the entry by prep(), so streak() can read them later.
  S.excused = function (e, id) { return e.rating === "hard" || !!(e.guard && (e.guard.bad_day || (e.guard.excused || {})[id])); };
  // Wrap a streak() test for misses: an excused session ends the miss streak (it neither adds to it nor is skipped over).
  S.miss = function (id, test) { return function (s, e) { return !S.excused(e, id) && test(s, e); }; };

  // Call once at the top of plan(), before the per-move rules. history[0] is today's entry.
  // items = [{ id, lo (bottom of today's range), learning (today was a learning session) }] for the rep moves with a goal dose.
  // Saves entry.guard = { bad_day, excused: { id: "learning" | "back" } } and returns it.
  S.prep = function (entry, history, items) {
    var g = { bad_day: false, excused: {} }, misses = 0, t0 = new Date(entry.date).getTime();
    items.forEach(function (it) {
      var today = setsOf(entry, it.id); if (!today.length) return;
      if (S.isMiss(today, it.lo)) misses++;
      if (it.learning) { g.excused[it.id] = "learning"; return; }
      for (var i = 0; i < history.length; i++) { // the move's previous session
        var e = history[i]; if (e === entry || !setsOf(e, it.id).length) continue;
        if (t0 - new Date(e.date).getTime() >= S.back_days * 864e5) g.excused[it.id] = "back";
        break;
      }
    });
    g.bad_day = entry.rating !== "hard" && misses >= S.bad_day_moves;
    entry.guard = g;
    return g;
  };
  // Sessions of this move since its last cut, counting today (1 = first session after the cut). 0 = no cut in the last 2.
  // A cut = a "Next time" change that went down (bar set, not an increase): rule 2 cuts, rung back, first-weeks Too hard step-down.
  S.sinceCut = function (entry, history, id) {
    var n = 1;
    for (var i = 0; i < history.length; i++) {
      var e = history[i]; if (e === entry || !setsOf(e, id).length) continue;
      if ((e.changes || []).some(function (c) { return c.id === id && c.bar && !c.up && !c.guard; })) return n;
      if (++n > S.after_cut) return 0;
    }
    return 0;
  };

  // Per move, after the timed-hold and "no goal" checks and before the Strength / generic rules. null = run the usual rules.
  // c = { id, rating, sets: [reps...] today, lo, misses: streak(S.miss(id, test)) incl. today, bad_day, excused,
  //       since_cut: S.sinceCut(...), loaded (logs a weight), offer: usable easier id, or for loaded moves G.sgym.smallStepSwap(id, ok) }
  // -> same shape as the other rule results: { rule, text, set, bar, up, to }, plus guard: true so sinceCut never reads it as a cut.
  S.before = function (c) {
    function r(rule, text, set, to) { return { rule: rule, text: text, set: set || { tip: null }, bar: false, up: false, to: to || null, guard: true }; }
    if (c.rating === "hard") return null;                                  // rule 1: the usual Too hard rules
    if (c.bad_day) return r("bad_day", G.text.guards.bad_day, { tip: G.text.guards.bad_day_tip }); // rule 2: hold every move
    if (c.excused || !S.isMiss(c.sets, c.lo)) return null;                // rule 1 (learning, back after 14+ days) / no miss: usual rules
    if (c.since_cut) {                                                     // rule 5: no second automatic cut
      var t = fill(G.text.guards.after_cut, { what: c.loaded ? "weight" : "version and reps" });
      if (c.offer && X[c.offer]) t += fill(G.text.guards.after_cut_offer, { name: X[c.offer].name });
      return r("after_cut", t, { tip: G.text.guards.after_cut_tip }, c.offer);
    }
    if (c.misses < 2) return r("first_miss", G.text.guards.first_miss, { tip: G.text.guards.first_miss }); // rule 3
    return null;                                                           // rule 4: second miss in a row -> the existing cut
  };
})(window.SF_DATA);
