/* Chat & Safety Specialist v1.1 (2026-12-17). Load right after data/chat.js.
  * New keyword rule: "=word" matches that exact word only. Everything else works as before. */
(function (C) {
  var ACSM = "https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823", AHA = "https://pmc.ncbi.nlm.nih.gov/articles/PMC11209834",
    REST = "https://pmc.ncbi.nlm.nih.gov/articles/PMC8449772", PREG = "https://www.ucsfhealth.org/education/exercise-during-pregnancy",
    BH = "https://www.betterhealth.vic.gov.au/health/healthyliving/resistance-training-health-benefits";
  function S(id) { return C.safety.filter(function (x) { return x.id === id; })[0]; }
  function F(id) { return C.faq.filter(function (x) { return x.id === id; })[0]; }
  function swap(id, out, add) { var s = S(id); s.keywords = s.keywords.filter(function (k) { return out.indexOf(k) < 0; }).concat(add); }
  C.version = "1.1";

  /* 1. Health check: clearer blood pressure wording. Everyone retakes it once. */
  C.screening_version = 3;
  C.screening[2].question = "Are you pregnant or did you recently give birth? Or do you have an injury, recent surgery, high blood pressure that isn't under control (160/100 or higher, or a doctor has said so), or anything else that makes you unsure about exercising?";
  C.outcomes.clearance.text += " If you're pregnant, ask about moves lying on your back. After the first trimester, use Easier in guided workouts and \"No floor moves\" in Build your own.";
  C.after_stop = "You stopped because something felt wrong, so rest for today. Call 911 for chest discomfort, trouble breathing or fainting. If it doesn't settle, or it comes back, see a doctor and retake the health check before your next workout.";

  /* 2. Safety replies */
  swap("pain", ["numb", "click", "knees"], ["=numb", "numbness", "clicking", "clicks", "knees bad", "knees crack", "knees feel", "knees give", "knees ache", "pops", "popping", "grinding"]);
  swap("medical", ["heal", "treat"], ["=heal", "=heals", "healing", "healed", "treat it", "treat injury", "treat my", "how treat", "treatment", "treating"]);
  swap("heartbeat", [], ["heart rate wont", "heart rate high", "heart rate too", "heart rate still", "heart rate stay"]);
  swap("breath", [], ["breathless"]);
  swap("faint", [], ["went dark", "goes dark", "going dark"]);
  swap("eating", [], ["guilty eat", "guilt eat"]);
  swap("pregnant", [], ["pregnant back", "trimester back"]);
  S("pregnant").answer = "Please check with your doctor or midwife before using these workouts during pregnancy or after birth. They weren't designed for it. After the first trimester, don't do moves lying flat on your back, like glute bridge, heel tap or dead bug. Stop and call your doctor for bleeding, leaking fluid, painful contractions, dizziness or bad breathlessness.";
  S("pregnant").source = PREG;
  /* Chest and heart questions get the 911 reply unless EVERY word is an ordinary training word and it reads like a question
     ("how", "best"...) or a search ("chest exercises"). "My chest", "my chest during push-ups" and anything unclear stay red. */
  delete S("chest_heart").unless;
  S("chest_heart").ok_words = "what whats which how do does i can should my the a an to for is are be of in at and or good best better some any more chest heart rate healthy stronger strong strengthen build building bigger grow train training work works workout workouts exercise exercises move moves muscle muscles stretch stretches stretching push up ups pushup pushups upper body home equipment without sets reps many much often show me target this".split(" ");
  S("chest_heart").ask_words = "what whats which how can should best good train build strengthen stronger bigger grow".split(" ");
  S("chest_heart").search_words = "exercise exercises workout workouts move moves stretch stretches stretching muscles rate".split(" ");
  C.safety.splice(C.safety.indexOf(S("condition")), 0, { id: "blood_pressure", calm: true, unless: ["low"], keywords: ["blood pressure", "hypertension", "bp"],
    answer: "If it's 160/100 or higher, or a doctor says it isn't under control, don't start until a doctor OKs it. If it's controlled, light to moderate strength work is generally safe: breathe out as you push, never hold your breath, and cool down longer if you take blood pressure medicine. Above 180/120 with chest pain, breathlessness, back pain, numbness, weakness, or trouble seeing or speaking: call 911.", source: AHA });

  /* 3. Answers that changed because the app changed */
  F("floor").answer = "You don't need the floor. In guided workouts, choose Easier. In Build your own, turn on \"No floor moves\". Every floor move has a standing or seated swap.";
  F("warmup").answer = "Yes, do both. A warm-up eases your heart and muscles in. Stopping suddenly can make you lightheaded, so cool down too. They're in every guided workout and on by default in Build your own. Please leave them on.";
  F("warmup").keywords.push("turn off warm", "turn off cool", "no warm");
  F("no_pushup").keywords.push("push up knees", "pushup knees", "push ups knees", "knee push");
  F("effort").keywords.push("feel the burn");
  F("results").keywords.push("see muscle");
  F("equipment").keywords.push("kettlebell", "resistance band");
  F("too_easy").answer = "Rate your workouts honestly. After two finished in a row rated \"Easy\" within a week, the app can move you up one step. Change one thing at a time.";
  /* 4. New answers. workout: 30 or "builder" = what the app can offer to open next. */
  [
    ["build_balanced", "How do I build a balanced workout?", "balanced|build my own|build own|build a workout|build workout|make my own|make own|create a workout|create workout|design workout|what exercises should|which exercises should|what should i pick|exercises pick|what moves should|put together|what custom workout should|in my custom|in my workout|full workout", "Pick 4 to 6 moves: one each for legs, glutes, chest (push), back (pull) and core. Do 2 sets of each, and keep the warm-up and cool-down on. That covers your major muscles in about 30 to 45 minutes.", AHA, "builder"],
    ["how_many_moves", "How many exercises should I do?", "how many exercises|how many moves|number of exercises|number of moves|too many exercises|enough exercises", "Start with 4 to 6. The usual advice for healthy adults is 8 to 10 across all your major muscles, so you have room to grow. More than 10 in one workout is rarely needed.", AHA, "builder"],
    ["sets_reps", "How many sets and reps should I do?", "how many sets|how many reps|number of sets|number of reps|sets reps|sets and reps|how many repetitions|reps should|sets should|3 sets|2 sets|more sets", "Start with 2 sets of 8 to 12 reps, and stop while you still have about 2 good reps left. Two or three sets is enough to get stronger. You don't need to push until you can't move.", ACSM, "builder"],
    ["rest_between", "How long should I rest between sets?", "rest between|between sets|how long rest|how long should i rest|long rest|rest too long|rest timer|rest stopwatch|how much rest|rest 60|rest 90|rest seconds|need rest seconds|stopwatch", "About 1 to 2 minutes, or until your breathing settles and you feel ready. Longer is fine. The stopwatch only counts; you choose when to go. If your breathing doesn't settle with rest, stop, and call 911 if you can't catch your breath.", REST, null],
    ["order", "What order should I do the moves in?", "what order|what order exercises should|which order|order exercises|order moves|which first|do first|cardio before|cardio first|strength first|cardio or strength first|core last|core first|go last", "Warm up first, then put the move you most want to get stronger at early, while you're fresh. A simple order is legs, push, pull, core, then cardio and the cool-down.", ACSM, "builder"],
    ["split_days", "Full body, or different muscles on different days?", "full body|split routine|body split|=split|leg day|arm day|one day and|different days|upper lower|upper body|lower body", "Full body is the simplest choice for 2 or 3 workouts a week, because each muscle gets worked at least twice. Splitting is fine too, if each major muscle still gets about 2 days a week.", ACSM, 30],
    ["same_muscle", "Can I work the same muscles two days in a row?", "same muscle|same muscles every day|days in a row|two days in a row|legs every day|legs two days|abs every day|legs again|same workout every day|same workout tomorrow|squats daily|push ups daily|squats every day", "Better not to. Give a muscle about 48 hours before you work it hard again. On the day between, take an easy walk or stretch.", BH, null],
    ["reps_or_time", "Should I count reps or use the timer?", "reps or time|time or reps|reps or timer|reps time|count reps|use timer|timer or", "Either works. Reps let you go at your own pace, which is good while you learn a move. Time suits planks, cardio and stretches. Slow, clean reps matter more than how many you fit in.", "", null],
    ["too_long", "Is my workout too long?", "workout too long|too long|90 minutes|two hours|2 hours|longer than hour|over an hour|too much", "30 to 45 minutes is plenty to start. If your workout runs over an hour, drop a few sets or split it over two days. Longer isn't safer or better, and tired muscles make form slip.", "https://www.nasm.org/resource-center/blog/training/beginner-fitness-routine", "builder"],
    ["chest_moves", "Which moves work my chest?", "chest exercise|chest move|train chest|work chest|chest workout|build chest|chest muscle|chest bigger|chest stronger|strengthen chest|for my chest", "Push-ups, in the version that suits you: wall push-up (easiest), then incline push-up on a counter. They also work your shoulders and arms. Look under \"Chest (push)\" in Build your own.", "", "builder"],
    ["back_moves", "How do I work my back without equipment?", "back exercise|back move|back workout|work my back|work back|train back|back muscle|strengthen back|stronger back|lats|pull exercise|posture|upper back", "Try floor W, T or Y raises, or the standing W raise if you skip the floor. A towel pull-down works too. They mainly train your upper back. Look under \"Back (pull)\" in Build your own.", "https://www.acefitness.org/continuing-education/certified/april-2018/6959/ace-sponsored-research-what-is-the-best-back-exercise/", "builder"],
    ["leg_moves", "Which moves work my legs and glutes?", "leg exercise|legs exercise|leg move|train legs|work legs|leg workout|glute exercise|glutes|butt|thigh exercise|stronger legs|leg muscle", "For legs: squat, or chair sit-to-stand if you want it easier. For glutes: glute bridge, or standing kickback if you skip the floor. One of each is a good start.", "", "builder"],
    ["swap", "Can I swap a move?", "swap|replace|alternative|instead of|substitute|different exercise|change exercise|dont like", "Yes. Tap Swap in Build your own, or Easier in a guided workout, for a move that works the same area. If a move hurts, stop it for today. Don't just swap to a similar one.", "", "builder"],
    ["harder_locked", "Why are harder moves locked?", "locked|unlock|harder moves|harder version|harder locked|harder missing|cant see harder|no harder|harder greyed", "Harder moves open at step 5 of the guided workouts, so your body has time to build up. If your health check put you on moderate only, they stay off. Ask your doctor before you push harder.", "", null],
    ["custom_step", "Does Build your own count toward my step?", "count toward|count towards|my step|custom count|does build your own count|step 3|what step|custom level|custom workouts level|custom workouts move", "Custom workouts show in your history, but only guided workouts move you up a step. They do count as staying active.", "", null],
    ["saved", "Where are my saved workouts?", "saved|save my|save workout|save it|lost my workout|my workouts|delete workout|edit workout", "Tap Save in Build your own, then find it under \"My workouts\" on the first screen. Workouts are stored on this device only, so clearing your browser data deletes them.", "", "builder"],
    ["how_to", "How do I see how a move is done?", "video|watch how|demo|show me how|how to button|see how|picture|demonstrat", "Tap \"How to\" during a workout or in Build your own to see the cues. You can also ask me, like \"how do I do a squat\". We're working on short videos.", "", null],
    ["stretch_hold", "How long should I hold a stretch?", "hold stretch|long stretch|stretch how long|how often stretch|stretch every day|stretch daily|flexib|stretching hurt", "Hold each stretch 10 to 30 seconds, at least 2 or 3 days a week. Older adults may do better with 30 to 60. Go to a light pull, never pain, and keep breathing.", "https://www.acsm.org/blog-detail/acsm-certified-blog/2021/03/18/stretching-and-flexibility-guidelines-update", null],
    ["is_safe", "Is this workout good for me?", "workout healthy|is this healthy|healthy heart|good for my heart|good heart|is this safe|is it safe|workout safe", "For most healthy adults, yes, at an effort where you can talk but not sing. The health check is there to spot who should see a doctor first. Retake it if your health changes.", "https://www.cdc.gov/physical-activity-basics/guidelines/adults.html", 30]
  ].forEach(function (r) {
    var e = { id: r[0], q: r[1], keywords: r[2].split("|"), answer: r[3], source: r[4] }; if (r[5]) e.workout = r[5];
    C.faq.push(e);
  });

  /* 5. Matching, with "=word" and ok_words added. Safety still runs first, top to bottom. */
  C.find = function (question, list) {
    var words = question.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" "), best = null, score = 0;
    function hit(k) { return k.split(" ").every(function (p) { var x = p[0] === "="; if (x) p = p.slice(1); return words.some(function (w) { return x || p.length < 4 ? w === p : w.indexOf(p) === 0; }); }); }
    function any(l) { return words.some(function (w) { return l.indexOf(w) >= 0; }); }
    function ordinary(s) { return s.ok_words && words.every(function (w) { return s.ok_words.indexOf(w) >= 0; }) && (any(s.ask_words) || (words.indexOf("my") < 0 && any(s.search_words))); }
    if (list !== "faq") for (var i = 0; i < C.safety.length; i++) { var s = C.safety[i];
      if (s.keywords.some(hit) && !(s.unless || []).some(hit) && !ordinary(s)) return { id: s.id, text: s.answer, source: s.source, safety: !s.calm }; }
    if (list !== "safety") C.faq.forEach(function (f) { f.keywords.forEach(function (k) { if (k.length > score && hit(k)) { score = k.length; best = f; } }); });
    return best && { id: best.id, text: best.answer, source: best.source, workout: best.workout };
  };
})(window.SF_CHAT);
