/* Simply Fitness: plain JS, no build step. */
(function () {
  "use strict";

  var DATA = window.SF_DATA, CHAT = window.SF_CHAT;
  var EX = DATA.exercises;
  var params = new URLSearchParams(location.search);
  var SPEED = Math.max(1, Math.min(200, Number(params.get("speed")) || 1)); // ?speed=30 for testing
  var STORE_KEY = "sf.v1";
  var LEVELS = DATA.progression.levels;
  var LEVEL_NAMES = { easier: "Easier", standard: "Standard", harder: "Harder" };

  /* ---------- storage (wrapped: storage can throw or be empty) ---------- */
  var state = load();
  function defaults() { return { screened: false, screenAnswers: {}, level: "standard", easyStreak: 0, lastMin: 30, history: [] }; }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && typeof s === "object") { var d = defaults(); for (var k in d) if (!(k in s)) s[k] = d[k]; return s; }
    } catch (e) {}
    return defaults();
  }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function fmt(sec) { sec = Math.max(0, Math.ceil(sec)); var m = Math.floor(sec / 60), s = sec % 60; return m + ":" + (s < 10 ? "0" : "") + s; }
  function el(tag, attrs, text) { var e = document.createElement(tag); if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
  function workoutFor(min) { return DATA.workouts.filter(function (w) { return w.duration_min === min; })[0]; }
  function blockLabel(b, idx, w) {
    if (b.type === "warmup") return "Warm-up";
    if (b.type === "cooldown") return "Cool-down";
    var mains = w.blocks.filter(function (x) { return x.type === "main"; });
    return mains.length > 1 ? "Circuit " + (mains.indexOf(b) + 1) : "Main circuit";
  }

  /* Variant chosen for a base exercise: session swap > level setting > base. */
  function resolve(base, swaps) {
    if (swaps && swaps[base]) return swaps[base];
    var ex = EX[base];
    if (state.level === "easier" && ex.easier) return ex.easier;
    if (state.level === "harder" && ex.harder) return ex.harder;
    return base;
  }

  /* Turn a workout into a flat list of timed segments. */
  function buildTimeline(w) {
    var segs = [];
    var firstEx = w.blocks[0].steps[0].exercise_id;
    segs.push({ kind: "prep", seconds: DATA.prep_s, base: firstEx, block: "Get ready", round: "" });
    w.blocks.forEach(function (b, bi) {
      var label = blockLabel(b, bi, w);
      var rounds = b.format === "circuit" ? (b.rounds || 1) : 1;
      for (var r = 1; r <= rounds; r++) {
        b.steps.forEach(function (st) {
          segs.push({ kind: "work", seconds: st.work_s, base: st.exercise_id, note: st.note || "", block: label,
            round: b.format === "circuit" ? "Round " + r + " of " + rounds : "" });
          if (st.rest_s > 0) segs.push({ kind: "rest", seconds: st.rest_s, block: label, round: "" });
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
  var current = null;
  function show(name) {
    ["safety", "workout", "player", "done", "progress", "ask"].forEach(function (v) { $("view-" + v).hidden = v !== name; });
    document.body.classList.toggle("in-player", name === "player");
    document.body.classList.toggle("in-safety", name === "safety");
    Array.prototype.forEach.call(document.querySelectorAll("#tabs button"), function (b) {
      if (b.dataset.tab === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    current = name;
    if (name === "progress") renderProgress();
    if (name === "workout") renderPicker();
    window.scrollTo(0, 0);
  }
  Array.prototype.forEach.call(document.querySelectorAll("#tabs button"), function (b) {
    b.addEventListener("click", function () { show(b.dataset.tab); });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-disclaimer]"), function (p) { p.textContent = CHAT.disclaimer; });

  /* ---------- safety screen ---------- */
  function renderSafety() {
    var ol = $("screening"); ol.innerHTML = "";
    var answers = {};
    CHAT.screening.forEach(function (q) {
      var li = el("li"); li.appendChild(el("div", null, q.question));
      var row = el("div", { class: "yn" });
      ["Yes", "No"].forEach(function (lbl) {
        var b = el("button", { class: "btn small", "aria-pressed": "false", "data-q": q.id, "data-a": lbl.toLowerCase() }, lbl);
        b.addEventListener("click", function () {
          answers[q.id] = lbl === "Yes";
          Array.prototype.forEach.call(row.children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          var done = CHAT.screening.every(function (qq) { return qq.id in answers; });
          var anyYes = Object.keys(answers).some(function (k) { return answers[k]; });
          $("screening-advice").hidden = !anyYes;
          $("screening-advice").textContent = CHAT.screening_advice;
          $("safety-continue").disabled = !done;
        });
        row.appendChild(b);
      });
      li.appendChild(row); ol.appendChild(li);
    });
    $("safety-continue").onclick = function () { state.screened = true; state.screenAnswers = answers; save(); show("workout"); };
  }

  /* ---------- picker ---------- */
  var selMin = [30, 45, 60].indexOf(state.lastMin) >= 0 ? state.lastMin : 30;
  function renderPicker() {
    Array.prototype.forEach.call(document.querySelectorAll(".dur"), function (b) {
      b.setAttribute("aria-checked", Number(b.dataset.min) === selMin ? "true" : "false");
    });
    Array.prototype.forEach.call(document.querySelectorAll("#level-seg button"), function (b) {
      b.setAttribute("aria-pressed", b.dataset.level === state.level ? "true" : "false");
    });
    var w = workoutFor(selMin), box = $("summary");
    box.innerHTML = "";
    if (!w) { box.textContent = "No workout yet for this length."; $("start").disabled = true; return; }
    $("start").disabled = false;
    var h = el("h3", null, w.title);
    h.appendChild(el("span", { class: "tag" + (w.status === "programmer" ? " real" : "") }, w.status === "programmer" ? "from Programmer" : "placeholder"));
    box.appendChild(h);
    box.appendChild(el("div", { class: "hint" }, fmt(totalSeconds(w)) + " total · " + w.intensity_target));
    var ul = el("ul");
    w.blocks.forEach(function (b, i) {
      var names = [], seen = {};
      b.steps.forEach(function (s) { var id = resolve(s.exercise_id); if (!seen[id]) { seen[id] = 1; names.push(EX[id].name); } });
      var secs = b.steps.reduce(function (a, s) { return a + s.work_s + s.rest_s; }, 0) * (b.rounds || 1) + (b.rest_between_rounds_s || 0) * ((b.rounds || 1) - 1);
      var head = blockLabel(b, i, w) + (b.format === "circuit" ? " (" + b.rounds + " rounds, " + b.steps[0].work_s + "s on / " + b.steps[0].rest_s + "s off)" : "") + " · " + fmt(secs);
      var li = el("li"); li.appendChild(el("b", null, head)); li.appendChild(el("div", null, names.join(", ")));
      ul.appendChild(li);
    });
    box.appendChild(ul);
    box.appendChild(el("div", { class: "hint" }, "Equipment: " + w.equipment.join(", ")));
    $("level-hint").textContent = state.level === "standard" ? "Standard versions. Tap Easier or Harder any time during the workout to swap a move."
      : LEVEL_NAMES[state.level] + " versions where one exists. You can still swap any move during the workout.";
  }
  Array.prototype.forEach.call(document.querySelectorAll(".dur"), function (b) {
    b.addEventListener("click", function () { selMin = Number(b.dataset.min); state.lastMin = selMin; save(); renderPicker(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll("#level-seg button"), function (b) {
    b.addEventListener("click", function () { state.level = b.dataset.level; state.easyStreak = 0; save(); renderPicker(); });
  });
  $("start").addEventListener("click", function () { startWorkout(workoutFor(selMin)); });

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
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && P && !P.paused) keepAwake(true); });

  /* ---------- player ---------- */
  var P = null; // player state
  function startWorkout(w) {
    P = { w: w, segs: buildTimeline(w), i: 0, remaining: 0, endsAt: 0, paused: false, swaps: {}, timer: null, lastWhole: null, halfBeeped: false, startedAt: Date.now() };
    P.total = P.segs.reduce(function (a, s) { return a + s.seconds; }, 0);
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
    for (var j = P.i; j < P.segs.length; j++) if (P.segs[j].kind === "work" || (j === P.i && P.segs[j].kind === "prep")) return P.segs[j].base;
    return null;
  }
  function nextWork(from) { for (var j = from; j < P.segs.length; j++) if (P.segs[j].kind === "work") return P.segs[j]; return null; }
  function render() {
    var s = P.segs[P.i];
    var view = $("view-player");
    view.classList.toggle("is-rest", s.kind === "rest");
    $("pl-phase").className = "phase " + s.kind;
    $("pl-phase").textContent = s.kind === "work" ? "Work" : s.kind === "rest" ? "Rest" : "Get ready";
    $("pl-block").textContent = s.block + (s.round ? " · " + s.round : "");
    var base = s.kind === "rest" ? (nextWork(P.i) || {}).base : s.base;
    var id = base ? resolve(base, P.swaps) : null;
    var nameEl = $("pl-name"), cues = $("pl-cues"); cues.innerHTML = "";
    if (s.kind === "work") {
      nameEl.textContent = EX[id].name;
      EX[id].cues.slice(0, 3).forEach(function (c) { cues.appendChild(el("li", null, c)); });
      if (s.note) cues.appendChild(el("li", null, s.note));
    } else if (id) {
      nameEl.textContent = s.kind === "rest" ? "Up next: " + EX[id].name : "First: " + EX[id].name;
      cues.appendChild(el("li", null, s.kind === "rest" ? "Breathe. Shake it out." : "Clear some space. Chair or counter nearby."));
    } else { nameEl.textContent = "Almost done"; }
    // swap buttons
    var fb = focusBase(), fid = fb ? resolve(fb, P.swaps) : null;
    $("pl-easier").disabled = !(fid && EX[fid].easier);
    $("pl-harder").disabled = !(fid && EX[fid].harder);
    $("pl-swap").style.visibility = fid && (EX[fid].easier || EX[fid].harder) ? "visible" : "hidden";
    // next-up preview: the next work segment after this one
    var nx = P.segs[P.i + 1], nxt = $("pl-next"); nxt.innerHTML = "";
    if (!nx) nxt.textContent = "Last one. Finish strong!";
    else {
      var nw = s.kind === "work" ? nextWork(P.i + 1) : (s.kind === "rest" ? nextWork(P.i + 1) : nextWork(P.i + 1));
      nxt.appendChild(document.createTextNode("Next: "));
      if (nx.kind === "rest") { nxt.appendChild(el("b", null, "Rest " + nx.seconds + "s")); if (nw) nxt.appendChild(document.createTextNode(", then " + EX[resolve(nw.base, P.swaps)].name)); }
      else nxt.appendChild(el("b", null, EX[resolve(nx.base, P.swaps)].name + " · " + nx.seconds + "s"));
    }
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
  function tick() {
    if (!P || P.paused) return;
    P.remaining = Math.max(0, (P.endsAt - performance.now()) * SPEED / 1000);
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
  function setPaused(on) {
    if (!P) return;
    if (on) { P.paused = true; P.remaining = Math.max(0, (P.endsAt - performance.now()) * SPEED / 1000); }
    else { P.paused = false; P.endsAt = performance.now() + P.remaining * 1000 / SPEED; }
    $("pause-overlay").hidden = !on;
    $("pl-pause").textContent = on ? "▶" : "⏸";
    keepAwake(!on);
  }
  $("pl-pause").addEventListener("click", function () { setPaused(!P.paused); });
  $("ov-resume").addEventListener("click", function () { setPaused(false); });
  $("ov-end").addEventListener("click", function () { setPaused(false); finish(false); });
  $("pl-skip").addEventListener("click", function () {
    if (P.i + 1 >= P.segs.length) return finish(true);
    goTo(P.i + 1); if (P.paused) P.remaining = P.segs[P.i].seconds;
  });
  $("pl-back").addEventListener("click", function () {
    var elapsed = P.segs[P.i].seconds - P.remaining;
    goTo(elapsed > 3 || P.i === 0 ? P.i : P.i - 1);
  });
  function swap(dir) {
    var fb = focusBase(); if (!fb) return;
    var cur = resolve(fb, P.swaps), to = EX[cur][dir];
    if (!to) return;
    P.swaps[fb] = to; beep(700, 60); render();
  }
  $("pl-easier").addEventListener("click", function () { swap("easier"); });
  $("pl-harder").addEventListener("click", function () { swap("harder"); });

  function finish(completed) {
    clearInterval(P.timer); keepAwake(false);
    var doneSec = P.total - remainingTotal();
    var entry = { date: new Date().toISOString(), workout_id: P.w.id, title: P.w.title, minutes: Math.round(doneSec / 60),
      planned: P.w.duration_min, completed: completed, level: state.level, swaps: P.swaps, rating: null };
    if (doneSec >= 60) { state.history.unshift(entry); state.history = state.history.slice(0, 200); save(); }
    P.entry = doneSec >= 60 ? entry : null;
    $("done-title").textContent = completed ? "Workout complete!" : "Workout ended";
    $("done-sub").textContent = completed ? "Nice work: " + P.w.duration_min + " minutes done." : "You did " + Math.round(doneSec / 60) + " of " + P.w.duration_min + " minutes. That still counts.";
    $("done-msg").textContent = ""; $("done-home").hidden = true;
    Array.prototype.forEach.call(document.querySelectorAll(".rate button"), function (b) { b.setAttribute("aria-pressed", "false"); b.disabled = false; });
    beep(1320, 400); buzz([100, 80, 100]);
    show("done");
  }
  Array.prototype.forEach.call(document.querySelectorAll(".rate button"), function (b) {
    b.addEventListener("click", function () {
      var r = b.dataset.rate, msg = "", idx = LEVELS.indexOf(state.level);
      if (P && P.entry) P.entry.rating = r;
      if (r === "easy") {
        state.easyStreak += 1;
        if (state.easyStreak >= DATA.progression.up_after_easy && idx < LEVELS.length - 1) {
          state.level = LEVELS[idx + 1]; state.easyStreak = 0; msg = "Moving you up: next time you'll get the " + LEVEL_NAMES[state.level] + " versions.";
        } else if (idx === LEVELS.length - 1) msg = "You're on the hardest versions we have. More workouts are coming.";
        else msg = "Noted. One more \"Easy\" and we'll move you up.";
      } else if (r === "hard") {
        state.easyStreak = 0;
        if (idx > 0) { state.level = LEVELS[idx - 1]; msg = "Got it: next time you'll get the " + LEVEL_NAMES[state.level] + " versions."; }
        else msg = "You're on the easiest versions. Take longer rests if you need them; that's fine.";
      } else { state.easyStreak = 0; msg = "Great. We'll keep it the same next time."; }
      save();
      Array.prototype.forEach.call(document.querySelectorAll(".rate button"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); x.disabled = true; });
      $("done-msg").textContent = msg; $("done-home").hidden = false;
    });
  });
  $("done-home").addEventListener("click", function () { P = null; show("progress"); });

  /* ---------- progress ---------- */
  function renderProgress() {
    var h = state.history, now = new Date();
    var monday = new Date(now); monday.setHours(0, 0, 0, 0); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    $("st-total").textContent = h.length;
    $("st-week").textContent = h.filter(function (e) { return new Date(e.date) >= monday; }).length;
    $("st-min").textContent = h.reduce(function (a, e) { return a + (e.minutes || 0); }, 0);
    $("st-level").textContent = LEVEL_NAMES[state.level];
    var ul = $("history"); ul.innerHTML = "";
    if (!h.length) { ul.appendChild(el("li", null, "No workouts yet. Your history will show up here.")); return; }
    h.slice(0, 50).forEach(function (e) {
      var li = el("li"), left = el("div");
      left.appendChild(el("div", null, e.title));
      left.appendChild(el("small", null, new Date(e.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) + " · " + LEVEL_NAMES[e.level] + (e.rating ? " · rated " + ({ easy: "Easy", right: "Just right", hard: "Too hard" })[e.rating] : "")));
      li.appendChild(left);
      li.appendChild(el("b", null, e.minutes + " min" + (e.completed ? "" : "*")));
      ul.appendChild(li);
    });
  }

  /* ---------- chat ---------- */
  var exIndex = Object.keys(EX).map(function (id) {
    return { id: id, key: EX[id].name.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim() };
  }).sort(function (a, b) { return b.key.length - a.key.length; });
  function norm(t) { return " " + t.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ") + " "; }
  function answer(q) {
    var n = norm(q), raw = q.toLowerCase();
    function hit(list) { return list.filter(function (e) { return e.keywords.some(function (k) { return raw.indexOf(k) >= 0 || n.indexOf(" " + k + " ") >= 0; }); })[0]; }
    var s = hit(CHAT.safety); if (s) return { text: s.answer, safety: true };
    var f = hit(CHAT.faq); if (f) return { text: f.answer };
    var nPlain = n.replace(/s /g, " "); // squats -> squat
    for (var i = 0; i < exIndex.length; i++) {
      var k = " " + exIndex[i].key + " ";
      if (n.indexOf(k) >= 0 || nPlain.indexOf(k) >= 0) {
        var ex = EX[exIndex[i].id], t = ex.name + ":\n• " + ex.cues.join("\n• ");
        if (ex.easier) t += "\nEasier: " + EX[ex.easier].name;
        if (ex.harder) t += "\nHarder: " + EX[ex.harder].name;
        return { text: t };
      }
    }
    return { text: CHAT.fallback };
  }
  function addMsg(text, who, safety) {
    var m = el("div", { class: "msg " + who + (safety ? " safety" : "") }, text);
    $("chat-log").appendChild(m);
    window.scrollTo(0, document.documentElement.scrollHeight);
  }
  addMsg("Hi! Ask me about an exercise, soreness, how often to train, or what to do if something feels wrong.", "bot");
  $("chat-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var q = $("chat-input").value.trim(); if (!q) return;
    $("chat-input").value = "";
    addMsg(q, "me");
    var a = answer(q); addMsg(a.text, "bot", a.safety); // synchronous: replies stay in order
  });

  /* ---------- start ---------- */
  renderSafety();
  show(state.screened ? "workout" : "safety");

  try {
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener("load", function () { try { navigator.serviceWorker.register("sw.js").catch(function () {}); } catch (e) {} });
    }
  } catch (e) {}

  // test hooks
  window.SF = { buildTimeline: buildTimeline, totalSeconds: totalSeconds, answer: answer, state: function () { return state; }, player: function () { return P; } };
})();
