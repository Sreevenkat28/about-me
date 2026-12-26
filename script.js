const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);

// ===== Always dark mode =====
const root = document.documentElement;
root.dataset.theme = "dark";

// ===== Stars for dark mode =====
for (let i = 0; i < 120; i++) {
  const s = document.createElement("span");
  const size = Math.random() * 2 + 0.6;
  s.className = "star";
  s.style.cssText =
    `width:${size}px;height:${size}px;left:${Math.random() * 100}%;top:${Math.random() * 100}%;` +
    `--t:${(Math.random() * 3 + 1.5).toFixed(2)}s;animation-delay:-${(Math.random() * 4).toFixed(2)}s`;
  $("stars").appendChild(s);
}

// Bigger four-point sparkles across the page
for (let i = 0; i < 6; i++) {
  const s = document.createElement("span");
  s.className = "sparkle";
  s.textContent = "✦";
  s.style.cssText =
    `left:${Math.random() * 100}%;top:${Math.random() * 100}%;font-size:${(8 + Math.random() * 10).toFixed(0)}px;` +
    `--t:${(2.5 + Math.random() * 3).toFixed(2)}s;animation-delay:-${(Math.random() * 4).toFixed(2)}s`;
  $("stars").appendChild(s);
}

// Stars in the launch scene's sky
for (let i = 0; i < 28; i++) {
  const s = document.createElement("span");
  const size = Math.random() * 2.2 + 0.8;
  s.className = "launch-star";
  s.style.cssText =
    `width:${size}px;height:${size}px;left:${Math.random() * 100}%;top:${Math.random() * 60}%;` +
    `--t:${(Math.random() * 3 + 1.5).toFixed(2)}s;animation-delay:-${(Math.random() * 4).toFixed(2)}s`;
  $("launch").appendChild(s);
}

// ===== Cricket: bowl a ball at the stumps =====
const pitch = $("pitch");
let bowlTimer = null;
$("bowl").addEventListener("click", () => {
  clearTimeout(bowlTimer);
  pitch.classList.remove("bowled");
  void pitch.offsetWidth; // restart the animation
  pitch.classList.add("bowled");
  bowlTimer = setTimeout(() => pitch.classList.remove("bowled"), 3200);
});

// ===== Copy email =====
const copyBtn = $("copy-email");
copyBtn.addEventListener("click", async () => {
  const email = copyBtn.dataset.email;
  let ok = false;
  try { await navigator.clipboard.writeText(email); ok = true; } catch {
    const t = document.createElement("textarea");
    t.value = email; document.body.appendChild(t); t.select();
    try { ok = document.execCommand("copy"); } catch {}
    t.remove();
  }
  copyBtn.textContent = ok ? "Copied ✓" : "Select & copy";
  setTimeout(() => { copyBtn.textContent = "Copy"; }, 2000);
});

// ===== Contact form =====
// Paste the Google Apps Script web app URL here (setup steps: apps_script/Code.gs).
// While it's empty, the form opens a filled-in Gmail message instead.
const CONTACT_URL = "https://script.google.com/macros/s/AKfycbzrl7RseYB892Bf6r3QHQk3232DbxZj-iTyzgrSQzL_Etznq1BWgyf4_Cs5iuhhq02M/exec";
const contactForm = $("contact-form");
const contactSend = $("contact-send");
const contactStatus = $("contact-status");
contactForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(contactForm));
  if (!CONTACT_URL) {
    const url = "https://mail.google.com/mail/?view=cm&fs=1&to=" +
      encodeURIComponent(copyBtn.dataset.email) +
      "&su=" + encodeURIComponent(`Website message from ${data.name}`) +
      "&body=" + encodeURIComponent(`${data.message}\n\n${data.name}\n${data.email}`);
    window.open(url, "_blank", "noopener");
    contactStatus.textContent = "Your message is ready in Gmail. Press Send there to finish.";
    return;
  }
  contactSend.disabled = true;
  contactSend.textContent = "Sending...";
  contactStatus.textContent = "";
  try {
    // Sent as plain text because Apps Script can't answer CORS preflight requests
    const res = await fetch(CONTACT_URL, { method: "POST", body: JSON.stringify(data) });
    const result = await res.json();
    if (!result.ok) throw new Error(result.error);
    contactForm.reset();
    contactStatus.textContent = "Thanks, I got your message.";
  } catch {
    contactStatus.textContent = "That didn't send. Please try again, or use the email address below.";
  }
  contactSend.disabled = false;
  contactSend.textContent = "Send message";
});

