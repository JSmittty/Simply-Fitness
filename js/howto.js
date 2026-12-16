/* Simply Fitness: bottom sheet + "Watch how" viewer.
 * A move may have `demo` (from the Workout Programmer, once Jason has picked a source):
 *   demo: "https://…"  or  { url, start_s?, end_s?, type?: "file" | "embed", credit?, credit_url? }
 * Works with YouTube and Vimeo links (turned into embeds), any other embed page, and video files (.mp4/.webm, also inside this repo).
 * The written cues always show, so a missing video or no internet still leaves something useful.
 * Nothing loads from a video site until the user taps the button. */
window.SF_HOWTO = function (app) {
  "use strict";
  var $ = app.$, el = app.el, EX = app.EX, onClose = null, lastFocus = null;

  function open(title, nodes, closed) {
    if (!$("sheet").hidden) close();
    lastFocus = document.activeElement; onClose = closed || null;
    $("sheet-title").textContent = title;
    var body = $("sheet-body"); body.innerHTML = "";
    nodes.forEach(function (n) { if (n) body.appendChild(n); });
    $("sheet").hidden = false; $("sheet").querySelector(".overlay-box").scrollTop = 0; $("sheet-close").focus();
  }
  function close() {
    if ($("sheet").hidden) return;
    $("sheet").hidden = true; $("sheet-body").innerHTML = ""; // also stops any video
    var f = onClose; onClose = null; if (f) f();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  $("sheet-close").addEventListener("click", close);
  $("sheet").addEventListener("click", function (e) { if (e.target === $("sheet")) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

  /* -> { type: "file"|"embed", src, credit, credit_url } or null if there is no usable video */
  function parse(demo) {
    if (!demo) return null;
    var d = typeof demo === "string" ? { url: demo } : demo, u;
    try { u = new URL(d.url, location.href); } catch (e) { return null; }
    if (!d.url || (u.protocol !== "https:" && u.origin !== location.origin)) return null;
    var start = Math.max(0, Math.floor(Number(d.start_s) || 0)), end = Math.floor(Number(d.end_s) || 0), m;
    var out = { type: "embed", src: u.href, credit: d.credit || "", credit_url: /^https:/.test(d.credit_url || "") ? d.credit_url : "" };
    var host = u.hostname.replace(/^(www|m)\./, "");
    if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
      m = host === "youtu.be" ? u.pathname.slice(1) : u.searchParams.get("v") || (u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/) || [])[1];
      if (!/^[\w-]{6,20}$/.test(m || "")) return null;
      start = start || parseInt(u.searchParams.get("t") || u.searchParams.get("start"), 10) || 0;
      out.src = "https://www.youtube-nocookie.com/embed/" + m + "?playsinline=1&rel=0" + (start ? "&start=" + start : "") + (end ? "&end=" + end : "");
    } else if (host === "vimeo.com" && (m = u.pathname.match(/^\/(\d+)/))) {
      out.src = "https://player.vimeo.com/video/" + m[1] + "?dnt=1" + (start ? "#t=" + start + "s" : "");
    } else if (d.type === "file" || (!d.type && /\.(mp4|m4v|webm|mov|ogv)$/i.test(u.pathname))) {
      out.type = "file"; out.src = u.href.split("#")[0] + (start || end ? "#t=" + start + (end ? "," + end : "") : "");
    }
    return out;
  }

  function howTo(id, closed) {
    var x = EX[id], v = parse(x.demo), nodes = [];
    var msg = el("p", { class: "hint", id: "demo-msg" });
    if (v && navigator.onLine === false && (v.type === "embed" || new URL(v.src).origin !== location.origin)) { v = null; msg.textContent = "You're offline, so the video can't play. Here's how to do it:"; }
    else if (!v) msg.textContent = "No video for this move yet. Here's how to do it:";
    if (v) {
      var box = el("div", { class: "demo" }), media;
      if (v.type === "file") {
        media = el("video", { src: v.src, controls: "", playsinline: "", preload: "metadata", "aria-label": x.name + " demo" });
        media.muted = true; media.loop = true;
        media.addEventListener("error", function () { box.remove(); msg.textContent = "The video couldn't load. Here's how to do it:"; });
      } else {
        media = el("iframe", { src: v.src, title: x.name + " demo", allow: "fullscreen; encrypted-media; picture-in-picture", allowfullscreen: "", referrerpolicy: "strict-origin-when-cross-origin" });
        msg.textContent = "If the video doesn't load, follow these cues:";
      }
      box.appendChild(media); nodes.push(box);
      if (v.credit) nodes.push(v.credit_url ? el("a", { class: "hint", href: v.credit_url, target: "_blank", rel: "noopener" }, "Video: " + v.credit) : el("p", { class: "hint" }, "Video: " + v.credit));
    }
    nodes.push(msg);
    var ul = el("ul"); x.cues.forEach(function (c) { ul.appendChild(el("li", null, c)); }); nodes.push(ul);
    if (x.equipment && x.equipment.length) nodes.push(el("p", { class: "hint" }, "You need: " + x.equipment.join(", ")));
    nodes.push(el("p", { class: "hint" }, "Sharp pain? Stop that move for today."));
    open(x.name, nodes, closed);
  }
  function label(id) { return parse(EX[id].demo) ? "Watch how" : "How to"; }

  /* The stop list, from the Chat & Safety Specialist's data, wherever the page asks for it. */
  var stop = app.CHAT.stop_if;
  function each(sel, f) { Array.prototype.forEach.call(document.querySelectorAll(sel), f); }
  function items(ul) { stop.items.forEach(function (s) { ul.appendChild(el("li", null, s)); }); return ul; }
  each("[data-stop-title]", function (n) { n.textContent = stop.title; });
  each("[data-stop-list]", items);
  each("[data-stop-action]", function (n) { n.textContent = stop.action; });
  each("[data-stoplist]", function (b) { b.addEventListener("click", function () { open(stop.title, [items(el("ul")), el("p", null, stop.action)]); }); });

  return { open: howTo, label: label, parse: parse, sheet: open, close: close };
};
