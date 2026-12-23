/* Simply Fitness: weekly count, comeback card, Easier week, "How your plan works" and backup.
 * Researcher 21 Dec (retention rules), 22 Dec (Easier week); Programmer 23 Dec (data/easier-week-v1.js); Chat & Safety 22 Dec (comeback_card_rule).
 * state.easy = null | { left: workouts still to go, at } · state.easyEndedAt · state.easyAfter (show "Easier week done" once)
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
  function weekText() {
    var n = thisWeek();
    return n >= TARGET ? "Week done. Anything more is a bonus." : n ? n + " of " + TARGET + " this week" : "Aim for " + TARGET + " workouts this week. Pick your days.";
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
    var prev = state.history[1];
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
  function renderHome() { // -> true if a card took the place of the welcome-back notice
    var w = $("home-week"), box = $("home-card"), weeks = activeWeeks();
    w.innerHTML = ""; w.appendChild(el("b", null, weekText())); if (weeks) w.appendChild(el("span", { class: "hint" }, " · " + weeks + (weeks === 1 ? " week" : " weeks") + " active"));
    box.innerHTML = "";
    if (app.setup.pregnant()) box.appendChild(el("p", { class: "notice" }, app.setup.pregNote));
    if (state.easyAfter) { box.appendChild(card(E.text.after)); state.easyAfter = false; app.save(); return false; }
    if (easyOn()) { box.appendChild(card(E.text.during + " " + state.easy.left + (state.easy.left === 1 ? " workout" : " workouts") + " to go.", null, ["Stop the easier week", function () { state.easy = null; state.easyEndedAt = new Date().toISOString(); app.save(); app.show("home"); }], "easy")); return false; }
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
    return false;
  }

  /* ---------- "How your plan works" (Programmer, 23 Dec) ---------- */
  function planCard(box) {
    var H = PLAN.how_it_works; box.innerHTML = ""; if (!H) { box.hidden = true; return box; }
    box.hidden = false; box.appendChild(el("h3", null, H.title));
    var ul = el("ul"); H.lines.forEach(function (l) { ul.appendChild(el("li", null, l)); });
    if (app.moderateOnly()) ul.appendChild(el("li", null, H.moderate_line));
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
      Object.keys(state).forEach(function (k) { delete state[k]; });
      Object.assign(state, b.state); state.session = null;
      if (!app.save()) { $("bk-msg").textContent = "Couldn't save. Your browser may be in private mode or out of space."; return; }
      location.reload();
    };
    r.readAsText(f);
  });

  return { renderHome: renderHome, planCard: planCard, easyOn: easyOn, logged: logged, weekCount: thisWeek, activeWeeks: activeWeeks, ctx: ctx, offer: offer, comebackDue: comebackDue };
};
