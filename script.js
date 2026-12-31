const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);

// ===== Always dark mode =====
const root = document.documentElement;
root.dataset.theme = "dark";

// ===== Stars outside the ship =====
// Each star is drawn twice, half the layer apart, so the drift loops without a jump.
for (let i = 0; i < 70; i++) {
  const size = Math.random() * 2 + 0.6, x = Math.random() * 100, y = Math.random() * 50;
  const glow = `opacity:${(0.25 + Math.random() * 0.6).toFixed(2)}`;
  for (const top of [y, y + 50]) {
    const s = document.createElement("span");
    s.className = "star";
    s.style.cssText = `width:${size}px;height:${size}px;left:${x}%;top:${top}%;${glow}`;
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
// Height covered at the top: the menu, plus the ship strip on small screens
const sideBySide = () => innerWidth > 900;
const topCover = () => (sideBySide() ? nav.offsetHeight + 24 : innerHeight * 0.24 + 124);
function scrollToId(id) {
  const target = id && id !== "top" ? document.getElementById(id) : null;
  const top = target
    ? target.getBoundingClientRect().top + scrollY - topCover()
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
  const line = topCover() + 60;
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
    updateStatement();
    updateStory();
  });
}
addEventListener("scroll", onStoryScroll, { passive: true });
onStoryScroll();

// =====================================================================
// The ship: slides to the part that matches the section you're reading
// =====================================================================
const stage = $("stage");
const ship = $("ship");
const rooms = [...document.querySelectorAll(".room")];
const parts = [...document.querySelectorAll("#parts .part")];
const labels = [...document.querySelectorAll("#deck-labels .deck-label")];
const PART_Y = [470, 1040, 1570, 2100, 2645, 3270]; // middle of each part in the drawing

const finale = $("finale");
const shipBody = $("ship-body");
const shipAxis = $("ship-axis");
const deckLabels = $("deck-labels");
const flames = $("flames");
const skin = $("skin");
const GAP = 110; // space between the pieces when the ship is taken apart
let finaleStart = Infinity, finaleEnd = Infinity;

let keys = []; // { at: scroll position, y and w: what part of the drawing shows there }
let aspect = 1;
function buildCamera() {
  const H = innerHeight;
  const box = ship.getBoundingClientRect();
  aspect = box.width / box.height || 1;
  const fit = (w, h) => Math.max(w, h * aspect);
  const close = fit(1560, 560);
  // Start on the whole ship; small screens only have room for its top
  const first = sideBySide() ? { y: 2080, w: fit(1560, 4350) } : { y: 420, w: close };
  keys = [{ at: 0, ...first }, { at: H * 0.2, ...first }];
  rooms.forEach((room, i) => {
    const r = room.getBoundingClientRect();
    const top = r.top + scrollY;
    const view = { y: PART_Y[i], w: close };
    keys.push({ at: top - H * 0.45, ...view }, { at: top + r.height - H * 0.7, ...view });
  });
  // Ending: back out to the whole ship while it closes up
  finaleStart = finale.getBoundingClientRect().top + scrollY - H * 0.5;
  finaleEnd = document.documentElement.scrollHeight - H;
  const whole = { y: 1800, w: fit(1560, 3950) };
  keys.push({ ...keys[keys.length - 1], at: finaleStart });
  keys.push({ at: finaleStart + (finaleEnd - finaleStart) * 0.5, ...whole });
  for (let i = 1; i < keys.length; i++) keys[i].at = Math.max(keys[i].at, keys[i - 1].at + 1);
}

function viewAt(pos) {
  const i = keys.findIndex((k) => k.at >= pos);
  if (i <= 0) return keys[i < 0 ? keys.length - 1 : 0];
  const a = keys[i - 1], b = keys[i];
  const raw = (pos - a.at) / (b.at - a.at);
  const t = reduceMotion ? Math.round(raw) : raw * raw * (3 - 2 * raw);
  return { y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t };
}

