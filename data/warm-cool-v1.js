// Workout Programmer, warm-up and cool-down v1 (1 Jan 2027). Load right after data/workouts-b-v0.1.js.
// Based on the Researcher's 1 Jan post and thread: Van Hooren & Peake 2018, AHA, Behm 2016, Lauersen 2014; NASM as professional guidance.
// Moving stretches before lifting; any hold before lifting under 60 s per muscle. Cool-down is optional:
// 1-2 min of easy walking first, then holds of 20-30 s at a gentle pull.
(function (D) {
  var X = D.exercises;

  // 1. Every mobility move gets stretch: "moving" or "hold" (the builder's long-hold tip reads it).
  var HOLDS = ["quad_stretch", "hamstring_stretch", "chest_stretch", "childs_pose", "counter_back_stretch", "seated_twist",
    "seated_hamstring", "calf_stretch", "hip_flexor_stretch", "seated_figure4", "cross_body_stretch"];
  Object.keys(X).forEach(function (id) {
    var g = X[id].muscle_groups || [];
    if (g.indexOf("mobility") !== -1) X[id].stretch = HOLDS.indexOf(id) !== -1 ? "hold" : "moving";
  });

  // 2. One-hold stretches: 40 s -> 30 s (AHA 10-30 s, NASM 20-30 s). Side-switch holds stay 60 s = 30 s a side.
  ["childs_pose", "counter_back_stretch"].forEach(function (id) { if (X[id] && X[id].defaults) X[id].defaults.time_s = 30; });

  // 3. Guided cool-downs (all 12 guided workouts; Build your own uses Starter A 30's).
  //    Starter A: walk 60 -> 75 s, child's pose 45 -> 30 s. Cool-down stays 4:30, totals don't change.
  //    Starter B already fits (walk 60 s, every hold 22-30 s a side): only the notes change.
  D.workouts.forEach(function (w) {
    var gym = /^gym_/.test(w.id), isA = (w.variant || "A") === "A";
    w.blocks.forEach(function (b) {
      if (b.type !== "cooldown") return;
      b.skippable = true;
      b.tip = "Stretches: a gentle pull, not pain.";
      b.steps.forEach(function (s) {
        if (s.exercise_id === "walk_breathing") {
          if (isA) s.work_s = 75;
          s.note = gym ? "In place or around the gym. Let your breathing settle" : "Let your breathing settle";
        }
        if (s.exercise_id === "childs_pose" && isA) s.work_s = 30;
      });
    });
  });

  // 4. Texts and rules (Researcher's wording).
  D.warm_cool = {
    version: "1",
    long_hold_s: 60, // per muscle, all sets, before the first strength move
    texts: {
      no_warm_why: "A 5-minute warm-up with moving stretches and a light first set gets you ready to lift.",
      no_cool_tip: "Optional: a few minutes of easy walking and some stretches help you wind down. Fine to skip if you're short on time.",
      long_hold_tip: "Long holds before lifting can make you a little weaker. Keep stretches under a minute, or save them for the end.",
      skip_link: "Skip cool-down",
      skipped: "Done! If you feel lightheaded, keep walking slowly or sit down for a minute."
    },
    // Build your own: hold stretches placed before the first strength move that total 60 s+ per muscle.
    // A side-switch move's time is split between sides. Returns the move ids (empty = no tip).
    longHolds: function (items) {
      var out = [];
      for (var i = 0; i < items.length; i++) {
        var it = items[i], x = X[it.id] || {}, g = (x.muscle_groups || [])[0];
        if (g !== "mobility" && g !== "cardio") break;
        if (x.stretch !== "hold" || it.mode !== "time") continue;
        var perMuscle = (it.sets || 1) * (it.time_s || 0) / (x.sides === "switch" ? 2 : 1);
        if (perMuscle >= this.long_hold_s) out.push(it.id);
      }
      return out;
    }
  };
})(window.SF_DATA);
