/* Workout Programmer, easier week v1 (23 Dec 2026). Load right after data/goals-v1.1.js.
  * 1. Easier week: when to offer it and what changes (Researcher, 22 Dec: Bell 2025 practical review, NASM "about a third",
  *    Ogasawara 2013; the triggers, 6-week offer and "one fewer set" are the Researcher's judgment).
  * 2. "How your plan works" card (Researcher, 23 Dec: a missing plan was the most common flaw in free apps, Modave 2015).
  * 3. Gym guided fixes from Chat & Safety (22 Dec): starting-weight note on the first station, farmer carry set-down cue
  *    (Kerr 2010), and fallback_note so a machine note never shows on its home fallback.
 */
(function (D) {
  var X = D.exercises, G = D.goals;

  /* ---------- 1. Easier week ---------- */
  var E = D.easier_week = {
    version: "1.0",
    workouts: 2,            // lasts the next 2 workouts (about one week)
    six_week_offer: 6,      // active weeks on the weekly count since the start or the last easier week
    six_week_not_before: 4, // no 6-week offer in the first 4 weeks; the sign-based offer applies from day 1
    signs: { too_hard_in_a_row: 2, very_sore_times: 2, very_sore_within_days: 7, no_hit_in_a_row: 3 },
    effort: "Stop with about 4 reps left",
    text: {
      offer: "Your last few workouts have been tough. Want an easier week? Same moves, fewer sets, a little more left in the tank. Then you pick up where you left off.",
      offer_six_weeks: "6 active weeks. Nice work. An easier week is optional and can help you recover. Want one?",
      yes: "Start easier week", no: "Not now",
      during: "Easier week: one fewer set, stop with about 4 reps left.",
      during_guided: "Easier week: one step easier today. Stop each move with about 4 reps left.",
      after: "Easier week done. Back to your normal targets today."
    },
    /* ctx = { health_blocked, last_stopped (ended with Something feels wrong), comeback_due (comeback card would show),
               too_hard_in_a_row, very_sore_last_7_days, no_hit_in_a_row (Pick for me only), active_weeks_since, weeks_since_start, active (already in one) }
       Returns null, "signs" or "six_weeks". The person can always say no; it's never applied on its own. */
    offer: function (c) {
      if (!c || c.active || c.health_blocked || c.last_stopped) return null; // safety advice instead (C.texts.comeback_card_rule)
      if (c.comeback_due) return null;                                      // one card at a time: the comeback card wins
      var s = E.signs;
      if ((c.too_hard_in_a_row || 0) >= s.too_hard_in_a_row || (c.very_sore_last_7_days || 0) >= s.very_sore_times || (c.no_hit_in_a_row || 0) >= s.no_hit_in_a_row) return "signs";
      if ((c.weeks_since_start || 0) >= E.six_week_not_before && (c.active_weeks_since || 0) >= E.six_week_offer) return "six_weeks";
      return null;
    },
    /* Build your own: change one move's dose (from D.goals.dose) for an easier-week workout. Same move, same weight.
       ladder_step: the move's current bodyweight ladder step id ("reps", "slow", "pause"). Returns a new object. */
    adjust: function (d, ladder_step) {
      if (!d) return d;
      var o = JSON.parse(JSON.stringify(d));
      o.easier_week = true; o.counts = false; // not a hit, miss or learning session (still counts for the weekly count)
      if (o.timed) { o.rounds_minus = 1; o.min_rounds = 1; o.rec = "Easier week: keep your time, one fewer round."; return o; }
      o.sets = Math.max(2, (o.sets || 2) - 1); // 3 -> 2; moves already on 2 stay at 2
      o.effort = E.effort;
      o.load = "same";                          // same weight as last time; never suggest more
      if (ladder_step === "slow" || ladder_step === "pause") o.tempo = "normal"; // drop the slow lowering or pause step
      o.rec = E.text.during;
      return o;
    },
    /* Guided 30/45/60: one step lower, never below 1. Totals stay exactly 30:00/45:00/60:00 because only work/rest per move change. */
    guidedStep: function (step) { return Math.max(1, step - 1); },
    /* After the 2 workouts: restore the targets saved before the week (the app keeps them; nothing resets). */
    after: "restore"
  };
  if (G && G.text) G.text.easier_week = E.text.during;
  /* ---------- 2. "How your plan works" card ---------- */
  D.plan.how_it_works = {
    title: "How your plan works",
    lines: [
      "Weeks 1–4: 2 workouts a week, with a rest day between. An optional third from week 2.",
      "Start with 30 minutes. Your first 45 comes in week 3.",
      "After each workout, tap Easy, Just right or Too hard. Two workouts rated Easy within a week move you up one step.",
      "Too hard or very sore? The next workout is 30 minutes. You can pick an easier version any time.",
      "Harder moves unlock at step 5, after you finish the 4 weeks.",
      "Build your own: \"Next time\" adds a rep when every set went well. At the top of the range it suggests a little more weight, or a slower or harder version. Miss your reps two sessions in a row and it suggests going a little lighter.",
      "Tough few workouts? We'll offer an easier week. You never have to take it."
    ],
    moderate_line: "Your health check keeps you at moderate effort, so you stay at step 4 or below and Harder moves stay off.",
    source: "Based on ACSM guidance for beginners (2–3 sets, twice a week) and the team's research library."
  };

  /* ---------- 3. Gym guided fixes (Chat & Safety, 22 Dec) ---------- */
  var FIRST = "First time on a machine? Use the lightest setting. Do slow reps and stop early if your form slips; you don't have to keep going until the beep.";
  if (X.db_farmer_carry && X.db_farmer_carry.cues.indexOf("Bend your knees to set them down") < 0) X.db_farmer_carry.cues.splice(2, 0, "Bend your knees to set them down");
  if (X.db_suitcase_carry && X.db_suitcase_carry.cues.indexOf("Bend your knees to set it down") < 0) X.db_suitcase_carry.cues.push("Bend your knees to set it down");
  D.workouts.forEach(function (w) {
    if (w.track !== "gym") return;
    var first = true;
    w.blocks.forEach(function (b) {
      if (b.kind !== "strength") return;
      b.steps.forEach(function (s) {
        if (first) { s.note = FIRST; first = false; }
        if (s.fallback && s.note) s.fallback_note = ""; // the app should show fallback_note when it swaps in the home move
      });
    });
  });
  D.easier_week_version = "1.0";
})(window.SF_DATA);
