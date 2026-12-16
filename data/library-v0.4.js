/* Workout Programmer v0.4: Build your own library. Load after data/library-v0.3.js */
(function (D) {
  var X = D.exercises, SW = "Switch sides at halfway beep", KB = "Keep breathing", WALL = "Chair against a wall";
  function add(id, name, easier, harder, cues) { X[id] = { name: name, cues: cues, easier: easier, harder: harder }; }
  /* 1. New moves */
  add("wall_sit", "Wall sit", "chair_sit_to_stand", null, ["Back flat on the wall", "Slide down as far as is comfortable", KB]);
  add("standing_kickback", "Standing kickback (hold a chair)", null, "glute_bridge", [WALL + ", stand tall", "Squeeze glute, leg straight back", SW]);
  add("standing_side_leg", "Standing side leg lift (hold a chair)", null, "side_lying_leg", [WALL + ", stand tall", "Lift leg out, don't lean", SW]);
  add("clamshell", "Clamshell", "standing_side_leg", "side_lying_leg", ["On your side, knees bent", "Feet together, lift top knee", SW]);
  add("side_lying_leg", "Side-lying leg lift", "clamshell", null, ["On your side, top leg straight", "Lift slowly, toes forward", SW]);
  add("bridge_march", "Bridge march", "glute_bridge", "single_leg_bridge", ["Hold the bridge, hips up", "Lift one foot a little, alternate", "Hips stay level"]);
  add("full_pushup", "Full push-up", "knee_pushup", null, ["Hands under shoulders", "One straight line, head to heels", "Breathe out as you push"]);
  add("slow_incline_pushup", "Slow incline push-up (3 s down)", "incline_pushup", "knee_pushup", ["Hands on a counter", "Count 3 on the way down", "Breathe out as you push"]);
  add("close_wall_pushup", "Close-hands wall push-up", null, "close_incline_pushup", ["Hands close, chest height", "Elbows brush your ribs", "Body in one straight line"]);
  add("close_incline_pushup", "Close-hands incline push-up", "close_wall_pushup", null, ["Hands close on a counter", "Elbows brush your ribs", "Body in one straight line"]);
  add("floor_t", "Floor T raise", "standing_t", "floor_y", ["Face down, arms out to the sides", "Thumbs up, squeeze shoulder blades", "Look at the floor"]);
  add("standing_t", "Standing T raise", null, "floor_t", ["Soft knees, lean forward, flat back", "Open arms wide, thumbs up", "Squeeze shoulder blades"]);
  add("floor_y", "Floor Y raise", "floor_t", "floor_pulldown", ["Face down, arms up in a Y", "Thumbs up, lift arms a little", "Look at the floor"]);
  add("towel_pulldown", "Towel pull-down", null, "floor_w", ["Hold a towel tight overhead", "Pull it apart the whole time", "Elbows down to your ribs"]);
  add("wall_slide", "Wall slide", null, null, ["Back on the wall, arms bent", "Slide arms up, then down", "Only as high as is comfortable"]);
  add("side_arm_raise", "Slow side arm raise", null, "wall_shoulder_tap", ["Stand tall, shoulders down", "Arms up to shoulder height", "Count 3 on the way down"]);
  add("wall_shoulder_tap", "Wall shoulder tap", "side_arm_raise", "knee_shoulder_tap", ["Hands on the wall, lean in", "Tap opposite shoulder, alternate", "Hips stay still"]);
  add("knee_shoulder_tap", "Kneeling shoulder tap", "wall_shoulder_tap", "plank_shoulder_tap", ["Hands and knees, hips forward a little", "Tap opposite shoulder, alternate", KB]);
  add("plank_shoulder_tap", "Plank shoulder tap", "knee_shoulder_tap", null, ["Hands under shoulders, feet wide", "Tap opposite shoulder, alternate", KB]);
  add("counter_pike_pushup", "Counter pike push-up", "wall_shoulder_tap", "pike_pushup", ["Hands on a counter, hips back", "Bend elbows, head toward the counter", "Push back, breathe out"]);
  add("pike_pushup", "Pike push-up", "counter_pike_pushup", null, ["Hands and feet down, hips high", "Lower head toward the floor", "Push back, breathe out"]);
  add("counter_bird_dog", "Standing bird dog (hands on a counter)", null, "bird_dog", ["Hands on a counter, lean in", "Reach opposite arm and leg, alternate", "Keep hips still"]);
  add("heel_tap", "Lying heel tap", "seated_knee_lift", "dead_bug", ["On your back, knees over hips", "Tap one heel down, alternate", "Lower back stays down"]);
  add("dead_bug", "Dead bug", "heel_tap", null, ["On your back, arms and knees up", "Lower opposite arm and leg, alternate", "Lower back stays down"]);
  add("seated_knee_lift", "Seated knee lift", null, "standing_cross_crunch", [WALL + ", sit tall", "Lift one knee slowly, alternate", KB]);
  add("standing_cross_crunch", "Standing cross crunch", "seated_knee_lift", "heel_tap", ["Hands by your ears", "Elbow toward opposite knee, alternate", "Breathe out as you crunch"]);
  add("seated_march", "Seated march", null, "march", [WALL + ", sit tall", "March your feet, swing your arms", "Slow down to ease off"]);
  add("heel_dig", "Heel dig", "seated_march", "step_touch", ["Tap one heel in front, alternate", "Bend and straighten your arms", "Slow down to ease off"]);
  add("step_curl", "Step and curl", "heel_dig", null, ["Step wide, curl other heel back", "Alternate sides", "Smaller steps to ease off"]);
  add("counter_back_stretch", "Counter back stretch", null, "childs_pose", ["Hands on a counter, walk back", "Hips back, chest toward the floor", "Slow breaths"]);
  add("cat_cow", "Cat-cow", "seated_cat_cow", null, ["Hands and knees", "Round your back, then gently arch", "Move with your breath"]);
  add("seated_cat_cow", "Seated cat-cow", null, "cat_cow", ["Sit tall, hands on knees", "Round your back, then gently arch", "Move with your breath"]);
  add("seated_twist", "Seated twist", null, null, ["Sit tall, feet flat", "Turn gently, hold the chair", SW]);
  add("seated_hamstring", "Seated hamstring stretch", null, "hamstring_stretch", ["Sit near the edge, one leg straight", "Lean forward, flat back", SW]);
  add("calf_stretch", "Wall calf stretch", null, null, ["Hands on the wall, one foot back", "Back heel down, knee straight", SW]);
  add("hip_flexor_stretch", "Standing hip stretch (hold a chair)", null, null, [WALL + ", one foot back", "Tuck hips, bend front knee", SW]);
  add("seated_figure4", "Seated figure-4 stretch", null, null, ["Ankle on opposite knee", "Sit tall, lean forward gently", SW]);
  add("cross_body_stretch", "Cross-body shoulder stretch", null, null, ["One arm across your chest", "Hold above the elbow, shoulder down", SW]);

  /* 2. Edits to existing moves: no-floor options, "chair against a wall", "keep breathing" */
  X.glute_bridge.easier = "standing_kickback";
  X.single_leg_bridge.easier = "bridge_march";
  X.bird_dog.easier = X.bird_dog_arms.easier = "counter_bird_dog";
  X.childs_pose.easier = "counter_back_stretch";
  X.knee_pushup.harder = "full_pushup";
  function cues(id, c) { X[id].cues = c; }
  cues("chair_sit_to_stand", [WALL, "Stand up, hands free if you can", "Sit down slowly"]);
  cues("supported_split_squat", [WALL + ", hold on", "Small range is fine", SW]);
  cues("side_lunge_chair", [WALL + ", hold on", "Small bend is fine", "Alternate sides"]);
  cues("hinge_1leg_chair", [WALL + ", hold on", "Soft knee, hips back, flat back", SW]);
  cues("calf_raise", [WALL + ", hold on", "Rise onto your toes, pause", "Lower slowly"]);
  cues("calf_raise_seated", [WALL + ", sit tall", "Lift both heels", "Lower slowly"]);
  cues("calf_raise_1leg", [WALL + ", hold on", "Rise up on one foot, lower slowly", SW]);
  cues("incline_pushup", ["Hands on a counter, or a chair against a wall", "Body in one straight line", "Chest to the edge"]);
  cues("incline_plank", ["Hands on a counter, or a chair against a wall", "Body straight", KB]);
  cues("kneeling_plank", ["Forearms and knees down", "Straight line knees to head", KB]);
  cues("full_plank", ["Forearms and toes, squeeze glutes", "Don't let hips sag", KB]);
  cues("side_plank_wall", ["Forearm on the wall, body straight", KB, SW]);
  cues("side_plank_knees", ["Elbow under shoulder, lift hips", KB, SW]);
  cues("side_plank", ["Elbow under shoulder, legs long, hips up", KB, SW]);

  /* 3. Tags. id | groups (primary first) | position | level | dose | rest_s | equipment
     dose: r12 = 12 reps, t40 = 40 s. "/alt" = alternate sides, "/sw" = one side, then the other. */
  var EQ = { c: "sturdy chair", k: "counter or sturdy chair", n: "counter", w: "wall", t: "towel", d: "door frame" };
  [
    "squat|legs glutes|standing|standard|r12|90|",
    "chair_sit_to_stand|legs glutes|standing|easier|r10|90|c",
    "slow_squat|legs glutes|standing|standard|r10|90|",
    "pause_squat|legs glutes|standing|harder|r10|90|",
    "wall_sit|legs|standing|standard|t20|90|w",
    "split_squat|legs glutes|standing|standard|r8/sw|90|",
    "supported_split_squat|legs glutes|standing|easier|r8/sw|90|c",
    "reverse_lunge|legs glutes|standing|harder|r8/alt|90|",
    "side_lunge|legs glutes|standing|standard|r8/alt|90|",
    "side_lunge_chair|legs glutes|standing|easier|r8/alt|90|c",
    "calf_raise|legs|standing|standard|r12|60|c",
    "calf_raise_seated|legs|seated|easier|r12|60|c",
    "calf_raise_1leg|legs|standing|harder|r8/sw|60|c",
    "glute_bridge|glutes legs|floor|standard|r12|90|",
    "bridge_march|glutes core|floor|standard|r8/alt|90|",
    "single_leg_bridge|glutes legs|floor|harder|r8/sw|90|",
    "standing_kickback|glutes|standing|easier|r10/sw|90|c",
    "good_morning|glutes legs|standing|easier|r12|90|",
    "hinge_1leg_chair|glutes legs|standing|standard|r8/sw|90|c",
    "hinge_1leg|glutes legs|standing|harder|r8/sw|90|",
    "standing_side_leg|glutes|standing|easier|r10/sw|90|c",
    "clamshell|glutes|floor|standard|r12/sw|90|",
    "side_lying_leg|glutes|floor|standard|r10/sw|90|",
    "wall_pushup|push shoulders|standing|easier|r12|90|w",
    "incline_pushup|push shoulders core|standing|standard|r10|90|k",
    "slow_incline_pushup|push shoulders core|standing|standard|r8|90|n",
    "close_wall_pushup|push|standing|easier|r12|90|w",
    "close_incline_pushup|push core|standing|standard|r8|90|n",
    "knee_pushup|push shoulders core|floor|harder|r8|90|",
    "full_pushup|push shoulders core|floor|harder|r6|90|",
    "standing_w|pull shoulders|standing|easier|r12|90|",
    "standing_t|pull shoulders|standing|easier|r12|90|",
    "towel_pulldown|pull shoulders|standing|easier|r12|90|t",
    "floor_w|pull shoulders|floor|standard|r12|90|",
    "floor_t|pull shoulders|floor|standard|r10|90|",
    "floor_y|pull shoulders|floor|standard|r10|90|",
    "floor_pulldown|pull shoulders|floor|harder|r10|90|",
    "wall_slide|shoulders pull|standing|easier|r10|60|w",
    "side_arm_raise|shoulders|standing|easier|r12|60|",
    "wall_shoulder_tap|shoulders core|standing|standard|r10/alt|60|w",
    "counter_pike_pushup|shoulders push|standing|standard|r8|60|n",
    "knee_shoulder_tap|shoulders core|floor|standard|r8/alt|60|",
    "plank_shoulder_tap|shoulders core|floor|harder|r8/alt|60|",
    "pike_pushup|shoulders push|floor|harder|r6|60|",
    "incline_plank|core shoulders|standing|easier|t20|60|k",
    "kneeling_plank|core shoulders|floor|standard|t20|60|",
    "full_plank|core shoulders|floor|harder|t20|60|",
    "side_plank_wall|core|standing|easier|t40/sw|60|w",
    "side_plank_knees|core|floor|standard|t30/sw|60|",
    "side_plank|core|floor|harder|t30/sw|60|",
    "counter_bird_dog|core glutes|standing|easier|r8/alt|60|n",
    "bird_dog_arms|core|floor|easier|r8/alt|60|",
    "bird_dog|core glutes|floor|standard|r8/alt|60|",
    "seated_knee_lift|core|seated|easier|r10/alt|60|c",
    "standing_cross_crunch|core|standing|standard|r10/alt|60|",
    "heel_tap|core|floor|standard|r8/alt|60|",
    "dead_bug|core|floor|standard|r8/alt|60|",
    "seated_march|cardio|seated|easier|t40|30|c",
    "march|cardio|standing|standard|t40|30|",
    "heel_dig|cardio|standing|easier|t40|30|",
    "step_touch|cardio|standing|standard|t40|30|",
    "step_curl|cardio|standing|standard|t40|30|",
    "punches|cardio shoulders|standing|standard|t40|30|",
    "step_jack|cardio|standing|standard|t40|30|",
    "knee_drive|cardio core|standing|standard|t40|30|",
    "walk_breathing|cardio mobility|standing|easier|t60|0|",
    "arm_circles|mobility shoulders|standing|easier|t40|0|",
    "cross_body_stretch|mobility shoulders|standing|easier|t60/sw|0|",
    "chest_stretch|mobility push|standing|easier|t60/sw|0|d",
    "hip_hinge_reach|mobility glutes|standing|easier|t40|0|",
    "step_back_lunge_reach|mobility legs|standing|standard|t60/alt|0|",
    "quad_stretch|mobility legs|standing|easier|t60/sw|0|w",
    "hip_flexor_stretch|mobility glutes|standing|easier|t60/sw|0|c",
    "seated_figure4|mobility glutes|seated|easier|t60/sw|0|c",
    "hamstring_stretch|mobility legs|standing|easier|t60/sw|0|",
    "seated_hamstring|mobility legs|seated|easier|t60/sw|0|c",
    "calf_stretch|mobility legs|standing|easier|t60/sw|0|w",
    "counter_back_stretch|mobility pull|standing|easier|t40|0|n",
    "childs_pose|mobility pull|floor|standard|t40|0|",
    "cat_cow|mobility core|floor|standard|t40|0|",
    "seated_cat_cow|mobility core|seated|easier|t40|0|c",
    "seated_twist|mobility core|seated|easier|t60/sw|0|c"
  ].forEach(function (row) {
    var f = row.split("|"), x = X[f[0]], d = f[4].split("/"), n = Number(d[0].slice(1)), g = f[1].split(" ");
    x.muscle_groups = g; x.position = f[2]; x.level = f[3]; x.equipment = f[6] ? [EQ[f[6]]] : [];
    x.sides = d[1] === "sw" ? "switch" : d[1] === "alt" ? "alternate" : null;
    x.defaults = { sets: g[0] === "mobility" || f[0] === "walk_breathing" ? 1 : 2, mode: d[0][0] === "r" ? "reps" : "time" };
    x.defaults[d[0][0] === "r" ? "reps" : "time_s"] = n;
    x.suggested_rest_s = Number(f[5]) || null;
    x.alternatives = [];
  });

  /* 4. Swaps: every move in a line can replace any other move in that line */
  [
    "squat chair_sit_to_stand slow_squat wall_sit pause_squat",
    "split_squat supported_split_squat side_lunge side_lunge_chair reverse_lunge",
    "squat split_squat", "chair_sit_to_stand supported_split_squat",
    "calf_raise calf_raise_seated calf_raise_1leg",
    "glute_bridge standing_kickback good_morning bridge_march hinge_1leg_chair single_leg_bridge hinge_1leg",
    "standing_side_leg clamshell side_lying_leg", "standing_side_leg standing_kickback",
    "incline_pushup wall_pushup close_wall_pushup slow_incline_pushup close_incline_pushup knee_pushup full_pushup",
    "floor_w standing_w standing_t towel_pulldown floor_t floor_y floor_pulldown",
    "wall_slide side_arm_raise wall_shoulder_tap counter_pike_pushup knee_shoulder_tap plank_shoulder_tap pike_pushup",
    "kneeling_plank incline_plank standing_cross_crunch seated_knee_lift heel_tap dead_bug full_plank",
    "bird_dog counter_bird_dog bird_dog_arms", "bird_dog dead_bug", "counter_bird_dog incline_plank",
    "side_plank_knees side_plank_wall side_plank", "side_plank_wall standing_cross_crunch",
    "march seated_march heel_dig step_touch step_curl punches step_jack knee_drive walk_breathing",
    "arm_circles cross_body_stretch chest_stretch",
    "hamstring_stretch seated_hamstring calf_stretch hip_hinge_reach",
    "quad_stretch hip_flexor_stretch seated_figure4 step_back_lunge_reach",
    "childs_pose counter_back_stretch cat_cow seated_cat_cow seated_twist"
  ].forEach(function (line) {
    var ids = line.split(" ");
    ids.forEach(function (a) { ids.forEach(function (b) { if (a !== b && X[a].alternatives.indexOf(b) < 0) X[a].alternatives.push(b); }); });
  });

  /* 5. Builder settings (Researcher, 2026-12-16). Nudges are tips, never blocks. */
  D.builder = {
    groups: [["legs", "Legs"], ["glutes", "Glutes and hips"], ["push", "Chest (push)"], ["pull", "Back (pull)"], ["shoulders", "Shoulders"], ["core", "Core"], ["cardio", "Cardio (no jumping)"], ["mobility", "Mobility and stretch"]],
    seconds_per_rep: 3, warmup_cooldown_s: 570,
    nudge_over: { exercises: 10, sets_per_exercise: 3, sets_per_group: 10, total_sets: 24, total_min: 60, total_min_strong: 90 },
    switch_cue: SW, switch_cue_reps: "Do all reps on one side, then switch"
  };
  D.version = "0.4";
})(window.SF_DATA);
