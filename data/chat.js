/* Chat & safety content. PLACEHOLDER until the Chat & Safety Specialist sends the real file.
 * Shape: { disclaimer, screening:[{id, question}], safety:[{id, keywords[], answer}],
 *          faq:[{id, keywords[], answer}], fallback }
 * Safety entries are checked before anything else. Keywords are matched as lowercase substrings.
 */
window.SF_CHAT = {
  disclaimer: "Simply Fitness gives general fitness information, not medical advice. Check with a doctor before starting a new exercise program, especially if you have a health condition, are pregnant, or haven't exercised in a while. Stop if something hurts.",
  screening: [
    { id: "heart", question: "Has a doctor ever said you have a heart condition or high blood pressure?" },
    { id: "chest", question: "Do you get chest pain at rest or during activity?" },
    { id: "dizzy", question: "Do you lose balance from dizziness, or have you fainted in the last year?" },
    { id: "joint", question: "Do you have a bone, joint or muscle problem that could get worse with exercise?" },
    { id: "meds", question: "Are you taking medicine for a heart condition or blood pressure, or are you pregnant?" }
  ],
  screening_advice: "Because you answered yes, please talk with your doctor before starting. You can still look around the app.",
  safety: [
    { id: "chest_pain", keywords: ["chest pain", "chest hurts", "chest tight", "heart attack", "pain in my arm", "jaw pain"],
      answer: "Stop exercising now. Chest pain or tightness can be serious. If it doesn't go away within a few minutes of rest, or you feel short of breath, sweaty or sick, call 911." },
    { id: "faint", keywords: ["dizzy", "faint", "lightheaded", "light headed", "passed out", "blacked out"],
      answer: "Stop and sit or lie down right away. Sip water and rest. If you fainted, or the dizziness doesn't pass quickly, get medical help (call 911 if it's severe)." },
    { id: "breath", keywords: ["can't breathe", "cant breathe", "short of breath", "trouble breathing"],
      answer: "Stop and rest. Being out of breath during hard effort is normal, but if you can't catch your breath after resting, or it comes with chest pain, call 911." },
    { id: "sharp_pain", keywords: ["sharp pain", "pop", "something tore", "swelling", "injured", "injury"],
      answer: "Stop that exercise. Sharp pain, a pop, or swelling isn't normal workout discomfort. Rest it, and see a doctor or physical therapist if it doesn't improve in a day or two." },
    { id: "pregnant", keywords: ["pregnant", "pregnancy"],
      answer: "Please check with your doctor or midwife before following these workouts during pregnancy." }
  ],
  faq: [
    { id: "sore", keywords: ["sore", "soreness", "doms"],
      answer: "Some muscle soreness 1–2 days after a new workout is normal. Gentle movement helps. If it's sharp, in a joint, or lasts more than a few days, take a break and get it checked." },
    { id: "how_often", keywords: ["how often", "how many times", "per week", "every day", "rest day"],
      answer: "Start with 2–3 workouts a week with a rest day between. That's enough to build strength when you're starting out." },
    { id: "too_hard", keywords: ["too hard", "can't do", "cant do", "too difficult", "easier"],
      answer: "Tap Easier during the workout to swap to an easier version, or rate the workout \"Too hard\" at the end and the app will use easier versions next time." },
    { id: "too_easy", keywords: ["too easy", "harder", "not hard enough"],
      answer: "Tap Harder during the workout to swap to a harder version. Rate two workouts in a row as \"Easy\" and the app will move you up a level." },
    { id: "effort", keywords: ["how hard", "effort", "intensity", "rpe"],
      answer: "Aim for about 5–6 out of 10: you can talk in short sentences but couldn't sing." },
    { id: "water", keywords: ["water", "drink", "hydrate"],
      answer: "Sip water before and after, and during the rests if you're thirsty." }
  ],
  fallback: "I don't have an answer for that yet. Try asking about soreness, how often to work out, how to do an exercise (e.g. \"how do I do a glute bridge\"), or what to do if it's too hard."
};
