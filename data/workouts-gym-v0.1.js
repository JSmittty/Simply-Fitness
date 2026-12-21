/* Workout Programmer, gym guided workouts v0.1 (20 Dec 2026). Load after data/library-gym-v0.1.js.
  * Gym versions of Full Body Starter A, track "gym". Same timing as the bodyweight ones: 30 s get-ready,
  * warm-up, strength blocks that follow the 6 steps, cool-down; totals exactly 30:00 / 45:00 / 60:00 at every step.
  * Built as stations: stay at one machine for both sets, so nobody races between machines in a 15-20 s rest.
  *   set rest = step rest (15-20 s) + rest_between_rounds_s 75 = 90-95 s (beginners 60-90+ s: Iversen 2021, Singer 2024).
  *   40-45 s of work at a steady pace = about 10-12 reps (gym target 10-12, ACSM 2009 / NASM).
  * New step fields:  fallback = bodyweight move used when this equipment is unticked (always standing).
  * New block fields: warmup_set = lighter set before the first leg, push and pull machine (Researcher, 20 Dec).
 */
(function (D) {
  var EFFORT = "Effort about 5-6 out of 10. Pick a weight you can lift 10-12 times with 2-3 reps still in you.";
  function st(id, fb, note) { var s = { exercise_id: id, work_s: 40, rest_s: 20 }; if (fb) s.fallback = fb; if (note) s.note = note; return s; }
  /* 40 s: walk to the next machine, set the seat and weight. Shows as a breather. */
  function move(to) { return { type: "main", title: "Next: " + D.exercises[to].name, format: "timed_list", steps: [{ exercise_id: "change_station", work_s: 40, rest_s: 0 }] }; }
  /* 30 s easy set + 50 s rest. Fixed timing (not a strength block), so the 6 steps don't change it. */
  function warmupSet(id, fb) { return { type: "main", title: "Warm-up set", warmup_set: true, format: "circuit", rounds: 1, rest_between_rounds_s: 0,
    steps: [{ exercise_id: id, fallback: fb, work_s: 30, rest_s: 50, note: "About half your working weight, 8 easy reps. Doesn't count as a set." }] }; }
  /* 2 sets at one machine. kind "strength", so work/rest follow the step (40/20 or 45/15). */
  function station(id, fb, note) { return { type: "main", title: D.exercises[id].name, kind: "strength", format: "circuit", rounds: 2, rest_between_rounds_s: 75, steps: [st(id, fb, note)] }; }
  function water(s) { return { type: "main", title: "Water break", format: "timed_list", steps: [{ exercise_id: "walk_breathing", work_s: s, rest_s: 0, note: "Sip some water" }] }; }
  function cardio(id, fb, s) { return { type: "main", title: "Easy cardio", kind: "cardio", format: "circuit", rounds: 1, rest_between_rounds_s: 0,
    steps: [{ exercise_id: id, fallback: fb, work_s: s, rest_s: 0, note: "Easy pace you can talk at" }] }; }

  D.exercises.change_station = { name: "Move to the next station", cues: ["Walk over, sip water", "Set the seat and weight", "Busy? Tap Easier for a home move"],
    easier: null, harder: null, muscle_groups: [], position: "standing", level: "easier", equipment: [], defaults: null, suggested_rest_s: null, transition: true };

  var warm = { type: "warmup", format: "timed_list", steps: [
    { exercise_id: "bike", fallback: "march", work_s: 180, rest_s: 0, note: "Easy pace. Treadmill walk is fine too" },
    { exercise_id: "arm_circles", work_s: 40, rest_s: 0 },
    { exercise_id: "hip_hinge_reach", work_s: 40, rest_s: 0 },
    { exercise_id: "slow_squat", work_s: 60, rest_s: 0 }
  ]};
  var cool = { type: "cooldown", format: "timed_list", steps: [
    { exercise_id: "walk_breathing", work_s: 60, rest_s: 0 },
    { exercise_id: "quad_stretch", work_s: 60, rest_s: 0, note: "30 s each side" },
    { exercise_id: "hamstring_stretch", work_s: 60, rest_s: 0 },
    { exercise_id: "chest_stretch", work_s: 45, rest_s: 0, note: "Use a wall or machine upright" },
    { exercise_id: "childs_pose", work_s: 45, rest_s: 0, note: "Or a standing side stretch if there's no mat" }
  ]};

  /* 30 min: one leg, push, pull and core station. Each of the first three gets a warm-up set. */
  var core30 = [
    move("leg_press"), warmupSet("leg_press", "squat"), station("leg_press", "squat"),
    move("chest_press"), warmupSet("chest_press", "incline_pushup"), station("chest_press", "incline_pushup"),
    move("seated_row"), warmupSet("seated_row", "standing_w"), station("seated_row", "standing_w"),
    move("db_farmer_carry"), station("db_farmer_carry", "side_plank_wall", "Walk slowly, or stand and hold")
  ];
  /* 45 min adds hamstrings and a second pull, a water break and 5 min easy cardio. */
  var add45 = [
    water(90),
    move("leg_curl"), station("leg_curl", "good_morning"),
    move("lat_pulldown"), station("lat_pulldown", "towel_pulldown")
  ];
  /* 60 min adds shoulders, outer hips, upper back and a second core move. */
  var add60 = [
    move("shoulder_press_machine"), station("shoulder_press_machine", "wall_slide"),
    move("hip_abduction"), station("hip_abduction", "standing_side_leg"),
    move("rear_delt_machine"), station("rear_delt_machine", "standing_t"),
    move("ab_crunch_machine"), station("ab_crunch_machine", "seated_knee_lift")
  ];
  function tail() { return [move("treadmill_walk"), cardio("treadmill_walk", "march", 300)]; }
  var main = {
    30: core30,
    45: core30.concat(add45, tail()),
    60: core30.concat(water(50), add45.slice(1), add60, tail())
  };

  [30, 45, 60].forEach(function (min) {
    D.workouts.push({
      id: "gym_starter_a_" + min, title: "Gym Starter A" + (min === 30 ? "" : " (" + min + ")"), duration_min: min,
      track: "gym", level: "beginner", status: "programmer",
      equipment: ["dumbbells", "leg_press", "chest_press", "seated_row", "exercise_bike", "treadmill"]
        .concat(min >= 45 ? ["leg_curl", "lat_pulldown"] : [], min === 60 ? ["shoulder_press", "hip_abduction", "pec_deck", "ab_crunch"] : []),
      intensity_target: EFFORT,
      load_note: "Machines and dumbbells stay the same move at every step. You choose the weight: when 2-3 spare reps feel easy two workouts in a row, go up one pin or the next dumbbell.",
      blocks: [warm].concat(JSON.parse(JSON.stringify(main[min])), [cool])
    });
  });
  D.gym_workouts_version = "0.1";
})(window.SF_DATA);
