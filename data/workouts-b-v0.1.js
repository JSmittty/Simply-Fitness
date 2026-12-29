/* Workout Programmer, Starter B v0.1 (26 Dec 2026). Load right after data/workouts-gym-v0.1.js (before easier-week-v1.js).
  * A second full-body guided workout, bodyweight and gym tracks, 30 / 45 / 60 min (Researcher 25 Dec: both starters full-body).
  * Same structure and timing rules as Starter A: 30 s get-ready, warm-up, strength blocks that follow the 6 steps,
  * cool-down; totals exactly 30:00 / 45:00 / 60:00 at every step. Same patterns as A, different moves:
  *   A: squat, split squat, bridge, push-up, W raise, plank      B: hinge, side lunge, bridge march, slow push-up, T raise, dead bug
  * New fields: variant "A" | "B" (Starter A workouts have none; treat as "A"), series "starter".
 */
(function (D) {
  var X = D.exercises;

  /* ---------- Bodyweight Starter B ---------- */
  function steps(ids) { return ids.map(function (id) { return { exercise_id: id, work_s: 40, rest_s: 20 }; }); }
  function circuit(title, rounds, ids) { return { type: "main", title: title, kind: /^Strength/.test(title) ? "strength" : "cardio", format: "circuit", rounds: rounds, rest_between_rounds_s: 60, steps: steps(ids) }; }
  function breather() { return { type: "main", title: "Breather", format: "timed_list", steps: [{ exercise_id: "walk_breathing", work_s: 60, rest_s: 0, note: "Sip some water" }] }; }
  var bwWarm = { type: "warmup", format: "timed_list", steps: [
    { exercise_id: "march", work_s: 60, rest_s: 0 },
    { exercise_id: "arm_circles", work_s: 45, rest_s: 0 },
    { exercise_id: "hip_hinge_reach", work_s: 45, rest_s: 0 },
    { exercise_id: "slow_squat", work_s: 60, rest_s: 0 },
    { exercise_id: "side_lunge_chair", work_s: 60, rest_s: 0, note: "Small and easy" },
    { exercise_id: "march", work_s: 30, rest_s: 0 }
  ]};
  var bwCool = { type: "cooldown", format: "timed_list", steps: [
    { exercise_id: "walk_breathing", work_s: 60, rest_s: 0 },
    { exercise_id: "hip_flexor_stretch", work_s: 60, rest_s: 0, note: "30 s each side" },
    { exercise_id: "hamstring_stretch", work_s: 60, rest_s: 0 },
    { exercise_id: "cross_body_stretch", work_s: 45, rest_s: 0, note: "Switch arms at the halfway beep" },
    { exercise_id: "calf_stretch", work_s: 45, rest_s: 0, note: "Switch legs at the halfway beep" }
  ]};
  var A = ["hinge_1leg_chair", "slow_incline_pushup", "side_lunge", "bridge_march", "floor_t", "dead_bug"];
  var C = ["step_touch", "step_curl", "punches", "knee_drive", "step_jack"];
  var bwMain = {
    30: [circuit("Strength A", 3, A)],
    45: [circuit("Strength A", 3, A), breather(), circuit("Strength B", 2, ["wall_shoulder_tap", "clamshell", "wall_sit", "side_plank_knees"]), circuit("Easy cardio", 1, C)],
    60: [circuit("Strength A", 3, A), breather(), circuit("Strength B", 3, ["wall_shoulder_tap", "clamshell", "wall_sit", "floor_y", "side_plank_knees"]), breather(), circuit("Easy cardio", 2, C)]
  };
  /* Notes on moves that switch sides inside one 40-45 s slot. */
  var SIDE = { clamshell: "Switch sides at the halfway beep", side_plank_knees: "Switch sides at the halfway beep", hinge_1leg_chair: "Switch sides at the halfway beep" };

  [30, 45, 60].forEach(function (min) {
    var blocks = [bwWarm].concat(JSON.parse(JSON.stringify(bwMain[min])), [bwCool]);
    blocks.forEach(function (b) { b.steps.forEach(function (s) { if (b.kind === "strength" && SIDE[s.exercise_id]) s.note = SIDE[s.exercise_id]; }); });
    D.workouts.push({
      id: "full_body_starter_b_" + min, title: "Full Body Starter B" + (min === 30 ? "" : " (" + min + ")"), duration_min: min,
      series: "starter", variant: "B", level: "beginner", status: "programmer",
      equipment: ["bodyweight", "sturdy chair or counter", "wall"],
      intensity_target: "Effort about 5–6 out of 10: you can talk but not sing. Finish each move with a few good reps left.",
      blocks: JSON.parse(JSON.stringify(blocks))
    });
  });
  /* ---------- Gym Starter B (stations, same rules as Gym Starter A) ---------- */
  var EFFORT = "Effort about 5-6 out of 10. Pick a weight you can lift 10-12 times with 2-3 reps still in you.";
  function st(id, fb, note) { var s = { exercise_id: id, work_s: 40, rest_s: 20 }; if (fb) s.fallback = fb; if (note) s.note = note; return s; }
  function move(to) { return { type: "main", title: "Next: " + X[to].name, format: "timed_list", steps: [{ exercise_id: "change_station", work_s: 40, rest_s: 0 }] }; }
  function warmupSet(id, fb) { return { type: "main", title: "Warm-up set", warmup_set: true, format: "circuit", rounds: 1, rest_between_rounds_s: 0,
    steps: [{ exercise_id: id, fallback: fb, work_s: 30, rest_s: 50, note: "About half your working weight, 8 easy reps. Doesn't count as a set." }] }; }
  function station(id, fb, note) { return { type: "main", title: X[id].name, kind: "strength", format: "circuit", rounds: 2, rest_between_rounds_s: 75, steps: [st(id, fb, note)] }; }
  function water(s) { return { type: "main", title: "Water break", format: "timed_list", steps: [{ exercise_id: "walk_breathing", work_s: s, rest_s: 0, note: "Sip some water" }] }; }
  function cardio(id, fb, s) { return { type: "main", title: "Easy cardio", kind: "cardio", format: "circuit", rounds: 1, rest_between_rounds_s: 0,
    steps: [{ exercise_id: id, fallback: fb, work_s: s, rest_s: 0, note: "Easy pace you can talk at" }] }; }

  var gWarm = { type: "warmup", format: "timed_list", steps: [
    { exercise_id: "treadmill_walk", fallback: "march", work_s: 180, rest_s: 0, note: "Easy pace. The bike is fine too" },
    { exercise_id: "arm_circles", work_s: 40, rest_s: 0 },
    { exercise_id: "hip_hinge_reach", work_s: 40, rest_s: 0 },
    { exercise_id: "slow_squat", work_s: 60, rest_s: 0 }
  ]};
  var gCool = { type: "cooldown", format: "timed_list", steps: [
    { exercise_id: "walk_breathing", work_s: 60, rest_s: 0 },
    { exercise_id: "hip_flexor_stretch", work_s: 60, rest_s: 0, note: "30 s each side. Hold a machine or rack" },
    { exercise_id: "hamstring_stretch", work_s: 60, rest_s: 0 },
    { exercise_id: "cross_body_stretch", work_s: 45, rest_s: 0, note: "Switch arms at the halfway beep" },
    { exercise_id: "calf_stretch", work_s: 45, rest_s: 0, note: "Switch legs at the halfway beep" }
  ]};
  var SW = "Switch sides at the halfway beep";
  /* 30 min: leg, push, pull (vertical this time) and core. First three get a warm-up set. */
  var core30 = [
    move("db_goblet_squat"), warmupSet("db_goblet_squat", "squat"), station("db_goblet_squat", "squat"),
    move("db_bench_press"), warmupSet("db_bench_press", "incline_pushup"), station("db_bench_press", "incline_pushup"),
    move("lat_pulldown"), warmupSet("lat_pulldown", "towel_pulldown"), station("lat_pulldown", "towel_pulldown"),
    move("db_suitcase_carry"), station("db_suitcase_carry", "side_plank_wall", "Walk slowly, or stand and hold. Switch hands at the halfway beep")
  ];
  /* 45 min adds a hinge and a row, a water break and 5 min easy cardio. */
  var add45 = [
    water(90),
    move("db_rdl"), station("db_rdl", "good_morning"),
    move("db_one_arm_row"), station("db_one_arm_row", "standing_w", SW)
  ];
  /* 60 min adds shoulders, glutes, upper back and anti-rotation core. */
  var add60 = [
    move("db_seated_press"), station("db_seated_press", "wall_slide"),
    move("db_glute_bridge"), station("db_glute_bridge", "glute_bridge"),
    move("cable_face_pull"), station("cable_face_pull", "standing_t"),
    move("cable_pallof"), station("cable_pallof", "counter_bird_dog", SW)
  ];
  function tail() { return [move("bike"), cardio("bike", "march", 300)]; }
  var gMain = {
    30: core30,
    45: core30.concat(add45, tail()),
    60: core30.concat(water(50), add45.slice(1), add60, tail())
  };
  [30, 45, 60].forEach(function (min) {
    D.workouts.push({
      id: "gym_starter_b_" + min, title: "Gym Starter B" + (min === 30 ? "" : " (" + min + ")"), duration_min: min,
      series: "starter", variant: "B", track: "gym", level: "beginner", status: "programmer",
      equipment: ["dumbbells", "bench", "lat_pulldown", "treadmill", "exercise_bike"]
        .concat(min === 60 ? ["cable"] : []),
      intensity_target: EFFORT,
      load_note: "Machines and dumbbells stay the same move at every step. You choose the weight: when 2-3 spare reps feel easy two workouts in a row, go up one pin or the next dumbbell.",
      blocks: [gWarm].concat(JSON.parse(JSON.stringify(gMain[min])), [gCool])
    });
  });
  D.workouts_b_version = "0.1";
})(window.SF_DATA);
