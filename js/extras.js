/* Simply Fitness: weekly count, comeback card, Easier week, "How your plan works" and backup.
 * Researcher 21 Dec (retention rules), 22 Dec (Easier week); Programmer 23 Dec (data/easier-week-v1.js); Chat & Safety 22 Dec (comeback_card_rule).
 * state.easy = null | { left: workouts still to go, at } · state.easyEndedAt · state.easyAfter (show "Easier week done" once)
 * state.days: workout days picked (0 = Monday) · state.dayTime "HH:MM" · state.dayAlarm (reminder in the calendar file, off by default)
 * state.easySkipAt / state.comebackSkip: "Not now" answers · state.soreDates: "too sore" reports · state.lastStopAt: last "Something feels wrong" stop */
window.SF_EXTRAS = function (app) {
  "use strict";
  var $ = app.$, el = app.el, state = app.state, D = app.DATA, E = D.easier_week, PLAN = D.plan, DAY = 864e5, TARGET = 2;
  var BACK_DAYS = PLAN.comeback_days || 8, LIGHTER_DAYS = (D.goals && D.goals.rules && D.goals.rules.layoff_days) || 14;

  function t(e) { return new Date(e.date).getTime(); }
  function monday(ms) { var d = new Date(ms); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
  function thisWeek() { var m = monday(Date.now()); return state.history.filter(function (e) { return t(e) >= m; }).length; }
  function activeWeeks(since) { var seen = {}; state.history.forEach(function (e) { if (!since || t(e) >= since) seen[monday(t(e))] = 1; }); return Object.keys(seen).length; }
  function easyOn() { return !!(state.easy && state.easy.left > 0); }
  function lastStopped() { var h = state.history[0]; return !!state.lastStopAt && (!h || new Date(state.lastStopAt).getTime() >= t(h)); }
  function gapDays() { var h = state.history[0]; return h ? Math.floor((Date.now() - t(h)) / DAY) : 0; }
  function comebackDue() { var h = state.history[0]; return !!h && gapDays() >= BACK_DAYS && state.comebackSkip !== h.date && app.screenedOk() && !lastStopped(); }

  /* ---------- weekly count (never a zero, never "streak lost") ---------- */
  /* Workouts a week: what the weekly review set (state.weekGoal), else the number of picked days, else 2. */
  function goal() { var g = Number(state.weekGoal); return g >= 1 && g <= 7 ? g : days().length || TARGET; }
  function weekText() {
    var n = thisWeek(), g = goal();
    return n >= g ? "Week done. Anything more is a bonus." : n ? n + " of " + g + " this week" : "Aim for " + g + (g === 1 ? " workout" : " workouts") + " this week.";
  }

  /* ---------- workout days + "Add to my calendar" (Researcher 21 Dec: same days each week; reminders optional, off by default) ---------- */
  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], ICS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
  function days() { return (Array.isArray(state.days) ? state.days : []).filter(function (d) { return d >= 0 && d < 7; }).sort(); }
  function todayIdx() { return (new Date().getDay() + 6) % 7; }
  function doneToday() { var d = new Date(); d.setHours(0, 0, 0, 0); return state.history.some(function (e) { return t(e) >= d.getTime(); }); }
  function dayLine() {
    var d = days(); if (!d.length) return null;
    return "Your days: " + d.map(function (i) { return DAYS[i]; }).join(", ") + "." + (d.indexOf(todayIdx()) >= 0 && !doneToday() && thisWeek() < goal() ? " Today's one of them." : "");
  }
  function renderDays() {
    var box = $("days-pick"), d = days(); box.innerHTML = "";
    DAYS.forEach(function (name, i) {
      var b = el("button", { type: "button", "aria-pressed": d.indexOf(i) >= 0 ? "true" : "false" }, name);
      b.addEventListener("click", function () { var x = days(), k = x.indexOf(i); if (k >= 0) x.splice(k, 1); else x.push(i); state.days = x; state.weekGoal = null; app.save(); renderDays(); }); // new days: the goal follows them again
      box.appendChild(b);
    });
    $("days-time").value = state.dayTime || "18:00"; $("days-alarm").checked = !!state.dayAlarm;
    var back = d.some(function (i) { return d.indexOf((i + 1) % 7) >= 0; });
    var T = app.CHAT.texts || {};
    $("days-msg").textContent = !d.length ? "No days picked yet." : d.length === 1 ? "One day picked. Two a week is the goal for the first month."
      : d.length >= 5 ? T.days_many || "That's a lot of days for your first month. 2 or 3 with a rest day between is plenty; extra days can be a walk." // Chat & Safety 24 Dec
      : (d.length === 4 ? "With 4 days, an upper/lower split keeps each muscle at about two days a week. Full-body still works. " : "") // Researcher 25 Dec
        + (back ? "Some of your days are back to back. A rest day between workouts helps you recover." : "");
    $("days-ics").disabled = !d.length;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function icsText() {
    var d = days(), tm = (state.dayTime || "18:00").split(":"), now = new Date(), first = new Date(now);
    first.setHours(+tm[0] || 0, +tm[1] || 0, 0, 0);
    while (d.indexOf((first.getDay() + 6) % 7) < 0) first.setDate(first.getDate() + 1); // first event falls on a picked day
    var stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), url = new URL(".", location.href).href;
    var loc = first.getFullYear() + pad(first.getMonth() + 1) + pad(first.getDate()) + "T" + pad(first.getHours()) + pad(first.getMinutes()) + "00"; // floating local time
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Simply Fitness//Workout days//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
      "UID:simply-fitness-days-" + now.getTime() + "@simply-fitness", "DTSTAMP:" + stamp, "DTSTART:" + loc, "DURATION:PT" + (state.lastMin || 30) + "M",
      "RRULE:FREQ=WEEKLY;BYDAY=" + d.map(function (i) { return ICS[i]; }).join(","), "SUMMARY:Simply Fitness workout",
      "DESCRIPTION:Open Simply Fitness: " + url, "URL:" + url];
    if (state.dayAlarm) L.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Simply Fitness workout in 30 minutes", "TRIGGER:-PT30M", "END:VALARM");
    L.push("END:VEVENT", "END:VCALENDAR");
    return L.join("\r\n") + "\r\n";
  }
  $("days-time").addEventListener("change", function () { if (/^\d\d:\d\d$/.test($("days-time").value)) { state.dayTime = $("days-time").value; app.save(); } });
  $("days-alarm").addEventListener("change", function () { state.dayAlarm = $("days-alarm").checked; app.save(); });
  $("days-ics").addEventListener("click", function () {
    if (!days().length) return;
    try {
      var a = el("a", { href: URL.createObjectURL(new Blob([icsText()], { type: "text/calendar;charset=utf-8" })), download: "simply-fitness-workout-days.ics" });
      document.body.appendChild(a); a.click(); a.remove();
      $("days-msg").textContent = "Calendar file made. Open it from your downloads to add the event. If you change your days later, delete the old event first.";
    } catch (e) { $("days-msg").textContent = "Couldn't make the calendar file on this browser."; }
  });
  renderDays();

  /* ---------- best sets (Build your own history) ---------- */
  function better(c, o) {
    if (c.w !== o.w) return c.w > o.w;
    if (c.w) return c.kg > o.kg || (c.kg === o.kg && c.reps > o.reps);
    return c.time ? c.time_s > o.time_s : c.reps > o.reps;
  }
  function bestOf(list) { // oldest first, so a tie keeps the date it was first reached
    var b = {};
    for (var k = list.length - 1; k >= 0; k--) {
      var e = list[k]; if (e.kind !== "custom" || !Array.isArray(e.sets)) continue;
      e.sets.forEach(function (s) {
        if (!app.EX[s.id]) return;
        var c = s.kg != null ? { w: 1, kg: s.kg, reps: s.reps || 0 } : s.reps != null ? { w: 0, reps: s.reps } : s.time_s != null ? { w: 0, time: 1, time_s: s.time_s } : null;
        if (!c) return; c.date = e.date;
        if (!b[s.id] || (!!b[s.id].time === !!c.time && better(c, b[s.id]))) b[s.id] = c;
      });
    }
    return b;
  }
  function bestText(id, c) {
    var x = app.EX[id], side = x.sides ? " each side" : "";
    return c.w ? app.setup.showW(c.kg) + " × " + c.reps + side : c.time ? c.time_s + "s" + side : c.reps + (c.reps === 1 ? " rep" : " reps") + side;
  }
  function renderBests() {
    var b = bestOf(state.history), ids = Object.keys(b).sort(function (p, q) { return t(b[q]) - t(b[p]); }), ul = $("best-list");
    ul.innerHTML = ""; $("best-count").textContent = ids.length ? "· " + ids.length + (ids.length === 1 ? " move" : " moves") : "";
    if (!ids.length) { ul.appendChild(el("li", null, "Log a Build your own workout and your best sets show up here.")); return; }
    var MAX = 10, all = !!renderBests.all; // capped list: the 10 newest bests, with a button for the rest
    ids.slice(0, all ? ids.length : MAX).forEach(function (id) {
      var li = el("li"), left = el("div");
      left.appendChild(el("div", null, app.EX[id].name));
      left.appendChild(el("small", null, new Date(b[id].date).toLocaleDateString(undefined, { month: "short", day: "numeric" })));
      li.appendChild(left); li.appendChild(el("b", null, bestText(id, b[id]))); ul.appendChild(li);
    });
    if (ids.length > MAX) {
      var more = el("button", { type: "button", class: "linkbtn" }, all ? "Show fewer" : "Show all " + ids.length);
      more.addEventListener("click", function () { renderBests.all = !all; renderBests(); });
      var li2 = el("li", { class: "best-more" }); li2.appendChild(more); ul.appendChild(li2);
    }
  }
  /* Chat & Safety 24 Dec (C.texts.rules.new_best): holds count up to 60 s (120 s each-side), reps up to 20,
     and no New best for an Easier-week workout or one rated Too hard (that rating clears it on the done screen). */
  function withinCap(s) {
    var x = app.EX[s.id]; if (!x) return false;
    if (s.time_s != null && s.reps == null) return s.time_s <= (x.sides === "switch" ? 120 : 60);
    return s.reps == null || s.reps <= 20;
  }
  function newBests(entry) { // moves done before that beat their old best (a first try isn't a "best")
    if (entry.kind !== "custom" || entry.easy) return [];
    var capped = { kind: "custom", date: entry.date, sets: (entry.sets || []).filter(withinCap) };
    var old = bestOf(state.history.filter(function (e) { return e !== entry; })), now = bestOf([capped]);
    return Object.keys(now).filter(function (id) { return old[id] && !!old[id].time === !!now[id].time && better(now[id], old[id]); })
      .map(function (id) { return app.EX[id].name + " " + bestText(id, now[id]); });
  }

  /* ---------- Easier week ---------- */
  function ctx() {
    var tooHard = 0, noHit = 0, first = state.history[state.history.length - 1];
    for (var i = 0; i < state.history.length; i++) { var e = state.history[i]; if (e.easy) continue; if (e.rating === "hard") tooHard++; else break; }
    for (var j = 0; j < state.history.length; j++) {
      var c = state.history[j]; if (c.kind !== "custom" || !c.auto || c.easy) continue;
      if ((c.changes || []).some(function (x) { return x.up; })) break; noHit++;
    }
    var since = Math.max(first ? t(first) : 0, state.easyEndedAt ? new Date(state.easyEndedAt).getTime() : 0);
    if (D.first_weeks && app.firstWeeks()) { tooHard = 0; noHit = 0; } // first 2 weeks: each Too hard already steps down (D.first_weeks.easier_week_skip); very sore still counts
    return { health_blocked: !app.screenedOk(), last_stopped: lastStopped(), comeback_due: comebackDue(), active: easyOn(),
      too_hard_in_a_row: tooHard, very_sore_last_7_days: (state.soreDates || []).filter(function (d) { return Date.now() - new Date(d).getTime() < E.signs.very_sore_within_days * DAY; }).length,
      no_hit_in_a_row: noHit, active_weeks_since: activeWeeks(since), weeks_since_start: first ? Math.floor((Date.now() - t(first)) / (7 * DAY)) : 0 };
  }
  function offer() {
    if (!E) return null;
    var h = state.history[0];
    if (state.easySkipAt && (!h || t(h) <= new Date(state.easySkipAt).getTime())) return null; // "Not now": ask again after the next workout
    return E.offer(ctx());
  }
  /* Called with every workout kept in history, before it is rated. */
  function logged(entry) {
    var prev = state.history[1], nb = newBests(entry);
    if (nb.length) entry.bests = nb;
    if (prev && t(entry) - t(prev) >= BACK_DAYS * DAY) entry.back = true;
    if (entry.easy && state.easy) {
      state.easy.left--;
      if (state.easy.left <= 0) { state.easy = null; state.easyEndedAt = new Date().toISOString(); state.easyAfter = true; }
    }
    app.save();
  }

  /* ---------- start screen: weekly count, then at most one card ---------- */
  function card(text, yes, no, cls) {
    var c = el("div", { class: "card " + (cls || "") }); c.appendChild(el("p", null, text));
    var row = el("div", { class: "two" });
    if (yes) { var a = el("button", { type: "button", class: "btn primary" }, yes[0]); a.addEventListener("click", yes[1]); row.appendChild(a); }
    if (no) { var b = el("button", { type: "button", class: "btn" }, no[0]); b.addEventListener("click", no[1]); row.appendChild(b); }
    if (yes || no) c.appendChild(row);
    return c;
  }
  function renderHome() { // -> true if a card is showing, so the welcome-back notice stays hidden (one message at a time)
    var w = $("home-week"), box = $("home-card"), weeks = activeWeeks(), dl = dayLine();
    w.innerHTML = ""; w.appendChild(el("b", null, weekText())); if (weeks) w.appendChild(el("span", { class: "hint" }, " · " + weeks + (weeks === 1 ? " week" : " weeks") + " active"));
    var dd = el("div", { class: "hint" }, dl ? dl + " " : "");
    var pick = el("button", { type: "button", class: "linkbtn" }, dl ? "Change" : "Pick your days");
    pick.addEventListener("click", function () { app.show("settings"); var c = $("days-card"); if (c && c.scrollIntoView) c.scrollIntoView(); });
    dd.appendChild(pick); w.appendChild(dd);
    box.innerHTML = "";
    if (app.setup.pregnant()) box.appendChild(el("p", { class: "notice" }, app.setup.pregNote));
    if (state.easyAfter) { box.appendChild(card(E.text.after)); state.easyAfter = false; app.save(); return true; }
    if (easyOn()) { box.appendChild(card(E.text.during + " " + state.easy.left + (state.easy.left === 1 ? " workout" : " workouts") + " to go.", null, ["Stop the easier week", function () { state.easy = null; state.easyEndedAt = new Date().toISOString(); app.save(); app.show("home"); }], "easy")); return true; }
    if (reviewDue()) { box.appendChild(reviewCard()); return true; } // before the comeback card: "New week, fresh start" covers it (one card at a time)
    if (comebackDue()) {
      var h = state.history[0];
      box.appendChild(card(gapDays() >= LIGHTER_DAYS ? "Welcome back. We'll start a little lighter today." : "Good to see you. Want a 30-minute session today?",
        ["Open the 30-minute workout", function () { app.openGuided(30); }], ["Not now", function () { state.comebackSkip = h.date; app.save(); app.show("home"); }]));
      return true;
    }
    var o = offer();
    if (o) box.appendChild(card(o === "signs" ? (app.CHAT.texts && app.CHAT.texts.easier_offer) || E.text.offer : E.text.offer_six_weeks,
      [E.text.yes, function () { state.easy = { left: E.workouts, at: new Date().toISOString() }; state.easySkipAt = null; app.save(); app.show("home"); }],
      [E.text.no, function () { state.easySkipAt = new Date().toISOString(); app.save(); app.show("home"); }]));
    return !!o;
  }

  /* ---------- weekly review card (Researcher 28 Dec: logging plus a goal review; Michie 2009, Silva 2018) ----------
     First open of a new week (Mon–Sun), only with workout days picked and at least one week of use. Not after a health-check block,
     a "Something feels wrong" stop, or in an Easier week. Never shows "0 of 2". Once a week; any button closes it. */
  function lastWeekCount() { var m = monday(Date.now()), p = m - 7 * DAY; return state.history.filter(function (e) { return t(e) >= p && t(e) < m; }).length; }
  function reviewDue() {
    var m = monday(Date.now()), first = state.history[state.history.length - 1];
    if (!days().length || !first || t(first) >= m || state.reviewWeek === m) return false;
    return app.screenedOk() && !lastStopped() && !easyOn();
  }
  function dayNames() { var d = days().map(function (i) { return DAYS[i]; }); return d.length > 1 ? d.slice(0, -1).join(", ") + " and " + d[d.length - 1] : d[0]; }
  function reviewCard() {
    var m = monday(Date.now()), n = lastWeekCount(), g = goal(), c = el("div", { class: "card review" }), row = el("div", { class: "three" });
    function close(f) { return function () { state.reviewWeek = m; if (comebackDue()) state.comebackSkip = state.history[0].date; if (f) f(); app.save(); app.show("home"); }; }
    function b(label, f, primary) { var x = el("button", { type: "button", class: "btn " + (primary ? "primary" : "") }, label); x.addEventListener("click", close(f)); row.appendChild(x); }
    function toDays() { setTimeout(function () { app.show("settings"); var k = $("days-card"); if (k && k.scrollIntoView) k.scrollIntoView(); }, 0); }
    if (n >= g) { c.appendChild(el("p", null, "Last week: " + n + " of " + g + (g === 1 ? " workout" : " workouts") + ". Nice and steady. This week: " + dayNames() + ".")); b("Keep my plan", null, true); }
    else if (n) {
      c.appendChild(el("p", null, "Last week: " + n + " of " + g + " workouts. Every workout counts. Want to keep " + g + " this week, or set " + n + " for now?"));
      b("Keep " + g, null, true); b("Set " + n + " for now", function () { state.weekGoal = n; }); b("Change my days", toDays);
    } else {
      c.appendChild(el("p", null, "New week, fresh start. What would fit this week?"));
      var RL = (app.CHAT.texts || {}).review_lighter; // Chat & Safety 29 Dec: the card hides the welcome-back notice, so say the step went down
      if (RL && state.history[0] && gapDays() >= LIGHTER_DAYS) c.appendChild(el("p", { class: "hint" }, RL));
      b("Keep my days", null, true); b("Just 1 workout", function () { state.weekGoal = 1; }); b("A 30-minute one", function () { setTimeout(function () { app.openGuided(30); }, 0); });
    }
    c.appendChild(row);
    return c;
  }

  /* ---------- "How your plan works" (Programmer, 23 Dec) ---------- */
  function planCard(box) {
    var H = PLAN.how_it_works; box.innerHTML = ""; if (!H) { box.hidden = true; return box; }
    box.hidden = false; box.appendChild(el("h3", null, H.title));
    var ul = el("ul"); H.lines.forEach(function (l) { ul.appendChild(el("li", null, l)); });
    if (app.moderateOnly()) ul.appendChild(el("li", null, H.moderate_line));
    if (D.workouts.some(function (w) { return w.variant === "B"; })) ul.appendChild(el("li", null, "Workouts take turns between Starter A and Starter B. Same step for both.")); // Programmer 26 Dec
    var safety = (app.CHAT.texts || {}).plan_safety_line; if (safety) ul.appendChild(el("li", { class: "plan-safety" }, safety)); // Chat & Safety 24 Dec: line 8
    box.appendChild(ul); box.appendChild(el("p", { class: "hint" }, H.source));
    return box;
  }
  $("pr-how").addEventListener("click", function () { var c = planCard(el("div")); c.removeChild(c.firstChild); app.howTo.sheet(PLAN.how_it_works.title, [c]); });

  /* ---------- backup and restore (a file the person keeps; nothing leaves the phone otherwise) ---------- */
  var MARK = "simply-fitness-backup";
  $("bk-save").addEventListener("click", function () {
    try {
      var data = JSON.stringify({ app: MARK, v: 1, at: new Date().toISOString(), state: state }, null, 1);
      var a = el("a", { href: URL.createObjectURL(new Blob([data], { type: "application/json" })), download: "simply-fitness-backup-" + new Date().toISOString().slice(0, 10) + ".json" });
      document.body.appendChild(a); a.click(); a.remove();
      $("bk-msg").textContent = "Backup saved to your downloads: " + state.saved.length + " saved workouts and " + state.history.length + " history entries.";
    } catch (e) { $("bk-msg").textContent = "Couldn't make the backup file on this browser."; }
  });
  $("bk-load").addEventListener("click", function () { $("bk-file").value = ""; $("bk-file").click(); });
  $("bk-file").addEventListener("change", function () {
    var f = $("bk-file").files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      var b; try { b = JSON.parse(r.result); } catch (e) { b = null; }
      if (!b || b.app !== MARK || !b.state || typeof b.state !== "object" || !Array.isArray(b.state.history) || !Array.isArray(b.state.saved)) { $("bk-msg").textContent = "That isn't a Simply Fitness backup file."; return; }
      if (!window.confirm("Replace what's on this phone with the backup from " + new Date(b.at).toLocaleDateString() + "? (" + b.state.saved.length + " saved workouts, " + b.state.history.length + " history entries)")) return;
      /* Chat & Safety 24 Dec (C.texts.rules.restore): keep this phone's health check, so an old backup can't undo a block.
         If this phone has no health check, none comes from the file either, and the check is asked before any workout. */
      var KEEP = ["screened", "screenAnswers", "screenedAt", "screenVersion", "screenResult", "pregnant", "pregAsked"] /* + screenResult: it holds the block itself */, mine = {}, base = app.defaults();
      KEEP.forEach(function (k) { mine[k] = state.hasOwnProperty(k) ? state[k] : base[k]; });
      Object.keys(state).forEach(function (k) { delete state[k]; });
      Object.assign(state, b.state, mine); state.session = null;
      state.notice = mine.screened ? ((app.CHAT.texts || {}).restore_keep_check || "Your health check answers on this phone were kept.") : "";
      if (!app.save()) { $("bk-msg").textContent = "Couldn't save. Your browser may be in private mode or out of space."; return; }
      location.reload();
    };
    r.readAsText(f);
  });

  return { goal: goal, reviewDue: reviewDue, lastWeekCount: lastWeekCount, renderHome: renderHome, renderBests: renderBests, renderDays: renderDays, icsText: icsText, bestOf: bestOf, planCard: planCard, easyOn: easyOn, logged: logged, weekCount: thisWeek, activeWeeks: activeWeeks, ctx: ctx, offer: offer, comebackDue: comebackDue };
};
