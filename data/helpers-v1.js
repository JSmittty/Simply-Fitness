/* Workout Programmer, helpers v1 (24 Dec 2026): helper muscle groups for weekly set counts.
   Load right after data/goals-v1.1.js.
   Rule (Researcher, 24 Dec): a working set counts 1 for muscle_groups[0] and 0.5 for each group in `helpers`.
   Use `helpers`, NOT muscle_groups[1..]: those also list stabilisers (core in push-ups, shoulders in planks)
   and stretch targets, which don't count. Only compound moves get helpers; isolation, core, timed holds,
   cardio and stretches count for their main group only (cardio and stretches not at all). */
(function (D) {
  var X = D.exercises, H = {
    legs_glutes: ["slow_squat", "squat", "chair_sit_to_stand", "pause_squat", "split_squat", "supported_split_squat",
      "reverse_lunge", "side_lunge", "side_lunge_chair", "leg_press", "db_goblet_squat", "db_split_squat",
      "db_reverse_lunge", "db_step_up"],
    glutes_legs: ["glute_bridge", "single_leg_bridge", "bridge_march", "hinge_1leg_chair", "good_morning", "hinge_1leg",
      "db_rdl", "db_single_leg_rdl", "db_glute_bridge", "db_hip_thrust", "db_sumo_squat"],
    push_shoulders: ["incline_pushup", "wall_pushup", "knee_pushup", "full_pushup", "slow_incline_pushup",
      "close_wall_pushup", "close_incline_pushup", "chest_press", "db_floor_press", "db_bench_press", "db_incline_press"],
    shoulders_push: ["counter_pike_pushup", "pike_pushup", "shoulder_press_machine", "db_seated_press"],
    pull_shoulders: ["lat_pulldown", "seated_row", "db_chest_row", "db_one_arm_row", "db_bent_row"],
    shoulders_core: ["wall_shoulder_tap", "knee_shoulder_tap", "plank_shoulder_tap"]
  }, MAP = { legs_glutes: ["glutes"], glutes_legs: ["legs"], push_shoulders: ["shoulders"],
    shoulders_push: ["push"], pull_shoulders: ["shoulders"], shoulders_core: ["core"] };
  Object.keys(H).forEach(function (k) { H[k].forEach(function (id) { if (X[id]) X[id].helpers = MAP[k].slice(); }); });
  Object.keys(X).forEach(function (id) { if (X[id].defaults && !X[id].helpers) X[id].helpers = []; });
  /* Strength "per main lift" (5-9 sets a week): any move with goal type "compound", counted per move id. */
  D.weekly_count_rules = { helper_weight: 0.5, helpers_field: "helpers", skip_primary: ["cardio", "mobility"],
    main_lift_type: "compound", count: "working sets, Mon-Sun; not warm-up or Easier-week sets" };
})(window.SF_DATA);