// ===== Launch video: always silent =====
const launchVideo = $("launch-video");
launchVideo.muted = true;
launchVideo.addEventListener("volumechange", () => { if (!launchVideo.muted) launchVideo.muted = true; });

// ===== Menu & buttons: scroll to the right section =====
// Streamlit shows this page inside a frame, where plain "#about" links can
// load the wrong page. So every in-page link is handled here instead.
const nav = $("nav");
function scrollToId(id) {
  const target = id && id !== "top" ? document.getElementById(id) : null;
  const top = target
    ? target.getBoundingClientRect().top + scrollY - nav.offsetHeight - 24
    : 0;
  window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });
}
document.addEventListener("click", (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;
  e.preventDefault();
  scrollToId(link.getAttribute("href").slice(1));
});
$("to-top").addEventListener("click", () => scrollToId("top"));

// Highlight the menu item for the section you're looking at
const navLinks = [...nav.querySelectorAll("nav a")];
const sections = navLinks.map((a) => document.getElementById(a.getAttribute("href").slice(1)));
const navRow = nav.querySelector("nav");
let lastActive = null;
function updateActiveLink() {
  const line = nav.offsetHeight + 80;
  let current = -1;
  sections.forEach((sec, i) => { if (sec && sec.getBoundingClientRect().top <= line) current = i; });
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = sections.length - 1;
  if (current === lastActive) return;
  lastActive = current;
  navLinks.forEach((a, i) => a.classList.toggle("active", i === current));
  const active = navLinks[current];
  if (active && navRow.scrollWidth > navRow.clientWidth) { // phones: keep it visible in the swipe row
    navRow.scrollTo({ left: active.offsetLeft - navRow.offsetLeft - 16, behavior: "smooth" });
  }
}

// ===== Rocket launch from the pad =====
const launch = $("launch");
const countdown = $("countdown");
const smoke = $("smoke");
const flyer = $("flyer");
const trail = $("trail");
const altRocket = $("alt-rocket");
let timers = [];
let smokeTimer = null;
let flightFrame = null;

// The flying rocket is a copy of the one on the pad
flyer.appendChild(launch.querySelector(".rocket-shake").cloneNode(true));

function puff() {
  const p = document.createElement("span");
  const size = 30 + Math.random() * 40;
  const dir = Math.random() < 0.5 ? -1 : 1;
  p.className = "puff";
  p.style.cssText =
    `width:${size}px;height:${size}px;--x:${dir * (40 + Math.random() * 120)}px;` +
    `--y:${-(Math.random() * 50)}px;--d:${(1.8 + Math.random() * 1.4).toFixed(2)}s`;
  smoke.appendChild(p);
  p.addEventListener("animationend", () => p.remove());
}

function resetLaunch() {
  timers.forEach(clearTimeout);
  timers = [];
  clearInterval(smokeTimer);
  cancelAnimationFrame(flightFrame);
  smoke.innerHTML = "";
  trail.innerHTML = "";
  flyer.classList.remove("on");
  launch.classList.remove("ignite", "liftoff", "away", "done");
  countdown.classList.remove("go");
}

function runLaunch() {
  resetLaunch();
  if (reduceMotion) {
    launch.classList.add("away", "done");
    countdown.textContent = "Landed";
    return;
  }
  void launch.offsetWidth; // restart CSS animations
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));

  countdown.textContent = "T-3";
  at(800, () => { countdown.textContent = "T-2"; });
  at(1600, () => {
    countdown.textContent = "T-1";
    launch.classList.add("ignite");
    smokeTimer = setInterval(puff, 70);
  });
  at(2400, () => {
    countdown.textContent = "Liftoff";
    countdown.classList.add("go");
    launch.classList.add("liftoff");
  });
  at(3200, () => clearInterval(smokeTimer));
  at(3950, startFlight); // hand over to the rocket that flies around the page
}
$("relaunch").addEventListener("click", runLaunch);

