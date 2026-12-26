/* data/library-gym-v0.2.js (Workout Programmer, 25 Dec 2026)
   Load right after data/library-gym-v0.1.js (before goals-v1.js). Needs the two one-line goals-v1.js changes in the post.
   New moves carry `helpers` inline (compound only, Researcher 24 Dec), `isolation: true` for single-joint moves,
   and at least one bodyweight move in `alternatives`. Every barbell move is level "harder" and rack-only (Kerr 2010). */
(function (D) {
  var X = D.exercises, G = D.gym, SW = "Do all reps on one side, then switch", KB = "Keep breathing",
      START = "Start light: 10-12 clean reps with 2-3 more left in you",
      PINS = "Set the safety pins just below your lowest point";
  /* 1. New equipment tags (one per item, so the app can filter by what the person has) */
  G.equipment.cable = "Cable machine (adjustable pulley)";
  G.equipment.kettlebell = "Kettlebells";
  G.equipment.pull_up_bar = "Pull-up bar";
  G.equipment.assisted_pull_up = "Assisted pull-up machine";
  G.equipment.barbell = "Barbell and plates";
  G.equipment.squat_rack = "Squat rack or power rack (with safety pins)";
  G.weight_step.kettlebell = "the next kettlebell up (usually 4 kg / 8-9 lb). If that's too big a jump, add reps first";
  G.weight_step.barbell = "the smallest plates, 2.5 lb (1.25 kg) on each side";
  G.barbell_start_cue = "Start with the empty bar (often 45 lb / 20 kg; ask staff if unsure). Add the smallest plates only when 12 clean reps feel easy.";

  /* id | name | groups (primary first) | position | level | dose | rest_s | equipment | easier | harder | load | flags | helpers
     load: m = weight stack (machine or cable, steps by one pin), k = kettlebell, b = barbell, "" = nothing to log.
     flags: b = lying on your back (pregnancy filter), i = isolation (single-joint: Strength stays 3 x 8-12). */
  var rows = [
    /* Legs */
    "kb_goblet_squat|Goblet squat (kettlebell)|legs glutes|standing|standard|r12|90|kettlebell|squat|bb_back_squat|k||glutes",
    "bb_back_squat|Barbell back squat (in a rack)|legs glutes core|standing|harder|r10|120|barbell squat_rack|kb_goblet_squat||b||glutes",
    /* Glutes and hips */
    "kb_deadlift|Kettlebell deadlift|glutes legs|standing|standard|r10|90|kettlebell|good_morning|kb_swing|k||legs",
    "kb_swing|Kettlebell swing|glutes legs core|standing|harder|r10|90|kettlebell|kb_deadlift||k||legs",
    "cable_pull_through|Cable pull-through|glutes legs|standing|standard|r12|90|cable|good_morning|db_rdl|m||legs",
    "cable_glute_kickback|Cable glute kickback|glutes|standing|standard|r12/sw|60|cable|standing_kickback||m|i|",
    "bb_rdl|Barbell Romanian deadlift (from a rack)|glutes legs|standing|harder|r10|120|barbell squat_rack|db_rdl||b||legs",
    "bb_hip_thrust|Barbell hip thrust (back on bench)|glutes legs|floor|harder|r10|120|barbell bench|db_hip_thrust||b||legs",
    /* Chest (push) */
    "cable_chest_press|Standing cable chest press|push shoulders core|standing|standard|r12/sw|90|cable|incline_pushup|db_bench_press|m||shoulders",
    "cable_chest_fly|Cable chest fly|push|standing|standard|r12|60|cable|wall_pushup||m|i|",
    "cable_pushdown|Cable triceps push-down|push|standing|standard|r12|60|cable|close_wall_pushup||m|i|",
    "bb_bench_press|Barbell bench press (safety arms set)|push shoulders|bench|harder|r10|120|barbell bench squat_rack|db_bench_press||b|b|shoulders",
    /* Back (pull) */
    "cable_row|Seated cable row|pull shoulders|seated|standard|r12|90|cable|standing_w|db_one_arm_row|m||shoulders",
    "cable_straight_arm_pulldown|Straight-arm cable pull-down|pull|standing|standard|r12|60|cable|towel_pulldown||m|i|",
    "cable_curl|Cable biceps curl|pull|standing|standard|r12|60|cable|towel_pulldown||m|i|",
    "kb_row|One-arm kettlebell row (hand on bench)|pull shoulders|standing|standard|r10/sw|90|kettlebell bench|db_chest_row|bb_row|k||shoulders",
    "assisted_pullup|Assisted pull-up machine|pull shoulders|standing|standard|r10|90|assisted_pull_up|lat_pulldown|negative_pullup|||shoulders",
    "dead_hang|Dead hang|pull shoulders|standing|standard|t20|60|pull_up_bar|towel_pulldown|scap_pullup||||",
    "negative_pullup|Slow-lowering pull-up|pull shoulders|standing|harder|r4|120|pull_up_bar|assisted_pullup|pullup|||shoulders",
    "pullup|Pull-up|pull shoulders|standing|harder|r6|120|pull_up_bar|negative_pullup||||shoulders",
    "bb_row|Barbell bent-over row|pull shoulders|standing|harder|r10|120|barbell|db_bent_row||b||shoulders",
    /* Shoulders */
    "kb_press|One-arm kettlebell press (standing)|shoulders push core|standing|standard|r8/sw|90|kettlebell|wall_slide|bb_overhead_press|k||push",
    "cable_face_pull|Cable face pull|shoulders pull|standing|standard|r12|60|cable|standing_t||m|i|",
    "cable_side_raise|One-arm cable side raise|shoulders|standing|standard|r12/sw|60|cable|side_arm_raise||m|i|",
    "bb_overhead_press|Barbell overhead press (from a rack)|shoulders push core|standing|harder|r8|120|barbell squat_rack|db_seated_press||b||push",
    /* Core */
    "cable_pallof|Pallof press (cable)|core|standing|easier|r10/sw|60|cable|side_plank_wall||m||",
    "cable_woodchop|Cable wood chop|core shoulders|standing|standard|r10/sw|60|cable|standing_cross_crunch||m||",
    "kb_suitcase_carry|Suitcase carry (kettlebell)|core|standing|standard|t30/sw|60|kettlebell|march||k||"
  ];
  var cues = {
    kb_goblet_squat: ["Hold the kettlebell by the horns at your chest", "Sit down between your knees", "Chest up, push through heels"],
    bb_back_squat: [PINS + ", bar at mid-chest height", "Bar on upper back, not your neck. Sit down and back", "Push through heels. Can't stand up? Sit onto the pins"],
    kb_deadlift: ["Kettlebell between your feet", "Hips back, flat back, grip the handle", "Stand up tall, squeeze glutes"],
    kb_swing: ["Learn the kettlebell deadlift first", "Hike the bell back, snap hips forward to chest height", "Arms just guide it. Stop if your back rounds"],
    cable_pull_through: ["Low pulley, rope between your legs, face away", "Hips back, flat back", "Stand tall by squeezing glutes"],
    cable_glute_kickback: ["Ankle strap on a low pulley, hold the frame", "Push your leg straight back, squeeze glute", SW],
    bb_rdl: [PINS + ", lift the bar from the rack at hip height", "Hips back, slide the bar down your thighs, flat back", "Stand tall, put it back in the rack"],
    bb_hip_thrust: ["Upper back on a bench, padded bar across hips", "Drive hips up until flat like a table", "Chin tucked, lower slowly"],
    cable_chest_press: ["Handle at chest height, one foot forward", "Press straight out, don't lock elbow", SW],
    cable_chest_fly: ["Handles at chest height, one foot forward", "Bring hands together in front, slight elbow bend", "Open slowly to a gentle stretch"],
    cable_pushdown: ["High pulley, elbows tucked at your sides", "Push down until arms are straight", "Return slowly, elbows stay put"],
    bb_bench_press: ["Set the safety arms just above your chest", "Lower the bar to mid-chest, feet flat", "Push up, breathe out. Use a spotter if you can"],
    cable_row: ["Sit tall, feet on the plate, soft knees", "Pull handle to your ribs, squeeze shoulder blades", "Return slowly, don't lean back"],
    cable_straight_arm_pulldown: ["High pulley, step back, soft elbows", "Sweep the bar down to your thighs", "Return slowly, arms stay long"],
    cable_curl: ["Low pulley, elbows at your sides", "Curl the handle up", "Lower slowly, no swinging"],
    kb_row: ["One hand and knee on the bench, flat back", "Pull the kettlebell toward your hip", SW],
    assisted_pullup: ["More weight on the stack = more help", "Knees on the pad, pull your chest to the bar", "Lower slowly. Hit the top reps twice? Use one pin less help"],
    dead_hang: ["Step up, grip the bar shoulder-width", "Hang with feet just off the step, shoulders away from ears", "Step down before your grip gives out"],
    scap_pullup: ["Hang from the bar, arms straight", "Pull shoulder blades down, chest lifts a little", "Relax slowly. Arms stay straight"],
    negative_pullup: ["Step up so your chin is over the bar", "Lower yourself slowly, about 3-5 seconds", "Step back up. Don't jump or drop"],
    bb_row: ["Soft knees, hinge forward, flat back", "Pull the bar to your lower ribs", "Lower slowly. Back aches? Use a chest-supported row"],
    kb_press: ["Kettlebell at your shoulder, ribs down", "Press straight up, don't lean back", SW],
    cable_face_pull: ["Rope at face height", "Pull toward your eyes, elbows high and wide", "Return slowly"],
    cable_side_raise: ["Low pulley, handle in the far hand", "Lift to shoulder height, slight elbow bend", SW],
    bb_overhead_press: [PINS + ", bar at collarbone height", "Press straight up, ribs down, glutes tight", "Lower to your collarbones slowly"],
    cable_pallof: ["Pulley at chest height, stand side-on", "Press the handle straight out, don't let it twist you", SW],
    cable_woodchop: ["Pulley high, stand side-on", "Pull high to low across your body, slowly", "Turn your feet with you"],
    kb_suitcase_carry: ["One kettlebell, stand tall, don't lean", "Walk slowly, or stand and hold", "Switch hands at halfway beep"]
  };
  rows.forEach(function (row) {
    var f = row.split("|"), id = f[0], d = f[5].split("/"), n = Number(d[0].slice(1)), g = f[2].split(" ");
    var x = X[id] = { name: f[1], cues: cues[id], easier: f[8] || null, harder: f[9] || null };
    x.muscle_groups = g; x.position = f[3]; x.level = f[4]; x.equipment = f[7].split(" ");
    x.sides = d[1] === "sw" ? "switch" : d[1] === "alt" ? "alternate" : null;
    x.defaults = { sets: 2, mode: d[0][0] === "r" ? "reps" : "time" };
    x.defaults[d[0][0] === "r" ? "reps" : "time_s"] = n;
    if (d[0][0] === "r") x.defaults.rep_range = [Math.max(n - 2, 8), n];
    x.suggested_rest_s = Number(f[6]) || null;
    x.gym = true;
    x.load = { m: "machine", k: "kettlebell", b: "barbell" }[f[10]] || null; // null = no weight to log
    if (x.load) x.start_cue = x.load === "barbell" ? G.barbell_start_cue : START;
    if (x.load === "kettlebell") x.load_step = "kettlebell"; // needs goals-v1.js change 2
    x.on_back = f[11].indexOf("b") >= 0;
    if (f[11].indexOf("i") >= 0) x.isolation = true;      // needs goals-v1.js change 1
    x.helpers = f[12] ? f[12].split(" ") : [];
    x.alternatives = [];
  });
  /* Pull-ups: few reps is normal at first (my judgment; Researcher asked to confirm) */
  X.negative_pullup.defaults.rep_range = [3, 5]; X.negative_pullup.defaults.reps = 3;
  X.pullup.defaults.rep_range = [3, 8]; X.pullup.defaults.reps = 4;
  ["hypertrophy", "strength"].forEach(function (k) {
    (X.negative_pullup.goal_defaults = X.negative_pullup.goal_defaults || {})[k] = { sets: 2, rep_range: [3, 5], start_reps: 3, rest_s: [90, 180] };
    (X.pullup.goal_defaults = X.pullup.goal_defaults || {})[k] = { sets: 2, rep_range: [3, 8], start_reps: 4, rest_s: [90, 180] };
  });

  X.negative_pullup.goal_rec = "Recommended: 2 × 3–5 slow lowerings (3–5 s each), rest 1½–3 min. Hit 5 twice? Try a full pull-up.";
  X.pullup.goal_rec = "Recommended: 2 × 3–8, rest 1½–3 min. Stop with 1–2 good reps left. Under 3? Use the slow-lowering pull-up.";
  /* 2. Swaps: every move in a line can replace any other in that line (same rules as v0.1).
     Each line has bodyweight moves, so every new gym move has at least one bodyweight swap. */
  [
    "kb_goblet_squat bb_back_squat leg_press db_goblet_squat squat chair_sit_to_stand slow_squat",
    "kb_deadlift kb_swing cable_pull_through bb_rdl db_rdl good_morning hinge_1leg_chair hip_hinge_reach",
    "cable_glute_kickback hip_abduction standing_kickback glute_bridge",
    "bb_hip_thrust db_hip_thrust db_glute_bridge glute_bridge single_leg_bridge",
    "cable_chest_press bb_bench_press chest_press db_bench_press incline_pushup wall_pushup knee_pushup",
    "cable_chest_fly pec_deck wall_pushup incline_pushup",
    "cable_pushdown close_wall_pushup close_incline_pushup",
    "cable_row kb_row bb_row seated_row db_one_arm_row db_chest_row standing_w floor_w",
    "assisted_pullup negative_pullup pullup lat_pulldown cable_straight_arm_pulldown towel_pulldown floor_pulldown",
    "dead_hang scap_pullup towel_pulldown floor_y",
    "cable_curl towel_pulldown standing_w",
    "kb_press bb_overhead_press shoulder_press_machine db_seated_press wall_slide pike_pushup",
    "cable_side_raise db_side_raise side_arm_raise",
    "cable_pallof cable_woodchop db_woodchop side_plank_wall standing_cross_crunch",
    "kb_suitcase_carry db_suitcase_carry db_farmer_carry side_plank_wall march"
  ].forEach(function (line) {
    var ids = line.split(" ");
    ids.forEach(function (a) {
      ids.forEach(function (b) {
        if (a === b || !X[a] || !X[b]) return;
        var key = X[a].gym || !X[b].gym ? "alternatives" : "gym_alternatives";
        if (key === "alternatives" && !X[a].gym) return; // bodyweight lists stay as set in v0.4
        X[a][key] = X[a][key] || [];
        if (X[a][key].indexOf(b) < 0) X[a][key].push(b);
      });
    });
  });
  D.gym_version = "0.2";
})(window.SF_DATA);