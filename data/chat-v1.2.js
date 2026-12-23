/* Chat & Safety Specialist v1.2 (2026-12-22). Load right after data/chat-v1.1.js.
  * Adds: 16 answers on weights, goals, warm-up sets, easier weeks and coming back; the pregnancy question
  * and on-back list for the filter; safer wording for app texts (C.texts). No matcher change. */
(function (C) {
  var ACSM09 = "https://sfu.ca/~ryand/kin343/ACSMresistance.pdf", ACSM26 = "https://acsm.org/resistance-training-guidelines-update-2026/",
    STEELE = "https://peerj.com/articles/4105", REFALO = "https://pmc.ncbi.nlm.nih.gov/articles/PMC9935748",
    HAUGEN = "https://pmc.ncbi.nlm.nih.gov/articles/PMC10426227/", KERR = "https://pubmed.ncbi.nlm.nih.gov/20139328/",
    WARM = "https://us.humankinetics.com/blogs/excerpt/essential-warm-up-techniques-for-resistance-training",
    BELL = "https://doras.dcu.ie/31501/1/a_practical_approach_to_deloading__recommendations.203%282%29.pdf",
    OGA = "https://pubmed.ncbi.nlm.nih.gov/21771261/", PREG = "https://www.ucsfhealth.org/education/exercise-during-pregnancy",
    PREG2 = "https://acsm.org/wp-content/uploads/EIM_Pregnancy_Flyer_English.pdf";
  function F(id) { return C.faq.filter(function (x) { return x.id === id; })[0]; }
  function S(id) { return C.safety.filter(function (x) { return x.id === id; })[0]; }
  C.version = "1.2";

  /* 1. Answers that changed */
  F("missed").answer = "No need to start over. One missed week doesn't undo your progress. Pick up with a 30-minute workout and go a little easier. After 2 weeks or more, start about 10% lighter. If you were ill or your health changed, retake the health check first.";
  F("missed").source = OGA;
  F("missed").workout = 30;
  F("equipment").keywords = F("equipment").keywords.filter(function (k) { return k !== "weights" && k !== "dumbbell"; }); // weight questions now go to the new answers
  F("equipment").keywords.push("what equipment", "need equipment", "need dumbbells", "buy weights", "need weights");
  S("pregnant").answer = "Please check with your doctor or midwife before using these workouts during pregnancy or after birth. They weren't designed for it. Once you're cleared, turn on \"I'm pregnant\" in Settings: the app then hides moves lying on your back or face down. Stop and call your doctor for bleeding, leaking fluid, painful contractions, dizziness or bad breathlessness.";

  /* 2. New answers. workout: 30 or "builder" = what the app can offer to open next. */
  [
    ["start_weight", "How heavy should I start?", "how heavy|heavy should|what weight|which weight|weight to start|starting weight|start weight|weight to use|weight use|how much weight|how much should i lift|how much to lift|right weight|choose weight|pick weight|pick a weight|what pin|which pin|what setting|machine setting|weight start|lightest weight|first time machine|weight should i start|weight should i use", "Choose a weight you can lift 10 to 12 times with good form and still feel you could do 2 or 3 more. If you're not sure, start on the lightest setting. Too light is the safe mistake: most beginners guess low, and you'll move up fast.", ACSM09, "builder"],
    ["add_weight", "When should I add weight?", "add weight|more weight|increase weight|go heavier|heavier weight|lift heavier|next weight|go up weight|weight up|move up weight|when increase|next pin|up a pin|bigger dumbbell|heavier dumbbell|when should i add weight|should i increase weight", "When it feels easy two workouts in a row, with 2 or more spare reps on every set, go up the smallest step: one pin on a machine, or the next dumbbell. The app suggests this after you answer \"Could you have done 2+ more reps?\". If your form slips at the new weight, go back down.", ACSM09, null],
    ["too_heavy", "How do I know a weight is too heavy?", "too heavy|weight heavy|heavy for me|struggling lift|cant lift|cant finish set|form breaking|form slips|swinging|jerk|using momentum|arch my back|back arching|too light|weight too easy|too easy weight", "It's too heavy if you can't do your reps with slow, controlled form, if you swing or jerk it, arch your back, or hold your breath to get it up. Go one step lighter. It's too light if you could do 20 or more. Pain isn't a sign of a heavy set: stop that move for today.", ACSM09, null],
    ["reps_left", "What does \"stop with 2 to 3 reps left\" mean?", "reps left|reps in reserve|rir|reps in tank|left in tank|spare reps|more reps left|2 3 reps|2 more reps|could you have done|how close failure|how close to failure", "End the set when you think you could still do 2 or 3 more good reps. New lifters often guess low, so if the last rep was easy, you probably had more left. That's fine: answer \"Could you have done 2+ more?\" honestly and the app adjusts.", STEELE, null],
    ["failure", "Should I go until I can't do another rep?", "failure|to failure|till failure|until failure|until i cant|till i cant|max out|maxing out|one rep max|1 rep max|1rm|test max|push until|go all out|burn out|burnout set", "No. Stopping with 2 or 3 reps left builds muscle about as well, with less risk. Going all the way to failure, or testing a 1-rep max, isn't needed while you're starting out, so the app never asks for it.", REFALO, null],
    ["goal_pick", "Muscle size or Strength: which should I pick?", "muscle size or strength|strength or muscle|which goal|what goal|pick goal|choose goal|hypertrophy|bulk|tone|toning|get toned|muscle size|build muscle|strength goal|no goal|goal should", "Both build muscle and strength. Muscle size uses moderate weights for 8 to 12 reps. Strength uses heavier weights for 6 to 8 reps after 4 lighter learning sessions. If you're new or unsure, start with Muscle size or No goal. If your health check put you on moderate only, skip Strength unless your doctor says heavier lifting is OK.", ACSM26, "builder"],
    ["next_time", "How does \"Next time\" work?", "next time|how app adjust|app adjusts|auto adjust|automatically adjust|why did my reps|why reps go up|why reps change|my target change|pick for me|why lighter|suggest lighter", "After each workout, the app looks at the reps you logged and how hard it felt. Hit the top of your range? Next time it adds a rep, then suggests more weight or a harder version. Missed twice? It suggests going lighter. It only suggests weight changes; you choose. A workout rated \"Too hard\" never counts as a step up.", ACSM09, null],
    ["warmup_sets", "Do I need warm-up sets?", "warm up set|warmup set|warm up sets|warmup sets|grey rows|gray rows|lighter sets first|practice set|skip warm up set", "Before your first big lift, do one easy set of 8 at about half your weight. On Strength days, add 3 reps at about three-quarters. They should feel easy, and they don't count toward your sets. Keep the general warm-up too.", WARM, null],
    ["deload", "Do I need a deload week?", "deload|easier week|easy week|recovery week|rest week|week off|take a week|overtrain|burnt out|burned out|always tired|stopped progressing|not progressing|no progress|plateau|stuck same weight|stalled", "Not on a fixed schedule while you're new. If several workouts in a row feel too hard, you stay very sore, or you stop making progress, take an easier week: same moves, one fewer set, and stop with about 4 reps left. Then carry on where you left off. Pain, dizziness or chest symptoms are different: stop and tap Something feels wrong.", BELL, null],
    ["machines_free", "Machines or free weights?", "machines or free|free weights or|machine or dumbbell|dumbbell or machine|machines vs|machines better|are machines|free weights better|machines safer|dumbbells or barbell|barbell or dumbbell", "Both build strength and muscle about equally. Start with machines: they guide the movement and you can't drop them. Add dumbbells once the moves feel familiar. Barbells come later.", HAUGEN, "builder"],
    ["barbell", "Can I use a barbell? Do I need a spotter?", "barbell|bench press|squat rack|power rack|spotter|spot me|safety bar|safety pins|deadlift|olympic lift|clean and jerk|snatch", "Barbell lifts aren't needed to start, so the app begins with machines and dumbbells. Most lifting injuries that reach the ER involve free weights, and two-thirds are dropped weights. If you do use a barbell later, squat and bench only in a rack with the safety bars set just below your lowest point. Never bench a barbell alone without them.", KERR, "builder"],
    ["drop_weight", "How do I put weights down safely?", "drop weight|dropping weight|dropped dumbbell|put down|putting down|set down|pick up dumbbell|picking up|lift off floor|rerack|re rack|carry dumbbells", "Bend your knees and keep your back flat to pick dumbbells up or set them down, close to your body. Put them down slowly; don't drop them. On machines, lower the stack gently at the end of a set. Clear the floor around you before a carry.", KERR, null],
    ["gym_first", "I'm new to the gym. Where do I start?", "new to the gym where start|new to gym|first time gym|first gym|gym nervous|nervous gym|scared gym|gym anxiety|intimidat|dont know gym|never been gym|gym beginner|beginner gym|at the gym what", "Start with the guided 30-minute gym workout: it uses machines, one at a time, with a warm-up and cool-down. Use the lightest setting on your first visit. Most gyms will show you how to set up a machine if you ask at the front desk.", ACSM09, 30],
    ["machine_setup", "How do I set up a machine?", "set up machine|setup machine|adjust machine|adjust seat|seat height|machine seat|pin|machine adjust|how use machine|use the machine|machine instructions", "Most machines have a picture on the side. Set the seat so the joint you're moving lines up with the machine's pivot, usually marked with a coloured dot. Start with the lightest weight, and move slowly both ways. If it pinches or hurts, stop and ask staff to check the setup.", "", null],
    ["breathe_lift", "Should I hold my breath when I lift?", "hold breath lift|holding breath lift|breath when lift|breathe when lift|breathing when lifting|valsalva|grunt|breathe out push|breathe lifting", "Don't hold your breath. Breathe out as you push or pull, and in as you lower. Holding it makes blood pressure spike, which matters even more if yours runs high.", ACSM09, null],
    ["comeback_lighter", "Why is my workout lighter after a break?", "lighter after break|after break lighter|why lighter today|welcome back|coming back|come back after|back after break|back from break|back after sick|after being sick|back from holiday|back from vacation", "After 2 weeks or more off, the app starts you about 10% lighter, with a 30-minute session first. Beginners regain fast, so you'll be back to your old numbers within a few workouts. If you were ill or your health changed, retake the health check first.", OGA, 30]
  ].forEach(function (r) {
    var e = { id: r[0], q: r[1], keywords: r[2].split("|"), answer: r[3], source: r[4] }; if (r[5]) e.workout = r[5];
    C.faq.push(e);
  });

  /* 3. Pregnancy question (App Developer). Ask it right after the health check when "unsure" is Yes, and keep it in Settings
     as a switch so people can turn it on or off any time. Default off. When on:
          - Build your own and its swaps hide every move in C.pregnancy.hide (plus any gym move with on_back: true).
          - Guided workouts use the move's swap from C.pregnancy.swap (fall back to the move's "easier" if it isn't on the hide list,
       else march). Keep the workout time exact.
          - Harder moves stay off (these users are already "moderate" after confirming clearance).
          - Show C.pregnancy.note once under the start screen. Nothing about weeks or due dates is stored. */
  C.pregnancy = {
    question: "Are you pregnant right now?",
    help: "We'll hide moves done lying on your back or face down. You can change this in Settings at any time.",
    setting: "I'm pregnant (hide moves lying on your back or face down)",
    note: "Pregnancy mode is on: moves lying on your back or face down are hidden. Stop and call your doctor for bleeding, leaking fluid, painful contractions, dizziness or bad breathlessness.",
    hide: ["glute_bridge", "bridge_march", "single_leg_bridge", "heel_tap", "dead_bug", "floor_w", "floor_t", "floor_y", "floor_pulldown",
      "db_glute_bridge", "db_floor_press", "db_bench_press", "db_pullover", "db_dead_bug"],
    swap: { glute_bridge: "standing_kickback", bridge_march: "standing_kickback", single_leg_bridge: "standing_kickback", heel_tap: "seated_knee_lift",
      dead_bug: "seated_knee_lift", floor_w: "standing_w", floor_t: "standing_t", floor_y: "standing_t", floor_pulldown: "towel_pulldown",
      db_glute_bridge: "standing_kickback", db_floor_press: "incline_pushup", db_bench_press: "chest_press", db_pullover: "towel_pulldown", db_dead_bug: "seated_knee_lift" },
    sources: [PREG, PREG2]
  };
  /* 4. Safer wording for app texts (App Developer: use these in place of the current strings). */
  C.texts = {
    learning_done: "You've learned this move. If your last session felt solid, try one weight step up and aim for 6 clean reps. If your form slips, go back down.",
    strength_moderate: "Your health check keeps you at moderate effort, so Strength is off. Muscle size uses lighter weights and works well. Ask your doctor before heavier lifting.",
    gym_guided_first: "First time on a machine? Use the lightest setting. Do slow reps and stop early if your form slips; you don't have to keep going until the beep.",
    farmer_carry_cue: "Bend your knees to set them down",
    comeback_card_rule: "Never show the comeback card or the Easier week card if the health check is blocking, or the last workout ended with Something feels wrong. Show C.after_stop instead.",
    easier_offer: "Your last few workouts have been tough. Want an easier week? Same moves, fewer sets, a little more left in the tank. If anything hurts or feels wrong, tap Something feels wrong instead."
  };
})(window.SF_CHAT);
