/* Workout Programmer, library v0.5 (27 Dec 2026): side lunge Harder version, goblet side lunge, scapular pull-up.
Load right after data/library-gym-v0.2.js (before workouts-gym-v0.1.js and goals-v1.js). */
(function (D) {
  var X = D.exercises;

  /* 1. Bodyweight Harder version */
  X.pause_side_lunge = {
    name: "Side lunge with 2 s pause",
    cues: ["Wide step, sit into that hip", "Pause 2 s at the bottom", "Push back, alternate sides"],
    easier: "side_lunge", harder: null,
    muscle_groups: ["legs", "glutes"], position: "standing", level: "harder", equipment: [],
    sides: "alternate", defaults: { sets: 2, mode: "reps", reps: 6 }, suggested_rest_s: 90,
    helpers: ["glutes"],
    alternatives: []
  };
  X.side_lunge.harder = "pause_side_lunge";

  /* 2. Gym version (dumbbell held at the chest, like the goblet squat) */
  X.db_side_lunge = {
    name: "Goblet side lunge (dumbbell)",
    cues: ["Hold one dumbbell at your chest", "Wide step, sit into that hip", "Push back, alternate sides"],
    easier: "side_lunge", harder: null,
    muscle_groups: ["legs", "glutes"], position: "standing", level: "standard", equipment: ["dumbbells"],
    sides: "alternate", defaults: { sets: 2, mode: "reps", reps: 8, rep_range: [8, 10] }, suggested_rest_s: 90,
    gym: true, load: "dumbbell", on_back: false,
    start_cue: "Start light: one dumbbell you can hold for 8-10 clean reps each side with 2-3 more left in you",
    helpers: ["glutes"],
    alternatives: []
  };

  /* 3. Fix: dead_hang points to scap_pullup, which was never added (NASM via Researcher 26 Dec).
     Ladder: dead hang -> scapular pull-up -> slow lowering -> pull-up. */
  X.scap_pullup = {
    name: "Scapular pull-up",
    cues: ["Hang from the bar, arms straight", "Pull shoulders down and back, lift a little", "Lower slowly, arms stay straight"],
    easier: "dead_hang", harder: "negative_pullup",
    muscle_groups: ["pull", "shoulders"], position: "standing", level: "standard", equipment: ["pull_up_bar"],
    sides: null, defaults: { sets: 2, mode: "reps", reps: 8, rep_range: [6, 10] }, suggested_rest_s: 60,
    gym: true, load: null, on_back: false, isolation: true,
    helpers: [],
    alternatives: []
  };
  X.dead_hang.harder = "scap_pullup";

  /* 4. Swaps: each move can replace any other in the line (keeps the old ones) */
  [
    "dead_hang scap_pullup towel_pulldown floor_y floor_pulldown",
    "side_lunge side_lunge_chair pause_side_lunge split_squat supported_split_squat reverse_lunge",
    "db_side_lunge side_lunge side_lunge_chair pause_side_lunge db_goblet_squat db_split_squat"
  ].forEach(function (line) {
    var ids = line.split(" ").filter(function (id) { return X[id]; });
    ids.forEach(function (a) {
      X[a].alternatives = X[a].alternatives || [];
      ids.forEach(function (b) { if (a !== b && X[a].alternatives.indexOf(b) < 0) X[a].alternatives.push(b); });
    });
  });
})(window.SF_DATA);
