/* Workout Programmer, plan v0.2: 4-week beginner plan (v0.1 of 17 Dec plus the three safety changes of 18 Dec). Load after data/library-v0.4.js */
(function (D) {
  var DAY = 864e5;
  D.progression.min_days_between_step_ups = 6.5; // was 7: the same weekday, a few minutes earlier, was refused
  function s(min, optional) { return { minutes: min, optional: !!optional }; }
  D.plan = {
    id: "beginner_4wk", title: "4-week beginner plan",
    intro: "2 workouts a week, plus an optional third from week 2. Leave a rest day between workouts.",
    weeks: [
      { title: "Learn the moves", tip: "Go slow. Stop each move with a few good reps left.", sessions: [s(30), s(30)] },
      { title: "Build the habit", tip: "Same workout. Add a rep or two only if every rep stays slow and clean.", sessions: [s(30), s(30), s(30, true)] },
      { title: "Go a little longer", tip: "Your first 45 adds new moves and easy cardio. Pause any time.", sessions: [s(30), s(45), s(30, true)] },
      { title: "Make it yours", tip: "Two 45s this week. Keep it at a pace where you can talk.", sessions: [s(45), s(45), s(30, true)] }
    ],
    fallback_minutes: 30, comeback_days: 8, hold_step_at: 4, rest_days: 1, restart_week_after_days: 14,
    text: {
      rest: "Rest today. An easy walk is great if you feel like it.",
      too_hard: "Your last workout was too hard, so this one is 30 minutes.",
      just_moved_up: "You just moved up a step, so we'll keep this one at 30 minutes. One change at a time.",
      layoff: "Welcome back. Start with 30 minutes, from the beginning of this week. If you've been ill or your health has changed, retake the health check first.",
      comeback: "Good to see you. We'll start back with 30 minutes today.",
      sore: "You were very sore after your last workout, so this one is 30 minutes.",
      hold: "Great work. We'll hold this step until you finish the plan. Harder moves come after that.",
      finished: "You finished the 4-week plan! Keep going with 2 or 3 workouts a week. Mix 30s and 45s, and try a 60 when you're ready."
    },
    /* history: the app's list, newest first, custom workouts included. startedAt / lastStepUp: ISO dates. now: ms.
       Returns { finished } or { week, session (both from 1), minutes, optional, reason (a text key or null), ready_on (ms), done: [ticked per week] } */
    next: function (history, startedAt, lastStepUp, now, soreFor) {
      var P = this, start = new Date(startedAt).getTime(), w = 0, i = 0, weekStart = null, last = null, rating = null, had45 = false, done = [0, 0, 0, 0], layoff = false;
      function midnight(t) { return new Date(t).setHours(0, 0, 0, 0); }
      function days(a, b) { return Math.round((midnight(b) - midnight(a)) / DAY); }
      function plus(t, n) { var d = new Date(midnight(t)); d.setDate(d.getDate() + n); return d.getTime(); }
      function settle(t) {
        if (w < 4 && i && P.weeks[w].sessions[i].optional && days(weekStart, t) >= 7) { w++; i = 0; } // week over: skip the optional one
        if (last && w < 4 && t - last >= P.restart_week_after_days * DAY) { done[w] = 0; i = 0; weekStart = null; layoff = true; }
      }
      function pick() {
        var x = P.weeks[w].sessions[i], why = null, up = lastStepUp && new Date(lastStepUp).getTime();
        if (x.minutes > P.fallback_minutes) {
          if (layoff) why = "layoff";
          else if (last && days(last, now) >= P.comeback_days) why = "comeback"; // 21 Dec
          else if (soreFor && history[0] && history[0].date === soreFor) why = "sore";
          else if (rating === "hard") why = "too_hard";
          else if (!had45 && up && now - up < D.progression.min_days_between_step_ups * DAY) why = "just_moved_up";
        }
        return { minutes: why ? P.fallback_minutes : x.minutes, optional: x.optional, reason: why };
      }
      history.slice().reverse().forEach(function (e) {
        var t = new Date(e.date).getTime(); if (t < start) return;
        settle(t);
        if (e.kind !== "custom") {
          if (w < 4 && e.completed) { // any finished guided workout counts, whatever its length
            if (!i) weekStart = t;
            done[w]++; i++; layoff = false;
            if (i >= P.weeks[w].sessions.length) { w++; i = 0; }
          }
          if (e.completed && e.planned > 30) had45 = true;
        }
        if (e.kind !== "custom" || e.rating) rating = e.rating;
        last = t;
      });
      settle(now);
      if (w > 3) return { finished: true, done: done };
      var p = pick(), ready = last ? plus(last, P.rest_days + 1) : midnight(now);
      if (!i && w && weekStart) ready = Math.max(ready, plus(weekStart, 7));
      return { week: w + 1, session: i + 1, minutes: p.minutes, optional: p.optional, reason: layoff ? "layoff" : p.reason, ready_on: ready, done: done };
    }
  };
})(window.SF_DATA);
