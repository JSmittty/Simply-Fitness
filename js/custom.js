/* Simply Fitness: Build your own (library, builder, saved workouts) and its player with the rest stopwatch.
 * Workout: { id, name, warm, cool, items: [{ id, sets, mode: "reps"|"time", reps, time_s }] }
 * Uses SF_DATA.builder and the per-move fields from data/library-v0.4.js. */
window.SF_CUSTOM = function (app) {
  "use strict";
  var $ = app.$, el = app.el, fmt = app.fmt, EX = app.EX, B = app.DATA.builder, state = app.state, NO = B.nudge_over;
  var GROUP = {}; B.groups.forEach(function (g) { GROUP[g[0]] = g[1]; });
  var LIMIT = { sets: [1, 10, 1], reps: [1, 50, 1], time_s: [10, 300, 5] }; // min, max, step
  var LEAD_S = 5, AWAY_S = 1200, RESUME_H = 6; // get-in-position countdown; auto-pause after a 20 min gap; how long an interrupted workout can be resumed
  var group = B.groups[0][0];

  function btn(label, cls, fn, aria) { var b = el("button", { type: "button", class: "btn small " + (cls || "") }, label); if (aria) b.setAttribute("aria-label", aria); b.addEventListener("click", fn); return b; }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function clamp(k, v) { var l = LIMIT[k]; v = Math.round(Number(v)); return isFinite(v) ? Math.max(l[0], Math.min(l[1], v)) : l[0]; }

  /* ---------- rules ---------- */
  function allowed(id) { return EX[id].level !== "harder" || app.harderUnlocked(); }
  function visible(id) { return EX[id].level !== "harder" || !app.moderateOnly(); } // moderate-only users never see harder moves
  function newItem(id, sets) {
    var d = EX[id].defaults;
    return { id: id, sets: sets || d.sets, mode: d.mode, reps: d.reps || 10, time_s: d.time_s || 30 };
  }
  /* A copy that is safe to show or start now: unknown moves dropped, harder moves the user can't use replaced by the nearest easier one. */
  function safe(w) {
    var out = { id: w.id, name: String(w.name || "").slice(0, 40), warm: w.warm !== false, cool: w.cool !== false, items: [], changed: [] };
    (w.items || []).forEach(function (it) {
      if (!it || !EX[it.id]) return;
      var id = it.id; while (id && !allowed(id)) id = EX[id].easier;
      if (!id) return;
      var n = id === it.id ? { id: id, sets: it.sets, mode: it.mode === "time" ? "time" : "reps", reps: it.reps, time_s: it.time_s } : newItem(id, it.sets);
      for (var k in LIMIT) n[k] = clamp(k, n[k]);
      if (id !== it.id) out.changed.push(id);
      out.items.push(n);
    });
    return out;
  }
  function changedText(w) { return w.changed.length ? "Harder moves are off for you right now, so we used an easier version: " + w.changed.map(function (id) { return EX[id].name; }).join(", ") + "." : ""; }
  function restOf(id) { return EX[id].suggested_rest_s || 0; }
  function workSec(it) { return it.mode === "time" ? it.time_s : it.reps * B.seconds_per_rep * (EX[it.id].sides ? 2 : 1); }
  function part(type) { return app.DATA.workouts[0].blocks.filter(function (b) { return b.type === type; })[0].steps; }
  function partSec(type) { return part(type).reduce(function (a, s) { return a + s.work_s; }, 0); }
  function estimate(w) { // Researcher's formula: sets × (work + rest) + warm-up and cool-down
    return w.items.reduce(function (a, it) { return a + it.sets * (workSec(it) + restOf(it.id)); }, 0) + (w.warm ? partSec("warmup") : 0) + (w.cool ? partSec("cooldown") : 0);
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
    return [x.position[0].toUpperCase() + x.position.slice(1), x.equipment.length ? "Needs: " + x.equipment.join(", ") : "No equipment"].join(" · ");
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
    if (!w.warm && w.items.length) out.push("The warm-up is off. A few easy minutes first helps you ease in.");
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
      if (w.changed.length) c.appendChild(el("p", { class: "warn" }, changedText(w)));
      var row = el("div", { class: "three" }), go = btn("Start", "primary", function () { start(w); }, "Start " + w.name);
      go.disabled = !app.screenedOk() || !w.items.length;
      row.appendChild(go);
      row.appendChild(btn("Edit", "", function () { edit(raw); }, "Edit " + w.name));
      row.appendChild(btn("Delete", "danger", function () {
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
  function renderBuilder(focus) {
    var d = draft(), s = safe(d), note = changedText(s);
    if (s.changed.length || s.items.length !== d.items.length) { d.items = s.items; touch(); }
    blockedNote();
    if ($("b-name").value !== d.name) $("b-name").value = d.name;
    $("b-warm").checked = d.warm; $("b-cool").checked = d.cool; $("b-remind").checked = state.restReminder;
    $("b-msg").textContent = note;
    var tot = $("b-total"); tot.innerHTML = "";
    tot.appendChild(el("b", null, "About " + Math.round(estimate(d) / 60) + " min"));
    tot.appendChild(el("span", { class: "hint" }, plural(d.items.length, "exercise") + " · " + plural(setCount(d), "set")));
    var nb = $("b-nudges"); nb.innerHTML = "";
    nudges(d).forEach(function (t) { nb.appendChild(el("p", { class: "nudge" }, "Tip: " + t)); });
    var ol = $("b-items"); ol.innerHTML = "";
    if (!d.items.length) ol.appendChild(el("li", { class: "empty" }, "No exercises yet. 4 to 6 is a good start: try one each for legs, glutes, chest, back and core."));
    d.items.forEach(function (it, i) {
      var x = EX[it.id], li = el("li", { class: "card" }), head = el("div", { class: "b-head" }), t = el("div");
      t.appendChild(el("b", null, (i + 1) + ". " + x.name));
      t.appendChild(el("div", { class: "hint" }, GROUP[x.muscle_groups[0]] + " · " + (restOf(it.id) ? "suggested rest " + restOf(it.id) + "s" : "no rest needed")));
      head.appendChild(t);
      function move(by) { return function () { d.items.splice(i, 1); d.items.splice(i + by, 0, it); touch(); renderBuilder((i + by) + (by < 0 ? "up" : "down")); }; }
      var up = btn("↑", "sq", move(-1), "Move up: " + x.name), dn = btn("↓", "sq", move(1), "Move down: " + x.name);
      up.disabled = !i; dn.disabled = i === d.items.length - 1; up.dataset.f = i + "up"; dn.dataset.f = i + "down";
      var ud = el("div", { class: "updown" }); ud.appendChild(up); ud.appendChild(dn); head.appendChild(ud); li.appendChild(head);
      var row = el("div", { class: "b-dose" });
      row.appendChild(stepper(it, "sets", "sets", plural(it.sets, "set")));
      row.appendChild(it.mode === "reps" ? stepper(it, "reps", "reps", plural(it.reps, "rep")) : stepper(it, "time_s", "time", it.time_s + "s"));
      li.appendChild(row);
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
      act.appendChild(btn("Remove", "danger", function () { d.items.splice(i, 1); touch(); renderBuilder(); }, "Remove " + x.name));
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
    var rec = { id: d.id, name: d.name, warm: d.warm, cool: d.cool, items: copy(d.items) }, at = state.saved.map(function (w) { return w.id; }).indexOf(d.id);
    if (at >= 0) state.saved[at] = rec; else state.saved.unshift(rec);
    var ok = app.save();
    if (!ok) { state.saved = before; state.draft = was; }
    renderBuilder();
    $("b-msg").textContent = ok ? "Saved on this device. Find it under My workouts on the first screen." : "Couldn't save. Your browser may be in private mode or out of space. You can still start this workout.";
  });
  $("b-start").addEventListener("click", function () { start(safe(draft())); });

  /* ---------- swaps ---------- */
  function swapSheet(id, pick, closed) {
    var list = EX[id].alternatives.filter(visible).filter(function (a) { return !state.noFloor || EX[a].position !== "floor"; });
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
    ids.sort(function (a, b) { return order[EX[a].level] - order[EX[b].level]; });
    $("lib-note").textContent = plural(ids.length, "move") + ", easiest first." + (app.moderateOnly() ? " Harder moves stay off based on your health check." : app.harderUnlocked() ? "" : " Harder moves unlock at step " + app.harderStep + " of the guided workouts.");
    var box = $("lib-list"); box.innerHTML = "";
    ids.forEach(function (id) {
      var x = EX[id], c = el("div", { class: "card lib" }), n = d.items.filter(function (it) { return it.id === id; }).length, it = newItem(id);
      var h = el("h3", null, x.name); if (x.level !== "standard") h.appendChild(el("span", { class: "tag" }, app.LEVEL_NAMES[x.level])); c.appendChild(h);
      c.appendChild(el("div", { class: "hint" }, meta(id)));
      c.appendChild(el("div", { class: "hint" }, plural(it.sets, "set") + " of " + dose(it) + (restOf(id) ? " · rest about " + restOf(id) + "s" : "")));
      var alts = x.alternatives.filter(visible), det = el("details");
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
   * log: [{ i, id, reps|time_s, rest_s }] one per set done; rest_s = the real rest taken after it. */
  var S = null, timer = null, last = 0, lastWhole = null, half = false, saveIn = 0;
  function start(w) {
    if (!app.screenedOk()) return app.askHealthCheck();
    w = safe(w); if (!w.items.length) return;
    if (state.session && !window.confirm("You have a workout in progress. Drop it and start this one?")) return;
    state.notice = "";
    S = { v: 1, id: w.id, name: w.name.trim() || "My workout", items: w.items, warm: w.warm, cool: w.cool, planned: Math.round(estimate(w) / 60), setsPlanned: setCount(w),
      phase: "ready", i: 0, s: 0, k: 0, el: 0, restAll: 0, total: 0, reminded: false, paused: false, log: [], savedAt: Date.now() };
    run(); go(w.warm ? "warm" : "ready");
  }
  function resumeSession() {
    if (!app.screenedOk()) return app.askHealthCheck();
    S = state.session; S.paused = false;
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
  function begin() { app.beep(1175, 200); go(cur().mode === "time" ? "lead" : "set"); }
  function doneSet() {
    var it = cur(), e = { i: S.i, id: it.id, rest_s: null };
    if (it.mode === "reps") e.reps = it.reps; else e.time_s = Math.min(it.time_s, Math.round(S.el));
    S.log.push(e); app.beep(440, 250); app.buzz(120);
    if (!next() && !S.cool) return finish(true);
    go("rest");
  }
  function afterRest() { S.log[S.log.length - 1].rest_s = Math.round(S.restAll); var n = next(); if (!n) { S.k = 0; return go("cool"); } S.i = n.i; S.s = n.s; begin(); }
  function skip(whole) {
    if (whole) S.s = cur().sets - 1;
    var n = next();
    if (n) { S.i = n.i; S.s = n.s; return go("ready"); }
    if (S.cool) { S.k = 0; return go("cool"); }
    finish(true);
  }
  function stepList() { // next warm-up or cool-down move
    S.k++; if (S.k < list().length) { app.beep(1175, 250); app.buzz(150); return go(S.phase); }
    if (S.phase === "warm") { app.beep(1320, 300); return go("ready"); }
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
    if (S.phase === "rest" && !S.reminded && restOf(S.log[S.log.length - 1].id) && S.el >= restOf(S.log[S.log.length - 1].id)) {
      S.reminded = true; if (state.restReminder) { app.beep(620, 350); app.buzz([60, 60, 60]); } render();
    }
    clock(); saveIn -= dt / app.SPEED; if (saveIn <= 0) persist();
  }
  function clock() {
    $("c-total").textContent = "Total " + fmt(Math.floor(S.total));
    var dur = duration();
    if (dur != null) $("c-big").textContent = fmt(dur - S.el);
    else if (S.phase === "rest") $("c-big").textContent = fmt(Math.floor(S.el));
  }
  function render() {
    var ph = S.phase, n = next(), it = cur(), timed = ph === "warm" || ph === "cool";
    var target = ph === "rest" ? (n ? S.items[n.i] : null) : timed ? null : it, setNo = ph === "rest" ? (n ? n.s : 0) : S.s, exNo = ph === "rest" ? (n ? n.i : S.i) : S.i;
    var id = timed ? app.resolve(list()[S.k].exercise_id) : target ? target.id : null;
    $("view-custom").classList.toggle("is-rest", ph === "rest");
    $("c-phase").className = "phase " + (ph === "rest" ? "rest" : ph === "lead" || ph === "ready" ? "prep" : "work");
    $("c-phase").textContent = { warm: "Warm-up", cool: "Cool-down", ready: "Up next", lead: "Get in position", set: "Set " + (S.s + 1) + " of " + it.sets, rest: S.paused ? "Rest (paused)" : "Rest" }[ph];
    $("c-where").textContent = timed ? "Move " + (S.k + 1) + " of " + list().length : "Exercise " + (exNo + 1) + " of " + S.items.length;
    $("c-bar").style.width = (100 * S.log.length / S.setsPlanned) + "%";
    var big = $("c-big"); if (ph === "ready" || (ph === "set" && it.mode === "reps")) big.textContent = it.mode === "reps" ? it.reps : fmt(it.time_s);
    var rest = ph === "rest" ? restOf(S.log[S.log.length - 1].id) : 0;
    $("c-sub").textContent = ph === "rest" ? (!rest ? "Go when you feel ready" : S.reminded ? "You've had " + rest + "s. Go when you're ready." : "About " + rest + "s suggested. Longer is fine.")
      : timed || ph === "lead" ? "" : it.mode === "reps" ? (EX[it.id].sides ? "reps each side" : "reps") : EX[it.id].sides === "switch" ? "switch sides at the halfway beep" : "";
    $("c-name").textContent = ph === "rest" ? (target ? "Next: " + EX[id].name : "Last set done!") : EX[id].name;
    var ul = $("c-cues"); ul.innerHTML = "";
    if (ph === "rest" && target) ul.appendChild(el("li", null, "Set " + (setNo + 1) + " of " + target.sets + " · " + dose(target)));
    else if (id) (timed ? EX[id].cues : cues(it)).forEach(function (c) { ul.appendChild(el("li", null, c)); });
    $("c-swap").hidden = !target; $("c-howto").hidden = !id; if (id) $("c-howto").textContent = app.howTo.label(id);
    var main = $("c-main"), more = $("c-more"); more.innerHTML = "";
    function add(l, f) { more.appendChild(btn(l, "", f)); }
    if (timed) { main.textContent = "Next move"; main.onclick = stepList; if (ph === "warm") add("Skip warm-up", function () { go("ready"); }); else add("Skip cool-down", function () { finish(true); }); }
    if (ph === "ready") { main.textContent = "Start set " + (S.s + 1); main.onclick = begin; }
    if (ph === "lead") { main.textContent = "Start now"; main.onclick = function () { go("set"); }; }
    if (ph === "set") { main.textContent = "Done"; main.onclick = doneSet; }
    if (ph === "rest") {
      main.textContent = n ? "Next set" : "Start cool-down"; main.onclick = function () { S.paused = false; last = Date.now(); app.keepAwake(true); afterRest(); };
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
  function stopSheet(title) { app.openOverlay({ title: title, resume: function () { app.closeOverlay(); setPaused(false); }, end: function () { app.closeOverlay(); finish(false); } }); }
  function hold(open) { // pause while a sheet is open, then go back to how it was
    var was = S.paused; if (!was) setPaused(true);
    open(function () { if (!was && S) setPaused(false); });
  }
  $("c-wrong").addEventListener("click", function () { setPaused(true); stopSheet("Stop and check"); });
  $("c-end").addEventListener("click", function () { setPaused(true); stopSheet("Paused"); });
  $("c-remind").addEventListener("change", function () { setRemind($("c-remind").checked); });
  $("c-howto").addEventListener("click", function () {
    var n = next(), t = S.phase === "warm" || S.phase === "cool", id = t ? app.resolve(list()[S.k].exercise_id) : S.phase === "rest" ? S.items[n.i].id : cur().id;
    S.phase === "rest" ? app.howTo.open(id) : hold(function (done) { app.howTo.open(id, done); }); // the rest stopwatch keeps going
  });
  $("c-swap").addEventListener("click", function () {
    var rest = S.phase === "rest", i = rest ? next().i : S.i;
    function pick(id) { S.items[i] = newItem(id, S.items[i].sets); if (!rest) go("ready"); else { persist(); render(); } }
    rest ? swapSheet(S.items[i].id, pick) : hold(function (done) { swapSheet(S.items[i].id, pick, done); });
  });

  function finish(reachedEnd) {
    clearInterval(timer); app.keepAwake(false);
    var s = S, rests = s.log.filter(function (e) { return e.rest_s != null; }), sum = rests.reduce(function (a, e) { return a + e.rest_s; }, 0);
    var entry = { date: new Date().toISOString(), kind: "custom", workout_id: s.id, title: s.name, minutes: Math.round(s.total / 60), total_s: Math.round(s.total), planned: s.planned,
      completed: reachedEnd && s.log.length >= s.setsPlanned * 0.9, sets_done: s.log.length, sets_planned: s.setsPlanned, rest_total_s: sum, rest_avg_s: rests.length ? Math.round(sum / rests.length) : null, sets: s.log, rating: null };
    var keep = s.total >= 60 || s.log.length > 0;
    S = null; state.session = null;
    if (keep) { state.history.unshift(entry); state.history = state.history.slice(0, 200); }
    app.save();
    app.showDone(keep ? entry : null, reachedEnd ? "Workout complete!" : "Workout ended",
      fmt(entry.total_s) + " total · " + entry.sets_done + " of " + entry.sets_planned + " sets" + (entry.rest_avg_s != null ? " · average rest " + fmt(entry.rest_avg_s) : ""));
  }

  /* ---------- history ---------- */
  function historyItem(e) {
    var li = el("li", { class: "c-hist" }), det = el("details"), sm = el("summary"), left = el("div");
    left.appendChild(el("div", null, e.title));
    left.appendChild(el("small", null, new Date(e.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) + " · " + e.sets_done + " of " + plural(e.sets_planned, "set") +
      (e.rest_avg_s != null ? " · avg rest " + fmt(e.rest_avg_s) : "") + (e.rating ? " · rated " + { easy: "Easy", right: "Just right", hard: "Too hard" }[e.rating] : "")));
    sm.appendChild(left); sm.appendChild(el("b", null, e.minutes + " min" + (e.completed ? "" : "*"))); det.appendChild(sm);
    var ul = el("ul");
    e.sets.forEach(function (s) { ul.appendChild(el("li", null, (EX[s.id] ? EX[s.id].name : s.id) + ": " + (s.reps ? plural(s.reps, "rep") + (EX[s.id] && EX[s.id].sides ? " each side" : "") : s.time_s + "s") + (s.rest_s != null ? ", then rested " + fmt(s.rest_s) : ""))); });
    ul.appendChild(el("li", null, "Total " + fmt(e.total_s) + (e.rest_avg_s != null ? ", resting " + fmt(e.rest_total_s) : "")));
    det.appendChild(ul); li.appendChild(det); return li;
  }

  document.addEventListener("visibilitychange", function () { if (S) { tick(); if (S) persist(); } });
  return { views: { mine: renderMine, builder: function () { renderBuilder(); }, library: renderLibrary }, renderHome: renderHome, historyItem: historyItem,
    running: function () { return !!S && !S.paused; }, session: function () { return S; }, estimate: estimate, nudges: nudges, safe: safe };
};
