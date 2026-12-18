/* Workout Programmer, gym library v0.1: machines and dumbbells. Load after data/library-v0.4.js */
(function (D) {
  var X = D.exercises, SW = "Do all reps on one side, then switch", KB = "Keep breathing",
      START = "Start light: 10-12 clean reps with 2-3 more left in you";
  /* Equipment tags for the "untick what you don't have" list. Later batches add the commented ones. */
  D.gym = {
    equipment: {
      dumbbells: "Dumbbells", bench: "Adjustable bench",
      leg_press: "Leg press", leg_extension: "Leg extension machine", leg_curl: "Leg curl machine",
      hip_abduction: "Hip abduction machine", chest_press: "Chest press machine", pec_deck: "Chest fly / rear delt machine",
      lat_pulldown: "Lat pulldown", seated_row: "Seated row", shoulder_press: "Shoulder press machine",
      ab_crunch: "Ab crunch machine", knee_raise_station: "Knee raise station (captain's chair)",
      treadmill: "Treadmill", exercise_bike: "Exercise bike", elliptical: "Elliptical", rower: "Rowing machine"
      /* next: barbell, squat_rack, cable, kettlebell, pull_up_bar, assisted_pull_up */
    },
    start_cue: "Choose a weight you can lift 10-12 times with good form and still feel you could do 2-3 more. If form slips, go lighter.",
    weight_step: { machine: "one pin", dumbbell: "the next dumbbell up (usually 2.5-5 lb)" },
    more_reps_prompt: "Could you have done 2+ more reps?"
  };
  /* id | name | groups (primary first) | position | level | dose | rest_s | equipment | easier | harder | load | flags
     position "bench" = lying or sitting on a bench (not the floor). load: m = machine, d = dumbbell, "" = none.
     flags: b = lying on your back (for the planned pregnancy filter). */
  var rows = [
    /* Legs */
    "leg_press|Leg press machine|legs glutes|seated|standard|r12|90|leg_press|chair_sit_to_stand|db_goblet_squat|m|",
    "leg_extension|Leg extension machine|legs|seated|standard|r12|90|leg_extension|wall_sit||m|",
    "leg_curl|Leg curl machine|legs|seated|standard|r12|90|leg_curl|good_morning|db_rdl|m|",
    "db_goblet_squat|Goblet squat (dumbbell)|legs glutes|standing|standard|r12|90|dumbbells|squat|db_split_squat|d|",
    "db_split_squat|Dumbbell split squat|legs glutes|standing|standard|r10/sw|90|dumbbells|split_squat|db_reverse_lunge|d|",
    "db_reverse_lunge|Dumbbell reverse lunge|legs glutes|standing|harder|r8/alt|90|dumbbells|db_split_squat||d|",
    "db_step_up|Dumbbell step-up|legs glutes|standing|standard|r10/sw|90|dumbbells bench|supported_split_squat|db_reverse_lunge|d|",
    "db_calf_raise|Dumbbell calf raise|legs|standing|standard|r12|60|dumbbells|calf_raise|calf_raise_1leg|d|",
    /* Glutes and hips */
    "db_rdl|Dumbbell Romanian deadlift|glutes legs|standing|standard|r10|90|dumbbells|good_morning|db_single_leg_rdl|d|",
    "db_single_leg_rdl|One-leg dumbbell deadlift (hold on)|glutes legs|standing|harder|r8/sw|90|dumbbells|db_rdl||d|",
    "db_glute_bridge|Dumbbell glute bridge|glutes legs|floor|standard|r12|90|dumbbells|glute_bridge|db_hip_thrust|d|b",
    "db_hip_thrust|Dumbbell hip thrust (back on bench)|glutes legs|floor|standard|r12|90|dumbbells bench|db_glute_bridge||d|",
    "db_sumo_squat|Dumbbell wide-stance squat|glutes legs|standing|standard|r12|90|dumbbells|squat|db_goblet_squat|d|",
    "hip_abduction|Hip abduction machine|glutes|seated|easier|r12|90|hip_abduction|standing_side_leg|clamshell|m|",
    /* Chest (push) */
    "chest_press|Chest press machine|push shoulders|seated|easier|r12|90|chest_press|incline_pushup|db_bench_press|m|",
    "pec_deck|Chest fly machine|push|seated|standard|r12|90|pec_deck|wall_pushup|chest_press|m|",
    "db_floor_press|Dumbbell floor press|push shoulders|floor|standard|r12|90|dumbbells|incline_pushup|db_bench_press|d|b",
    "db_bench_press|Dumbbell bench press|push shoulders|bench|standard|r12|90|dumbbells bench|db_floor_press|db_incline_press|d|b",
    "db_incline_press|Incline dumbbell press|push shoulders|bench|standard|r12|90|dumbbells bench|db_bench_press||d|",
    /* Back (pull) */
    "lat_pulldown|Lat pulldown machine|pull shoulders|seated|standard|r12|90|lat_pulldown|towel_pulldown||m|",
    "seated_row|Seated row machine|pull shoulders|seated|easier|r12|90|seated_row|standing_w|db_one_arm_row|m|",
    "db_chest_row|Chest-supported dumbbell row|pull shoulders|bench|standard|r12|90|dumbbells bench|standing_w|db_one_arm_row|d|",
    "db_one_arm_row|One-arm dumbbell row (hand on bench)|pull shoulders|standing|standard|r10/sw|90|dumbbells bench|db_chest_row|db_bent_row|d|",
    "db_bent_row|Bent-over dumbbell row|pull shoulders|standing|harder|r10|90|dumbbells|db_one_arm_row||d|",
    "db_pullover|Dumbbell pullover|pull push|bench|standard|r12|90|dumbbells bench|towel_pulldown||d|b",
    /* Shoulders */
    "shoulder_press_machine|Shoulder press machine|shoulders push|seated|standard|r12|60|shoulder_press|wall_slide|db_seated_press|m|",
    "db_seated_press|Seated dumbbell shoulder press|shoulders push|seated|standard|r12|60|dumbbells bench|wall_slide||d|",
    "db_side_raise|Dumbbell side raise|shoulders|standing|standard|r12|60|dumbbells|side_arm_raise||d|",
    "db_front_raise|Dumbbell front raise|shoulders|standing|standard|r10|60|dumbbells|side_arm_raise||d|",
    "rear_delt_machine|Rear delt machine|shoulders pull|seated|easier|r12|60|pec_deck|standing_t|db_rear_fly|m|",
    "db_rear_fly|Dumbbell rear fly (chest on bench)|shoulders pull|bench|standard|r12|60|dumbbells bench|standing_t||d|",
    /* Core */
    "db_farmer_carry|Farmer carry (two dumbbells)|core legs|standing|easier|t30|60|dumbbells|march|db_suitcase_carry|d|",
    "db_suitcase_carry|Suitcase carry (one dumbbell)|core|standing|standard|t30/sw|60|dumbbells|db_farmer_carry||d|",
    "db_woodchop|Dumbbell wood chop|core shoulders|standing|standard|r8/sw|60|dumbbells|standing_cross_crunch||d|",
    "ab_crunch_machine|Ab crunch machine|core|seated|standard|r12|60|ab_crunch|seated_knee_lift||m|",
    "knee_raise_chair|Knee raise (captain's chair)|core|standing|harder|r8|60|knee_raise_station|seated_knee_lift||n|",
    "db_dead_bug|Dumbbell dead bug|core shoulders|floor|harder|r8/alt|60|dumbbells|dead_bug||d|b",
    /* Cardio (no jumping) */
    "treadmill_walk|Treadmill walk|cardio legs|standing|easier|t300|30|treadmill|march||n|",
    "bike|Exercise bike|cardio legs|seated|easier|t300|30|exercise_bike|seated_march||n|",
    "elliptical|Elliptical|cardio legs|standing|standard|t300|30|elliptical|step_touch||n|",
    "rower|Rowing machine|cardio pull legs|seated|standard|t300|30|rower|knee_drive||n|"
  ];
  var cues = {
    leg_press: ["Back flat on the pad, feet hip-width", "Lower until knees reach about 90°", "Push through heels, don't lock knees"],
    leg_extension: ["Pad on lower shins, knees at the seat edge", "Straighten legs, pause", "Lower slowly"],
    leg_curl: ["Pad above your heels, knees at the pivot", "Curl heels down and back", "Return slowly"],
    db_goblet_squat: ["Hold one dumbbell at your chest", "Sit down between your knees", "Chest up, push through heels"],
    db_split_squat: ["Dumbbells at your sides, one foot back", "Lower the back knee toward the floor", SW],
    db_reverse_lunge: ["Dumbbells at your sides", "Step back, lower the back knee", "Push through front heel, alternate"],
    db_step_up: ["Low bench or step, knee height or lower", "Whole foot on, push through that heel", SW],
    db_calf_raise: ["Dumbbells at your sides, hold on if you need", "Rise onto your toes, pause", "Lower slowly"],
    db_rdl: ["Dumbbells in front of thighs, soft knees", "Hips back, slide weights down your legs", "Flat back, stand up tall"],
    db_single_leg_rdl: ["One hand on a rack or bench, dumbbell in the other", "Hips back, free leg goes behind", SW],
    db_glute_bridge: ["On your back, dumbbell across your hips", "Squeeze glutes, lift hips", "Ribs down, lower slowly"],
    db_hip_thrust: ["Upper back on a bench, dumbbell on hips", "Drive hips up until flat like a table", "Chin tucked, lower slowly"],
    db_sumo_squat: ["Wide stance, toes out, hold one dumbbell", "Sit straight down, knees over toes", "Squeeze glutes at the top"],
    hip_abduction: ["Sit tall, pads on outer knees", "Push knees out, pause", "Return slowly"],
    chest_press: ["Handles at mid-chest height", "Push out, don't lock elbows", "Return slowly"],
    pec_deck: ["Handles at chest height, slight elbow bend", "Bring hands together in front", "Open slowly, stop at a gentle stretch"],
    db_floor_press: ["On your back, knees bent, a dumbbell in each hand", "Lower until upper arms touch the floor", "Push up, breathe out"],
    db_bench_press: ["On your back on the bench, feet on the floor", "Lower to the sides of your chest", "Push up, breathe out"],
    db_incline_press: ["Bench at a low incline", "Lower to upper chest", "Push up, breathe out"],
    lat_pulldown: ["Thighs under the pad, hands wider than shoulders", "Pull the bar to your upper chest", "Return slowly, arms long"],
    seated_row: ["Chest on the pad or sit tall", "Pull elbows back, squeeze shoulder blades", "Return slowly"],
    db_chest_row: ["Chest on an incline bench", "Pull elbows back toward hips", "Lower slowly"],
    db_one_arm_row: ["One hand and knee on the bench, flat back", "Pull the dumbbell toward your hip", SW],
    db_bent_row: ["Soft knees, hinge forward, flat back", "Pull both dumbbells toward your hips", "Lower slowly"],
    db_pullover: ["On your back, hold one dumbbell over your chest", "Lower it behind your head, slight elbow bend", "Only as far as is comfortable"],
    shoulder_press_machine: ["Handles at shoulder height", "Press up, don't lock elbows", "Lower slowly"],
    db_seated_press: ["Bench upright, dumbbells at shoulders", "Press up, ribs down", "Lower slowly"],
    db_side_raise: ["Light dumbbells at your sides", "Lift to shoulder height, slight elbow bend", "Lower slowly"],
    db_front_raise: ["Light dumbbells in front of thighs", "Lift to shoulder height", "Lower slowly"],
    rear_delt_machine: ["Face the pad, handles at shoulder height", "Open arms wide, squeeze shoulder blades", "Return slowly"],
    db_rear_fly: ["Chest on an incline bench", "Open arms wide, thumbs forward", "Lower slowly"],
    db_farmer_carry: ["A dumbbell in each hand, stand tall", "Walk slowly, or stand and hold", KB],
    db_suitcase_carry: ["One dumbbell, stand tall, don't lean", "Walk slowly, or stand and hold", "Switch hands at halfway beep"],
    db_woodchop: ["Hold one dumbbell with both hands", "Move high to low across your body, slowly", "Turn your feet with you"],
    ab_crunch_machine: ["Sit tall, pads on chest or hands on handles", "Curl down, breathe out", "Return slowly"],
    knee_raise_chair: ["Forearms on the pads, back on the pad", "Lift knees, small lift is fine", "Lower slowly, don't swing"],
    db_dead_bug: ["On your back, dumbbell held over your chest", "Lower the opposite leg slowly", "Low back stays down, alternate"],
    treadmill_walk: ["Start slow, hold the rails at first", "Speed you can talk at", "Slow down before you step off"],
    bike: ["Seat at hip height, knee slightly bent at the bottom", "Easy pace you can talk at", KB],
    elliptical: ["Hold the handles, stand tall", "Easy pace you can talk at", KB],
    rower: ["Strap feet in", "Push with legs, then pull to your ribs", "Easy pace you can talk at"]
  };
  var BW = {}; Object.keys(X).forEach(function (k) { BW[k] = 1; }); // bodyweight moves already loaded
  rows.forEach(function (row) {
    var f = row.split("|"), id = f[0], d = f[5].split("/"), n = Number(d[0].slice(1)), g = f[2].split(" ");
    var x = X[id] = { name: f[1], cues: cues[id], easier: f[8] || null, harder: f[9] || null };
    x.muscle_groups = g; x.position = f[3]; x.level = f[4]; x.equipment = f[7].split(" ");
    x.sides = d[1] === "sw" ? "switch" : d[1] === "alt" ? "alternate" : null;
    x.defaults = { sets: g[0] === "cardio" ? 1 : 2, mode: d[0][0] === "r" ? "reps" : "time" };
    x.defaults[d[0][0] === "r" ? "reps" : "time_s"] = n;
    if (d[0][0] === "r") x.defaults.rep_range = [Math.max(n - 2, 8), n];
    x.suggested_rest_s = Number(f[6]) || null;
    x.gym = true;
    x.load = f[10] === "m" ? "machine" : f[10] === "d" ? "dumbbell" : null; // null = no weight to log
    if (x.load) x.start_cue = START;
    x.on_back = f[11].indexOf("b") >= 0;
    x.alternatives = [];
  });

  /* Swaps. Every move in a line can replace any other in that line.
     Each line mixes gym and bodyweight moves, so every gym move has at least one bodyweight swap. */
  [
    "leg_press db_goblet_squat db_sumo_squat squat chair_sit_to_stand slow_squat",
    "leg_extension wall_sit squat chair_sit_to_stand",
    "leg_curl db_rdl good_morning hinge_1leg_chair glute_bridge",
    "db_split_squat db_reverse_lunge db_step_up split_squat supported_split_squat reverse_lunge",
    "db_calf_raise calf_raise calf_raise_seated calf_raise_1leg",
    "db_rdl db_single_leg_rdl good_morning hinge_1leg_chair hinge_1leg",
    "db_glute_bridge db_hip_thrust glute_bridge bridge_march standing_kickback single_leg_bridge",
    "hip_abduction standing_side_leg clamshell side_lying_leg",
    "chest_press db_bench_press db_floor_press db_incline_press pec_deck incline_pushup wall_pushup knee_pushup",
    "lat_pulldown db_pullover towel_pulldown floor_y floor_pulldown",
    "seated_row db_chest_row db_one_arm_row db_bent_row standing_w standing_t floor_w",
    "lat_pulldown seated_row",
    "shoulder_press_machine db_seated_press wall_slide counter_pike_pushup pike_pushup",
    "db_side_raise db_front_raise side_arm_raise wall_slide",
    "rear_delt_machine db_rear_fly standing_t floor_t",
    "db_farmer_carry db_suitcase_carry side_plank_wall standing_cross_crunch",
    "db_woodchop ab_crunch_machine knee_raise_chair standing_cross_crunch seated_knee_lift",
    "db_dead_bug dead_bug heel_tap kneeling_plank",
    "treadmill_walk bike elliptical rower march seated_march step_touch"
  ].forEach(function (line) {
    var ids = line.split(" ");
    ids.forEach(function (a) {
      ids.forEach(function (b) {
        if (a === b) return;
        // bodyweight moves keep their own list untouched; gym swaps go in gym_alternatives (show only to gym users with that equipment)
        var key = X[a].gym || !X[b].gym ? "alternatives" : "gym_alternatives";
        if (X[a].gym && !X[b].gym && !BW[b]) return;
        if (key === "alternatives" && !X[a].gym) return; // bodyweight-to-bodyweight swaps are already set in v0.4
        X[a][key] = X[a][key] || [];
        if (X[a][key].indexOf(b) < 0) X[a][key].push(b);
      });
    });
  });
  /* Chat & Safety Specialist, 17 Dec: counter pike push-up lowers the head toward a hard edge */
  X.counter_pike_pushup.level = "harder";
  D.gym_version = "0.1";
})(window.SF_DATA);