// ===== The rocket flies around the page, then docks in the side tracker =====
function catmullRom(pts, u) {
  const n = pts.length - 1;
  const seg = Math.min(n - 1, Math.floor(u * n));
  const t = u * n - seg;
  const p0 = pts[Math.max(0, seg - 1)], p1 = pts[seg], p2 = pts[seg + 1], p3 = pts[Math.min(n, seg + 2)];
  const f = (a, b, c, d) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
}

function dockPoint() {
  const r = altRocket.getBoundingClientRect();
  return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : [innerWidth / 2, -120]; // no tracker on phones: fly off the top
}

function startFlight() {
  const pad = launch.querySelector(".rocket-move").getBoundingClientRect();
  const w = pad.width, h = pad.height;
  const sx = pad.left + w / 2, sy = pad.top + h / 2;
  const W = innerWidth, H = innerHeight;

  launch.classList.add("away");
  countdown.textContent = "In flight";
  flyer.style.width = w + "px";
  flyer.classList.add("on");

  // A loop around the screen
  const pts = [
    [sx, sy],
    [sx, Math.max(H * 0.14, sy - H * 0.35)],
    [W * 0.5, H * 0.12],
    [W * 0.14, H * 0.3],
    [W * 0.2, H * 0.74],
    [W * 0.55, H * 0.84],
    [W * 0.84, H * 0.6],
    [W * 0.68, H * 0.28],
    dockPoint(),
  ];

  // Measure the path so the rocket moves at an even speed
  const samples = [];
  let total = 0, prev = catmullRom(pts, 0);
  for (let i = 0; i <= 400; i++) {
    const u = i / 400, p = catmullRom(pts, u);
    total += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    samples.push([total, u]);
    prev = p;
  }
  const uAt = (dist) => {
    let lo = 0, hi = samples.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (samples[mid][0] < dist) lo = mid + 1; else hi = mid; }
    return samples[lo][1];
  };

  const duration = 8000;
  const start = performance.now();
  let angle = 0, frame = 0;

  function step(now) {
    const p = Math.min(1, (now - start) / duration);
    pts[pts.length - 1] = dockPoint(); // follow the tracker if the page scrolls
    const eased = 1 - Math.pow(1 - p, 1.7); // fast start, gentle arrival
    const u = uAt(eased * total);
    const [x, y] = catmullRom(pts, u);
    const [x2, y2] = catmullRom(pts, Math.min(1, u + 0.004));
    if (Math.hypot(x2 - x, y2 - y) > 0.5) {
      const target = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI + 90;
      angle += ((((target - angle) % 360) + 540) % 360 - 180) * 0.2; // turn smoothly
    }
    const scale = p < 0.12 ? 1 - (p / 0.12) * 0.4 : p > 0.86 ? 0.6 - ((p - 0.86) / 0.14) * 0.45 : 0.6;
    flyer.style.opacity = p > 0.94 ? String(1 - (p - 0.94) / 0.06) : "1";
    flyer.style.transform =
      `translate(${x - w / 2}px, ${y - h / 2}px) rotate(${angle}deg) scale(${scale})`;

    // Exhaust trail behind the engine
    const rad = (angle * Math.PI) / 180;
    const back = (h / 2) * scale + 6;
    const ex = x - Math.sin(rad) * back, ey = y + Math.cos(rad) * back;
    if (p < 0.95) {
      const s = document.createElement("span");
      s.className = frame % 3 === 0 ? "spark smoke-dot" : "spark";
      s.style.transform = `translate(${ex}px, ${ey}px)`;
      trail.appendChild(s);
      s.addEventListener("animationend", () => s.remove());
    }
    frame++;

    if (p < 1) {
      flightFrame = requestAnimationFrame(step);
    } else {
      flyer.classList.remove("on");
      launch.classList.add("done");
      countdown.textContent = "Landed";
      altRocket.classList.remove("docked");
      void altRocket.offsetWidth;
      altRocket.classList.add("docked");
    }
  }
  flightFrame = requestAnimationFrame(step);
}

runLaunch();

// ===== Side tracker: rocket climbs as you scroll =====
const altFill = $("alt-fill");
const toTop = $("to-top");
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  const pct = max > 0 ? Math.min(100, (scrollY / max) * 100) : 0;
  altFill.style.height = pct + "%";
  altRocket.style.bottom = pct + "%";
  toTop.classList.toggle("show", scrollY > innerHeight * 0.6);
  updateActiveLink();
}
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", onScroll);
onScroll();

