/* data/chat-v1.4.js (Chat & Safety Specialist, 29 Dec 2026). Load right after chat-v1.3.js.
  * Adds: 13 answers (2 re-posted from v1.3: workout days, once a week; new: skipping workouts, strong without weights,
  * first pull-up, health check again, health changed, weekly check-in card, Starter A/B, first 2 weeks, topped out,
  * one-leg balance moves, "is my custom workout OK?").
  * Updates: too_hard (first 2 weeks), sick (Feeling ill link), build_balanced (pull = push, big moves first).
  * Texts: ill_q, ill_rest, screen_year, screen_updated, a shorter today_check (no duplicate of "Feeling ill").
  * Pregnancy mode: also hides hip thrusts (back on a bench) and the two new one-leg balance moves.
  * Hotfix: the Pull-up has no cues, which breaks the chat and the how-to for any question with "pull-up" in it. */
(function (C) {
  var ACSM26 = "https://acsm.org/resistance-training-guidelines-update-2026/",
    MICHIE = "https://pubmed.ncbi.nlm.nih.gov/19916637/", RHODES = "https://link.springer.com/10.1007/s12160-015-9704-5",
    KOTARSKY = "https://www.pubmed.gov/29466268/", LI24 = "https://pmc.ncbi.nlm.nih.gov/articles/PMC11667758/",
    PARQ = "https://southlake.ca/wp-content/uploads/2025/02/PARQPlus2025-Form-fillable.pdf",
    NASM_PO = "https://www.nasm.org/resource-center/blog/training/progressive-overload";
  function F(id) { return C.faq.filter(function (x) { return x.id === id; })[0]; }
  function more(id, words) { var f = F(id); if (f) words.split("|").forEach(function (k) { if (f.keywords.indexOf(k) < 0) f.keywords.push(k); }); }
  C.version = "1.4";

  /* 1. Hotfix (Programmer to confirm the cue wording): every move needs cues, or the chat and the how-to stop working. */
  var X = window.SF_DATA && window.SF_DATA.exercises;
  if (X) Object.keys(X).forEach(function (id) {
    if (X[id].transition || (X[id].cues && X[id].cues.length)) return;
    X[id].cues = id === "pullup"
      ? ["Step up and grip the bar a little wider than your shoulders", "Pull your chest up until your chin clears the bar", "Lower slowly until your arms are straight. Step down if your form slips"]
      : ["Move slowly and with control", "Stop with 2 or 3 reps left", "Stop if anything hurts"];
  });

  /* 2. Updated answers */
  var TH = F("too_hard");
  if (TH) TH.answer = "Tap Easier to swap the move, or pause whenever you need to. At the end, rate it \"Too hard\" and the app steps you down next time. In your first 2 weeks, the next workout is also set to 30 minutes. Pain, dizziness or chest discomfort is different: stop and tap Something feels wrong.";
  var SK = F("sick");
  if (SK) SK.answer = "Rest with a fever, chest cold, bad cough, upset stomach or body aches. With just a runny nose or a mild sore throat, a gentle walk is usually fine. Tap \"Feeling ill today?\" on the start screen for a reminder. When you're better, start again with a 30-minute workout.";
  var BB = F("build_balanced");
  if (BB) BB.answer = "Pick 4 to 6 moves: one each for legs, glutes, chest (push), back (pull) and core. Do about as many pulling sets as pushing sets. Put the bigger moves (squats, push-ups, rows) first, while you're fresh. Do 2 sets of each and keep the warm-up and cool-down on. That takes about 30 to 45 minutes.";
  more("build_balanced", "balanced workout|good workout|make a good workout|pick moves|choose exercises|choose moves");
  more("missed", "missed a week|missed workouts");
  more("is_safe", "workout good for me|good for me|is this workout good"); // its own question used to fall through
  more("order", "what order should i do|what order should i|order should i do"); // was reaching build_balanced

  /* 3. New answers. workout: 30 or "builder" = what the app can offer to open next. */
  [
    ["workout_days", "How do I pick my workout days?", "workout days|pick my days|pick days|which days|what days|choose days|change my days|change days|days a week|schedule|reminder|remind me", "In Settings, under \"Your workout days\", tick the days you plan to work out. Two or three days with a rest day between is plenty to start, like Monday and Thursday. The start screen and the weekly check-in use your days. You can change them at any time.", ACSM26, null],
    ["once_week", "I can only work out once a week. Is that enough?", "only work out once a week|work out once a week|only work out once|once a week|one day a week|1 day a week|only once|one workout a week|1 workout a week|only one day|only 1 day|only have one day|only time once", "Once a week still helps, and it's far better than none. Make it a full-body workout: legs, glutes, push, pull and core, 2 or 3 sets each. A walk on other days helps too. When you can, a second day helps more, because each muscle does best when trained twice a week.", ACSM26, "builder"],
    ["skipping", "I keep skipping workouts. What should I do?", "keep skipping workouts|keep skipping my workouts|keep skipping|keep missing|skipping workouts|skip workouts|missing workouts|cant stick|keep quitting|never follow through|fall behind|keep putting off|procrastinat|cant make myself", "Make the goal smaller for now: 1 workout this week, or a short Build your own one with just 2 or 3 moves. Pick a day and a time, and add it to your calendar in Settings. A missed workout isn't a failure. It tells you something: what got in the way? Plan around that next week. The weekly check-in card can set 1 for now.", MICHIE, "builder"],
    ["strong_no_weights", "Can I get strong without weights?", "strong without weights|stronger without weights|strength without weights|without weights|no weights|bodyweight strength|body weight strength|strong at home|get strong home|strength at home|no equipment strong|dont have weights|dont have dumbbells", "Yes, up to a point. Strength comes from making each rep hard, not from doing lots of reps. In Build your own, pick Strength and use a version you can only do 4 to 8 times: 3 sets, 2 to 3 minutes rest. When 8 feels easy twice in a row, the app offers the harder version. For legs that's split squat, then back foot on a chair, then one-leg sit to chair. Slow lowering and pauses help when there's no harder version. For the biggest strength gains, you'll need heavier weights later. If Strength is off for you, Muscle size still builds strength.", KOTARSKY, "builder"],
    ["first_pullup", "Why can't I do a pull-up yet?", "cant do pull up|cant do pullup|cant do a pull|first pull up|first pullup|one pull up|one pullup|pull up yet|pullup yet|get a pull up|get pull up|build up pull|work up pull|how long pull up|zero pull ups|no pull ups", "A pull-up lifts your whole body weight, so it's one of the hardest moves in the app. Most beginners can't do one at first, and many need a few months. The path: 1) the pull-down or the assisted pull-up machine, building up reps; 2) slow lowerings: step up so your chin is over the bar, then lower yourself for 3 to 5 seconds, starting with 2 sets of 3; 3) after 5 slow lowerings twice in a row, try a full pull-up at the start of a workout. Do slow lowerings no more than every other day. Sharp pain in a shoulder, elbow or wrist? Stop and tap Something feels wrong.", LI24, "builder"],
    ["health_again", "Why is the app asking my health questions again?", "health questions again|health check again|asking again|asked again|questions again|why health check|redo health check|retake health check|health check every year|asks every year|new health check", "Either it's been a year since your last check, or the questions were updated. Health can change, so the standard screening form (PAR-Q+) counts a check as good for up to 12 months. It takes about a minute.", PARQ, null],
    ["health_changed", "My health has changed. What should I do?", "health has changed|health changed|health change|new condition|new symptoms|just got out of hospital|been in hospital|update my health|change my answers|change my health", "Retake the health check: Settings, then \"My health has changed\". If you have new symptoms, a new condition, new medicine or recent surgery, talk to your doctor before your next workout. Until then, stick to light activity like walking.", PARQ, null],
    ["weekly_review", "What is the weekly check-in card?", "weekly review|weekly check in|check in card|review card|last week card|set 1 for now|set one for now|keep my plan|fresh start card|weekly card|weekly goal change", "At the start of each week, the app shows how many workouts you did last week against the days you picked. You can keep your plan, set a smaller goal for now, or change your days. Checking your log against a goal helps people keep going. It never counts a missed week against you.", MICHIE, null],
    ["starter_ab", "What's the difference between Starter A and Starter B?", "starter a|starter b|starter a b|different workout|same workout|other workout|second workout|variety|switch workouts|alternate workouts", "Both are full-body workouts with the same timing and the same step. Starter B uses different moves for the same muscles, so your week has some variety. The app takes turns for you and picks the next one. Doing A and B on different days covers every main muscle twice a week.", ACSM26, 30],
    ["first_two_weeks", "Why does the app keep picking 30 minutes?", "keep picking 30|picks 30|picked 30|always 30|why 30 minutes|first two weeks|first 2 weeks|first weeks|why so short|why so easy|start slow|go longer|45 locked|60 locked", "In your first 2 weeks, 30 minutes at a moderate effort is plenty. Workouts that feel good while you do them make people more likely to come back. You can still tap 45 or 60. After 2 weeks, the app keeps the length you used last.", RHODES, 30],
    ["topped_out", "What does \"topped out\" mean?", "topped out|top out|tops out|maxed out|max out move|no harder version|nothing harder|cant get harder|too easy now|easy now what|what after 8", "You've reached the hardest version of that move the app has, with slow lowering and a pause, for 8 reps. For Strength, more reps won't add much. Keep the move as it is, swap to a gym version if you have weights, or switch that workout to Muscle size, where you can add reps.", NASM_PO, "builder"],
    ["one_leg", "I wobble on one-leg moves. Is that OK?", "wobble on one leg|wobble on one leg moves|balance on one leg|one leg balance|wobble|wobbly|balance|lose balance|losing balance|off balance|one leg|single leg|one legged|fall over|falling over|unsteady|tip over|back foot on chair|sit to chair", "A little wobble is normal at first. Put the chair against a wall so it can't slide, and never use one with wheels. Keep a hand on a wall, counter or doorframe. For the one-leg sit to chair, a higher seat is easier. If you can't stay steady, use the two-leg version for now. Knee pain or a fall? Stop and tap Something feels wrong.", "", null],
    ["custom_check", "Is my custom workout OK?", "is my workout ok|is my workout good|check my workout|review my workout|my custom workout|is it balanced|did i build|missing anything", "Check 5 things: 1) the warm-up and cool-down are on; 2) legs, glutes, push, pull and core each have a move; 3) about as many pull sets as push sets; 4) it's 30 to 60 minutes, not more; 5) the same muscles aren't hard on back-to-back days. The builder shows tips when something's off. Tips never block you, so give them a look.", ACSM26, "builder"]
  ].forEach(function (r) {
    var e = { id: r[0], q: r[1], keywords: r[2].split("|"), answer: r[3], source: r[4] }; if (r[5]) e.workout = r[5];
    var old = F(r[0]); if (old) C.faq.splice(C.faq.indexOf(old), 1); // re-posted ids replace, never duplicate
    C.faq.push(e);
  });

  /* 4. App texts (App Developer: app.js already reads these). today_check no longer repeats the "Feeling ill" tick. */
  var T = C.texts = C.texts || {};
  T.ill_q = "Feeling ill today (cold, fever, upset stomach)?";
  T.ill_rest = "Rest today and start again once you feel better. A fever, chest cold, upset stomach or body aches are good reasons to wait. When you come back, start with a 30-minute workout.";
  T.screen_year = "It's been a year since your last health check. Health can change, so we ask again. It takes about a minute.";
  T.screen_updated = "We updated the health questions, so please answer them again. It takes about a minute.";
  C.today_check = "Pain, dizziness or chest discomfort during a workout? Stop and tap Something feels wrong.";
  T.review_lighter = "It's been a while, so today starts a little lighter."; // review card "New week, fresh start" after 14+ days off (see rules)
  T.rules = T.rules || {};
  T.rules.review_lighter = "If the review card's 'none done' case shows and the last workout was 14+ days ago, add review_lighter after the first line, because the card hides the welcome-back notice that says the step went down.";

  /* 5. Pregnancy mode: hip thrusts (back on a bench) and one-leg balance moves (fall risk) are hidden too. */
  var PG = C.pregnancy;
  if (PG) {
    [["db_hip_thrust", "standing_kickback"], ["bb_hip_thrust", "standing_kickback"], ["bb_bench_press", "chest_press"],
     ["rfe_split_squat", "supported_split_squat"], ["one_leg_box_squat", "supported_split_squat"]].forEach(function (p) {
      if (PG.hide.indexOf(p[0]) < 0) PG.hide.push(p[0]); PG.swap[p[0]] = p[1];
    });
    PG.help = "We'll hide moves done lying on your back or face down, and one-leg balance moves. You can change this in Settings at any time.";
    PG.setting = "I'm pregnant (hide moves lying on your back or face down, and one-leg balance moves)";
    PG.note = "Pregnancy mode is on: moves lying on your back or face down, and one-leg balance moves, are hidden. Stop and call your doctor for bleeding, leaking fluid, painful contractions, dizziness or bad breathlessness.";
  }
})(window.SF_CHAT);
