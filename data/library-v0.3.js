/* Workout Programmer v0.3: load after data/workouts.js */
(function (D) {
  var X = D.exercises, add = function (id, name, easier, harder, cues) { X[id] = { name: name, cues: cues, easier: easier, harder: harder }; };
  var SW = "Switch sides at halfway beep";
  add("floor_w", "Floor W raise", "standing_w", "floor_pulldown", ["Face down, arms in a W", "Squeeze shoulder blades, lift arms", "Look at the floor"]);
  add("standing_w", "Standing W raise", null, "floor_w", ["Soft knees, lean forward, flat back", "Arms in a W", "Squeeze shoulder blades"]);
  add("floor_pulldown", "Floor pull-down", "floor_w", null, ["Face down, arms overhead", "Lift arms, pull elbows to ribs", "Look at the floor"]);
  add("hinge_1leg_chair", "Single-leg hinge (hold a chair)", "good_morning", "hinge_1leg", ["Hold a chair, soft knee", "Hips back, flat back", SW]);
  add("good_morning", "Standing hip hinge", null, "hinge_1leg_chair", ["Hands on hips, soft knees", "Push hips back, flat back", "Squeeze glutes to stand"]);
  add("hinge_1leg", "Single-leg hinge", "hinge_1leg_chair", null, ["Back leg lifts as you lean", "Hips stay level", SW]);
  add("calf_raise", "Calf raise (hold a chair)", "calf_raise_seated", "calf_raise_1leg", ["Rise onto your toes", "Pause at the top", "Lower slowly"]);
  add("calf_raise_seated", "Seated calf raise", null, "calf_raise", ["Sit tall, feet flat", "Lift both heels", "Lower slowly"]);
  add("calf_raise_1leg", "Single-leg calf raise (hold a chair)", "calf_raise", null, ["One foot, hold a chair", "Rise up, lower slowly", SW]);
  add("side_plank_knees", "Side plank (knees down)", "side_plank_wall", "side_plank", ["Elbow under shoulder", "Lift hips, straight line", SW]);
  add("side_plank_wall", "Wall side plank", null, "side_plank_knees", ["Forearm on the wall, lean in", "Body in one straight line", SW]);
  add("side_plank", "Side plank", "side_plank_knees", null, ["Elbow under shoulder, legs long", "Hips up", SW]);
  add("side_lunge", "Side lunge", "side_lunge_chair", null, ["Wide step, sit into that hip", "Other leg straight", "Push back, alternate sides"]);
  add("side_lunge_chair", "Side lunge (hold a chair)", null, "side_lunge", ["Hold a chair in front of you", "Small bend is fine", "Alternate sides"]);
  add("step_touch", "Step touch", null, null, ["Step side to side", "Swing your arms", "Smaller steps to ease off"]);
  add("step_jack", "Step jack (no jumping)", null, null, ["Tap one foot out, arms up", "Alternate sides", "Arms lower to ease off"]);
  add("knee_drive", "Standing knee lift", null, null, ["Lift knee to hip height", "Stand tall, alternate", "Lift lower to ease off"]);
  add("punches", "Front punches", null, null, ["Soft knees, brace your stomach", "Punch forward, alternate", "Slow down to ease off"]);
  X.hamstring_stretch.cues = ["Heel forward, toes up", "Hinge at hips, no pain", SW];
  function steps(ids) { return ids.map(function (id) { return { exercise_id: id, work_s: 40, rest_s: 20 }; }); }
  function circuit(title, rounds, ids) { return { type: "main", title: title, kind: /^Strength/.test(title) ? "strength" : "cardio", format: "circuit", rounds: rounds, rest_between_rounds_s: 60, steps: steps(ids) }; }
  function breather() { return { type: "main", title: "Breather", format: "timed_list", steps: [{ exercise_id: "walk_breathing", work_s: 60, rest_s: 0, note: "Sip some water" }] }; }
  var A = ["squat", "incline_pushup", "split_squat", "glute_bridge", "floor_w", "kneeling_plank"];
  var C = ["march", "step_touch", "punches", "step_jack", "knee_drive"];
  var main = {
    30: [circuit("Strength A", 3, A)],
    45: [circuit("Strength A", 3, A), breather(), circuit("Strength B", 2, ["hinge_1leg_chair", "calf_raise", "bird_dog", "side_plank_knees"]), circuit("Easy cardio", 1, C)],
    60: [circuit("Strength A", 3, A), breather(), circuit("Strength B", 3, ["hinge_1leg_chair", "side_lunge", "calf_raise", "bird_dog", "side_plank_knees"]), breather(), circuit("Easy cardio", 2, C)]
  };
  D.workouts.forEach(function (w) {
    var b = w.blocks;
    w.blocks = [b[0]].concat(main[w.duration_min], [b[b.length - 1]]);
    w.status = "programmer";
    w.equipment = ["bodyweight", "sturdy chair or counter"];
    w.intensity_target = "Effort about 5–6 out of 10: you can talk but not sing. Finish each move with a few good reps left.";
  });
  D.version = "0.3";
  Object.assign(D.progression, {
    start_step: 3, step_timing_applies_to: "strength",
    steps: [
      { step: 1, level: "easier", work_s: 40, rest_s: 20 }, { step: 2, level: "easier", work_s: 45, rest_s: 15 },
      { step: 3, level: "standard", work_s: 40, rest_s: 20 }, { step: 4, level: "standard", work_s: 45, rest_s: 15 },
      { step: 5, level: "harder", work_s: 40, rest_s: 20 }, { step: 6, level: "harder", work_s: 45, rest_s: 15 }
    ],
    easy_sessions_within_days: 7, min_days_between_step_ups: 7,
    layoff_days: 14, layoff_steps_down: 1, limiting_soreness_steps_down: 1,
    moderate_only_max_step: 4, unfinished_sessions_count: false
  });
})(window.SF_DATA);