// ===== Fade sections in as they scroll into view =====
const observer = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visible"); observer.unobserve(e.target); }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

$("year").textContent = new Date().getFullYear();

// =====================================================================
// Scroll storytelling: everything below is driven by scroll position
// =====================================================================
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// --- Hero eases away as you scroll past it ---
const heroText = document.querySelector(".hero-text");
function updateHero() {
  const p = clamp01(scrollY / (innerHeight * 0.8));
  heroText.style.transform = `translateY(${-p * 50}px) scale(${1 - p * 0.05})`;
  heroText.style.opacity = String(1 - p);
  launch.style.transform = `translateY(${p * 70}px) scale(${1 - p * 0.06})`;
  launch.style.opacity = String(1 - p * 0.85);
}

// --- Statement: words light up one by one ---
const statement = $("statement");
const statementText = $("statement-text");
const highlight = new Set(["AI,", "rocketry,", "cricket."]);
statementText.innerHTML = statementText.textContent.trim().split(/\s+/)
  .map((w) => `<span class="w${highlight.has(w) ? " hi" : ""}">${w}</span>`).join(" ");
const words = [...statementText.querySelectorAll(".w")];
function updateStatement() {
  const r = statement.getBoundingClientRect();
  const p = clamp01(-r.top / (r.height - innerHeight));
  const lit = reduceMotion ? words.length : Math.round(clamp01(p * 1.25) * words.length);
  words.forEach((w, i) => w.classList.toggle("lit", i < lit));
}

// --- Launch story: the step nearest the middle of the screen picks the media ---
const steps = [...document.querySelectorAll(".story .step")];
const layers = [...document.querySelectorAll(".story-layer")];
const story = $("launch-day");
let activeStep = -1;
function updateStory() {
  const mid = innerHeight / 2;
  let best = 0, bestDist = Infinity;
  steps.forEach((st, i) => {
    const r = st.getBoundingClientRect();
    const d = Math.abs(r.top + r.height / 2 - mid);
    if (d < bestDist) { bestDist = d; best = i; }
  });
  const sr = story.getBoundingClientRect();
  const storyVisible = sr.top < innerHeight && sr.bottom > 0;
  if (best !== activeStep) {
    activeStep = best;
    steps.forEach((st, i) => st.classList.toggle("is-active", i === best));
    const media = steps[best].dataset.media;
    layers.forEach((l) => {
      l.classList.toggle("is-active", l.dataset.step === media);
      l.classList.toggle("zoom", l.dataset.step === media && best === steps.length - 1);
    });
  }
  const videoOn = storyVisible && steps[activeStep].dataset.media === "1";
  if (videoOn && launchVideo.paused && !reduceMotion) launchVideo.play().catch(() => {});
  if (!videoOn && !launchVideo.paused) launchVideo.pause();
}

// --- Projects: scrolling down slides the cards sideways (bigger screens) ---
const hSection = $("projects");
const hSticky = hSection.querySelector(".hscroll-sticky");
const hTrack = $("hscroll-track");
let hDistance = 0;
function setupHScroll() {
  const on = !reduceMotion && innerWidth > 760;
  hSection.classList.toggle("is-pinned", on);
  if (!on) { hSection.style.height = ""; hTrack.style.transform = ""; hDistance = 0; return; }
  const pad = parseFloat(getComputedStyle(hSticky).paddingLeft) || 0;
  hDistance = Math.max(0, hTrack.scrollWidth - innerWidth + pad * 2);
  hSection.style.height = innerHeight + hDistance + "px";
}
function updateHScroll() {
  if (!hDistance) return;
  const p = clamp01(-hSection.getBoundingClientRect().top / hDistance);
  hTrack.style.transform = `translateX(${-p * hDistance}px)`;
}

let ticking = false;
function onStoryScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    if (!reduceMotion) updateHero();
    updateStatement();
    updateStory();
    updateHScroll();
  });
}
addEventListener("scroll", onStoryScroll, { passive: true });
addEventListener("resize", () => { setupHScroll(); onStoryScroll(); onScroll(); });
setupHScroll();
onStoryScroll();
addEventListener("load", () => { setupHScroll(); onStoryScroll(); }); // re-measure once fonts/images are in
