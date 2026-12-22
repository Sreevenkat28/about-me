// ===== Dark mode: remember the choice, default to the system setting =====
const root = document.documentElement;
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};
const saved = store.get("theme");
if (saved) root.dataset.theme = saved;
else if (matchMedia("(prefers-color-scheme: dark)").matches) root.dataset.theme = "dark";
else root.dataset.theme = "light";

document.getElementById("theme-toggle").addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  store.set("theme", next);
});

// ===== Stars for dark mode =====
const starBox = document.getElementById("stars");
for (let i = 0; i < 120; i++) {
  const s = document.createElement("span");
  const size = Math.random() * 2 + 0.6;
  s.className = "star";
  s.style.cssText =
    `width:${size}px;height:${size}px;left:${Math.random() * 100}%;top:${Math.random() * 100}%;` +
    `--t:${(Math.random() * 3 + 1.5).toFixed(2)}s;animation-delay:-${(Math.random() * 4).toFixed(2)}s`;
  starBox.appendChild(s);
}

// ===== Rocket launch =====
const launch = document.getElementById("launch");
const countdown = document.getElementById("countdown");
const smoke = document.getElementById("smoke");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
let timers = [];
let smokeTimer = null;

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

function runLaunch() {
  timers.forEach(clearTimeout);
  timers = [];
  clearInterval(smokeTimer);
  smoke.innerHTML = "";
  launch.classList.remove("ignite", "liftoff", "cruise");
  countdown.classList.remove("go");

  if (reduceMotion) {
    launch.classList.add("liftoff", "cruise");
    countdown.textContent = "In orbit 🛰️";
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
    countdown.textContent = "Liftoff! 🚀";
    countdown.classList.add("go");
    launch.classList.add("liftoff");
  });
  at(3600, () => clearInterval(smokeTimer));
  at(5600, () => {
    launch.classList.add("cruise");
    countdown.textContent = "In flight ✨";
  });
}

document.getElementById("relaunch").addEventListener("click", runLaunch);
runLaunch();

// ===== Altimeter: rocket climbs as you scroll =====
const altFill = document.getElementById("alt-fill");
const altRocket = document.getElementById("alt-rocket");
function updateAltimeter() {
  const max = document.documentElement.scrollHeight - innerHeight;
  const pct = max > 0 ? Math.min(100, (scrollY / max) * 100) : 0;
  altFill.style.height = pct + "%";
  altRocket.style.bottom = pct + "%";
}
addEventListener("scroll", updateAltimeter, { passive: true });
addEventListener("resize", updateAltimeter);
updateAltimeter();

// ===== Fade sections in as they scroll into view =====
const observer = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add("visible");
      observer.unobserve(e.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

document.getElementById("year").textContent = new Date().getFullYear();