// Takeoff: runs on its own once the ship has closed. Scrolling back up brings it back.
const FLIGHT_MS = 2600;
let flight = 0, flightGoal = 0, flightFrame = 0, flightLast = 0;
function drawFlight() {
  const burn = clamp01(flight / 0.25);                    // engine builds up first
  const lift = Math.pow(clamp01((flight - 0.2) / 0.8), 2.4); // then it speeds away
  flames.setAttribute("transform", `translate(0 2694) scale(1 ${(1 + burn * 0.8).toFixed(2)}) translate(0 -2694)`);
  shipBody.setAttribute("transform", `translate(0 ${(-lift * 5600).toFixed(1)})`);
}
function flyStep(now) {
  const passed = Math.min(50, now - flightLast) / FLIGHT_MS;
  flightLast = now;
  // Coming back is quicker than leaving
  flight = flightGoal ? Math.min(1, flight + passed) : Math.max(0, flight - passed * 3);
  drawFlight();
  flightFrame = flight === flightGoal ? 0 : requestAnimationFrame(flyStep);
}
function setFlight(goal) {
  if (reduceMotion || goal === flightGoal) return;
  flightGoal = goal;
  if (!flightFrame) { flightLast = performance.now(); flightFrame = requestAnimationFrame(flyStep); }
}

// Ending, p from 0 to 1 as you scroll: pieces join, the shell closes, then it takes off
let shownEnding = -1;
function drawEnding(p) {
  if (p === shownEnding) return;
  shownEnding = p;
  const part = (from, to) => { const t = clamp01((p - from) / (to - from)); return t * t * (3 - 2 * t); };
  const join = part(0, 0.5), close = part(0.45, 0.82);
  setFlight(close === 1 ? 1 : 0);
  parts.forEach((g, i) => g.setAttribute("transform", `translate(0 ${(i * GAP * (1 - join)).toFixed(1)})`));
  shipAxis.style.opacity = String(1 - join);
  deckLabels.style.opacity = String(clamp01(1 - join * 3));
  deckLabels.style.display = join > 0.34 ? "none" : "";
  skin.style.display = close > 0 ? "" : "none";
  skin.style.opacity = String(clamp01(close * 1.6));
  $("skin-l").setAttribute("transform", `translate(${(-420 * (1 - close)).toFixed(1)} 0)`);
  $("skin-r").setAttribute("transform", `translate(${(420 * (1 - close)).toFixed(1)} 0)`);
  $("skin-front").style.opacity = String(clamp01(close * 5 - 4));
}

let shownBox = "", activePart = -2, endingOn = false;
function drawShip(pos) {
  const v = viewAt(pos), h = v.w / aspect;
  const box = `${(-220 - v.w / 2).toFixed(1)} ${(v.y - h / 2).toFixed(1)} ${v.w.toFixed(1)} ${h.toFixed(1)}`;
  if (box !== shownBox) { shownBox = box; ship.setAttribute("viewBox", box); }
  const ending = clamp01((pos - finaleStart) / (finaleEnd - finaleStart));
  drawEnding(ending);
  // Small screens: give the ship more room for the ending
  if (stage.classList.toggle("ending", ending > 0.02) !== endingOn) {
    endingOn = !endingOn;
    buildCamera();
    wakeShip();
  }
  // Light up the part you're reading about; at the top and the ending they're all lit
  let now = -1;
  if (ending <= 0.02) rooms.forEach((room, i) => { if (room.getBoundingClientRect().top <= innerHeight * 0.55) now = i; });
  if (now !== activePart) {
    activePart = now;
    ship.classList.toggle("focus", now >= 0);
    parts.forEach((p, i) => p.classList.toggle("on", i === now));
    labels.forEach((l, i) => l.classList.toggle("on", i === now));
  }
}

// The ship follows the scroll with a little lag, which makes it feel smooth
let shipPos = scrollY, shipFrame = 0;
function followScroll() {
  shipPos += (scrollY - shipPos) * (reduceMotion ? 1 : 0.14);
  if (Math.abs(scrollY - shipPos) < 0.5) shipPos = scrollY;
  shipFrame = 0;
  drawShip(shipPos);
  if (shipPos !== scrollY) wakeShip();
}
const wakeShip = () => { if (!shipFrame) shipFrame = requestAnimationFrame(followScroll); };

function measure() {
  updateBookArrows();
  updateProjectArrows();
  buildCamera();
  onStoryScroll();
  onScroll();
  wakeShip();
}
addEventListener("scroll", wakeShip, { passive: true });
addEventListener("resize", measure);
addEventListener("load", measure); // re-measure once fonts and images are in
new ResizeObserver(measure).observe(document.querySelector("main"));
measure();
