const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);

// ===== Always dark mode =====
const root = document.documentElement;
root.dataset.theme = "dark";

// ===== Stars outside the ship =====
// Each star is drawn twice, half the layer apart, so the drift loops without a jump.
for (let i = 0; i < 70; i++) {
  const size = Math.random() * 2 + 0.6, x = Math.random() * 100, y = Math.random() * 50;
  const timing = `--t:${(Math.random() * 3 + 1.5).toFixed(2)}s;animation-delay:-${(Math.random() * 4).toFixed(2)}s`;
  for (const top of [y, y + 50]) {
    const s = document.createElement("span");
    s.className = "star";
    s.style.cssText = `width:${size}px;height:${size}px;left:${x}%;top:${top}%;${timing}`;
    $("stars").appendChild(s);
  }
}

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

// ===== Back to top button =====
const toTop = $("to-top");
function onScroll() {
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

// --- Opening text eases away as you scroll past it ---
const heroText = document.querySelector(".hero-text");
function updateHero() {
  const p = clamp01(scrollY / (innerHeight * 0.8));
  heroText.style.transform = `translateY(${-p * 50}px) scale(${1 - p * 0.05})`;
  heroText.style.opacity = String(1 - p);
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

// --- Books and projects: swipe, scroll sideways or use the arrows ---
function sideRow(row, prev, next, itemSelector) {
  const [a, b] = row.querySelectorAll(itemSelector);
  const update = () => {
    prev.disabled = row.scrollLeft <= 4;
    next.disabled = row.scrollLeft >= row.scrollWidth - row.clientWidth - 4;
  };
  const move = (dir) => row.scrollBy({
    left: dir * (b.getBoundingClientRect().left - a.getBoundingClientRect().left),
    behavior: reduceMotion ? "auto" : "smooth",
  });
  prev.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  row.addEventListener("scroll", update, { passive: true });
  return update;
}
const updateBookArrows = sideRow($("book-row"), $("books-prev"), $("books-next"), ".book");
const updateProjectArrows = sideRow($("project-row"), $("projects-prev"), $("projects-next"), ".card");

let ticking = false;
function onStoryScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    if (!reduceMotion) updateHero();
    updateStatement();
    updateStory();
  });
}
addEventListener("scroll", onStoryScroll, { passive: true });
onStoryScroll();

// =====================================================================
// The ship: a camera flies around the drawing as you scroll
// =====================================================================
// Drawing units: the ship is centred on x = 0, nose at y = 0, nozzle at y = 3120.
const stage = $("stage");
const ship = $("ship");
const shipBody = $("ship-body");
const inside = $("inside");
const skin = $("skin");
const skinL = $("skin-l");
const skinR = $("skin-r");
const skinFront = $("skin-front");
const deckLabels = $("deck-labels");
const dim = $("dim");
const mapDot = $("map-dot");
const labelLinks = [...deckLabels.querySelectorAll("a")];
const rooms = [...document.querySelectorAll(".room")];
const ROOM_Y = { cockpit: 510, cabin: 930, payload: 1350, cargo: 1770, tanks: 2200, engine: 2900 };

let keys = [];      // camera stops: { at: scroll position, cam: what the camera shows there }
let roomStart = []; // scroll position where the camera settles into each room
let aspect = 1.6;

