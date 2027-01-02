/* Simply Fitness: Build your own (library, builder, saved workouts) and its player with the rest stopwatch.
 * Workout: { id, name, warm, cool, goal, auto, items: [{ id, sets, mode: "reps"|"time", reps, time_s }] }
 * Pick for me (auto) also keeps per item: goal (last tuned for), lo (bottom of the rep range it was tuned to),
 *   rung (0-2, place on GOALS.bodyweight_ladder), tip (what to change this time, from the last session).
 * Uses SF_DATA.builder and the per-move fields from data/library-v0.4.js. */
window.SF_CUSTOM = function (app) {
  "use strict";
  var $ = app.$, el = app.el, fmt = app.fmt, EX = app.EX, B = app.DATA.builder, state = app.state, NO = B.nudge_over;
  var GROUP = {}; B.groups.forEach(function (g) { GROUP[g[0]] = g[1]; });
  var LIMIT = { sets: [1, 10, 1], reps: [1, 50, 1], time_s: [10, 300, 5] }; // min, max, step
  var LEAD_S = 5, AWAY_S = 1200, RESUME_H = 6; // get-in-position countdown; auto-pause after a 20 min gap; how long an interrupted workout can be resumed
  var group = B.groups[0][0];
  var SU = app.setup, GOALS = app.DATA.goals, GYM = app.DATA.gym || {};

  function btn(label, cls, fn, aria) { var b = el("button", { type: "button", class: "btn small " + (cls || "") }, label); if (aria) b.setAttribute("aria-label", aria); b.addEventListener("click", fn); return b; }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function clamp(k, v) { var l = LIMIT[k]; v = Math.round(Number(v)); return isFinite(v) ? Math.max(l[0], Math.min(l[1], v)) : l[0]; }

  /* Every goal dose knows if we're in the first 14 days (Programmer 29 Dec: strength-bw-v1 reads ctx.firstWeeks). */
  function gdose(id, goal, ctx) { ctx = ctx || {}; ctx.firstWeeks = !!(app.firstWeeks && app.firstWeeks()); return GOALS.dose(id, goal, ctx); }
  function sbwOn(id, goal) { return !!(GOALS.sbw && GOALS.sbw.applies(id, goal, { gym: SU.gym() })); } // bodyweight Strength (strength-bw-v1)
  /* ---------- rules ---------- */
  function allowed(id) { return EX[id].level !== "harder" || app.harderUnlocked(); }
  function visible(id) { return SU.available(id) && (EX[id].level !== "harder" || !app.moderateOnly()); } // moderate-only users never see harder moves; gym moves need the gym track and ticked equipment
  function swapsOf(id) { var x = EX[id]; return (x.alternatives || []).concat(SU.gym() ? x.gym_alternatives || [] : []).filter(visible); }
  function loaded(id) { return !!(EX[id].load && SU.gym()); } // log a weight for this move
  /* ---------- goals: "Pick for me" / "I'll set my own" (Researcher's schemes, Programmer's data/goals-v1*.js) ---------- */
  /* Sessions logged for this move under this goal. "Too hard" ones don't count, so nobody leaves the learning sessions on a bad day. */
  function sessionsOf(id, goal) {
    return state.history.filter(function (e) { return e.kind === "custom" && e.goal === goal && e.rating !== "hard" && !e.easy && e.sets.some(function (x) { return x.id === id; }); }).length;
  }
  function doseOf(w, it) { // the goal's dose for this move, or null (no goal, cardio, stretches, or the person switched reps/time)
    if (!w.goal || !GOALS[w.goal]) return null;
    var d = gdose(it.id, w.goal, { gym: SU.gym(), sessions: sessionsOf(it.id, w.goal) });
    return d && !!d.timed === (it.mode === "time") ? d : null;
  }
  function scheme(w, it) { var d = doseOf(w, it); return d && !d.timed ? d : null; } // moves counted in reps only
  function restText(r) { return r[1] >= 120 ? r[0] / 60 + "–" + r[1] / 60 + " min" : r[0] + "–" + r[1] + "s"; }
  function range(r) { return r[0] + "–" + r[1]; }
  var FW = app.DATA.first_weeks;
  function effortText(g) { return String(FW && app.firstWeeks() ? FW.text.effort : g.effort).replace(/\.\s*$/, ""); } // Programmer 28 Dec: first 2 weeks, about 4 reps left
  function applyGoal(w) { // Pick for me: keep sets, and the rep target's range, in line with the goal. plan() moves the target inside it.
    if (!w.auto || !GOALS[w.goal]) return false;
    var before = JSON.stringify(w.items);
    w.items.forEach(function (it) {
      var d = scheme(w, it); if (!d) return;
      var lo = d.rep_range[0], hi = d.rep_range[1];
      if (d.progression === "strength_gym" && [10, 12].indexOf(it.cap) >= 0) hi = it.cap; // big next weight: reps go past 8 first (strength-gym-v1)
      if (it.goal !== w.goal) { it.reps = d.start_reps; it.rung = 0; it.tip = null; }
      else if (it.lo != null && it.lo !== lo) it.reps = d.start_reps; // learning sessions finished (or restarted): new range
      it.sets = d.sets; it.reps = Math.max(lo, Math.min(hi, it.reps)); it.goal = w.goal; it.lo = lo;
    });
    return JSON.stringify(w.items) !== before;
  }
  function ladderText(it, goal) { // how to do the reps at this rung: slow lowering, then a pause as well (Strength bodyweight: 2 s pause)
    var L = sbwOn(it.id, goal) && GOALS.strength_ladder ? GOALS.strength_ladder : GOALS.bodyweight_ladder;
    return L.slice(1, 1 + (it.rung || 0)).map(function (x) { return x.text; }).join(" ");
  }
  function warmups(w) { return w.goal ? GOALS.warmups(w.items, w.goal, { gym: SU.gym(), sessions: function (id) { return sessionsOf(id, w.goal); } }) : []; }
  function warmupText(u, kg) { // u = one warm-up set, kg = the working weight
    var n = u.pct && kg != null ? GOALS.warmupWeight(SU.toUnits(kg), u.pct, state.units) : null;
    return (u.pct ? "" : EX[u.id].name + ": ") + u.text + (n ? " (" + n + " " + state.units + ")" : "") + (EX[u.id].sides ? ", each side" : "");
  }
  function layoffNow(id) { var l = SU.lastSessions(id, 1)[0]; return !!l && loaded(id) && Date.now() - new Date(l.date).getTime() >= GOALS.rules.layoff_days * 864e5; }
  function newItem(id, sets) {
    var d = EX[id].defaults;
    return { id: id, sets: sets || d.sets, mode: d.mode, reps: d.reps || 10, time_s: d.time_s || 30 };
  }
  /* A copy that is safe to show or start now: unknown moves dropped, harder moves the user can't use replaced by the nearest easier one. */
  function goalOk(g) { return GOALS[g] && !(g === "strength" && app.moderateOnly()) ? g : null; } // Chat & Safety, 22 Dec: Strength is off for moderate-only users
  function safe(w) {
    var g = goalOk(w.goal) || (w.goal === "strength" && GOALS.hypertrophy ? "hypertrophy" : null);
    var out = { id: w.id, name: String(w.name || "").slice(0, 40), warm: w.warm !== false, cool: w.cool !== false, goal: g, auto: !!w.auto && !!g, items: [], changed: [], goalChanged: !!w.goal && g !== w.goal };
    (w.items || []).forEach(function (it) {
      if (!it || !EX[it.id]) return;
      var id = it.id; while (id && !allowed(id)) id = EX[id].easier;
      if (id && SU.pregHidden(id)) id = SU.pregSwap(id); // pregnancy mode: the standing or seated swap
      if (id && !visible(id)) id = swapsOf(id).filter(function (a) { return allowed(a) && !EX[a].gym; })[0] || null; // gym move the user can't use now: nearest bodyweight swap
      if (!id) return;
      var n = id === it.id ? { id: id, sets: it.sets, mode: it.mode === "time" ? "time" : "reps", reps: it.reps, time_s: it.time_s, goal: it.goal, lo: it.lo, rung: Math.max(0, Math.min(2, Math.floor(it.rung) || 0)), tip: typeof it.tip === "string" ? it.tip : null, cap: [8, 10, 12].indexOf(it.cap) >= 0 ? it.cap : null, next_w: Number(it.next_w) > 0 && Number(it.next_w) < 2000 ? Number(it.next_w) : null } : newItem(id, it.sets);
      for (var k in LIMIT) n[k] = clamp(k, n[k]);
      if (id !== it.id) out.changed.push(id);
      out.items.push(n);
    });
    applyGoal(out);
    return out;
  }
  function changedText(w) { return (w.goalChanged ? (app.CHAT.texts ? app.CHAT.texts.strength_moderate : "Strength is off for you.") + " " : "") + changedText2(w); }
  function changedText2(w) { return w.changed.length ? "Some moves are off for you right now (harder moves, or equipment you don't have), so we swapped in: " + w.changed.map(function (id) { return EX[id].name; }).join(", ") + "." : ""; }
  function restOf(id) { return EX[id].suggested_rest_s || 0; }
  function workSec(it) { return it.mode === "time" ? it.time_s : it.reps * B.seconds_per_rep * (EX[it.id].sides ? 2 : 1); }
  function part(type) { return app.DATA.workouts[0].blocks.filter(function (b) { return b.type === type; })[0].steps; }
  function partSec(type) { return part(type).reduce(function (a, s) { return a + s.work_s; }, 0); }
  function estimate(w) { // Researcher's formula: sets × (work + rest) + warm-up and cool-down
    return w.items.reduce(function (a, it) { var d = w.auto && scheme(w, it); return a + it.sets * (workSec(it) + (d ? d.rest_s[0] : restOf(it.id))); }, 0)
      + warmups(w).reduce(function (a, x) { return a + x.sets.reduce(function (b, u) { return b + u.reps * B.seconds_per_rep * (EX[u.id].sides ? 2 : 1) + u.rest_s; }, 0); }, 0) + (w.warm ? partSec("warmup") : 0) + (w.cool ? partSec("cooldown") : 0);
  }
  function setCount(w) { return w.items.reduce(function (a, it) { return a + it.sets; }, 0); }
  function dose(it) {
    var s = EX[it.id].sides;
    if (it.mode === "reps") return plural(it.reps, "rep") + (s ? " each side" : "");
    return it.time_s + "s" + (s === "switch" ? " (" + Math.round(it.time_s / 2) + "s each side)" : "");
  }
  function cues(it) { return EX[it.id].cues.map(function (c) { return it.mode === "reps" && c === B.switch_cue ? B.switch_cue_reps : c; }); }
  function meta(id) {
    var x = EX[id];
    var need = SU.needs(id);
    return [x.position[0].toUpperCase() + x.position.slice(1), need.length ? "Needs: " + need.join(", ") : "No equipment"].join(" · ");
  }
  function recentGroups() { // strength groups worked in the last 48 hours (Researcher, 18 Dec: ACSM)
    var out = {};
    state.history.forEach(function (e) {
      if (Date.now() - new Date(e.date).getTime() > 48 * 36e5) return;
      if (e.kind !== "custom") { if (e.minutes >= 10) ["legs", "glutes", "push", "pull", "core"].forEach(function (g) { out[g] = 1; }); }
      else e.sets.forEach(function (s) { if (EX[s.id]) out[EX[s.id].muscle_groups[0]] = 1; });
    });
    return out;
  }
  function nudges(w) {
    var out = [], min = estimate(w) / 60, per = {};
    if (w.items.length > NO.exercises) out.push("That's " + w.items.length + " exercises. " + NO.exercises + " or fewer is plenty for one workout.");
    w.items.forEach(function (it) { var g = EX[it.id].muscle_groups[0]; if (g !== "cardio" && g !== "mobility") per[g] = (per[g] || 0) + it.sets; });
    var many = w.items.filter(function (it) { return it.sets > NO.sets_per_exercise; });
    if (many.length) out.push("2 or 3 sets per exercise is enough for most beginners. You have more on: " + many.map(function (it) { return EX[it.id].name; }).join(", ") + ".");
    Object.keys(per).forEach(function (g) { if (per[g] > NO.sets_per_group) out.push(GROUP[g] + " has " + per[g] + " sets. More than " + NO.sets_per_group + " in one day adds little."); });
    if (setCount(w) > NO.total_sets) out.push("That's " + setCount(w) + " sets in all. Most people do well with 12 to 18.");
    if (min > NO.total_min_strong) out.push("This is a very long workout (over " + NO.total_min_strong + " minutes). Splitting it over two days is a better plan.");
    else if (min > NO.total_min) out.push("This is over an hour. 30 to 45 minutes is a good place to start.");
    var longHold = w.items.filter(function (it) { var g = EX[it.id].muscle_groups[0]; return it.mode === "time" && g !== "cardio" && g !== "mobility" && it.time_s > (EX[it.id].sides === "switch" ? 120 : 60); });
    if (longHold.length) out.push("Over a minute is a long time for one set of: " + longHold.map(function (it) { return EX[it.id].name; }).join(", ") + ". Stop when your form slips, and keep breathing.");
    var manyReps = w.items.filter(function (it) { return it.mode === "reps" && it.reps > 20; });
    if (manyReps.length) out.push("Over 20 reps is a lot for: " + manyReps.map(function (it) { return EX[it.id].name; }).join(", ") + ". 8 to 12 slow reps is a good target.");
    var recent = recentGroups(), again = Object.keys(per).filter(function (g) { return recent[g]; });
    if (again.length) out.push("You worked " + again.map(function (g) { return GROUP[g]; }).join(", ") + " in the last day or so. Give them about 48 hours before working them hard again.");
    /* Builder frequency tip (Team Hub priority; Researcher 25 Dec, Schoenfeld 2019): weekly sets matter more than how they're split.
       "I'll set my own" shows this inside the weekly box instead. */
    if (!(w.goal && !w.auto)) Object.keys(per).forEach(function (g) { if (per[g] >= 6 && per[g] <= NO.sets_per_group) out.push(GROUP[g] + " has " + per[g] + " sets in this workout. " + oneDayTip()); });
    if (pickedDays() >= 4) out.push("With " + pickedDays() + " workout days, an upper/lower split (upper body one day, legs and glutes the next) keeps each muscle at about two days a week. Full-body still works.");
    if (w.items.some(function (it) { return it.id === "negative_pullup"; }) && slowLowerYesterday()) out.push("You did slow-lowering pull-ups yesterday or today. Leave a day between them: they can make you sore at first."); // Researcher 26 Dec
    var WC = app.DATA.warm_cool || null; // Programmer + Researcher 1 Jan (warm-cool-v1)
    if (!w.warm && w.items.length) out.push("The warm-up is off. Please do a few easy minutes first, so your heart and muscles can ease in." + (WC ? " " + WC.texts.no_warm_why : ""));
    if (!w.cool && w.items.length) out.push(WC ? WC.texts.no_cool_tip : "The cool-down is off. Stopping suddenly can make you lightheaded, so walk slowly for a few minutes at the end.");
    if (w.warm !== undefined && WC && WC.longHolds(w.items).length) out.push(WC.texts.long_hold_tip);
    return out;
  }

  /* ---------- weekly sets per muscle, for "I'll set my own" (Researcher 24 + 25 Dec; Programmer's helpers-v1) ----------
     Mon–Sun, working sets only (warm-ups aren't logged; Easier-week sets don't count). Main group 1, each helper ½. Nudges only, never blocks. */
  var WS = GOALS.weekly_sets || { hypertrophy: { start: [4, 6], aim: 10, nudge_above: 20 }, strength: { start: [4, 6], aim: [5, 9], nudge_above: 10 }, start_weeks: 4 };
  var WR = app.DATA.weekly_count_rules || { helper_weight: 0.5, skip_primary: ["cardio", "mobility"], main_lift_type: "compound" };
  function mondayMs() { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
  function dayKey(ms) { var d = new Date(ms); return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); }
  function addTo(per, k, n, day) { var p = per[k] || (per[k] = { n: 0, days: {} }); p.n += n; p.days[day] = 1; }
  function addWeeklySets(per, lifts, id, n, day) {
    var x = EX[id]; if (!x || !x.muscle_groups || !x.muscle_groups.length) return;
    var g = x.muscle_groups[0]; if (WR.skip_primary.indexOf(g) !== -1) return;
    addTo(per, g, n, day);
    (x.helpers || []).forEach(function (h) { addTo(per, h, n * WR.helper_weight, day); });
    if (x.goal_type === WR.main_lift_type) addTo(lifts, id, n, day);
  }
  function weekSets(w) { // this week's logged sets plus this workout's planned sets ("next" = the day you do it)
    var mon = mondayMs(), per = {}, lifts = {};
    state.history.forEach(function (e) {
      var ms = new Date(e.date).getTime();
      if (e.kind !== "custom" || e.easy || ms < mon || !Array.isArray(e.sets)) return;
      e.sets.forEach(function (x) { addWeeklySets(per, lifts, x.id, 1, dayKey(ms)); });
    });
    w.items.forEach(function (it) { addWeeklySets(per, lifts, it.id, it.sets, "next"); });
    return { per: per, lifts: lifts };
  }
  function halves(n) { var f = Math.floor(n), h = n % 1 ? "½" : ""; return f ? f + h : h || "0"; }
  function firstMonth() { // no Build your own workout older than 4 weeks yet
    var old = Date.now() - WS.start_weeks * 7 * 864e5;
    return !state.history.some(function (e) { return e.kind === "custom" && new Date(e.date).getTime() < old; });
  }
  var ONE_DAY = "Splitting these sets over two days works just as well and is easier to recover from.";
  function pickedDays() { return (Array.isArray(state.days) ? state.days : []).length; }
  function oneDayTip() { return pickedDays() >= 2 ? ONE_DAY.replace(/\.$/, ", like on your next workout day.") : ONE_DAY; } // Researcher 26 Dec tweak
  function slowLowerYesterday() {
    var y = new Date(); y.setHours(0, 0, 0, 0); y = y.getTime() - 864e5;
    return state.history.some(function (e) { return e.kind === "custom" && new Date(e.date).getTime() >= y && (e.sets || []).some(function (x) { return x.id === "negative_pullup"; }); });
  }
  function weeklyLines(w) {
    var ws = weekSets(w), out = [], early = firstMonth(), T = app.CHAT.texts || {};
    var high = T.weekly_high || "That's a lot. Past about 20 sets a week, extra sets add little and leave you sorer. You could trim a few.";
    function oneDay(p) { return p.n >= 6 && Object.keys(p.days).length === 1 ? " " + oneDayTip() : ""; }
    if (w.goal === "strength") {
      Object.keys(ws.lifts).forEach(function (id) {
        var p = ws.lifts[id], n = p.n, S = WS.strength;
        var m = n > S.nudge_above ? "That's a lot for one lift. " + S.aim[0] + "–" + S.aim[1] + " sets a week is plenty." : n <= 2 ? "Even 1–2 sets count. Add a set if you have time."
          : early ? "A good start is " + S.start[0] + "–" + S.start[1] + " a week for your first month." : "Strength: " + S.aim[0] + "–" + S.aim[1] + " sets of each main lift a week, over 2 or more days.";
        out.push(EX[id].name + " this week: " + halves(n) + (n === 1 ? " set. " : " sets. ") + m + oneDay(p));
      });
    }
    B.groups.forEach(function (g) {
      var p = ws.per[g[0]]; if (!p || !p.n) return; // only muscles trained: never a zero
      var n = p.n, H = WS.hypertrophy, m;
      if (w.goal === "strength") { if (n <= H.nudge_above) return; m = high; } // Strength counts per lift; per muscle only the high nudge
      else m = n > H.nudge_above ? high : n <= 2 ? "Even 1–2 sets count. Add a set if you have time." : early ? "A good start is " + H.start[0] + "–" + H.start[1] + " a week for your first month." : "Muscle size: about " + H.aim + " a week, over 2 workouts.";
      out.push(g[1] + " this week: " + halves(n) + (n === 1 ? " set. " : " sets. ") + m + (w.goal === "strength" ? "" : oneDay(p)));
    });
    return out;
  }

  /* ---------- draft and saved workouts ---------- */
  function blank() { return { id: null, name: "", warm: true, cool: true, items: [], dirty: false }; }
  function draft() { return state.draft || (state.draft = blank()); }
  function touch() { draft().dirty = true; app.save(); }
  function canDiscard() { var d = state.draft; return !d || !d.dirty || !d.items.length || window.confirm("Discard the changes you haven't saved?"); }
  function edit(w) { if (!canDiscard()) return; state.draft = copy(w); state.draft.dirty = false; app.save(); app.show("builder"); }
  function blockedNote() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-blocked]"), function (p) {
      p.hidden = app.screenedOk(); p.textContent = "You can plan a workout, but you can't start one yet. See the health check note on the first screen.";
    });
  }

  function renderHome() {
    var n = state.saved.length, d = state.draft;
    $("home-mine").hidden = !n; $("home-mine").textContent = "My workouts (" + n + ")";
    $("home-build").textContent = d && d.dirty && d.items.length ? "Keep building" : "Build a workout";
    var s = state.session, box = $("home-resume"), ok = s && s.v === 1 && Date.now() - s.savedAt < RESUME_H * 36e5;
    box.innerHTML = ""; box.hidden = !ok;
    if (s && !ok) { state.session = null; app.save(); }
    if (!ok) return;
    box.appendChild(el("b", null, "Workout in progress: " + s.name));
    box.appendChild(el("div", { class: "hint" }, plural(s.log.length, "set") + " done, " + fmt(s.total) + " so far"));
    var row = el("div", { class: "two" });
    var go = btn("Resume", "primary", resumeSession); go.disabled = !app.screenedOk(); row.appendChild(go);
    row.appendChild(btn("Finish here", "", function () { S = state.session; finish(false); }));
    box.appendChild(row);
  }
  $("home-build").addEventListener("click", function () { var d = state.draft; if (!d || !d.dirty || !d.items.length) state.draft = blank(); app.save(); app.show("builder"); });

  function renderMine() {
    blockedNote();
    var box = $("mine-list"); box.innerHTML = "";
    if (!state.saved.length) box.appendChild(el("p", { class: "hint" }, "Nothing saved yet."));
    state.saved.forEach(function (raw) {
      var w = safe(raw), c = el("div", { class: "card" });
      c.appendChild(el("h3", null, w.name));
      c.appendChild(el("div", { class: "hint" }, "About " + Math.round(estimate(w) / 60) + " min · " + plural(w.items.length, "exercise") + " · " + plural(setCount(w), "set")));
      c.appendChild(el("div", { class: "hint" }, w.items.map(function (it) { return EX[it.id].name; }).join(", ")));
      if (w.changed.length || w.goalChanged) c.appendChild(el("p", { class: "warn" }, changedText(w)));
      var row = el("div", { class: "three" }), go = btn("Start", "primary", function () { start(w); }, "Start " + w.name);
      go.disabled = !app.screenedOk() || !w.items.length;
      row.appendChild(go);
      row.appendChild(btn("Edit", "", function () { edit(raw); }, "Edit " + w.name));
      row.appendChild(btn("Delete", "", function () {
        if (!window.confirm("Delete \"" + w.name + "\"?")) return;
        state.saved = state.saved.filter(function (x) { return x.id !== raw.id; });
        if (state.draft && state.draft.id === raw.id) state.draft.id = null;
        app.save(); renderMine();
      }, "Delete " + w.name));
      c.appendChild(row); box.appendChild(c);
    });
  }
  $("mine-new").addEventListener("click", function () { edit(blank()); });

  /* ---------- builder ---------- */
  function stepper(it, key, label, text) {
    var l = LIMIT[key], box = el("div", { class: "stepper" }), name = EX[it.id].name;
    function go(d) { return function () { it[key] = clamp(key, it[key] + d * l[2]); touch(); renderBuilder(box.dataset.f + (d > 0 ? "+" : "-")); }; }
    box.dataset.f = draft().items.indexOf(it) + key;
    var a = btn("−", "", go(-1), "Less " + label + ", " + name), z = btn("+", "", go(1), "More " + label + ", " + name);
    a.dataset.f = box.dataset.f + "-"; z.dataset.f = box.dataset.f + "+";
    a.disabled = it[key] <= l[0]; z.disabled = it[key] >= l[1];
    box.appendChild(a); box.appendChild(el("span", null, text)); box.appendChild(z);
    return box;
  }
  function renderGoal(d) {
    var box = $("b-goal"); box.innerHTML = "";
    box.appendChild(el("b", null, "Sets and reps"));
    var seg = el("div", { class: "seg wide" });
    GOALS.list.concat([null]).forEach(function (g) {
      var b = el("button", { type: "button", "aria-pressed": String(d.goal === g) }, g ? GOALS[g].name : "No goal");
      if (g && !goalOk(g)) b.disabled = true;
      b.addEventListener("click", function () { d.goal = g; if (!g) d.auto = false; else if (d.auto == null) d.auto = true; touch(); renderBuilder(); });
      seg.appendChild(b);
    });
    box.appendChild(seg);
    if (app.moderateOnly() && app.CHAT.texts) box.appendChild(el("p", { class: "hint" }, app.CHAT.texts.strength_moderate));
    if (app.easyOn()) box.appendChild(el("p", { class: "notice" }, app.DATA.easier_week.text.during));
    if (!d.goal) { box.appendChild(el("p", { class: "hint" }, "Pick a goal and the app can set your sets, reps and rest, or recommend them.")); return; }
    var G = GOALS[d.goal], m = el("div", { class: "seg wide" }), rr = SU.gym() ? G.rep_range : G.bodyweight.rep_range;
    [[true, "Pick for me"], [false, "I'll set my own"]].forEach(function (o) {
      var b = el("button", { type: "button", "aria-pressed": String(!!d.auto === o[0]) }, o[1]);
      b.addEventListener("click", function () { d.auto = o[0]; touch(); renderBuilder(); });
      m.appendChild(b);
    });
    box.appendChild(m);
    box.appendChild(el("p", { class: "hint" }, G.name + ": big moves build up to " + G.sets + " sets of " + range(rr) + " reps, rest " + restText(G.rest_s) + ". " + effortText(G) + "."));
    box.appendChild(el("p", { class: "hint" }, d.auto ? "Your first " + G.learning.sessions + " sessions of each move use " + G.learning.sets + " sets. After each workout, the app adjusts your reps and tells you what changed and why." : "Your numbers, with the goal's recommendation next to each move."));
    var done = state.history.filter(function (e) { return e.kind === "custom" && e.goal === "strength"; }).length;
    if (d.goal === "strength" && SU.gym() && done < G.learning.sessions) box.appendChild(el("p", { class: "notice" }, GOALS.text.learning_warn));
    if (!d.auto && d.items.length) {
      var lines = weeklyLines(d);
      if (lines.length) {
        var wk = el("div", { class: "weekly", id: "b-weekly" });
        wk.appendChild(el("b", null, "Your week (Mon–Sun), with this workout"));
        var ul = el("ul"); lines.forEach(function (l) { ul.appendChild(el("li", null, l)); }); wk.appendChild(ul);
        wk.appendChild(el("p", { class: "hint" }, "Working sets only. A helper muscle counts half a set (a push-up counts 1 for chest and ½ for shoulders)."));
        box.appendChild(wk);
      }
    }
  }
  function renderBuilder(focus) {
    var d = draft(), s = safe(d), note = changedText(s);
    if (s.changed.length || s.items.length !== d.items.length) { d.items = s.items; touch(); }
    if (s.goalChanged) { d.goal = s.goal; d.auto = s.auto; touch(); }
    if (applyGoal(d)) touch();
    blockedNote();
    if ($("b-name").value !== d.name) $("b-name").value = d.name;
    $("b-warm").checked = d.warm; $("b-cool").checked = d.cool; $("b-remind").checked = state.restReminder;
    $("b-msg").textContent = note;
    var tot = $("b-total"); tot.innerHTML = "";
    tot.appendChild(el("b", null, "About " + Math.round(estimate(d) / 60) + " min"));
    tot.appendChild(el("span", { class: "hint" }, plural(d.items.length, "exercise") + " · " + plural(setCount(d), "set")));
    renderGoal(d);
    var nb = $("b-nudges"); nb.innerHTML = "";
    nudges(d).forEach(function (t) { nb.appendChild(el("p", { class: "nudge" }, "Tip: " + t)); });
    var ol = $("b-items"), wu = {}; ol.innerHTML = "";
    warmups(d).forEach(function (x) { wu[x.i] = x.sets; });
    if (!d.items.length) ol.appendChild(el("li", { class: "empty" }, "No exercises yet. 4 to 6 is a good start: try one each for legs, glutes, chest, back and core."));
    d.items.forEach(function (it, i) {
      var x = EX[it.id], li = el("li", { class: "card" }), head = el("div", { class: "b-head" }), t = el("div");
      t.appendChild(el("b", null, (i + 1) + ". " + x.name));
      var Gr = d.auto && scheme(d, it);
      t.appendChild(el("div", { class: "hint" }, GROUP[x.muscle_groups[0]] + " · " + (Gr ? "rest " + restText(Gr.rest_s) : restOf(it.id) ? "suggested rest " + restOf(it.id) + "s" : "no rest needed")));
      head.appendChild(t);
      function move(by) { return function () { d.items.splice(i, 1); d.items.splice(i + by, 0, it); touch(); renderBuilder((i + by) + (by < 0 ? "up" : "down")); }; }
      var up = btn("↑", "sq", move(-1), "Move up: " + x.name), dn = btn("↓", "sq", move(1), "Move down: " + x.name);
      up.disabled = !i; dn.disabled = i === d.items.length - 1; up.dataset.f = i + "up"; dn.dataset.f = i + "down";
      var ud = el("div", { class: "updown" }); ud.appendChild(up); ud.appendChild(dn); head.appendChild(ud); li.appendChild(head);
      var D = doseOf(d, it), G = D && !D.timed ? D : null, row = el("div", { class: "b-dose" }), lw = loaded(it.id) ? SU.lastWeight(it.id) : null;
      if (wu[i]) { var wb = el("div", { class: "wu" }); wb.appendChild(el("b", null, plural(wu[i].length, "warm-up set"))); wu[i].forEach(function (u) { wb.appendChild(el("div", null, warmupText(u, lw))); }); li.appendChild(wb); }
      if (G && d.auto) {
        row.appendChild(el("div", { class: "b-auto" }, it.sets + " × " + it.reps + " reps · rest " + restText(G.rest_s)));
        li.appendChild(row);
        var n = sessionsOf(it.id, d.goal);
        var rr = G.rep_range; if (G.progression === "strength_gym" && [10, 12].indexOf(it.cap) >= 0) rr = [rr[0], it.cap]; // big next weight: show the raised cap (Team Lead 1 Jan)
        row = el("div", { class: "hint" }, "Set by the app, range " + range(rr) + "." + (rr[1] !== G.rep_range[1] ? " Up to " + rr[1] + " because the next weight is a big jump." : "") + (G.learning ? " Learning session " + (n + 1) + " of " + GOALS[d.goal].learning.sessions + "." : "") + (it.rung ? " " + ladderText(it, d.goal) : ""));
      }
      else {
        row.appendChild(stepper(it, "sets", "sets", plural(it.sets, "set")));
        row.appendChild(it.mode === "reps" ? stepper(it, "reps", "reps", plural(it.reps, "rep")) : stepper(it, "time_s", "time", it.time_s + "s"));
      }
      li.appendChild(row);
      if (D && (D.timed || !d.auto)) li.appendChild(el("div", { class: "hint rec" }, D.rec));
      if (loaded(it.id) && it.mode === "reps" && it.reps < 5) li.appendChild(el("div", { class: "warn small" }, GOALS.text.under5));
      var sug = advice(d, it);
      if (lw != null || sug) li.appendChild(el("div", { class: "hint" }, (lw != null ? "Last weight: " + SU.showW(lw) + ". " : "") + (sug || "")));
      if (x.sides && (it.mode === "reps" || x.sides === "switch")) li.appendChild(el("div", { class: "hint" }, dose(it)));
      var mode = el("div", { class: "seg" });
      ["reps", "time"].forEach(function (m) {
        var b = el("button", { type: "button", "aria-pressed": String(it.mode === m), "aria-label": (m === "reps" ? "Count reps: " : "Use a timer: ") + x.name }, m === "reps" ? "Reps" : "Time");
        b.dataset.f = i + m; b.addEventListener("click", function () { it.mode = m; touch(); renderBuilder(i + m); }); mode.appendChild(b);
      });
      var act = el("div", { class: "b-act" });
      act.appendChild(mode);
      act.appendChild(btn("Swap", "", function () { swapSheet(it.id, function (id) { d.items[i] = newItem(id, it.sets); touch(); renderBuilder(); }); }, "Swap " + x.name));
      act.appendChild(btn(app.howTo.label(it.id), "", function () { app.howTo.open(it.id); }, app.howTo.label(it.id) + ": " + x.name));
      act.appendChild(btn("Remove", "", function () { d.items.splice(i, 1); touch(); renderBuilder(); }, "Remove " + x.name));
      li.appendChild(act); ol.appendChild(li);
    });
    $("b-save").disabled = !d.items.length; $("b-save").textContent = d.id && !d.dirty ? "Saved" : "Save";
    $("b-start").disabled = !d.items.length || !app.screenedOk();
    if (focus) { var f = ol.querySelector("[data-f='" + focus + "']"); if (f && !f.disabled) f.focus({ preventScroll: true }); }
  }
  $("b-name").addEventListener("input", function () { draft().name = $("b-name").value; touch(); $("b-save").textContent = "Save"; });
  $("b-warm").addEventListener("change", function () { draft().warm = $("b-warm").checked; touch(); renderBuilder(); });
  $("b-cool").addEventListener("change", function () { draft().cool = $("b-cool").checked; touch(); renderBuilder(); });
  function setRemind(v) { state.restReminder = v; app.save(); }
  $("b-remind").addEventListener("change", function () { setRemind($("b-remind").checked); });
  $("b-add").addEventListener("click", function () { app.show("library"); });
  $("b-save").addEventListener("click", function () {
    var d = draft(), before = copy(state.saved), was = copy(d);
    d.name = d.name.trim() || "My workout"; d.id = d.id || "c" + Date.now(); d.dirty = false;
    var rec = { id: d.id, name: d.name, warm: d.warm, cool: d.cool, goal: d.goal || null, auto: !!d.auto, items: copy(d.items) }, at = state.saved.map(function (w) { return w.id; }).indexOf(d.id);
    if (at >= 0) state.saved[at] = rec; else state.saved.unshift(rec);
    var ok = app.save();
    if (!ok) { state.saved = before; state.draft = was; }
    renderBuilder();
    $("b-msg").textContent = ok ? "Saved on this device. Find it under My workouts on the first screen." : "Couldn't save. Your browser may be in private mode or out of space. You can still start this workout.";
  });
  $("b-start").addEventListener("click", function () { start(safe(draft())); });

  /* ---------- swaps ---------- */
  function swapSheet(id, pick, closed) {
    var list = swapsOf(id).filter(function (a) { return !state.noFloor || EX[a].position !== "floor"; });
    var nodes = [el("p", { class: "hint" }, list.length ? "These work the same area. Tap one to use it instead." : "No swaps without floor moves. Turn off \"No floor moves\" to see more.")];
    list.forEach(function (a) {
      var b = el("button", { type: "button", class: "btn pick" }), ok = allowed(a);
      b.appendChild(el("b", null, EX[a].name));
      b.appendChild(el("small", null, (EX[a].level === "standard" ? "" : app.LEVEL_NAMES[EX[a].level] + " · ") + meta(a) + (ok ? "" : " · unlocks at step " + app.harderStep)));
      b.disabled = !ok;
      b.addEventListener("click", function () { pick(a); app.howTo.close(); });
      nodes.push(b);
    });
    app.howTo.sheet("Swap " + EX[id].name, nodes, closed);
  }

  /* ---------- library ---------- */
  function renderLibrary() {
    var d = draft(), gs = $("lib-groups"); gs.innerHTML = "";
    B.groups.forEach(function (g) {
      var b = btn(g[1], "", function () { group = g[0]; renderLibrary(); }); b.setAttribute("aria-pressed", String(g[0] === group)); gs.appendChild(b);
    });
    $("lib-nofloor").checked = state.noFloor;
    var ids = Object.keys(EX).filter(function (id) { return EX[id].muscle_groups[0] === group && visible(id) && (!state.noFloor || EX[id].position !== "floor"); });
    var order = { easier: 0, standard: 1, harder: 2 };
    ids.sort(function (a, b) { return order[EX[a].level] - order[EX[b].level] || (EX[b].gym ? 1 : 0) - (EX[a].gym ? 1 : 0); }); // gym moves first within a level for gym users (machines are the easiest choice)
    $("lib-note").textContent = plural(ids.length, "move") + ", easiest first." + (SU.gym() ? " Gym and bodyweight moves, filtered by the equipment ticked in Settings." : "") + (app.moderateOnly() ? " Harder moves stay off based on your health check." : app.harderUnlocked() ? "" : " Harder moves unlock at step " + app.harderStep + " of the guided workouts.");
    var box = $("lib-list"); box.innerHTML = "";
    ids.forEach(function (id) {
      var x = EX[id], c = el("div", { class: "card lib" }), n = d.items.filter(function (it) { return it.id === id; }).length, it = newItem(id);
      var h = el("h3", null, x.name); if (x.level !== "standard") h.appendChild(el("span", { class: "tag" }, app.LEVEL_NAMES[x.level])); c.appendChild(h);
      c.appendChild(el("div", { class: "hint" }, meta(id)));
      c.appendChild(el("div", { class: "hint" }, plural(it.sets, "set") + " of " + dose(it) + (restOf(id) ? " · rest about " + restOf(id) + "s" : "")));
      var alts = swapsOf(id), det = el("details");
      det.appendChild(el("summary", null, "Swaps with " + plural(alts.length, "move"))); det.appendChild(el("div", { class: "hint" }, alts.map(function (a) { return EX[a].name; }).join(", "))); c.appendChild(det);
      var row = el("div", { class: "two" }); row.appendChild(btn(app.howTo.label(id), "", function () { app.howTo.open(id); }, app.howTo.label(id) + ": " + x.name));
      var add = btn(!allowed(id) ? "Unlocks at step " + app.harderStep : n ? "Add again (" + n + " in)" : "+ Add", n ? "added" : "primary", function () {
        d.items.push(newItem(id)); touch(); renderLibrary();
        var f = box.querySelector("[data-add=" + id + "]"); if (f) f.focus({ preventScroll: true });
      }, "Add " + x.name); add.dataset.add = id; add.disabled = !allowed(id); row.appendChild(add); c.appendChild(row);
      box.appendChild(c);
    });
    $("lib-done").textContent = d.items.length ? "Done · " + plural(d.items.length, "exercise") + ", about " + Math.round(estimate(d) / 60) + " min" : "Back to workout";
  }
  $("lib-nofloor").addEventListener("change", function () { state.noFloor = $("lib-nofloor").checked; app.save(); renderLibrary(); });

  /* ---------- player ----------
   * S is plain data, saved as it goes, so a workout survives the phone closing the app.
   * phase: warm | ready | lead | set | rest | cool. el = seconds in this phase, total = all unpaused seconds.
   * log: [{ i, id, reps|time_s, target, kg, more2, rest_s }] one per set done; rest_s = the real rest taken after it.
   *   reps = reps actually done (starts at the target, the user corrects it), kg = weight (stored in kg, shown in the user's units),
   *   more2 = answer to "Could you have done 2+ more reps?" (asked after a move's last set). */
  var S = null, timer = null, last = 0, lastWhole = null, half = false, saveIn = 0;
  function start(w) {
    if (!app.screenedOk()) return app.askHealthCheck();
    w = safe(w); if (!w.items.length) return;
    if (state.session && !window.confirm("You have a workout in progress. Drop it and start this one?")) return;
    state.notice = "";
    var easy = app.easyOn(); if (easy) w.items = w.items.map(easier);
    S = { v: 1, easy: easy, id: w.id, name: w.name.trim() || "My workout", items: w.items, warm: w.warm, cool: w.cool, goal: w.goal, auto: w.auto, wt: {}, u: 0, planned: Math.round(estimate(w) / 60), setsPlanned: setCount(w),
      phase: "ready", i: 0, s: 0, k: 0, el: 0, restAll: 0, total: 0, reminded: false, paused: false, log: [], savedAt: Date.now() };
    run(); if (w.warm) go("warm"); else arrive();
  }
  /* Easier week (Programmer's data/easier-week-v1.js): same moves and weight, one fewer set (3 -> 2; 2 and 1 stay),
     holds do one fewer round, the slow or pause step is dropped. Cardio and stretches are unchanged. */
  function easier(it) {
    var g = EX[it.id].muscle_groups[0], n = copy(it);
    if (g === "cardio" || g === "mobility") return n;
    n.sets = it.mode === "time" ? Math.max(1, it.sets - 1) : it.sets > 2 ? it.sets - 1 : it.sets;
    n.rung = 0; return n;
  }
  function resumeSession() {
    if (!app.screenedOk()) return app.askHealthCheck();
    S = state.session; S.paused = false; S.wt = S.wt || {}; S.u = S.u || 0;
    S.items.forEach(function (it) { while (!allowed(it.id)) { it.id = EX[it.id].easier; } }); // the health check may have changed
    run(); if (S.phase === "set" && cur().mode === "time") go("lead"); else go(S.phase, true); // a timed set starts over
  }
  function run() { app.show("custom"); app.keepAwake(true); last = Date.now(); clearInterval(timer); timer = setInterval(tick, 100); app.beep(660, 120); }
  function cur() { return S.items[S.i]; }
  function persist() { S.savedAt = Date.now(); state.session = S; app.save(); saveIn = 5; }
  function go(phase, keep) { S.phase = phase; if (!keep) { S.el = 0; S.restAll = 0; S.reminded = false; } lastWhole = null; half = false; persist(); render(); window.scrollTo(0, 0); }
  function list() { return part(S.phase === "warm" ? "warmup" : "cooldown"); }
  function duration() { // seconds to count down, or null when counting up or waiting
    return S.phase === "warm" || S.phase === "cool" ? list()[S.k].work_s : S.phase === "lead" ? LEAD_S : S.phase === "set" && cur().mode === "time" ? cur().time_s : null;
  }
  function next() { // the set after this one, or null
    if (S.s + 1 < cur().sets) return { i: S.i, s: S.s + 1 };
    return S.i + 1 < S.items.length ? { i: S.i + 1, s: 0 } : null;
  }
  /* Warm-up sets (goal workouts): lighter sets before the first big move per area. Phases wset -> wrest. Skippable, never logged. */
  function wuNow(i) { i = i == null ? S.i : i; return (warmups(S).filter(function (x) { return x.i === i; })[0] || { sets: [] }).sets; }
  function hasWarmups(i) { return wuNow(i).length > 0 && !S.log.some(function (e) { return e.i === i; }); }
  function arrive() { S.u = 0; go(S.s === 0 && hasWarmups(S.i) ? "wset" : "ready"); }
  function doneWarmupSet() { app.beep(440, 250); app.buzz(120); go("wrest"); }
  function afterWarmupRest() { if (S.u + 1 < wuNow().length) { S.u++; app.beep(1175, 200); return go("wset"); } begin(); }
  function begin() { app.beep(1175, 200); go(cur().mode === "time" ? "lead" : "set"); }
  function doneSet() {
    var it = cur(), e = { i: S.i, id: it.id, rest_s: null };
    if (it.mode === "reps") { e.reps = it.reps; e.target = it.reps; } else e.time_s = Math.min(it.time_s, Math.round(S.el));
    if (loaded(it.id)) e.kg = weightNow(S.i);
    S.log.push(e); app.beep(440, 250); app.buzz(120);
    go("rest"); // even after the last set, so it can be logged
  }
  function afterRest() {
    var n = next(); if (n || S.cool) S.log[S.log.length - 1].rest_s = Math.round(S.restAll);
    if (!n) { if (!S.cool) return finish(true); S.k = 0; return go("cool"); }
    S.i = n.i; S.s = n.s; if (!n.s && hasWarmups(n.i)) { app.beep(1175, 200); return arrive(); } begin();
  }
  /* ---------- logging: weight, reps done, effort ---------- */
  function weightNow(i) { // weight for item i: what was typed this session, else the last one used for this move
    if (S.wt[i] != null) return S.wt[i];
    var done = S.log.filter(function (e) { return e.i === i && e.kg != null; }).pop();
    return done ? done.kg : SU.lastWeight(S.items[i].id);
  }
  function weightField(value, onSet, name, title) {
    var lab = el("label", { class: "field wfield" }), inp = el("input", { type: "number", inputmode: "decimal", min: "0", step: state.units === "lb" ? "1" : "0.5", placeholder: "0", "aria-label": "Weight in " + state.units + ", " + name });
    lab.appendChild(document.createTextNode((title || "Weight") + " (" + state.units + ")"));
    if (value != null) inp.value = SU.toUnits(value);
    inp.addEventListener("change", function () { var kg = inp.value === "" ? null : SU.fromUnits(inp.value); onSet(kg); persist(); });
    lab.appendChild(inp); return lab;
  }
  function lastTimeText(id) {
    var l = SU.lastSessions(id, 1)[0]; if (!l) return "";
    var kg = l.sets.map(function (x) { return x.kg; }).filter(function (x) { return x != null; }).pop();
    return "Last time: " + (kg != null ? SU.showW(kg) + " × " : "") + l.sets.map(function (x) { return x.reps != null ? x.reps : x.time_s + "s"; }).join(", ");
  }
  function renderLog() {
    var box = $("c-log"), ph = S.phase; box.innerHTML = "";
    if (ph === "ready" || ph === "set" || ph === "wset" || ph === "wrest") { // before and during a set: the weight to use
      var it = cur(); if (!loaded(it.id)) return;
      var warm = ph[0] === "w";
      box.appendChild(weightField(weightNow(S.i), function (kg) { S.wt[S.i] = kg; if (warm) render(); }, EX[it.id].name, warm && "Working weight"));
      var tx = [lastTimeText(it.id), S.easy ? "Easier week: same weight as last time." : advice(S, it)].filter(Boolean).join(" · ");
      if (!SU.lastSessions(it.id, 1).length) tx = (GYM.start_cue || "");
      if (tx) box.appendChild(el("div", { class: "hint" }, tx));
      return;
    }
    if (ph !== "rest" || !S.log.length) return;
    var e = S.log[S.log.length - 1], x = EX[e.id], it2 = S.items[e.i], lastOfMove = !(S.log.length && next() && next().i === e.i);
    var card = el("div", { class: "card logcard" });
    card.appendChild(el("b", null, "Log: " + x.name + ", set " + (S.log.filter(function (q) { return q.i === e.i; }).length) + " of " + it2.sets));
    if (e.reps != null) {
      var row = el("div", { class: "b-dose" }), st = el("div", { class: "stepper" });
      var a = btn("−", "", function () { e.reps = Math.max(0, e.reps - 1); persist(); renderLog(); }, "One rep fewer"), z = btn("+", "", function () { e.reps = Math.min(LIMIT.reps[1], e.reps + 1); persist(); renderLog(); }, "One rep more");
      st.appendChild(a); st.appendChild(el("span", null, plural(e.reps, "rep") + " done")); st.appendChild(z); row.appendChild(st); card.appendChild(row);
    }
    if (loaded(e.id)) card.appendChild(weightField(e.kg, function (kg) { e.kg = kg; S.wt[e.i] = kg; }, x.name));
    var hold = e.reps == null && doseOf(S, it2), key = e.reps != null ? "more2" : "steady"; // holds: only when a goal is set
    if (lastOfMove && (e.reps != null || hold)) {
      card.appendChild(el("div", null, e.reps != null ? GYM.more_reps_prompt || "Could you have done 2+ more reps?" : GOALS.text.steady_prompt));
      var yn = el("div", { class: "yn" });
      [[true, "Yes"], [false, "No"]].forEach(function (o) {
        var b = btn(o[1], "", function () { e[key] = o[0]; persist(); renderLog(); }); b.setAttribute("aria-pressed", String(e[key] === o[0])); yn.appendChild(b);
      });
      card.appendChild(yn);
    }
    box.appendChild(card);
  }
  /* ---------- next time: what changes and why (Researcher's rules, 19-21 Dec) ----------
   * Hit  = every set at the top of the range + "2+ more: yes". 2 in a row -> next weight, or next ladder step; reps back to the bottom.
   * In range -> aim for 1 more rep than the lowest set. Miss = a set under the bottom: hold; 2 in a row -> about 10% lighter or easier, reps mid-range.
   * Never more reps and more weight together. Weight and moves are only suggested, never changed for the person. */
  function stepText(id, goal) { // the smallest step up in weight
    if (!EX[id].load) return "";
    var d = goal && gdose(id, goal, { gym: true });
    if (!d || !d.step) return "try " + ((GYM.weight_step || {})[EX[id].load] || "the next weight up");
    return "go up " + (GOALS.load_steps[d.step] ? GOALS.load_steps[d.step][state.units] : d.step);
  }
  function suggestion(id, goal) { // for moves not run by "Pick for me"
    if (!loaded(id)) return "";
    var l = SU.lastSessions(id, 2);
    if (l.length === 2 && l.every(function (s) { return s.sets[s.sets.length - 1].more2 === true; })) return "Two easy sessions in a row: " + stepText(id, goal) + ".";
    return "";
  }
  function advice(w, it) { // the one line to show before the move
    if (layoffNow(it.id)) return GOALS.text.layoff;
    return w.auto && doseOf(w, it) ? it.tip || "" : suggestion(it.id, w.goal);
  }
  /* Sessions in a row (newest first) that pass test(sets), under this goal, since the last change to weight, ladder or version. */
  function streak(id, goal, test) {
    var n = 0;
    for (var i = 0; i < state.history.length; i++) {
      var e = state.history[i], s = e.kind === "custom" ? e.sets.filter(function (x) { return x.id === id; }) : [];
      if (!s.length || e.easy) continue; // easier-week workouts are neither hits nor misses
      if (e.goal !== goal || (e.changes || []).some(function (c) { return c.id === id && c.bar; }) || !test(s, e)) break;
      n++;
    }
    return n;
  }
  var TRY = { negative_pullup: "pullup" }, TRY_TEXT = { negative_pullup: {
    next: "Next time, try 1–2 full pull-ups at the start, then your usual slow lowerings.",
    tip: "Try 1–2 full pull-ups at the start, then your usual slow lowerings. Sharp pain in your shoulder, elbow or wrist? Stop." } };
  function lastChange(entry, id) { // the newest earlier session's "Next time" change for this move
    for (var i = 0; i < state.history.length; i++) {
      var e = state.history[i]; if (e === entry || e.kind !== "custom") continue;
      var c = (e.changes || []).filter(function (x) { return x.id === id; })[0]; if (c) return c;
      if (e.sets.some(function (x) { return x.id === id; })) return null;
    }
    return null;
  }
  /* -> [{ i, id, text, set: new values for the saved item (Pick for me only), bar: true if weight, ladder or version changed, to: a move to offer, up: an increase, undone if rated "Too hard" }] */
  function plan(entry, w) {
    var out = [], R = GOALS.rules, GU = GOALS.guards;
    /* Reduce guards (Programmer 31 Dec, reduce-guards-v1): learning, back after 14+ days, bad day. Pick for me only. */
    if (GU && w.auto && GOALS[w.goal]) GU.prep(entry, state.history, w.items.map(function (it) {
      var d = doseOf(w, it); if (!d || d.timed) return null;
      var td = gdose(it.id, w.goal, { gym: SU.gym(), sessions: sessionsOf(it.id, w.goal) - 1 });
      return { id: it.id, lo: td.rep_range[0], learning: !!td.learning };
    }).filter(Boolean));
    w.items.forEach(function (it, i) {
      var sets = entry.sets.filter(function (e) { return e.i === i && e.id === it.id; }); if (!sets.length) return;
      var name = EX[it.id].name, d = doseOf(w, it), full = sets.length >= it.sets, last = sets[sets.length - 1];
      function add(text, set, bar, to, up, extra) { var c = { i: i, id: it.id, text: name + ": " + text, set: w.auto ? set || { tip: null } : null, bar: !!bar, to: to || null, up: !!up }; if (extra) for (var k in extra) c[k] = extra[k]; out.push(c); }
      function addR(r, extra) { return add(r.text, r.set, r.bar, r.to, r.up, extra); } // a rule result from goals data: text, set, bar, to, up map 1:1
      function useful(id) { return id && visible(id) && allowed(id) ? id : null; }
      if (d && d.timed) return planHold();
      if (!w.auto || !d) { var s = suggestion(it.id, w.goal); if (s) add(s, null, false, null, true); return; }

      var repsDone = sets.map(function (e) { return e.reps; });
      if (GU && entry.guard) {
        var tdg = gdose(it.id, w.goal, { gym: SU.gym(), sessions: sessionsOf(it.id, w.goal) - 1 }), lo0 = tdg.rep_range[0];
        var gr = GU.before({ id: it.id, rating: entry.rating, sets: repsDone, lo: lo0, bad_day: entry.guard.bad_day, excused: entry.guard.excused[it.id] || null,
          misses: streak(it.id, w.goal, GU.miss(it.id, function (s) { return GU.isMiss(s, lo0); })),
          since_cut: GU.sinceCut(entry, state.history, it.id), loaded: loaded(it.id),
          offer: loaded(it.id) ? GOALS.sgym.smallStepSwap(it.id, function (a) { return visible(a) && allowed(a); }) : useful(EX[it.id].easier) });
        if (gr) return addR(gr, { guard: true });
      }
      /* Strength, bodyweight (Programmer 29 Dec, strength-bw-v1): its own first-match rules, before graduation and misses. */
      if (sbwOn(it.id, w.goal)) {
        var nx = GOALS.sbw.next(it.id), prev = lastChange(entry, it.id);
        return addR(GOALS.sbw.plan({
          id: it.id, reps: it.reps, rung: it.rung || 0, sets: repsDone, full: full, rating: entry.rating,
          tops: streak(it.id, w.goal, GOALS.sbw.isTop), misses: streak(it.id, w.goal, GU ? GU.miss(it.id, GOALS.sbw.isMiss) : GOALS.sbw.isMiss),
          harder: useful(nx), locked: !!nx && !useful(nx) && visible(nx) && !app.moderateOnly(),
          offered: !!nx && !!prev && prev.to === nx, easier: useful(EX[it.id].easier)
        }));
      }
      /* d already counts today's session. The range that applied today is the one the item was tuned to. */
      var learnt = GOALS[w.goal].learning.sessions, now = sessionsOf(it.id, w.goal), today = gdose(it.id, w.goal, { gym: SU.gym(), sessions: now - 1 });
      var lo = today.rep_range[0], hi = today.rep_range[1], target = it.reps, rung = it.rung || 0, low = Math.min.apply(null, sets.map(function (e) { return e.reps; }));
      var miss = low < lo, graduates = now === learnt && today.learning && !d.learning, ld = loaded(it.id);
      function isTop(s, e) { return e.rating !== "hard" && s.every(function (x) { return x.reps >= hi; }) && s[s.length - 1].more2 === true; }
      function isMiss(s, e) { return GU ? !GU.excused(e, it.id) && GU.isMiss(s, lo) : s.some(function (x) { return x.reps < lo; }); }

      if (graduates && d.rep_range[0] !== lo) { // Strength, big weighted move: 8-10 -> 6-8
        var tip = miss ? "Same weight, and aim for " + d.start_reps + " reps." : GOALS.text.learning_done;
        return add(tip + " It's " + d.sets + " sets of " + range(d.rep_range) + " from now on.", { reps: d.start_reps, lo: d.rep_range[0], tip: tip }, true, null, true);
      }
      /* Strength, gym weighted moves after learning (Programmer 30 Dec, strength-gym-v1). */
      if (GOALS.sgym && GOALS.sgym.applies(it.id, w.goal, { gym: SU.gym() }) && !today.learning) {
        var kgs = sets.map(function (e) { return e.kg; }).filter(function (x) { return x != null; }), wu = kgs.length ? SU.toUnits(kgs[kgs.length - 1]) : null;
        var own = it.next_w || null, nxw = GOALS.sgym.next(it.id, wu, state.units, own);
        var res = GOALS.sgym.plan({
          id: it.id, reps: it.reps, sets: repsDone, full: full, rating: entry.rating, w: wu, unit: state.units, own: own, cap: it.cap || null,
          tops: streak(it.id, w.goal, GOALS.sgym.isTop(nxw ? nxw.cap : 8)), misses: streak(it.id, w.goal, GU ? GU.miss(it.id, GOALS.sgym.isMiss) : GOALS.sgym.isMiss),
          swap_ok: function (a) { return visible(a) && allowed(a); }
        });
        return addR(res, (res.rule === 3 || res.rule === 4) && wu && nxw ? { sg: { rule: res.rule, w: wu, nw: nxw.w, unit: state.units, cap: nxw.cap || it.cap || 8 } } : null);
      }
      if (miss && streak(it.id, w.goal, isMiss) >= R.misses_to_reduce) {
        var mid = Math.round((lo + hi) / 2), why = "under " + lo + " reps " + R.misses_to_reduce + " times in a row. ";
        if (ld) return add(why + "Go about " + R.reduce_pct + "% lighter next time, and aim for " + mid + " reps.", { reps: mid, tip: "Go about " + R.reduce_pct + "% lighter this time." }, true);
        if (rung) return add(why + "We'll take away " + (rung === 2 ? "the pause" : "the slow lowering") + ", and aim for " + mid + " reps.", { reps: mid, rung: rung - 1, tip: null }, true);
        var e2 = EX[it.id].easier && visible(EX[it.id].easier) ? EX[it.id].easier : null;
        return add(why + (e2 ? "Try the easier version, " + EX[e2].name + ", or rest a little longer. Aim for " + mid + " reps." : "Rest a little longer between sets, and aim for " + mid + " reps."), { reps: mid, tip: null }, true, e2);
      }
      if (miss) return add("a set came in under " + lo + " reps, so we'll hold at " + target + ".");
      if (!full) return add("you skipped a set, so same again next time: " + target + " reps.");
      if (graduates && it.id !== "knee_raise_chair") return add("that's " + learnt + " sessions done. Next time it's " + d.sets + " sets of " + target + ".", null, false, null, true);
      if (streak(it.id, w.goal, isTop) >= R.hits_to_add_load) {
        var top = "top of the range with reps to spare, twice in a row. ";
        if (ld) { var st = stepText(it.id, w.goal); st = st[0].toUpperCase() + st.slice(1); return add(top + st + ", and aim for " + lo + " reps again.", { reps: lo, tip: st + " this time." }, true, null, true); }
        var h = EX[it.id].harder;
        if (TRY[it.id] && useful(TRY[it.id])) return add(top + TRY_TEXT[it.id].next, { reps: hi, tip: TRY_TEXT[it.id].tip }, false, null, true); // a try, never a swap (Researcher 26 Dec)
        if (rung < 2) return add(top + "Next time: " + GOALS.bodyweight_ladder[rung + 1].text.replace(/^./, function (c) { return c.toLowerCase(); }) + " Back to " + lo + " reps.", { reps: lo, rung: rung + 1, tip: null }, true, null, true);
        if (useful(h)) return add(top + "You're ready for the harder version, " + EX[h].name + ", at normal speed.", null, false, h, true);
        if (h && !app.moderateOnly()) return add(top + "The harder version, " + EX[h].name + ", opens at step " + app.harderStep + " of the guided workouts. Until then, stay at " + hi + " slow reps.");
        return add(!h && w.goal === "strength" ? GOALS.text.topped_out : "you've reached the top for this move. Stay at " + hi + " slow reps.");
      }
      var next = Math.min(hi, low + R.up_reps_by);
      if (low >= hi) return add("top of the range. Stay at " + hi + " until it feels easy twice in a row." + (last.more2 == null ? " Answer the \"2+ more reps\" question after the last set so we can tell." : ""), { reps: hi, tip: null });
      add(low >= target ? "you did at least " + low + " on every set, so next time aim for " + next + "." : "your lowest set was " + low + ", so next time aim for " + next + " on every set.", { reps: next, tip: null }, false, null, next > target);

      function planHold() { // seconds: +5 a side when every hold reached its time and felt steady
        var steady = full && last.steady === true && sets.every(function (e) { return e.time_s >= it.time_s; });
        var n = GOALS.nextHold(it.id, it.time_s, steady), t = { mode: "time", id: it.id, time_s: n.time_s };
        if (n.time_s !== it.time_s) return add("every hold was steady, so next time " + (w.auto ? "" : "try ") + dose(t) + ".", { time_s: n.time_s }, false, null, true);
        if (useful(n.next)) return add("steady at " + dose(it) + ". You're ready for " + EX[n.next].name + ".", null, false, n.next, true);
      }
    });
    return out;
  }
  function eachCopy(wid, f) { // the saved workout, and the draft if it's the same workout
    [state.saved.filter(function (w) { return w.id === wid; })[0], state.draft && state.draft.id === wid ? state.draft : null].forEach(function (w) { if (w) f(w); });
  }
  function applyPlan(wid, changes, undo) {
    eachCopy(wid, function (w) {
      changes.forEach(function (c) {
        var it = w.items[c.i]; if (!it || it.id !== c.id || !c.set) return;
        if (!undo) { c.was = c.was || {}; for (var k in c.set) if (!(k in c.was)) c.was[k] = it[k] == null ? null : it[k]; }
        var v = undo ? c.was : c.set; for (var j in v || {}) it[j] = v[j];
      });
    });
  }
  function afterRating(entry) { // "Too hard": undo today's increases (Researcher, rule 5). Holds and reductions stay.
    if (!entry || entry.kind !== "custom" || entry.rating !== "hard" || !entry.changes) return "";
    var up = entry.changes.filter(function (c) { return c.up; }), first = FW && app.firstWeeks();
    if (up.length) {
      applyPlan(entry.workout_id, up, true);
      up.forEach(function (c) { var t = entry.targets[c.i]; c.set = null; c.bar = c.up = false; c.to = null; c.sg = null; c.text = EX[c.id].name + ": same as today, because it felt too hard" + (t.time_s ? "." : " (" + t.reps + " reps)."); });
    }
    if (first && !entry.auto) { app.save(); renderNext(entry); return FW.text.hard_own; } // first 2 weeks, "I'll set my own" or no goal
    if (first && entry.goal) { stepDownAll(entry); app.save(); renderNext(entry); return FW.text.hard_auto; }
    if (!up.length) return "";
    app.save(); renderNext(entry);
    return "Because it felt too hard, we've taken back today's increases.";
  }
  /* First 2 weeks, "Pick for me" rated Too hard: one step down per move done today, from today's targets (Programmer, first-weeks-v1).
     Moves that were already reduced today (2 misses) stay as planned. */
  function stepDownAll(entry) {
    var done = {};
    entry.sets.forEach(function (s) { if (done[s.i] == null) done[s.i] = s.id; });
    Object.keys(done).forEach(function (k) {
      var i = Number(k), id = done[i], t = entry.targets[i]; if (!t || !EX[id]) return;
      var old = entry.changes.filter(function (c) { return c.i === i; })[0];
      if (old && old.bar && !old.up && old.set) return; // already one step down
      var d = gdose(id, entry.goal, { gym: SU.gym(), sessions: sessionsOf(id, entry.goal) }); if (!d) return;
      var item = t.time_s ? { id: id, time_s: t.time_s } : { id: id, reps: t.reps, rung: t.rung || 0 };
      var e2 = EX[id].easier, r = FW.stepDown(item, { loaded: loaded(id), lo: d.timed ? 0 : d.rep_range[0], easier: e2 && visible(e2) && allowed(e2) ? e2 : null, reduce_pct: GOALS.rules.reduce_pct });
      var c = { i: i, id: id, text: EX[id].name + ": " + r.text, set: r.set, bar: !!r.set, to: r.to, up: false };
      if (r.set) applyPlan(entry.workout_id, [c]);
      if (old) entry.changes[entry.changes.indexOf(old)] = c; else entry.changes.push(c);
    });
    entry.changes.sort(function (a, b) { return a.i - b.i; });
  }
  /* "Next weight isn't 12 lb?" (Programmer 30 Dec): the person's gym has a different next weight. Saved as it.next_w, in their units. */
  function nextWeightLink(entry, x, li) {
    if (!li) return;
    var g = x.sg, T = GOALS.text.sgym, open = el("button", { type: "button", class: "linkbtn" }, "Next weight isn't " + g.nw + " " + g.unit + "?");
    open.addEventListener("click", function () {
      open.hidden = true;
      var inp = el("input", { type: "number", inputmode: "decimal", min: "0", step: "any", class: "nw-input", "aria-label": "Your next weight in " + g.unit, placeholder: String(g.nw) });
      var msg = el("div", { class: "hint" }), row = el("div", { class: "nw-row" });
      var CT = (window.SF_CHAT && window.SF_CHAT.texts) || {}, ask = el("div", { class: "nw-confirm" }), okBig = null;
      function fillT(t, o) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
      inp.addEventListener("input", function () { okBig = null; ask.innerHTML = ""; });
      function save() {
        var v = Math.round(Number(inp.value) * 100) / 100;
        if (!(v > g.w) || v > 2000) { msg.textContent = "Enter a weight heavier than today's " + g.w + " " + g.unit + "."; return; }
        msg.textContent = "";
        /* Chat & Safety 31 Dec (C.texts.rules.nw_confirm): more than 1.5x today's weight asks first. Confirm, never block. */
        if (v > g.w * 1.5 && okBig !== v) {
          ask.innerHTML = "";
          ask.appendChild(el("div", { class: "hint" }, fillT(CT.nw_confirm || "That's more than 50% heavier than today's {w}. Is {v} really the very next weight your gym has?", { w: g.w + " " + g.unit, v: v + " " + g.unit })));
          var bb = el("div", { class: "nw-row" });
          bb.appendChild(btn(CT.nw_yes || "Yes, that's the next one", "primary", function () { okBig = v; ask.innerHTML = ""; save(); }));
          bb.appendChild(btn(CT.nw_fix || "Change it", "", function () { okBig = null; ask.innerHTML = ""; inp.value = ""; inp.focus(); }));
          ask.appendChild(bb); return;
        }
        var name = EX[x.id].name, show = v + " " + g.unit, cap = GOALS.sgym.next(x.id, g.w, g.unit, v).cap, t0 = (entry.targets || [])[x.i] || {};
        /* Chat & Safety 31 Dec (C.texts.rules.nw_rule3): on a step-up line, a typed weight that needs a higher cap doesn't step up. */
        var bigStep = g.rule === 3 && cap > (g.cap || 8);
        eachCopy(entry.workout_id, function (w) {
          var it = w.items[x.i]; if (!it || it.id !== x.id) return;
          if (bigStep) { it.next_w = v; it.cap = cap; if (t0.reps) it.reps = t0.reps; it.tip = T.big_jump.replace("{cap}", cap); }
          else if (g.rule === 3) { it.tip = T.step_up_now.replace("{w}", show); it.next_w = null; }
          else {
            it.next_w = v; it.cap = cap; it.reps = Math.min(it.reps, cap);
            it.tip = it.reps > GOALS.strength.gym.rep_range[1] ? T.big_jump.replace("{cap}", cap) : null;
          }
        });
        g.nw = v;
        if (bigStep) { // now a hold at today's weight: nothing for "Too hard" to undo
          g.rule = 4; g.cap = cap; x.up = false; x.bar = false;
          x.set = { reps: t0.reps || null, next_w: v, cap: cap, tip: T.big_jump.replace("{cap}", cap) };
          x.text = name + ": " + fillT(CT.nw_big_rule3 || "got it, your next weight is {v}. That's a big jump, so we'll add reps first. At {cap}, we'll step up.", { v: show, cap: cap });
        } else x.text = name + ": " + (g.rule === 3 ? "got it. Next time use " + show + ", and aim for 6 reps."
          : "got it, your next weight is " + show + ". " + (cap > GOALS.strength.gym.rep_range[1] ? T.big_jump.replace("{cap}", cap) : "We'll step up after " + cap + " reps on every set, twice in a row."));
        app.save(); renderNext(entry);
      }
      row.appendChild(inp); row.appendChild(el("span", null, " " + g.unit + " ")); row.appendChild(btn("Save", "primary", save));
      li.appendChild(row); li.appendChild(ask); li.appendChild(msg); inp.focus();
    });
    li.appendChild(el("br")); li.appendChild(open);
  }
  function renderNext(entry) {
    var box = $("done-next"); box.innerHTML = "";
    if (!entry || !entry.changes || !entry.changes.length) return;
    var c = el("div", { class: "card" }); c.appendChild(el("h3", null, "Next time"));
    var ul = el("ul"); entry.changes.forEach(function (x) {
      var li = el("li", null, x.text); ul.appendChild(li);
      var can = false; if (x.to) eachCopy(entry.workout_id, function (w) { if (w.items[x.i] && w.items[x.i].id === x.id) can = true; });
      if (!can) return;
      var b = btn("Use " + EX[x.to].name + " next time", "", function () {
        eachCopy(entry.workout_id, function (w) {
          if (!(w.items[x.i] && w.items[x.i].id === x.id)) return;
          var n = w.items[x.i] = newItem(x.to, w.items[x.i].sets);
          if (w.auto && sbwOn(x.to, w.goal)) { // harder version taken: 5 reps, rung 0 (strength-bw-v1 onSwap)
            var dd = gdose(x.to, w.goal, { gym: SU.gym(), sessions: sessionsOf(x.to, w.goal) });
            var o = GOALS.sbw.onSwap(); for (var k in o) n[k] = o[k];
            if (dd && !dd.timed) { n.goal = w.goal; n.lo = dd.rep_range[0]; n.sets = dd.sets; }
          }
        });
        x.text = EX[x.id].name + ": swapped for " + EX[x.to].name + " next time."; x.to = null; app.save(); renderNext(entry);
      });
      li.appendChild(el("br")); li.appendChild(b);
    });
    entry.changes.forEach(function (x, k) { if (x.sg) nextWeightLink(entry, x, ul.children[k]); });
    c.appendChild(ul); box.appendChild(c);
  }
  function skip(whole) {
    if (whole) S.s = cur().sets - 1;
    var n = next();
    if (n) { S.i = n.i; S.s = n.s; return arrive(); }
    if (S.cool) { S.k = 0; return go("cool"); }
    finish(true);
  }
  function stepList() { // next warm-up or cool-down move
    S.k++; if (S.k < list().length) { app.beep(1175, 250); app.buzz(150); return go(S.phase); }
    if (S.phase === "warm") { app.beep(1320, 300); return arrive(); }
    finish(true);
  }
  function setPaused(on) { if (!S) return; tick(); if (!S) return; S.paused = on; last = Date.now(); app.keepAwake(!on); persist(); render(); }
  function tick() {
    if (!S) return;
    var now = Date.now(), dt = (now - last) / 1000; last = now;
    if (S.paused || dt <= 0) return;
    if (dt > AWAY_S) { S.paused = true; persist(); render(); stopSheet("Still there?"); return; } // phone put away: don't log hours of rest
    dt *= app.SPEED; S.total += dt; S.el += dt; if (S.phase === "rest") S.restAll += dt;
    var dur = duration();
    if (dur != null) {
      var left = dur - S.el, whole = Math.ceil(left);
      if (whole !== lastWhole) { if (whole <= 3 && whole >= 1) { app.beep(880, 90); app.buzz(40); } lastWhole = whole; }
      var id = S.phase === "set" ? cur().id : S.phase === "lead" ? null : app.resolve(list()[S.k].exercise_id);
      if (id && !half && EX[id].sides === "switch" && S.el >= dur / 2) { half = true; app.beep(520, 250); app.buzz([80, 60, 80]); }
      if (left <= 0) { S.el = dur; return S.phase === "lead" ? (app.beep(1175, 300), go("set")) : S.phase === "set" ? doneSet() : stepList(); }
    }
    if (S.phase === "wrest" && !S.reminded && S.el >= GOALS.warmup.rest_s) { S.reminded = true; if (state.restReminder) { app.beep(620, 350); app.buzz([60, 60, 60]); } render(); }
    if (S.phase === "rest" && !S.reminded && next() && restNow() && S.el >= restNow()) {
      S.reminded = true; if (state.restReminder) { app.beep(620, 350); app.buzz([60, 60, 60]); } render();
    }
    clock(); saveIn -= dt / app.SPEED; if (saveIn <= 0) persist();
  }
  function restNow() { var e = S.log[S.log.length - 1], G = S.auto && scheme(S, S.items[e.i]); return G ? G.rest_s[0] : restOf(e.id); }
  function clock() {
    $("c-total").textContent = "Total " + fmt(Math.floor(S.total));
    var dur = duration();
    if (dur != null) $("c-big").textContent = fmt(dur - S.el);
    else if (S.phase === "rest" || S.phase === "wrest") $("c-big").textContent = fmt(Math.floor(S.el));
  }
  function render() {
    if ((S.phase === "wset" || S.phase === "wrest") && !wuNow()[S.u]) { S.u = 0; if (!wuNow().length) S.phase = "ready"; } // the move was swapped
    if (S.phase === "wset" || S.phase === "wrest") return renderWarmup();
    var ph = S.phase, n = next(), it = cur(), timed = ph === "warm" || ph === "cool";
    var target = ph === "rest" ? (n ? S.items[n.i] : null) : timed ? null : it, setNo = ph === "rest" ? (n ? n.s : 0) : S.s, exNo = ph === "rest" ? (n ? n.i : S.i) : S.i;
    var id = timed ? app.resolve(list()[S.k].exercise_id) : target ? target.id : null;
    $("view-custom").classList.toggle("is-rest", ph === "rest");
    $("c-phase").className = "phase " + (ph === "rest" ? "rest" : ph === "lead" || ph === "ready" ? "prep" : "work");
    $("c-phase").textContent = { warm: "Warm-up", cool: "Cool-down", ready: "Up next", lead: "Get in position", set: "Set " + (S.s + 1) + " of " + it.sets, rest: S.paused ? "Rest (paused)" : "Rest" }[ph];
    $("c-where").textContent = timed ? "Move " + (S.k + 1) + " of " + list().length : "Exercise " + (exNo + 1) + " of " + S.items.length;
    $("c-bar").style.width = (100 * S.log.length / S.setsPlanned) + "%";
    var big = $("c-big"); if (ph === "ready" || (ph === "set" && it.mode === "reps")) big.textContent = it.mode === "reps" ? it.reps : fmt(it.time_s);
    var rest = ph === "rest" && n ? restNow() : 0;
    $("c-sub").textContent = ph === "rest" ? (!rest ? "Go when you feel ready" : S.reminded ? "You've had " + rest + "s. Go when you're ready." : "About " + rest + "s suggested. Longer is fine.")
      : timed || ph === "lead" ? "" : it.mode === "reps" ? (EX[it.id].sides ? "reps each side" : "reps") : EX[it.id].sides === "switch" ? "switch sides at the halfway beep" : "";
    $("c-name").textContent = ph === "rest" ? (target ? "Next: " + EX[id].name : "Last set done!") : EX[id].name;
    if (ph === "rest" && !target) $("c-sub").textContent = "Log your last set, then " + (S.cool ? "cool down." : "finish.");
    var ul = $("c-cues"); ul.innerHTML = "";
    if (ph === "rest" && target) ul.appendChild(el("li", null, "Set " + (setNo + 1) + " of " + target.sets + " · " + dose(target)));
    else if (id) (timed ? EX[id].cues : cues(it)).forEach(function (c) { ul.appendChild(el("li", null, c)); });
    var Gs = !timed && ph !== "rest" && it && scheme(S, it);
    if (S.easy && !timed && ph !== "rest" && it) ul.appendChild(el("li", { class: "chg" }, app.DATA.easier_week.text.during));
    else if (Gs) { if (S.auto && it.rung) ul.appendChild(el("li", { class: "chg" }, ladderText(it, S.goal))); ul.appendChild(el("li", null, effortText(Gs) + ".")); }
    if (ph === "rest" && n && !n.s && hasWarmups(n.i)) ul.appendChild(el("li", null, "First: " + plural(wuNow(n.i).length, "warm-up set")));
    renderLog();
    $("c-swap").hidden = !target; $("c-howto").hidden = !id; if (id) $("c-howto").textContent = app.howTo.label(id);
    var main = $("c-main"), more = $("c-more"); more.innerHTML = "";
    function add(l, f) { more.appendChild(btn(l, "", f)); }
    if (timed) { main.textContent = "Next move"; main.onclick = stepList; if (ph === "warm") add("Skip warm-up", arrive); else add((app.DATA.warm_cool || { texts: { skip_link: "Skip cool-down" } }).texts.skip_link, function () { finish(true, true); }); }
    if (ph === "ready") { main.textContent = "Start set " + (S.s + 1); main.onclick = begin; }
    if (ph === "lead") { main.textContent = "Start now"; main.onclick = function () { go("set"); }; }
    if (ph === "set") { main.textContent = "Done"; main.onclick = doneSet; }
    if (ph === "rest") {
      main.textContent = n ? (!n.s && hasWarmups(n.i) ? "Next: warm-up set" : "Next set") : S.cool ? "Start cool-down" : "Finish workout"; main.onclick = function () { S.paused = false; last = Date.now(); app.keepAwake(true); afterRest(); };
      add(S.paused ? "Resume clock" : "Pause clock", function () { setPaused(!S.paused); });
      add("Reset clock", function () { tick(); S.el = 0; S.reminded = false; persist(); render(); });
      add("Undo Done", function () { S.log.pop(); S.paused = false; last = Date.now(); app.keepAwake(true); go(it.mode === "time" ? "lead" : "set"); });
    } else if (!timed) { add("Skip set", function () { skip(false); }); if (S.s + 1 < it.sets) add("Skip exercise", function () { skip(true); }); }
    $("c-remind-row").hidden = !rest; $("c-remind").checked = state.restReminder;
    var nx = ph === "rest" || timed ? null : n;
    $("c-next").hidden = ph === "rest";
    $("c-next").textContent = timed ? (S.k + 1 < list().length ? "Next: " + EX[app.resolve(list()[S.k + 1].exercise_id)].name : ph === "warm" ? "Then: " + EX[S.items[0].id].name : "Last one. Nice work!")
      : nx ? (nx.i === S.i ? "Then: set " + (nx.s + 1) + " of " + it.sets : "Then: " + EX[S.items[nx.i].id].name) : S.cool ? "Then: cool-down" : "Last set!";
    clock();
  }
  function renderWarmup() {
    var rest = S.phase === "wrest", it = cur(), all = wuNow(), u = all[S.u], more = $("c-more"), main = $("c-main"), ul = $("c-cues");
    $("view-custom").classList.toggle("is-rest", rest);
    $("c-phase").className = "phase " + (rest ? "rest" : "prep");
    $("c-phase").textContent = rest ? "Rest" : "Warm-up set" + (all.length > 1 ? " " + (S.u + 1) + " of " + all.length : "");
    $("c-where").textContent = "Exercise " + (S.i + 1) + " of " + S.items.length;
    $("c-bar").style.width = (100 * S.log.length / S.setsPlanned) + "%";
    $("c-big").textContent = rest ? fmt(Math.floor(S.el)) : u.pct ? u.reps : "6–8";
    $("c-sub").textContent = rest ? "About " + u.rest_s + "s. Go when you're ready." : "easy reps" + (EX[u.id].sides ? " each side" : "");
    $("c-name").textContent = rest ? "Next: " + EX[it.id].name : EX[u.id].name;
    ul.innerHTML = "";
    if (rest) ul.appendChild(el("li", null, S.u + 1 < all.length ? "Warm-up set " + (S.u + 2) + " of " + all.length : "Set 1 of " + it.sets + " · " + dose(it)));
    else { ul.appendChild(el("li", null, warmupText(u, weightNow(S.i)))); ul.appendChild(el("li", null, "Doesn't count toward your sets.")); EX[u.id].cues.slice(0, 2).forEach(function (c) { ul.appendChild(el("li", null, c)); }); }
    renderLog();
    $("c-swap").hidden = false; $("c-howto").hidden = false; $("c-howto").textContent = app.howTo.label(rest ? it.id : u.id);
    main.textContent = !rest ? "Done" : S.u + 1 < all.length ? "Next warm-up set" : "Start set 1"; main.onclick = rest ? afterWarmupRest : doneWarmupSet;
    more.innerHTML = ""; more.appendChild(btn(all.length > 1 ? "Skip warm-up sets" : "Skip warm-up set", "", function () { go("ready"); }));
    if (!rest) more.appendChild(btn("Skip exercise", "", function () { skip(true); }));
    $("c-remind-row").hidden = true; $("c-next").hidden = rest; $("c-next").textContent = "Then: set 1 of " + it.sets;
    clock();
  }
  function stopSheet(title) { app.openOverlay({ title: title, resume: function () { app.closeOverlay(); setPaused(false); }, end: function () { app.closeOverlay(); finish(false); }, wrong: title === "Stop and check" }); }
  function hold(open) { // pause while a sheet is open, then go back to how it was
    var was = S.paused; if (!was) setPaused(true);
    open(function () { if (!was && S) setPaused(false); });
  }
  $("c-wrong").addEventListener("click", function () { setPaused(true); stopSheet("Stop and check"); });
  $("c-end").addEventListener("click", function () { setPaused(true); stopSheet("Paused"); });
  $("c-remind").addEventListener("change", function () { setRemind($("c-remind").checked); });
  $("c-howto").addEventListener("click", function () {
    var n = next(), t = S.phase === "warm" || S.phase === "cool", id = t ? app.resolve(list()[S.k].exercise_id) : S.phase === "rest" ? S.items[n.i].id : S.phase === "wset" ? wuNow()[S.u].id : cur().id;
    S.phase === "rest" ? app.howTo.open(id) : hold(function (done) { app.howTo.open(id, done); }); // the rest stopwatch keeps going
  });
  $("c-swap").addEventListener("click", function () {
    var rest = S.phase === "rest", i = rest ? next().i : S.i;
    function pick(id) {
      var n = newItem(id, S.items[i].sets), had = n.sets, keep = S.log.some(function (e) { return e.i === i; });
      applyGoal({ goal: S.goal, auto: S.auto, items: [n] }); if (keep) n.sets = had; // sets already done on this slot: keep the count
      S.items[i] = n; delete S.wt[i]; S.setsPlanned = setCount(S);
      if (rest) { persist(); render(); } else if (keep) go("ready"); else arrive();
    }
    rest ? swapSheet(S.items[i].id, pick) : hold(function (done) { swapSheet(S.items[i].id, pick, done); });
  });

  function finish(reachedEnd, skippedCool) {
    clearInterval(timer); app.keepAwake(false);
    var s = S, rests = s.log.filter(function (e) { return e.rest_s != null; }), sum = rests.reduce(function (a, e) { return a + e.rest_s; }, 0);
    var entry = { date: new Date().toISOString(), kind: "custom", workout_id: s.id, title: s.name, minutes: Math.round(s.total / 60), total_s: Math.round(s.total), planned: s.planned,
      completed: reachedEnd && s.log.length >= s.setsPlanned * 0.9, sets_done: s.log.length, sets_planned: s.setsPlanned, rest_total_s: sum, rest_avg_s: rests.length ? Math.round(sum / rests.length) : null, sets: s.log, rating: null };
    var keep = s.total >= 60 || s.log.length > 0;
    S = null; state.session = null;
    if (s.goal) { entry.goal = s.goal; entry.auto = !!s.auto; entry.targets = s.items.map(function (it) { return it.mode === "time" ? { time_s: it.time_s } : { reps: it.reps, rung: it.rung || 0 }; }); }
    if (s.easy) entry.easy = true;
    if (keep) {
      state.history.unshift(entry); state.history = state.history.slice(0, 200);
      entry.changes = s.easy ? [] : plan(entry, s); applyPlan(s.id, entry.changes); // easier week: targets stay where they were
      app.logged(entry);
    }
    app.save();
    app.showDone(keep ? entry : null, reachedEnd ? "Workout complete!" : "Workout ended",
      fmt(entry.total_s) + " total · " + entry.sets_done + " of " + entry.sets_planned + " sets" + (entry.rest_avg_s != null ? " · average rest " + fmt(entry.rest_avg_s) : "") + (skippedCool && app.DATA.warm_cool ? ". " + app.DATA.warm_cool.texts.skipped : ""));
    renderNext(keep ? entry : null);
  }

  /* ---------- history ---------- */
  function historyItem(e) {
    var li = el("li", { class: "c-hist" }), det = el("details"), sm = el("summary"), left = el("div");
    left.appendChild(el("div", null, e.title));
    left.appendChild(el("small", null, new Date(e.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) + " · " + e.sets_done + " of " + plural(e.sets_planned, "set") +
      (e.rest_avg_s != null ? " · avg rest " + fmt(e.rest_avg_s) : "") + (e.rating ? " · rated " + { easy: "Easy", right: "Just right", hard: "Too hard" }[e.rating] : "")));
    sm.appendChild(left); sm.appendChild(el("b", null, e.minutes + " min" + (e.completed ? "" : "*"))); det.appendChild(sm);
    var ul = el("ul");
    e.sets.forEach(function (s) { ul.appendChild(el("li", null, (EX[s.id] ? EX[s.id].name : s.id) + ": " + (s.reps != null ? plural(s.reps, "rep") + (EX[s.id] && EX[s.id].sides ? " each side" : "") + (s.target != null && s.target !== s.reps ? " (aim " + s.target + ")" : "") : s.time_s + "s") +
      (s.kg != null ? " at " + SU.showW(s.kg) : "") + (s.more2 != null ? ", 2+ more: " + (s.more2 ? "yes" : "no") : "") + (s.steady != null ? ", steady: " + (s.steady ? "yes" : "no") : "") + (s.rest_s != null ? ", then rested " + fmt(s.rest_s) : ""))); });
    (e.changes || []).forEach(function (c) { ul.appendChild(el("li", { class: "chg" }, "Next time: " + c.text)); });
    ul.appendChild(el("li", null, "Total " + fmt(e.total_s) + (e.rest_avg_s != null ? ", resting " + fmt(e.rest_total_s) : "")));
    det.appendChild(ul); li.appendChild(det); return li;
  }

  document.addEventListener("visibilitychange", function () { if (S) { tick(); if (S) persist(); } });
  return { views: { mine: renderMine, builder: function () { renderBuilder(); }, library: renderLibrary }, renderHome: renderHome, historyItem: historyItem,
    running: function () { return !!S && !S.paused; }, session: function () { return S; }, estimate: estimate, nudges: nudges, weeklyLines: weeklyLines, weekSets: weekSets, safe: safe, afterRating: afterRating, plan: plan, applyPlan: applyPlan, renderNext: renderNext };
};
