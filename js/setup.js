/* Simply Fitness: equipment setup question, Settings, and the gym/bodyweight filter used everywhere.
 * state.equip = null (not asked yet) | { gym: true|false, off: [equipment tags the user doesn't have], at: ISO date }
 * state.units = "kg" | "lb" (for logged weights). Tags missing from `off` count as ticked, so new equipment
 * the Programmer adds later shows up ticked by default. */
window.SF_SETUP = function (app) {
  "use strict";
  var $ = app.$, el = app.el, EX = app.EX, state = app.state, G = app.DATA.gym || { equipment: {} };

  function gym() { return !!(state.equip && state.equip.gym); }
  function has(tag) { return gym() && (state.equip.off || []).indexOf(tag) < 0; }
  /* A move can be shown: bodyweight moves always; gym moves only on the gym track with every tag ticked. */
  function available(id) { var x = EX[id]; return !!x && (!x.gym || (gym() && x.equipment.every(has))) && !pregHidden(id); }
  /* Pregnancy mode (Chat & Safety, 22 Dec): hide moves lying on the back or face down. Nothing about weeks or due dates is stored. */
  var PG = app.CHAT.pregnancy || { hide: [], swap: {} };
  function pregnant() { return !!state.pregnant; }
  function pregHidden(id) { return pregnant() && (PG.hide.indexOf(id) >= 0 || !!(EX[id] && EX[id].on_back)); }
  /* The move to use instead in guided workouts: the listed swap, else the easier version if it isn't hidden, else march. */
  function pregSwap(id) {
    if (!pregHidden(id)) return id;
    var to = PG.swap[id]; if (to && EX[to] && !pregHidden(to)) return to;
    var e = EX[id].easier; return e && EX[e] && !pregHidden(e) ? e : "march";
  }
  function label(tag) { return G.equipment[tag] || tag.replace(/_/g, " "); }
  function needs(id) { var x = EX[id]; return x.gym ? x.equipment.map(label) : x.equipment; }

  /* Equipment checklist + weight units, drawn into every [data-equip] box. */
  function renderEquip() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-equip]"), function (box) {
      box.innerHTML = "";
      box.appendChild(el("p", { class: "hint" }, "Untick anything you don't have. Everything is ticked to start."));
      var list = el("div", { class: "equip" });
      Object.keys(G.equipment).forEach(function (tag) {
        var lab = el("label", { class: "check" }), cb = el("input", { type: "checkbox", "data-tag": tag });
        cb.checked = (state.equip && state.equip.off || []).indexOf(tag) < 0;
        cb.addEventListener("change", function () {
          var off = (state.equip.off || []).filter(function (t) { return t !== tag; });
          if (!cb.checked) off.push(tag);
          state.equip.off = off; app.save();
        });
        lab.appendChild(cb); lab.appendChild(el("span", null, label(tag))); list.appendChild(lab);
      });
      box.appendChild(list);
      var row = el("div", { class: "levelrow" }), seg = el("div", { class: "seg" });
      row.appendChild(el("span", null, "Weights in"));
      ["kg", "lb"].forEach(function (u) {
        var b = el("button", { type: "button", "data-units": u, "aria-pressed": String(state.units === u) }, u);
        b.addEventListener("click", function () { state.units = u; app.save(); renderEquip(); });
        seg.appendChild(b);
      });
      row.appendChild(seg); box.appendChild(row);
    });
  }
  function setTrack(isGym) {
    var was = state.equip;
    state.equip = { gym: isGym, off: was && was.off || [], at: new Date().toISOString() };
    app.save();
  }

  /* ---------- the one-time question ---------- */
  function renderSetup() {
    var g = state.equip && state.equip.gym;
    $("su-gym").setAttribute("aria-pressed", String(!!g)); $("su-bw").setAttribute("aria-pressed", "false");
    $("su-gymbox").hidden = !g;
    if (g) renderEquip();
  }
  $("su-gym").addEventListener("click", function () { setTrack(true); renderSetup(); $("su-gymbox").scrollIntoView({ block: "nearest" }); });
  $("su-bw").addEventListener("click", function () { setTrack(false); app.show("home"); });
  $("su-done").addEventListener("click", function () { app.show("home"); });

  /* ---------- Settings ---------- */
  /* ---------- pregnancy question: asked after the health check only when "pregnant or unsure" was Yes ---------- */
  function renderPreg() {
    $("pg-q").textContent = PG.question; $("pg-help").textContent = PG.help;
  }
  function setPreg(on) { state.pregnant = on; state.pregAsked = true; app.save(); }
  $("pg-yes").addEventListener("click", function () { setPreg(true); app.show(needsSetup() ? "setup" : "home"); });
  $("pg-no").addEventListener("click", function () { setPreg(false); app.show(needsSetup() ? "setup" : "home"); });
  function needsSetup() { return !state.equip; }

  function renderSettings() {
    $("set-preg").checked = pregnant(); $("set-preg-label").textContent = PG.setting;
    app.howTo.privacyInto($("set-privacy"));
    var ok = app.howTo.agreed(); $("set-yt").hidden = !ok;
    Array.prototype.forEach.call(document.querySelectorAll("#set-track button"), function (b) {
      b.setAttribute("aria-pressed", String(state.equip ? (b.dataset.track === "gym") === gym() : false));
    });
    $("set-gymbox").hidden = !gym();
    if (gym()) renderEquip();
    $("set-check").textContent = app.screenedOk() ? "Done. Retake it if your health changes. We'll ask again every year." : "Not done yet, or it needs retaking.";
  }
  Array.prototype.forEach.call(document.querySelectorAll("#set-track button"), function (b) {
    b.addEventListener("click", function () { setTrack(b.dataset.track === "gym"); renderSettings(); });
  });

  $("set-preg").addEventListener("change", function () { setPreg($("set-preg").checked); });
  $("set-yt-off").addEventListener("click", function () { state.videoOk = null; app.save(); renderSettings(); });

  /* ---------- weights ---------- */
  var LB = 2.20462;
  /* w = { kg } stored in kg; shown in the user's units, rounded to 0.5 */
  function toUnits(kg) { var v = state.units === "lb" ? kg * LB : kg; return Math.round(v * 2) / 2; }
  function fromUnits(v) { v = Number(v); if (!isFinite(v) || v < 0) return null; return state.units === "lb" ? v / LB : v; }
  function showW(kg) { return kg == null ? "" : toUnits(kg) + " " + state.units; }
  /* Last logged sets for a move, newest workout first: [{ date, sets: [{ reps, kg, more2 }] }] */
  function lastSessions(id, n) {
    var out = [];
    state.history.forEach(function (e) {
      if (out.length >= (n || 1) || e.kind !== "custom" || !e.sets) return;
      var s = e.sets.filter(function (x) { return x.id === id; });
      if (s.length) out.push({ date: e.date, sets: s });
    });
    return out;
  }
  function lastWeight(id) {
    var l = lastSessions(id, 1)[0]; if (!l) return null;
    for (var i = l.sets.length - 1; i >= 0; i--) if (l.sets[i].kg != null) return l.sets[i].kg;
    return null;
  }

  return { views: { setup: renderSetup, settings: renderSettings, preg: renderPreg }, gym: gym, pregnant: pregnant, pregHidden: pregHidden, pregSwap: pregSwap, pregNote: PG.note, has: has, available: available, label: label, needs: needs,
    toUnits: toUnits, fromUnits: fromUnits, showW: showW, lastSessions: lastSessions, lastWeight: lastWeight,
    needsSetup: needsSetup,
    needsPreg: function () { return !!(app.CHAT.pregnancy && state.screenAnswers && state.screenAnswers.unsure && !state.pregAsked); } };
};