function buildCamera() {
  const H = innerHeight;
  aspect = stage.clientWidth / stage.clientHeight || 1.6;
  // Widest view needed to fit an area of the drawing on this screen
  const fit = (w, h) => Math.max(w, h * aspect);
  const wide = aspect >= 1 && innerWidth > 900;

  // Opening shot: beside the text on big screens, rising from below it on phones
  const heroW = wide ? 3780 * aspect : 1300;
  const hero = wide
    ? { x: -0.24 * heroW, y: 1750, w: heroW, rot: 14 }
    : { x: 0, y: -0.14 * (heroW / aspect), w: heroW, rot: 0 };
  const view = (o) => ({ x: 0, y: 1400, w: 1000, rot: 0, open: 1, labels: 0, dim: 0, ...o });
  const whole = { x: 0, y: 1810, w: fit(1400, 3930) };
  const opened = view({ x: 170, y: 1580, w: fit(1500, 3480), labels: 1 });

  keys = [
    { at: 0, cam: view({ ...hero, open: 0 }) },
    { at: H * 0.8, cam: view({ ...whole, open: 0 }) },
    { at: H * 1.6, cam: opened },
    { at: H * 2.0, cam: opened },
  ];
  roomStart = [];
  rooms.forEach((room, i) => {
    const r = room.getBoundingClientRect();
    const top = r.top + scrollY, bottom = top + r.height;
    const y = ROOM_Y[room.dataset.room];
    const cam = view({ y, w: aspect >= 1 ? Math.max(760, 400 * aspect) * (room.dataset.room === "engine" ? 1.55 : 1) : 440, dim: 1 });
    if (i > 0) { // pull back to see the ship, halfway between the two rooms
      const prev = keys[keys.length - 1];
      const start = top - H * 0.4;
      keys.push({
        at: (prev.at + start) / 2,
        cam: view({ x: 170, y: (prev.cam.y + y) / 2, w: fit(1400, 1350), labels: 1 }),
      });
    }
    roomStart.push(top - H * 0.4);
    keys.push({ at: top - H * 0.4, cam }, { at: bottom - H * 0.6, cam });
  });
  const end = document.documentElement.scrollHeight - H;
  keys.push({ at: end, cam: view({ ...whole, open: 0 }) });
  for (let i = 1; i < keys.length; i++) keys[i].at = Math.max(keys[i].at, keys[i - 1].at + 1);
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mix = (a, b, t) => a + (b - a) * t;

function cameraAt(pos) {
  if (pos <= keys[0].at) return keys[0].cam;
  const i = keys.findIndex((k) => k.at >= pos);
  if (i < 0) return keys[keys.length - 1].cam;
  const a = keys[i - 1], b = keys[i];
  const raw = (pos - a.at) / (b.at - a.at);
  if (reduceMotion) return raw < 0.5 ? a.cam : b.cam;
  if (a.cam === b.cam) return a.cam;
  const t = ease(raw);
  const w = Math.exp(mix(Math.log(a.cam.w), Math.log(b.cam.w), t)); // even zoom speed
  const ratio = b.cam.w / a.cam.w;
  // Move sideways in step with the zoom, so the target slides straight into view
  const m = Math.abs(ratio - 1) > 0.05 ? (w - a.cam.w) / (b.cam.w - a.cam.w) : t;
  const c = { w, x: mix(a.cam.x, b.cam.x, m), y: mix(a.cam.y, b.cam.y, m) };
  for (const k of ["rot", "open", "labels", "dim"]) c[k] = mix(a.cam[k], b.cam[k], t);
  return c;
}

let shown = "", hotLabel = -1;
function drawShip(pos) {
  const c = cameraAt(pos);
  const h = c.w / aspect;
  const box = `${(c.x - c.w / 2).toFixed(1)} ${(c.y - h / 2).toFixed(1)} ${c.w.toFixed(1)} ${h.toFixed(1)}`;
  const state = box + c.rot + c.open + c.labels + c.dim;
  if (state !== shown) {
    shown = state;
    ship.setAttribute("viewBox", box);
    shipBody.setAttribute("transform", `rotate(${c.rot.toFixed(2)} 0 1600)`);
    // The shell: halves slide apart, then fade
    skin.style.display = c.open > 0.995 ? "none" : "";
    inside.style.display = c.open < 0.005 ? "none" : "";
    const fade = String(1 - clamp01((c.open - 0.35) / 0.65));
    skinL.setAttribute("transform", `translate(${(-460 * c.open).toFixed(1)} 0)`);
    skinR.setAttribute("transform", `translate(${(460 * c.open).toFixed(1)} 0)`);
    skinL.style.opacity = skinR.style.opacity = fade;
    skinFront.style.opacity = String(clamp01(1 - c.open * 5));
    deckLabels.style.opacity = String(clamp01(c.labels * 1.6 - 0.6));
    deckLabels.style.display = c.labels < 0.4 ? "none" : "";
    dim.style.opacity = String(c.dim);
    mapDot.setAttribute("cy", String(Math.round(c.dim > 0.5 ? c.y : Math.min(2750, Math.max(300, c.y)))));
  }
  // Light up the part of the ship you're heading into
  let next = roomStart.findIndex((at) => at >= pos - 2);
  if (next < 0) next = rooms.length - 1;
  if (next !== hotLabel) {
    hotLabel = next;
    labelLinks.forEach((a, i) => a.classList.toggle("hot", i === next));
  }
  // Only burn the engine while it can be seen
  ship.classList.toggle("flame-on", pos < innerHeight * 2.4 || pos > roomStart[5] - innerHeight);
  ship.classList.toggle("fueled", pos > roomStart[4] - innerHeight * 0.4);
}

// The camera follows the scroll with a little lag, which makes it feel smooth
let camPos = scrollY, camFrame = 0;
function followScroll() {
  camPos += (scrollY - camPos) * (reduceMotion ? 1 : 0.16);
  if (Math.abs(scrollY - camPos) < 0.5) camPos = scrollY;
  drawShip(camPos);
  camFrame = camPos === scrollY ? 0 : requestAnimationFrame(followScroll);
}
const wakeCamera = () => { if (!camFrame) camFrame = requestAnimationFrame(followScroll); };

function measure() {
  updateBookArrows();
  updateProjectArrows();
  buildCamera();
  shown = "";
  onStoryScroll();
  onScroll();
  wakeCamera();
}
addEventListener("scroll", wakeCamera, { passive: true });
addEventListener("resize", measure);
addEventListener("load", measure); // re-measure once fonts and images are in
new ResizeObserver(measure).observe(document.querySelector("main"));
measure();

