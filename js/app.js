/* Simply Fitness: plain JS, no build step. */
(function () {
  "use strict";

  var DATA = window.SF_DATA, CHAT = window.SF_CHAT;
  var EX = DATA.exercises;
  var params = new URLSearchParams(location.search);
  var SPEED = Math.max(1, Math.min(200, Number(params.get("speed")) || 1)); // ?speed=30 for testing
  var STORE_KEY = "sf.v1";
  var PROG = DATA.progression, STEPS = PROG.steps, LEVELS = PROG.levels, DAY = 864e5;
  var MIN_WORK_DONE = 0.9; // a workout counts toward moving up only if this share of its work time was really done (not skipped)
  var LEVEL_NAMES = { easier: "Easier", standard: "Standard", harder: "Harder" };
  var FW = DATA.first_weeks; // Programmer 28 Dec: first 2 weeks from the first logged workout
  function firstWeeks() { var h = state.history; return !!FW && FW.on(h.length ? h[h.length - 1].date : null, Date.now()); }
  if (CHAT.texts && DATA.goals && DATA.goals.text) DATA.goals.text.learning_done = CHAT.texts.learning_done; // Chat & Safety, 22 Dec: depends on form

  /* ---------- storage (wrapped: storage can throw or be empty) ---------- */
  var state = load();
  function defaults() { return { screened: false, screenAnswers: {}, screenedAt: null, step: PROG.start_step, pick: null, lastStepUp: null, layoffFor: null, soreFor: null, notice: "", lastMin: 30, history: [], saved: [], draft: null, session: null, noFloor: false, restReminder: true, equip: null, units: "kg", planStartedAt: null, videoOk: null, pregnant: false, pregAsked: false, soreDates: [], lastStopAt: null, easy: null, easyEndedAt: null, easyAfter: false, easySkipAt: null, comebackSkip: null }; }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && typeof s === "object") {
        if (!("step" in s)) s.step = s.level === "easier" ? 1 : PROG.start_step; // saved before the 6 steps existed
        delete s.level; delete s.easyStreak;
        var d = defaults(); for (var k in d) if (!(k in s)) s[k] = d[k]; return s; }
    } catch (e) {}
    return defaults();
  }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return true; } catch (e) { return false; } }

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function fmt(sec) { sec = Math.max(0, Math.ceil(sec)); var m = Math.floor(sec / 60), s = sec % 60; return m + ":" + (s < 10 ? "0" : "") + s; }
  function el(tag, attrs, text) { var e = document.createElement(tag); if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
  /* Gym users get the Programmer's gym versions (track: "gym") once they exist; until then the bodyweight ones. */
  function gymVersion(min) { return DATA.workouts.filter(function (w) { return w.duration_min === min && w.track === "gym"; })[0]; }
  /* Starter A and B (Programmer, 26 Dec): same length and track, then the variant. A missing variant is "A". */
  function variantOf(w) { return (w && w.variant) || "A"; }
  function candidates(min) {
    var gym = setup.gym() && gymVersion(min);
    return DATA.workouts.filter(function (w) { return w.duration_min === min && (gym ? w.track === "gym" : w.track !== "gym"); });
  }
  function variants(min) { var seen = {}; candidates(min).forEach(function (w) { seen[variantOf(w)] = 1; }); return Object.keys(seen).sort(); }
  /* By default the variant not done last time (newest guided workout), so A and B take turns; none yet gives A. */
  function nextVariant() {
    var last = state.history.filter(function (e) { return e.kind !== "custom"; })[0];
    return last && (last.variant || "A") === "A" ? "B" : "A";
  }
  function workoutFor(min, v) {
    var list = candidates(min); if (!list.length) return null;
    v = v || nextVariant();
    var w = list.filter(function (x) { return variantOf(x) === v; })[0] || list[0];
    return w.track === "gym" ? withFallbacks(w) : w;
  }
  /* Gym workouts: a move whose equipment is unticked becomes its bodyweight fallback (Programmer, 20 Dec). */
  function withFallbacks(w) {
    var c = JSON.parse(JSON.stringify(w));
    c.blocks.forEach(function (b) { b.steps.forEach(function (s) {
      if (!s.fallback || setup.available(s.exercise_id)) return;
      s.exercise_id = s.fallback;
      if ("fallback_note" in s) s.note = s.fallback_note; // a machine's note never shows on its home move (Programmer, 23 Dec)
      if (b.warmup_set) { s.exercise_id = EX[s.fallback].easier || s.fallback; s.note = "Easier version, 6-8 easy reps. Doesn't count as a set."; }
      if (b.type === "warmup") s.note = "Easy pace";
      if (b.kind === "strength") b.title = EX[s.fallback].name;
    }); });
    c.blocks.forEach(function (b, i) { // "Next: <machine>" before a move that became a home move turns into a short breather
      var nx = c.blocks[i + 1];
      if (b.steps[0].exercise_id === "change_station" && nx && !EX[nx.steps[0].exercise_id].gym) { b.title = "Breather"; b.steps[0].exercise_id = "walk_breathing"; b.steps[0].note = "Sip some water"; }
    });
    return c;
  }
  function blockLabel(b, idx, w) {
    if (b.type === "warmup") return "Warm-up";
    if (b.type === "cooldown") return "Cool-down";
    if (b.title) return b.title;
    var mains = w.blocks.filter(function (x) { return x.type === "main"; });
    return mains.length > 1 ? "Circuit " + (mains.indexOf(b) + 1) : "Main circuit";
  }

  /* ---------- the 6 steps ----------
   * state.step = earned step (1-6). state.pick = an easier version chosen by hand for now; it never changes the earned step. */
  function stepInfo(n) { return STEPS[n - 1]; }
  function stepOf(level) { return STEPS.filter(function (s) { return s.level === level; })[0].step; }
  function rank(level) { return LEVELS.indexOf(level); }
  function maxStep() { return maxLevel() === "harder" ? STEPS.length : PROG.moderate_only_max_step; }
  function rawStep() { return state.pick ? Math.min(state.step, stepOf(state.pick)) : state.step; }
  /* Easier week: guided workouts use one step lower for that workout only; the earned step doesn't change. */
  function activeStep() { var a = rawStep(); return extras && extras.easyOn() && DATA.easier_week ? DATA.easier_week.guidedStep(a) : a; }
  function level() { return stepInfo(activeStep()).level; }
  function setStep(n) {
    state.step = Math.max(1, Math.min(maxStep(), n));
    if (state.pick && rank(state.pick) >= rank(stepInfo(state.step).level)) state.pick = null;
  }
  function stepText(n) { var s = stepInfo(n); return LEVEL_NAMES[s.level] + " moves, " + s.work_s + "s work / " + s.rest_s + "s rest"; }
  /* Steps only follow guided workouts. Custom ones count as activity (layoff, totals) but never move the step. */
  function guidedHistory() { return state.history.filter(function (e) { return e.kind !== "custom" && !e.easy; }); } // easier-week workouts never count toward a step-up
  function when(e) { return new Date(e.date).getTime(); }
  /* Work/rest for one move: strength blocks follow the step, everything else stays as written. */
  function times(b, st) { return b.kind === PROG.step_timing_applies_to ? stepInfo(activeStep()) : st; }
  /* 14+ days since the last workout: one step down, once per break. */
  function checkLayoff() {
    var last = state.history[0];
    if (!last || state.layoffFor === last.date || Date.now() - when(last) < PROG.layoff_days * DAY) return;
    state.layoffFor = last.date;
    var from = state.step; setStep(from - PROG.layoff_steps_down);
    state.notice = "Welcome back! It's been a while, so " + (state.step < from ? "you're starting one step easier." : "take it easy today.");
    save();
  }
  /* Called after a finished workout rated Easy (history[0] is that workout). Returns the message to show. */
  function tryStepUp() {
    var h = guidedHistory(), e = h[0], prev = h[1], now = Date.now();
    if (state.step >= maxStep()) return maxLevel() === "harder" ? "You're on the top step. More workouts are coming."
      : "Nice. We'll stay at this step. Ask your doctor before you push harder.";
    if (planNow() && !planNow().finished && state.step >= PLAN.hold_step_at) return PLAN.text.hold; // 4-week plan: hold at step 4 until it's finished
    if (e.step < state.step) return "Nice. You used an easier version, so your step stays the same. Try " + LEVEL_NAMES[stepInfo(state.step).level] + " next time if you feel ready.";
    var counts = function (x) { return x && x.completed && x.rating === "easy" && x.step === state.step; };
    if (!counts(prev) || when(e) - when(prev) > PROG.easy_sessions_within_days * DAY) return "Noted. One more finished workout rated \"Easy\" within a week and we'll move you up.";
    if (state.lastStepUp && now - new Date(state.lastStepUp).getTime() < PROG.min_days_between_step_ups * DAY) return "Great work. You moved up less than a week ago, so we'll hold this step a little longer.";
    if (firstLongerThisWeek()) return "Great work. You tried a longer workout this week, so we'll hold your step for now. One change at a time.";
    setStep(state.step + 1); state.lastStepUp = new Date().toISOString();
    return "Moving you up to step " + state.step + ": " + stepText(state.step) + ".";
  }
  /* True if, in the last 7 days, the user finished a longer workout than they ever had before. */
  function firstLongerThisWeek() {
    var longest = 0, hit = false;
    guidedHistory().reverse().forEach(function (e) {
      if (!e.completed) return;
      if (longest && e.planned > longest && Date.now() - when(e) < 7 * DAY) hit = true;
      longest = Math.max(longest, e.planned);
    });
    return hit;
  }

  /* Variant chosen for a base exercise: session swap > current step's version > base. */
  function resolve(base, swaps) { return setup.pregSwap(pick(base, swaps)); } // pregnancy mode: moves on the back or face down get their standing or seated swap
  function pick(base, swaps) {
    if (swaps && swaps[base]) return swaps[base];
    var ex = EX[base];
    if (ex.gym) return base; // machines and dumbbells: same move at every step, the person picks the weight
    if (level() === "easier" && ex.easier) return ex.easier;
    if (level() === "harder" && ex.harder) return ex.harder;
    return base;
  }

  /* Turn a workout into a flat list of timed segments. */
  function buildTimeline(w) {
    var segs = [];
    var firstEx = w.blocks[0].steps[0].exercise_id;
    segs.push({ kind: "prep", seconds: DATA.prep_s, base: firstEx, block: "Get ready", round: "" });
    w.blocks.forEach(function (b, bi) {
      var label = blockLabel(b, bi, w), cool = b.type === "cooldown", skip = cool && !!b.skippable; // warm-cool-v1: the cool-down never counts toward the 90% work check
      var rounds = b.format === "circuit" ? (b.rounds || 1) : 1;
      for (var r = 1; r <= rounds; r++) {
        b.steps.forEach(function (st) {
          var t = times(b, st);
          segs.push({ kind: "work", seconds: t.work_s, breather: b.type === "main" && b.format !== "circuit", base: st.exercise_id, note: st.note || "", block: label,
            round: b.format === "circuit" ? "Round " + r + " of " + rounds : "", cool: cool, skippable: skip, tip: cool ? b.tip || "" : "" });
          if (t.rest_s > 0) segs.push({ kind: "rest", seconds: t.rest_s, block: label, round: "", cool: cool, skippable: skip });
        });
        if (r < rounds && b.rest_between_rounds_s > 0) segs.push({ kind: "rest", seconds: b.rest_between_rounds_s, block: label, round: "Round " + r + " done" });
      }
    });
    // merge back-to-back rests into one
    var out = [];
    segs.forEach(function (s) {
      var prev = out[out.length - 1];
      if (prev && prev.kind === "rest" && s.kind === "rest") { prev.seconds += s.seconds; if (s.round) prev.round = s.round; }
      else out.push(Object.assign({}, s));
    });
    return out;
  }
  function totalSeconds(w) { return buildTimeline(w).reduce(function (a, s) { return a + s.seconds; }, 0); }

  /* ---------- views ---------- */
  var current = null, TAB_OF = { workout: "home", mine: "home", builder: "home", library: "home", plan: "home", setup: "settings", preg: "settings" };
  function show(name) {
    ["safety", "preg", "setup", "settings", "plan", "home", "workout", "mine", "builder", "library", "player", "custom", "done", "progress", "ask"].forEach(function (v) { $("view-" + v).hidden = v !== name; });
    document.body.classList.toggle("in-player", name === "player" || name === "custom");
    document.body.classList.toggle("in-safety", name === "safety" || name === "setup" || name === "preg");
    Array.prototype.forEach.call(document.querySelectorAll("#tabs button"), function (b) {
      if (b.dataset.tab === (TAB_OF[name] || name)) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    current = name;
    if (name === "progress") renderProgress();
    if (name === "home") { checkLayoff(); renderHome(); }
    if (name === "workout") { checkLayoff(); selVar = null; renderPicker(); }
    if (name === "plan") renderPlan();
    if (custom.views[name]) custom.views[name]();
    if (setup.views[name]) setup.views[name]();
    window.scrollTo(0, 0);
  }
  Array.prototype.forEach.call(document.querySelectorAll("#tabs button"), function (b) {
    b.addEventListener("click", function () { show(b.dataset.tab); });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-disclaimer]"), function (p) { p.textContent = CHAT.disclaimer; });

  /* ---------- safety screen ---------- */
  function outcome() { return CHAT.outcomes[state.screenResult] || { can_start: false }; }
  function screenedOk() { return screenCurrent() && outcome().can_start; }
  /* Answers count for this version of the questions, and for one year. */
  function screenCurrent() { return state.screened && state.screenVersion === CHAT.screening_version && Date.now() - new Date(state.screenedAt || 0).getTime() < 365 * DAY; }
  function maxLevel() { return outcome().max_level || "standard"; }
  function renderSafety() {
    var ol = $("screening"), adv = $("screening-advice"), btn = $("safety-continue"), answers = {}, cleared = false;
    function add(q) {
      var li = el("li", { "data-li": q.id }), row = el("div", { class: "yn" });
      li.appendChild(el("div", null, q.question));
      ["Yes", "No"].forEach(function (lbl) {
        var b = el("button", { class: "btn small", "aria-pressed": "false", "data-q": q.id, "data-a": lbl.toLowerCase() }, lbl);
        b.addEventListener("click", function () {
          answers[q.id] = lbl === "Yes"; cleared = false;
          Array.prototype.forEach.call(row.children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          update();
        });
        row.appendChild(b);
      });
      li.appendChild(row); ol.appendChild(li);
    }
    function update() {
      var f = CHAT.screening_followup, open = ol.querySelector("[data-li=" + f.id + "]");
      if (answers[f.show_if_yes] && !open) add(f);
      if (!answers[f.show_if_yes] && open) { open.remove(); delete answers[f.id]; }
      var qs = CHAT.screening.concat(answers[f.show_if_yes] ? [f] : []);
      var done = qs.every(function (q) { return q.id in answers; }), key = done ? CHAT.screen(answers) : null, o = CHAT.outcomes[key];
      if (answers.symptoms) { key = "see_doctor"; o = CHAT.outcomes[key]; }
      adv.hidden = !o; adv.textContent = o ? o.text : "";
      if (o && o.confirm) {
        var lab = el("label"), cb = el("input", { type: "checkbox", id: "cleared" });
        cb.checked = cleared; cb.addEventListener("change", function () { cleared = cb.checked; });
        lab.appendChild(cb); lab.appendChild(document.createTextNode(" " + o.confirm)); adv.appendChild(el("br")); adv.appendChild(lab);
      }
      btn.disabled = !done;
      btn.onclick = function () {
        state.screened = true; state.healthChanged = false; state.screenedAt = new Date().toISOString(); state.screenVersion = CHAT.screening_version; state.screenAnswers = answers;
        state.screenResult = o.confirm && cleared ? o.after_confirm : key;
        if (!answers.unsure) state.pregAsked = false; // asked again if a later retake says "pregnant or unsure"
        setStep(state.step); save(); show(afterCheck());
      };
    }
    ol.innerHTML = ""; adv.hidden = true; btn.disabled = true; CHAT.screening.forEach(add);
    var why = $("screen-why"), T = CHAT.texts || {}; // Researcher 27 Dec: answers count for up to 12 months (PAR-Q+ 2025)
    var oldVer = state.screenVersion !== CHAT.screening_version, expired = Date.now() - new Date(state.screenedAt || 0).getTime() >= 365 * DAY;
    why.hidden = !state.screenedAt || !(oldVer || expired) || !!state.healthChanged;
    why.textContent = !oldVer ? T.screen_year || "It's been a year since your last health check. Health can change, so we ask again. It takes about a minute."
      : T.screen_updated || "The health questions were updated, so please answer them again. It takes about a minute.";
  }

  function afterCheck() { return setup.needsPreg() ? "preg" : setup.needsSetup() ? "setup" : "home"; }

  /* ---------- start screen: guided or Build your own ---------- */
  function renderCheck(node) {
    node.className = screenedOk() ? "hint" : "warn";
    node.textContent = screenedOk() ? CHAT.today_check : outcome().text || "Please finish the health check first.";
  }
  function renderHome() {
    var carded = extras.renderHome(); // weekly count, then the comeback or Easier week card
    $("home-notice").hidden = !state.notice || (carded && state.notice.indexOf("Welcome back") === 0); // one message at a time (Researcher 21 Dec)
    $("home-notice").textContent = state.notice || ""; // was stuck inside the comment above, so notices showed as an empty box
    renderCheck($("home-check")); // a "don't start" message goes above the options, the everyday tip below them
    var ch = document.querySelector(".choices"); ch.parentNode.insertBefore($("home-check"), screenedOk() ? ch.nextSibling : $("home-notice"));
    custom.renderHome();
    var pn = planNow();
    var fh = $("home-first"); fh.hidden = !(firstWeeks() && !pn && screenedOk()); fh.textContent = FW ? FW.text.start_hint : "";
    renderIll();
    $("home-plan").textContent = !pn ? "4-week plan" : pn.finished ? "Plan finished ✓" : "Plan: week " + pn.week;
  }

  /* "Feeling ill today?" (Researcher 27 Dec, PAR-Q+ 2025: delay activity during a cold or fever). Never blocks. */
  var illToday = null;
  function renderIll() {
    var today = new Date().toDateString(), on = illToday === today, T = CHAT.texts || {};
    $("ill-open").hidden = !screenedOk() || on; $("ill-msg").hidden = !on;
    $("ill-open").textContent = T.ill_q || "Feeling ill today (cold, fever)?";
    $("ill-msg").textContent = T.ill_rest || "Rest today and start again once you feel better. A fever, chest cold or body aches are good reasons to wait. When you come back, start with a 30-minute workout.";
  }
  $("ill-open").addEventListener("click", function () { illToday = new Date().toDateString(); renderIll(); });

  /* ---------- 4-week plan (Workout Programmer, plan v0.2) ---------- */
  var PLAN = DATA.plan;
  function planNow() { return state.planStartedAt ? PLAN.next(state.history, state.planStartedAt, state.lastStepUp, Date.now(), state.soreFor) : null; }
  function renderPlan() {
    var box = $("plan-body"), n = planNow(); box.innerHTML = "";
    box.appendChild(el("p", { class: "hint" }, PLAN.intro));
    if (n && !n.finished) {
      var c = el("div", { class: "card" }), wk = PLAN.weeks[n.week - 1];
      c.appendChild(el("h3", null, "Week " + n.week + ": " + wk.title));
      c.appendChild(el("p", null, wk.tip));
      c.appendChild(el("p", null, "Next: workout " + n.session + ", " + n.minutes + " minutes" + (n.optional ? " (optional)" : "") + "."));
      if (n.reason && PLAN.text[n.reason]) c.appendChild(el("p", { class: "notice" }, PLAN.text[n.reason]));
      if (n.ready_on > Date.now()) c.appendChild(el("p", { class: "hint" }, PLAN.text.rest + " Your next plan day is " + new Date(n.ready_on).toLocaleDateString(undefined, { weekday: "long" }) + "."));
      var go = el("button", { type: "button", class: "btn primary big" }, "Open the " + n.minutes + "-minute workout");
      go.addEventListener("click", function () { selMin = n.minutes; state.lastMin = selMin; save(); show("workout"); });
      c.appendChild(go); box.appendChild(c);
    } else if (n && n.finished) box.appendChild(el("p", { class: "notice" }, PLAN.text.finished));
    var ol = el("ol", { class: "plan-weeks" });
    PLAN.weeks.forEach(function (w, i) {
      var li = el("li"), done = n ? n.done[i] : 0;
      li.appendChild(el("b", null, w.title));
      var row = el("div", { class: "plan-row" });
      w.sessions.forEach(function (s, j) { row.appendChild(el("span", { class: "plan-s" + (j < done ? " on" : "") + (s.optional ? " opt" : "") }, (j < done ? "✓ " : "") + s.minutes + " min" + (s.optional ? " (optional)" : ""))); });
      li.appendChild(row); ol.appendChild(li);
    });
    box.appendChild(ol);
    extras.planCard($("plan-how"));
    if (!n) {
      var st = el("button", { type: "button", class: "btn primary big" }, "Start the plan");
      st.disabled = !screenedOk();
      st.addEventListener("click", function () { state.planStartedAt = new Date().toISOString(); save(); renderPlan(); window.scrollTo(0, 0); });
      box.appendChild(st);
      if (!screenedOk()) box.appendChild(el("p", { class: "warn" }, "Please finish the health check first."));
    } else {
      var lv = el("button", { type: "button", class: "btn small" }, n.finished ? "Close the plan" : "Leave the plan");
      lv.addEventListener("click", function () { if (n.finished || window.confirm("Leave the plan? Your step and history stay.")) { state.planStartedAt = null; save(); renderPlan(); } });
      box.appendChild(lv);
      box.appendChild(el("p", { class: "hint" }, "Any finished guided workout counts, whatever its length. Custom workouts don't tick a plan day."));
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-guided]"), function (b) {
    b.addEventListener("click", function () { selMin = Number(b.dataset.guided); state.lastMin = selMin; save(); show("workout"); });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-go]"), function (b) { b.addEventListener("click", function () { show(b.dataset.go); }); });

  /* ---------- picker ---------- */
  var selMin = firstWeeks() ? FW.guided_minutes : [30, 45, 60].indexOf(state.lastMin) >= 0 ? state.lastMin : 30;
  var selVar = null; // Starter A or B picked on the guided screen; null = the next one in turn
  function renderPicker() {
    Array.prototype.forEach.call(document.querySelectorAll(".dur"), function (b) {
      b.setAttribute("aria-checked", Number(b.dataset.min) === selMin ? "true" : "false");
    });
    Array.prototype.forEach.call(document.querySelectorAll("#level-seg button"), function (b) {
      b.setAttribute("aria-pressed", b.dataset.level === level() ? "true" : "false");
      b.disabled = rank(b.dataset.level) > rank(stepInfo(state.step).level);
    });
    var gymNote = setup.gym() && !gymVersion(selMin) ? "Gym versions of the guided workouts are on the way. Until then, this is the bodyweight workout." : "";
    var firstNote = firstWeeks() && !planNow() && selMin !== FW.guided_minutes ? FW.text.start_hint : "";
    var nt = [extras.easyOn() ? DATA.easier_week.text.during_guided : "", state.notice, gymNote, firstNote].filter(Boolean).join(" ");
    $("notice").hidden = !nt; $("notice").textContent = nt;
    renderSore(false);
    var vs = variants(selMin), vbox = $("variant-seg");
    if (!selVar || vs.indexOf(selVar) < 0) selVar = vs.indexOf(nextVariant()) >= 0 ? nextVariant() : vs[0] || "A";
    vbox.innerHTML = ""; $("variant-row").hidden = vs.length < 2;
    vs.forEach(function (v) {
      var b = el("button", { type: "button", "aria-pressed": String(v === selVar) }, "Starter " + v + (v === nextVariant() ? " (next)" : ""));
      b.addEventListener("click", function () { selVar = v; renderPicker(); });
      vbox.appendChild(b);
    });
    var w = workoutFor(selMin, selVar), box = $("summary");
    box.innerHTML = "";
    renderCheck($("today-check"));
    if (!w) { box.textContent = "No workout yet for this length."; $("start").disabled = true; return; }
    $("start").disabled = !screenedOk();
    box.appendChild(el("h3", null, w.title));
    box.appendChild(el("div", { class: "hint" }, fmt(totalSeconds(w)) + " total · " + w.intensity_target));
    var ul = el("ul");
    w.blocks.forEach(function (b, i) {
      var names = [], seen = {};
      if (EX[b.steps[0].exercise_id].transition) return; // walking to the next machine: shown in the player only
      b.steps.forEach(function (s) { var id = resolve(s.exercise_id); if (!seen[id]) { seen[id] = 1; names.push(EX[id].name); } });
      var secs = b.steps.reduce(function (a, s) { return a + s.work_s + s.rest_s; }, 0) * (b.rounds || 1) + (b.rest_between_rounds_s || 0) * ((b.rounds || 1) - 1);
      var head = blockLabel(b, i, w) + (b.format === "circuit" ? " (" + b.rounds + (b.rounds === 1 ? " round, " : " rounds, ") + times(b, b.steps[0]).work_s + "s work / " + times(b, b.steps[0]).rest_s + "s rest)" : "") + " · " + fmt(secs);
      var li = el("li"); li.appendChild(el("b", null, head)); li.appendChild(el("div", null, names.join(", ")));
      ul.appendChild(li);
    });
    box.appendChild(ul);
    if (w.load_note) box.appendChild(el("p", { class: "hint" }, w.load_note));
    var need = w.track === "gym" ? w.equipment.filter(setup.has) : w.equipment;
    box.appendChild(el("div", { class: "hint" }, "Equipment: " + (need.length ? need.map(setup.label).join(", ") : "none of the gym equipment, based on what you ticked in Settings")));
    $("level-hint").textContent = state.pick ? "You're using an easier version for now. Your step (" + state.step + " of " + STEPS.length + ") is saved."
      : "Step " + state.step + " of " + STEPS.length + ": " + stepText(state.step) + "." +
        (maxLevel() !== "harder" ? " Harder moves stay off based on your health check." : state.step < stepOf("harder") ? " Harder unlocks at step " + stepOf("harder") + "." : "");
  }
  /* "Too sore to move normally" drops one step, once per workout, and only in the week after it. */
  function renderSore(open) {
    var last = state.history[0], can = screenedOk() && last && state.soreFor !== last.date && Date.now() - when(last) < 7 * DAY;
    $("sore-open").hidden = !can || open; $("sore-box").hidden = !can || !open;
  }
  $("sore-open").addEventListener("click", function () { renderSore(true); });
  $("sore-no").addEventListener("click", function () { renderSore(false); });
  $("sore-yes").addEventListener("click", function () {
    var from = state.step; state.soreFor = state.history[0].date;
    state.soreDates = (state.soreDates || []).concat([new Date().toISOString()]).slice(-10); // "very sore twice in 7 days" offers an easier week
    setStep(rawStep() - PROG.limiting_soreness_steps_down);
    state.notice = "Wait until you can move normally before your next workout. " + (state.step < from ? "We've moved you to step " + state.step + " for when you're back." : "You're already on the easiest step.");
    save(); renderPicker(); window.scrollTo(0, 0);
  });
  Array.prototype.forEach.call(document.querySelectorAll(".dur"), function (b) {
    b.addEventListener("click", function () { selMin = Number(b.dataset.min); state.lastMin = selMin; save(); renderPicker(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll("#level-seg button"), function (b) {
    b.addEventListener("click", function () {
      state.pick = b.dataset.level === stepInfo(state.step).level ? null : b.dataset.level; save(); renderPicker();
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-recheck]"), function (b) {
    b.addEventListener("click", function () {
      state.screened = false; state.healthChanged = b.hasAttribute("data-changed"); save(); // the old answers stop counting as soon as a retake starts
      renderSafety(); show("safety");
    });
  });
  $("start").addEventListener("click", function () { startWorkout(workoutFor(selMin, selVar)); });

  /* ---------- audio / vibration / wake lock ---------- */
  var actx = null;
  function beep(freq, ms) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      var o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = freq; o.connect(g); g.connect(actx.destination);
      var t = actx.currentTime; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
      o.start(t); o.stop(t + ms / 1000);
    } catch (e) {}
  }
  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  var wakeLock = null;
  function keepAwake(on) {
    try {
      if (on && "wakeLock" in navigator) navigator.wakeLock.request("screen").then(function (l) { wakeLock = l; }).catch(function () {});
      else if (!on && wakeLock) { wakeLock.release(); wakeLock = null; }
    } catch (e) {}
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && ((current === "player" && P && !P.paused) || (current === "custom" && custom.running()))) keepAwake(true); });

  /* ---------- player ---------- */
  var P = null; // player state
  function startWorkout(w) {
    if (!screenedOk()) { renderSafety(); return show("safety"); }
    state.notice = ""; save();
    P = { w: w, segs: buildTimeline(w), i: 0, remaining: 0, endsAt: 0, paused: false, swaps: {}, timer: null, lastWhole: null, halfBeeped: false, workDone: 0, activeSec: 0 };
    P.total = P.segs.reduce(function (a, s) { return a + s.seconds; }, 0);
    P.workTotal = P.segs.reduce(function (a, s) { return a + (s.kind === "work" && !s.cool ? s.seconds : 0); }, 0);
    show("player"); keepAwake(true); beep(660, 120);
    goTo(0);
    P.timer = setInterval(tick, 100);
  }
  function goTo(i) {
    P.i = i; P.remaining = P.segs[i].seconds; P.lastWhole = null; P.halfBeeped = false;
    P.endsAt = performance.now() + P.remaining * 1000 / SPEED;
    render();
  }
  function focusBase() { // exercise that Easier/Harder applies to: current work, or the next work during rest/prep
    for (var j = P.i; j < P.segs.length; j++) if ((P.segs[j].kind === "work" && !EX[P.segs[j].base].transition) || (j === P.i && P.segs[j].kind === "prep")) return P.segs[j].base; // walking to a machine: act on the machine
    return null;
  }
  function nextWork(from) { for (var j = from; j < P.segs.length; j++) if (P.segs[j].kind === "work") return P.segs[j]; return null; }
  function render() {
    var s = P.segs[P.i];
    var view = $("view-player");
    view.classList.toggle("is-rest", s.kind === "rest");
    $("pl-phase").className = "phase " + s.kind;
    $("pl-phase").textContent = s.breather ? "Breather" : s.kind === "work" ? "Work" : s.kind === "rest" ? "Rest" : "Get ready";
    $("pl-block").textContent = s.block + (s.round ? " · " + s.round : "");
    var base = s.kind === "rest" ? (nextWork(P.i) || {}).base : s.base;
    var id = base ? resolve(base, P.swaps) : null;
    var nameEl = $("pl-name"), cues = $("pl-cues"); cues.innerHTML = "";
    if (s.kind === "work") {
      nameEl.textContent = EX[id].name;
      EX[id].cues.slice(0, 3).forEach(function (c) { cues.appendChild(el("li", null, c)); });
      if (s.note) cues.appendChild(el("li", null, s.note));
      if (s.tip) cues.appendChild(el("li", null, s.tip));
    } else if (id) {
      nameEl.textContent = s.kind === "rest" ? "Up next: " + EX[id].name : "First: " + EX[id].name;
      cues.appendChild(el("li", null, s.kind === "rest" ? "Breathe. Shake it out." : "Clear some space. Chair or counter nearby."));
    } else { nameEl.textContent = "Almost done"; }
    // swap buttons
    var fb = focusBase(), fid = fb ? resolve(fb, P.swaps) : null;
    $("pl-easier").disabled = !(fid && EX[fid].easier);
    $("pl-harder").disabled = !(fid && canHarder(fb, fid));
    $("pl-swap").style.visibility = fid ? "visible" : "hidden";
    if (fid) $("pl-howto").textContent = howTo.label(fid);
    // next-up preview: the next work segment after this one
    var nx = P.segs[P.i + 1], nxt = $("pl-next"); nxt.innerHTML = "";
    if (!nx) nxt.textContent = "Last one. Finish strong!";
    else {
      var nw = s.kind === "work" ? nextWork(P.i + 1) : (s.kind === "rest" ? nextWork(P.i + 1) : nextWork(P.i + 1));
      nxt.appendChild(document.createTextNode("Next: "));
      if (nx.kind === "rest") { nxt.appendChild(el("b", null, "Rest " + nx.seconds + "s")); if (nw) nxt.appendChild(document.createTextNode(", then " + EX[resolve(nw.base, P.swaps)].name)); }
      else nxt.appendChild(el("b", null, EX[resolve(nx.base, P.swaps)].name + " · " + nx.seconds + "s"));
    }
    var sk = $("pl-skipcool"), WC = DATA.warm_cool;
    if (sk) { sk.hidden = !(WC && s.cool && s.skippable); if (WC) sk.textContent = WC.texts.skip_link; }
    updateTime();
  }
  function remainingTotal() {
    var t = P.remaining; for (var j = P.i + 1; j < P.segs.length; j++) t += P.segs[j].seconds; return t;
  }
  function updateTime() {
    $("pl-timer").textContent = fmt(P.remaining);
    var left = remainingTotal();
    $("pl-left").textContent = fmt(left) + " left";
    $("pl-bar").style.width = (100 * (1 - left / P.total)).toFixed(1) + "%";
  }
  function syncClock() { // update the countdown and log time really spent (skipped time isn't logged)
    var before = P.remaining;
    P.remaining = Math.max(0, (P.endsAt - performance.now()) * SPEED / 1000);
    var spent = Math.max(0, before - P.remaining);
    P.activeSec += spent; if (P.segs[P.i].kind === "work" && !P.segs[P.i].cool) P.workDone += spent;
  }
  function tick() {
    if (!P || P.paused) return;
    syncClock();
    var whole = Math.ceil(P.remaining), s = P.segs[P.i];
    if (whole !== P.lastWhole) {
      if (whole <= 3 && whole >= 1) { beep(880, 90); buzz(40); }
      var needsHalf = s.kind === "work" && /switch|each side/i.test(s.note + " " + EX[resolve(s.base, P.swaps)].cues.join(" "));
      if (needsHalf && !P.halfBeeped && P.remaining <= s.seconds / 2) { P.halfBeeped = true; beep(520, 250); buzz([80, 60, 80]); }
      P.lastWhole = whole;
    }
    if (P.remaining <= 0) {
      if (P.i + 1 >= P.segs.length) return finish(true);
      beep(P.segs[P.i + 1].kind === "work" ? 1175 : 440, 300); buzz(200);
      goTo(P.i + 1); return;
    }
    updateTime();
  }
  /* One pause overlay (with the stop list) for both players. h = { title, resume, end } */
  var overlay = null;
  function openOverlay(h) { overlay = h; $("pause-title").textContent = h.title || "Paused";
    $("ov-resume").textContent = h.wrong ? "I feel fine, resume" : "Resume"; $("ov-resume").className = h.wrong ? "btn" : "btn primary big"; $("ov-end").className = h.wrong ? "btn danger big" : "btn danger";
    $("ov-resume").parentNode.insertBefore(h.wrong ? $("ov-end") : $("ov-resume"), h.wrong ? $("ov-resume") : $("ov-end"));
    $("pause-overlay").hidden = false; $("pause-overlay").querySelector(".overlay-box").scrollTop = 0; }
  function closeOverlay() { overlay = null; $("pause-overlay").hidden = true; }
  function setPaused(on, quiet) { // quiet: pause without the overlay (while a how-to is open)
    if (!P) return;
    if (on) { if (!P.paused) syncClock(); P.paused = true; }
    else { P.paused = false; P.endsAt = performance.now() + P.remaining * 1000 / SPEED; }
    if (on && !quiet) openOverlay({ title: quiet === false ? "Stop and check" : "Paused", resume: function () { setPaused(false); }, end: function () { setPaused(false); finish(false); }, wrong: quiet === false });
    if (!on) closeOverlay();
    $("pl-pause").textContent = on ? "▶" : "⏸";
    keepAwake(!on);
  }
  $("stop-title").textContent = CHAT.stop_if.title; $("stop-action").textContent = CHAT.stop_if.action;
  CHAT.stop_if.items.forEach(function (s) { $("stop-list").appendChild(el("li", null, s)); });
  $("pl-pause").addEventListener("click", function () { setPaused(!P.paused); });
  $("ov-resume").addEventListener("click", function () { if (overlay) overlay.resume(); });
  $("ov-end").addEventListener("click", function () { if (!overlay) return; var wrong = overlay.wrong; overlay.end(); if (wrong) { state.lastStopAt = new Date().toISOString(); $("done-stop").textContent = state.notice = CHAT.after_stop; $("done-stop").hidden = false; $("done-best").hidden = true; save(); } });
  $("pl-wrong").addEventListener("click", function () { setPaused(true, false); });
  $("pl-howto").addEventListener("click", function () {
    var fb = focusBase(); if (!fb) return;
    var was = P.paused; if (!was) setPaused(true, true);
    howTo.open(resolve(fb, P.swaps), function () { if (!was && P) setPaused(false); });
  });
  $("pl-skip").addEventListener("click", function () {
    if (P.i + 1 >= P.segs.length) return finish(true);
    goTo(P.i + 1); if (P.paused) P.remaining = P.segs[P.i].seconds;
  });
  $("pl-back").addEventListener("click", function () {
    var elapsed = P.segs[P.i].seconds - P.remaining;
    goTo(elapsed > 3 || P.i === 0 ? P.i : P.i - 1);
  });
  function canHarder(base, id) { return !!EX[id].harder && setup.available(EX[id].harder) && (stepInfo(state.step).level === "harder" || (id !== base && EX[base].easier === id)); }
  function swap(dir) {
    var fb = focusBase(); if (!fb) return;
    var cur = resolve(fb, P.swaps), to = dir === "harder" && !canHarder(fb, cur) ? null : EX[cur][dir];
    if (!to) return;
    if (dir === "harder" && EX[fb].easier === cur) to = fb; // come back to the planned move, not a look-alike
    P.swaps[fb] = to; beep(700, 60); render();
  }
  $("pl-easier").addEventListener("click", function () { swap("easier"); });
  $("pl-harder").addEventListener("click", function () { swap("harder"); });

  var skipCool = $("pl-skipcool");
  if (skipCool) skipCool.addEventListener("click", function () { if (P) finish(true, true); });
  function finish(completed, skippedCool) {
    clearInterval(P.timer); keepAwake(false);
    var doneSec = P.activeSec, reachedEnd = completed;
    completed = reachedEnd && P.workDone >= P.workTotal * MIN_WORK_DONE;
    var entry = { date: new Date().toISOString(), workout_id: P.w.id, title: P.w.title, minutes: Math.round(doneSec / 60),
      planned: P.w.duration_min, completed: completed, step: activeStep(), level: level(), swaps: P.swaps, rating: null, variant: variantOf(P.w) };
    if (extras.easyOn()) entry.easy = true;
    if (doneSec >= 60) { state.history.unshift(entry); state.history = state.history.slice(0, 200); extras.logged(entry); save(); }
    showDone(doneSec >= 60 ? entry : null, reachedEnd ? "Workout complete!" : "Workout ended", (completed ? "Nice work: " + P.w.duration_min + " minutes done." : "You did " + Math.round(doneSec / 60) + " of " + P.w.duration_min + " minutes. That still counts.") + (skippedCool && DATA.warm_cool ? " " + DATA.warm_cool.texts.skipped : ""));
  }
  var doneEntry = null; // the history entry the rating belongs to (null if it was too short to keep)
  function showDone(entry, title, sub) {
    doneEntry = entry; $("done-title").textContent = title; $("done-sub").textContent = sub + (entry && entry.back ? " You came back. That's the part that counts." : "");
    $("done-msg").textContent = ""; $("done-home").hidden = true; $("done-stop").hidden = true; $("done-next").innerHTML = "";
    showBest(entry);
    Array.prototype.forEach.call(document.querySelectorAll(".rate button"), function (b) { b.setAttribute("aria-pressed", "false"); b.disabled = false; });
    beep(1320, 400); buzz([100, 80, 100]);
    show("done");
  }
  function showBest(entry) { // "New best" plus the Chat & Safety suffix (24 Dec)
    var box = $("done-best"), has = !!(entry && entry.bests && entry.bests.length); box.hidden = !has; box.innerHTML = "";
    if (!has) return;
    box.appendChild(document.createTextNode("New best: " + entry.bests.join(" · ") + "."));
    var suf = (CHAT.texts || {}).new_best_suffix; if (suf) box.appendChild(el("small", null, suf));
  }
  Array.prototype.forEach.call(document.querySelectorAll(".rate button"), function (b) {
    b.addEventListener("click", function () {
      var r = b.dataset.rate, msg;
      if (doneEntry) doneEntry.rating = r;
      if (doneEntry && r === "hard" && doneEntry.bests) { delete doneEntry.bests; showBest(null); } // no New best after Too hard (C.texts.rules.new_best)
      if (doneEntry && doneEntry.kind === "custom" && doneEntry.easy) {
        msg = r === "hard" ? "Got it. Keep the weight the same, rest longer, and stop sooner if you need to." : "Noted. Easier-week workouts keep your targets where they were.";
      } else if (doneEntry && doneEntry.kind === "custom") {
        msg = doneEntry.auto ? { easy: "Noted. Your targets for next time are below.", hard: "Got it. Rest longer next time if you need to.", right: "Great. Your targets for next time are below." }[r]
          : { easy: "Noted. Next time, try a couple more reps, or the next weight up if it's a weighted move.", hard: "Got it. Next time, rest longer, do fewer sets, or swap in an easier move.", right: "Great. Keep it the same next time." }[r];
        var ch = custom.afterRating(doneEntry); if (ch) msg += " " + ch;
      } else if (r === "easy") {
        msg = doneEntry && doneEntry.easy ? "Noted. Easier-week workouts don't move your step." : doneEntry && doneEntry.completed ? tryStepUp() : "Noted. Only finished workouts count toward moving up.";
      } else if (r === "hard" && doneEntry && doneEntry.easy) {
        msg = "Got it. Easier-week workouts don't change your step. Rest longer and pause whenever you need to."; // nothing resets (Programmer, easier-week-v1)
      } else if (r === "hard") {
        var from = rawStep(); setStep(from - PROG.down_after_hard);
        msg = from > 1 ? "Got it. Next time is step " + state.step + ": " + stepText(state.step) + "." : "You're on the easiest step. Pause whenever you need to; that's fine.";
        if (firstWeeks()) { selMin = state.lastMin = FW.guided_minutes; if (!planNow()) msg += " " + FW.text.hard_guided; } // first 2 weeks: next one is 30 min too
      } else msg = "Great. We'll keep it the same next time.";
      save();
      Array.prototype.forEach.call(document.querySelectorAll(".rate button"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); x.disabled = true; });
      $("done-msg").textContent = msg; $("done-home").hidden = false;
    });
  });
  $("done-home").addEventListener("click", function () { P = null; doneEntry = null; show("progress"); });

  /* ---------- progress ---------- */
  function renderProgress() {
    var h = state.history, now = new Date();
    var monday = new Date(now); monday.setHours(0, 0, 0, 0); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    $("st-total").textContent = h.length;
    var wkN = h.filter(function (e) { return new Date(e.date) >= monday; }).length; // never show a zero (Researcher 21 Dec)
    $("st-week").textContent = wkN || "Aim " + extras.goal(); $("st-week").nextElementSibling.textContent = wkN ? "this week" : "workouts this week";
    $("st-weeks").textContent = extras.activeWeeks();
    $("st-min").textContent = h.reduce(function (a, e) { return a + (e.minutes || 0); }, 0);
    $("st-level").textContent = "Step " + state.step + " of " + STEPS.length;
    $("st-step").textContent = stepText(state.step);
    var bar = $("step-bar"); bar.innerHTML = "";
    STEPS.forEach(function (x) { bar.appendChild(el("i", { class: x.step <= state.step ? "on" : "" })); });
    extras.renderBests();
    var ul = $("history"); ul.innerHTML = "";
    if (!h.length) { ul.appendChild(el("li", null, "No workouts yet. Your history will show up here.")); return; }
    h.slice(0, 50).forEach(function (e) {
      if (e.kind === "custom") { ul.appendChild(custom.historyItem(e)); return; }
      var li = el("li"), left = el("div");
      left.appendChild(el("div", null, e.title));
      left.appendChild(el("small", null, new Date(e.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) + " · " + (e.step ? "Step " + e.step : LEVEL_NAMES[e.level]) + (e.rating ? " · rated " + ({ easy: "Easy", right: "Just right", hard: "Too hard" })[e.rating] : "")));
      li.appendChild(left);
      li.appendChild(el("b", null, e.minutes + " min" + (e.completed ? "" : "*")));
      ul.appendChild(li);
    });
  }

  /* ---------- chat ---------- */
  var exIndex = Object.keys(EX).filter(function (id) { return !EX[id].transition; }).map(function (id) {
    return { id: id, key: EX[id].name.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim() };
  }).sort(function (a, b) { return b.key.length - a.key.length; });
  function norm(t) { return " " + t.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ") + " "; }
  function answer(q) {
    var n = norm(q), raw = q.toLowerCase();
    var s = CHAT.find(q, "safety"); if (s) return s;
    var move = exercise(n); if (move && /how (do|to)|show me|what is/.test(raw)) return move;
    return CHAT.find(q, "faq") || move || { text: CHAT.fallback };
  }
  function exercise(n) {
    var nPlain = n.replace(/s /g, " "); // squats -> squat
    for (var i = 0; i < exIndex.length; i++) {
      var lock = EX[exIndex[i].id].level === "harder" && !app.harderUnlocked();
      var k = " " + exIndex[i].key + " ";
      if (n.indexOf(k) >= 0 || nPlain.indexOf(k) >= 0) {
        var ex = EX[exIndex[i].id], t = ex.name + ":\n• " + ex.cues.join("\n• ");
        if (lock) t = ex.name + " is a Harder move, and it's off for you right now." + (app.moderateOnly() ? " That's based on your health check." : " It opens at step " + app.harderStep + " of the guided workouts.");
        if (ex.easier) t += "\nEasier: " + EX[ex.easier].name;
        if (ex.harder && (EX[ex.harder].level !== "harder" || maxLevel() === "harder")) t += "\nHarder: " + EX[ex.harder].name;
        return { text: t };
      }
    }
    return null;
  }
  function addMsg(text, who, safety, source) {
    var m = el("div", { class: "msg " + who + (safety ? " safety" : "") }, text);
    if (source) { m.appendChild(el("br")); m.appendChild(el("a", { href: source, target: "_blank", rel: "noopener" }, "Source")); }
    $("chat-log").appendChild(m);
    window.scrollTo(0, document.documentElement.scrollHeight);
  }
  addMsg("Hi! Ask me about an exercise, soreness, how often to train, or what to do if something feels wrong.", "bot");
  function chip(label, fn, cls) { var b = el("button", { type: "button", class: "btn small " + (cls || "") }, label); b.addEventListener("click", fn); $("chips").appendChild(b); }
  chip("Something feels wrong", function () { addMsg(CHAT.stop_if.title + "\n- " + CHAT.stop_if.items.join("\n- ") + "\n\n" + CHAT.stop_if.action, "bot", true); }, "danger");
  ["how_often", "sore", "effort", "build_balanced", "rest_between"].forEach(function (id) {
    var f = CHAT.faq.filter(function (x) { return x.id === id; })[0];
    chip(f.q, function () { addMsg(f.q, "me"); addMsg(f.answer, "bot", false, f.source); });
  });
  $("chat-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var q = $("chat-input").value.trim(); if (!q) return;
    $("chat-input").value = "";
    addMsg(q, "me");
    var a = answer(q); addMsg(a.text, "bot", a.safety, a.source);
    if (a.workout) { var go = el("button", { type: "button", class: "btn small" }, a.workout === "builder" ? "Open Build your own" : "See the " + a.workout + "-minute workout");
      go.addEventListener("click", function () { if (a.workout === "builder") $("home-build").click(); else { selMin = a.workout; show("workout"); } }); $("chat-log").lastChild.appendChild(el("br")); $("chat-log").lastChild.appendChild(go); } // synchronous: replies stay in order
  });

  /* ---------- how-to viewer and custom workouts ---------- */
  var app = { DATA: DATA, EX: EX, CHAT: CHAT, SPEED: SPEED, state: state, save: save, defaults: defaults, $: $, el: el, fmt: fmt, show: show, beep: beep, buzz: buzz, keepAwake: keepAwake,
    screenedOk: screenedOk, askHealthCheck: function () { renderSafety(); show("safety"); }, resolve: resolve, step: function () { return activeStep(); }, level: level,
    moderateOnly: function () { return maxLevel() !== "harder"; }, harderUnlocked: function () { return maxLevel() === "harder" && stepInfo(state.step).level === "harder"; }, harderStep: stepOf("harder"),
    somethingWrong: function () { if (current === "player" && P) $("pl-wrong").click(); else if (current === "custom") $("c-wrong").click(); else howTo.stopList(); },
    openOverlay: openOverlay, closeOverlay: closeOverlay, showDone: showDone, LEVEL_NAMES: LEVEL_NAMES,
    firstWeeks: firstWeeks, nextVariant: nextVariant,
    openGuided: function (min) { selMin = min; state.lastMin = min; save(); show("workout"); }, logged: function (e) { extras.logged(e); }, easyOn: function () { return extras.easyOn(); } };
  var extras = null;
  var howTo = app.howTo = window.SF_HOWTO(app);
  var setup = app.setup = window.SF_SETUP(app);
  var custom = window.SF_CUSTOM(app);
  extras = window.SF_EXTRAS(app);

  /* ---------- start ---------- */
  renderSafety();
  checkLayoff();
  show(!screenCurrent() ? "safety" : afterCheck());

  try {
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener("load", function () { try { navigator.serviceWorker.register("sw.js").catch(function () {}); } catch (e) {} });
    }
  } catch (e) {}

  // test hooks
  window.SF = { workoutFor: workoutFor, planNow: planNow, buildTimeline: buildTimeline, totalSeconds: totalSeconds, answer: answer, state: function () { return state; }, player: function () { return P; }, custom: custom, extras: extras, resolve: resolve, setup: setup, variants: variants, nextVariant: nextVariant, firstWeeks: firstWeeks };
})();
