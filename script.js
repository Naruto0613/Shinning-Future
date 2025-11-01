// Header Scroll Effect
const header = document.querySelector(".site-header");
window.addEventListener("scroll", () => {
  if (window.scrollY > 30) header.classList.add("scrolled");
  else header.classList.remove("scrolled");
});

// Mobile Menu Toggle
const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".site-nav");
toggle?.addEventListener("click", () => {
  nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", nav.classList.contains("open"));
  if (nav.classList.contains("open"))
    toggle.setAttribute("aria-label", "Close menu");
  else toggle.setAttribute("aria-label", "Open menu");
});

// Smooth Scroll
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", (e) => {
    const target = document.querySelector(anchor.getAttribute("href"));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      if (nav.classList.contains("open")) nav.classList.remove("open");
    }
  });
});

// Reveal on Scroll (respect prefers-reduced-motion)
const prefersReduced = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;
if (prefersReduced) {
  document
    .querySelectorAll(".reveal")
    .forEach((el) => el.classList.add("revealed"));
} else {
  const reveals = document.querySelectorAll(".reveal");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );
  reveals.forEach((el) => observer.observe(el));
}

// Contact Form Submit (simple client-side UX)
const form = document.querySelector(".contact-form");
form?.addEventListener("submit", (e) => {
  e.preventDefault();
  const msg = document.createElement("div");
  msg.textContent = "Thank you — your message has been sent.";
  msg.className = "contact-success";
  form.appendChild(msg);
  setTimeout(() => msg.remove(), 4500);
  form.reset();
});

// Parallax for SVG lines - RAF loop but paused when offscreen / hidden
(function () {
  if (prefersReduced) return; // skip heavy motion for reduced-motion users
  const linesWrap = document.querySelector(".lines-anim");
  if (!linesWrap) return;
  const paths = Array.from(linesWrap.querySelectorAll(".line"));
  let rafId = null;
  let active = true;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        active = entry.isIntersecting;
      });
      if (active && !rafId) loop();
    },
    { threshold: 0.05 }
  );
  io.observe(linesWrap);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      active = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    } else {
      // re-check intersection
      io.observe(linesWrap);
      if (active && !rafId) loop();
    }
  });

  function loop() {
    if (!active) {
      rafId = null;
      return;
    }
    const y = window.scrollY || window.pageYOffset;
    const t = Math.min(1, y / 1200);
    paths.forEach((p, idx) => {
      const base = (idx - (paths.length - 1) / 2) * 14;
      const offset = base * t;
      p.style.transform = `translateY(${offset}px)`;
    });
    rafId = requestAnimationFrame(loop);
  }

  if (active) loop();
})();

// Scroll accent (progress thumb) — efficient tick using rAF only on scroll
(function () {
  if (prefersReduced) return;
  const accent = document.querySelector(".scroll-accent");
  if (!accent) return;
  const track = accent.querySelector(".scroll-track");
  const thumb = accent.querySelector(".scroll-thumb");
  if (!track || !thumb) return;

  let ticking = false;
  let lastScroll = window.scrollY || window.pageYOffset;

  function onScroll() {
    lastScroll = window.scrollY || window.pageYOffset;
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  function update() {
    ticking = false;
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, lastScroll / max));
    const trackH = track.clientHeight;
    const thumbH = thumb.clientHeight;
    const offset = (trackH - thumbH) * progress;
    thumb.style.transform = `translate(-50%, ${offset}px)`;
  }

  // initial placement
  update();

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    if (!ticking) requestAnimationFrame(update);
  });
})();

// Video modal for reel (accessible)
const modal = document.createElement("div");
modal.className = "modal";
modal.id = "video-modal";
modal.setAttribute("aria-hidden", "true");
modal.innerHTML = `
  <div class="modal-dialog" role="dialog" aria-modal="true" aria-label="Video player">
    <button class="modal-close" aria-label="Close video" title="Close video">×</button>
    <video class="modal-video" controls autoplay playsinline>
      <source src="" type="video/mp4">
    </video>
  </div>`;
document.body.appendChild(modal);

const video = modal.querySelector(".modal-video");
const source = video.querySelector("source");
const closeBtn = modal.querySelector(".modal-close");
let lastFocused = null;

function setBackgroundAria(hidden) {
  // set aria-hidden on all body direct children except modal
  document.querySelectorAll("body > *").forEach((el) => {
    if (el === modal) return;
    if (hidden) el.setAttribute("aria-hidden", "true");
    else el.removeAttribute("aria-hidden");
  });
}

function trapFocus(modalEl) {
  const focusable = modalEl.querySelectorAll(
    'a[href], area[href], input:not([disabled]), button:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  function handler(e) {
    if (e.key === "Tab") {
      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    } else if (e.key === "Escape") {
      closeModal();
    }
  }
  modalEl._trapHandler = handler;
  document.addEventListener("keydown", handler);
}

function releaseFocus(modalEl) {
  if (modalEl._trapHandler) {
    document.removeEventListener("keydown", modalEl._trapHandler);
    delete modalEl._trapHandler;
  }
}

function openModal(src, trigger) {
  if (!src) return;
  lastFocused = trigger || document.activeElement;
  source.src = src;
  video.classList.add("loading");
  video.load();
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  setBackgroundAria(true);
  // focus first focusable inside modal
  closeBtn.focus();
  trapFocus(modal);
  // Wait for video to be ready then play
  video.addEventListener(
    "canplay",
    function onCanPlay() {
      video.classList.remove("loading");
      video.play().catch(() => {});
      video.removeEventListener("canplay", onCanPlay);
    },
    { once: true }
  );
}

function closeModal() {
  video.pause();
  source.src = "";
  video.load(); // clear the video
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  setBackgroundAria(false);
  releaseFocus(modal);
  if (lastFocused && typeof lastFocused.focus === "function")
    lastFocused.focus();
}

document.querySelectorAll(".reel-play").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    const src = btn.getAttribute("data-video");
    openModal(src, btn);
  });
});

closeBtn.addEventListener("click", closeModal);
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});

// ensure Escape works even if focus is inside iframe controls (best-effort)
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal.classList.contains("open")) closeModal();
});
