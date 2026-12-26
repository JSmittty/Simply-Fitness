/* data/chat-v1.3.js (Chat & Safety Specialist, 24 Dec 2026)
  * Adds: 15 answers (weekly sets, balanced week, sources, free, workout days, calendar, backup, best sets,
  * helper muscles, plan card, Strength off, videos, offline, deleting data, once a week);
  * fixes a false safety alarm on "how many sets for chest a week"; safer wording for app texts (C.texts). */
(function (C) {
  var ACSM26 = "https://acsm.org/resistance-training-guidelines-update-2026/",
    SCHOEN = "https://pubmed.ncbi.nlm.nih.gov/27433992/", NUZZO = "https://link.springer.com/article/10.1007/s40279-024-02009-0",
    PELLAND = "https://sportrxiv.org/index.php/server/preprint/view/460", HABIT = "https://www.caltech.edu/about/news/how-long-does-it-take-to-form-a-habit",
    MODAVE = "https://mhealth.jmir.org/2015/3/e77";
  function S(id) { return C.safety.filter(function (x) { return x.id === id; })[0]; }
  C.version = "1.3";

  /* 1. Fix: "how many sets for chest a week" got the chest/heart safety reply. These words are only added to the
     ordinary-question list; a question with any symptom word ("tight", "weird", "hurts", "pain"...) still gets the safety reply. */
  var CH = S("chest_heart");
  if (CH && CH.ok_words) "week weekly per day days do set press presses fly flies dumbbell dumbbells machine beginner beginners times enough count counts".split(" ").forEach(function (w) { if (CH.ok_words.indexOf(w) < 0) CH.ok_words.push(w); });

  /* 2. New answers. workout: 30 or "builder" = what the app can offer to open next. */
  [
    ["sets_week", "How many sets should I do a week?", "sets a week|sets per week|sets each week|weekly sets|sets week|sets per muscle|sets for each muscle|how many sets week|volume week|weekly volume|week sets|sets this week", "For muscle size, aim for about 10 sets per muscle a week, split over 2 workouts. If you're new, 4 to 6 a week is a great start for the first month. For strength, do 5 to 9 sets of each main lift a week, over 2 or more days. Even 1 or 2 sets build strength. Past about 20 sets a week, more adds little and leaves you sorer.", ACSM26, "builder"],
    ["balanced_week", "How do I balance my week?", "balance my week|balanced week|balance week|plan my week|weekly plan|split my week|full body or split|which muscles which day|what to train each day|same muscles every|skip legs|skipping legs|uneven|imbalance", "Work every main group about twice a week: legs, glutes, chest (push), back (pull), shoulders and core. Do about as many pulling sets as pushing sets. Two full-body workouts with a rest day between is the simplest plan. The weekly count in \"I'll set my own\" shows which groups you've covered.", ACSM26, "builder"],
    ["helper_sets", "Why does a push-up count for my shoulders?", "half set|half sets|count for shoulders|counts for shoulders|helper muscle|helper muscles|why does count|counts as half|sets count|how sets counted|how are sets counted|shoulders get sets|why shoulders", "Big moves use more than one muscle. The main muscle gets a full set, and a helper gets half. A push-up counts 1 for chest and half for shoulders. Warm-up sets and easier-week sets don't count toward your weekly target.", PELLAND, null],
    ["sources", "Where does this advice come from?", "where advice from|where does advice|where info from|where information from|sources|source|evidence|research based|science based|who wrote|who made this advice|is this legit|trust this|backed by", "From exercise guidelines (ACSM, CDC and WHO) and peer-reviewed studies. Some tips use NASM, a trainer certification body; we call that professional guidance, not research. Many answers show a source link under them. None of it replaces advice from your doctor.", ACSM26, null],
    ["free", "Is Simply Fitness free?", "simply fitness free|is simply fitness free|is it free|is this free|app free|free app|cost|costs|price|subscription|pay for|paid|premium|upgrade|any ads|have ads", "Yes. No subscription, no ads and no account. Saved workouts and \"Next time\" are unlimited.", "", null],
    ["calendar", "How do I add workouts to my calendar?", "calendar|add to calendar|ics|google calendar|apple calendar|outlook|calendar event|calendar file", "In Settings, under \"Your workout days\", tap \"Add to my calendar\". It downloads a file; open it to add a weekly event. Tick the reminder box first if you want an alert. If you change your days later, delete the old event first. On an iPhone, if the file won't open from the Home Screen app, try it in Safari.", "", null],
    ["backup", "How do I keep my workouts if I change phones?", "back up my workouts|back up my workout|back up workouts|back up|backup|new phone|change phone|switch phone|lose my workouts|lost my workouts|restore|transfer|move workouts|other phone|sync|another device", "Your workouts live only on this phone. In Settings, under \"Your data\", tap \"Back up my workouts\" to download a file. On the new phone, tap \"Restore from a file\". Restoring replaces what's on that phone. Make a fresh backup every few weeks.", "", null],
    ["best_sets", "What are my best sets? Should I try to beat them?", "best set|best sets|new best|personal best|personal record|pr|beat my best|beat my record|record|max out today", "Your best sets are in Progress: your heaviest weight, most reps or longest hold for each move. Bests come on their own from steady weeks. Don't chase one every workout. Keep stopping with 2 or 3 reps left, and only go up when your form stays good.", NUZZO, null],
    ["plan_card", "How does my plan work?", "how does my plan work|how plan works|how my plan|plan works|my plan|what is the plan|4 weeks|four weeks|first month|what happens after|step up|move up a step|steps work", "For the first 4 weeks: 2 workouts a week, starting with 30 minutes. Rate each workout Easy, Just right or Too hard, and the app moves you up or down a step. Harder moves unlock at step 5. Open \"How your plan works\" on the plan screen for the full card.", MODAVE, 30],
    ["strength_off", "Why can't I pick Strength or Harder moves?", "cant pick strength|strength off|strength locked|strength greyed|strength grayed|why no strength|harder locked|why cant harder|moderate only|moderate effort|why moderate|why limited", "Your health check answers keep you at moderate effort, so Strength and Harder moves are off. Muscle size and the standard moves still build strength well. If your doctor clears you for harder exercise, retake the health check in Settings.", ACSM26, "builder"],
    ["videos", "Why are there no videos?", "show me a video|show me video|video|videos|watch how|demo|demonstration|clip|clips|youtube|show me how", "We only show a clip after someone on the team has watched it and checked the form. Until then, the written steps under \"How to\" show each move. Go slowly and use a mirror if you have one.", "", null],
    ["offline", "Does it work without internet?", "offline|no internet|without internet|no wifi|without wifi|no signal|data usage|airplane mode|install|home screen|add to home", "Yes. Add it to your Home Screen (in Safari: Share, then \"Add to Home Screen\"), open it once online, and the workouts and chat then work offline. Videos need internet.", "", null],
    ["delete_data", "How do I delete my data?", "delete my data|erase my data|clear my data|delete everything|start fresh|reset app|wipe|remove my info|delete history|clear history", "Everything is stored on this phone only. Clearing this site's data in your browser settings erases it all, including your health check. Make a backup first if you might want it back.", "", null],
  ].forEach(function (r) {
    var e = { id: r[0], q: r[1], keywords: r[2].split("|"), answer: r[3], source: r[4] }; if (r[5]) e.workout = r[5];
    C.faq.push(e);
  });

  /* 3. Safer wording for app texts (App Developer: use these in place of the current strings). */
  var T = C.texts = C.texts || {};
  T.new_best_suffix = "Steady weeks bring bests. Keep stopping with 2–3 reps left."; // shown under "New best: …"
  T.days_many = "That's a lot of days for your first month. 2 or 3 with a rest day between is plenty; extra days can be a walk."; // 5+ days picked
  T.restore_keep_check = "Your health check answers on this phone were kept."; // after a restore; see rule below
  T.plan_safety_line = "Pain, dizziness or chest discomfort? Stop and tap Something feels wrong.";
  T.weekly_high = "That's a lot. Past about 20 sets a week, extra sets add little and leave you sorer. You could trim a few.";
  T.rules = {
    new_best: "Count a timed hold as a best only up to 60 s (120 s for each-side moves), and reps only up to 20, so the app never celebrates what the builder tips warn against. Don't show New best for an easier-week workout or one rated Too hard.",
    restore: "On restore, keep this phone's health check fields (screened, screenAnswers, screenedAt, screenVersion, pregnant, pregAsked). If the phone has none, ask the health check before any workout."
  };
})(window.SF_CHAT);