/* Motion layer: cursor light, card spotlights, tilting thumbnails and a
   floating lightbox for publication figures. Quiet by design (Apple-style
   easing, small distances) and switched off for prefers-reduced-motion. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var EASE = "cubic-bezier(0.32, 0.72, 0, 1)"; // iOS sheet curve

  /* ---------- 1. Cursor light ------------------------------------------ */
  if (finePointer && !reduce) {
    var glow = document.createElement("div");
    glow.className = "cursor-light";
    glow.setAttribute("aria-hidden", "true");
    var dot = document.createElement("div");
    dot.className = "cursor-dot";
    dot.setAttribute("aria-hidden", "true");
    document.body.appendChild(glow);
    document.body.appendChild(dot);

    var tx = -999, ty = -999, gx = -999, gy = -999, dx = -999, dy = -999, running = false;
    function frame() {
      gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;   // slow, soft light
      dx += (tx - dx) * 0.35; dy += (ty - dy) * 0.35;   // quicker dot
      glow.style.transform = "translate3d(" + gx + "px," + gy + "px,0)";
      dot.style.transform = "translate3d(" + dx + "px," + dy + "px,0)";
      if (Math.abs(tx - gx) + Math.abs(ty - gy) > 0.3) { requestAnimationFrame(frame); } else { running = false; }
    }
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX; ty = e.clientY;
      if (gx < -900) { gx = dx = tx; gy = dy = ty; }
      document.documentElement.classList.add("cursor-active");
      if (!running) { running = true; requestAnimationFrame(frame); }
    }, { passive: true });
    document.addEventListener("pointerleave", function () { document.documentElement.classList.remove("cursor-active"); });
    document.addEventListener("pointerdown", function () { dot.classList.add("is-pressed"); });
    document.addEventListener("pointerup", function () { dot.classList.remove("is-pressed"); });

    var hoverables = "a, button, .publication__visual, .research-card";
    document.addEventListener("pointerover", function (e) {
      if (e.target.closest && e.target.closest(hoverables)) dot.classList.add("is-hovering");
    });
    document.addEventListener("pointerout", function (e) {
      if (e.target.closest && e.target.closest(hoverables) && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(hoverables))) dot.classList.remove("is-hovering");
    });
  }

  /* ---------- 2. Card spotlight ---------------------------------------- */
  if (finePointer && !reduce) {
    var spotCards = document.querySelectorAll(".research-card, .experience-grid article, .personal-card, .publication__visual, .timeline__item");
    spotCards.forEach(function (card) {
      var spot = document.createElement("span");
      spot.className = "spotlight";
      spot.setAttribute("aria-hidden", "true");
      card.appendChild(spot);
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - r.left) + "px");
        card.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ---------- 3. Tilting publication thumbnails ------------------------ */
  var visuals = document.querySelectorAll(".publication__visual");
  if (finePointer && !reduce) {
    visuals.forEach(function (v) {
      v.addEventListener("pointermove", function (e) {
        var r = v.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        v.style.transform = "perspective(900px) rotateX(" + (-py * 7).toFixed(2) + "deg) rotateY(" + (px * 9).toFixed(2) + "deg) translateY(-4px) scale(1.02)";
      });
      v.addEventListener("pointerleave", function () { v.style.transform = ""; });
    });
  }

  /* ---------- 4. Floating lightbox ------------------------------------- */
  var box = null;
  function openLightbox(visual) {
    if (box) return;
    var thumb = visual.querySelector("img");
    if (!thumb) return;
    var pub = visual.closest(".publication");
    var title = pub && pub.querySelector("h3") ? pub.querySelector("h3").textContent : "";
    var venue = pub ? Array.prototype.map.call(pub.querySelectorAll(".venue-badge"), function (b) { return b.textContent; }).join(" · ") : "";

    var from = thumb.getBoundingClientRect();
    visual.style.transform = "";

    box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", title || "Figure");
    box.innerHTML = '<div class="lightbox__backdrop"></div>' +
      '<figure class="lightbox__figure"><div class="lightbox__float"><img alt=""></div>' +
      '<figcaption class="lightbox__caption"><span class="lightbox__venue"></span><span class="lightbox__title"></span></figcaption></figure>' +
      '<button type="button" class="lightbox__close" aria-label="Close">×</button>';
    var img = box.querySelector("img");
    img.src = thumb.dataset.full || thumb.currentSrc || thumb.src;
    img.alt = thumb.alt;
    box.querySelector(".lightbox__title").textContent = title;
    box.querySelector(".lightbox__venue").textContent = venue;
    document.body.appendChild(box);
    document.documentElement.classList.add("lightbox-open");

    function place() {
      var nw = img.naturalWidth || from.width, nh = img.naturalHeight || from.height;
      var maxW = Math.min(window.innerWidth * 0.86, 1180), maxH = window.innerHeight * 0.72;
      var k = Math.min(maxW / nw, maxH / nh, 1.6);
      var w = Math.round(nw * k), h = Math.round(nh * k);
      img.style.width = w + "px"; img.style.height = h + "px";
      var to = img.getBoundingClientRect();
      var sx = from.width / to.width, sy = from.height / to.height;
      var fx = from.left + from.width / 2 - (to.left + to.width / 2);
      var fy = from.top + from.height / 2 - (to.top + to.height / 2);
      box.classList.add("is-open");
      if (reduce) return;
      img.animate([
        { transform: "translate(" + fx + "px," + fy + "px) scale(" + sx + "," + sy + ")", borderRadius: "14px" },
        { transform: "none", borderRadius: "18px" }
      ], { duration: 620, easing: EASE });
      box._back = { fx: fx, fy: fy, sx: sx, sy: sy };
    }
    if (img.complete && img.naturalWidth) place(); else img.addEventListener("load", place, { once: true });

    box.addEventListener("click", function (e) { if (!e.target.closest("img")) closeLightbox(); });
    box.querySelector(".lightbox__close").focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!box) return;
    var b = box; box = null;
    var img = b.querySelector("img");
    b.classList.remove("is-open");
    b.classList.add("is-closing");
    document.documentElement.classList.remove("lightbox-open");
    var done = function () { if (b.parentNode) b.parentNode.removeChild(b); };
    if (reduce || !b._back) { setTimeout(done, 200); return; }
    var k = b._back;
    var a = img.animate([
      { transform: "none" },
      { transform: "translate(" + k.fx + "px," + k.fy + "px) scale(" + k.sx + "," + k.sy + ")" }
    ], { duration: 460, easing: EASE, fill: "forwards" });
    a.onfinish = done;
  }

  visuals.forEach(function (v) {
    v.setAttribute("role", "button");
    v.setAttribute("tabindex", "0");
    v.setAttribute("aria-label", "Enlarge figure");
    v.addEventListener("click", function () { openLightbox(v); });
    v.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(v); } });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLightbox(); });
  window.addEventListener("resize", function () { if (box) closeLightbox(); });

  /* ---------- 5. Gentle reveal on scroll ------------------------------- */
  if (!reduce && "IntersectionObserver" in window) {
    var items = document.querySelectorAll(".page__content > .content-section, .publication, .research-card, .experience-grid article, .personal-card");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-revealed"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) return; // already on screen: leave it alone
      el.classList.add("reveal");
      io.observe(el);
    });
  }
})();
