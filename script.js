// What needs this script is hidden in the markup; without it the video keeps its native controls
// and the three theme pictures stand below each other.
const root = document.documentElement;
const stage = document.getElementById("tour");
const video = stage.querySelector("video");
const cover = stage.querySelector(".play");
const menu = document.getElementById("whichkey");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const $$ = (selector) => [...document.querySelectorAll(selector)];

root.classList.add("js");
$$("[data-menu], .play, .themes").forEach((el) => { el.hidden = false; });

// --- Video: native controls take over once the cover is gone
function uncover() {
  cover.hidden = true;
  video.controls = true;
}
video.controls = false;
video.addEventListener("play", uncover);
$$("[data-play]").forEach((el) => {
  el.addEventListener("click", () => {
    video.play().catch(uncover);
    if (el === cover) video.focus({ preventScroll: true });
  });
});

if (stage.dataset.captions === "on") {
  const track = Object.assign(document.createElement("track"), {
    kind: "captions", src: "media/tour.vtt", srclang: "en", label: "English", default: true,
  });
  video.append(track);
}

if (stage.dataset.chapters === "on") {
  const list = stage.querySelector(".chapters");
  fetch("media/chapters.json").then((r) => r.json()).then((chapters) => {
    const buttons = chapters.map(({ name, t }) => {
      const button = Object.assign(document.createElement("button"), { type: "button", textContent: name });
      button.addEventListener("click", () => {
        video.currentTime = t;
        video.play().catch(uncover);
      });
      const item = document.createElement("li");
      item.append(button);
      list.append(item);
      return button;
    });
    video.addEventListener("timeupdate", () => {
      const now = chapters.findLastIndex(({ t }) => t <= video.currentTime + 0.05);
      buttons.forEach((b, i) => b.toggleAttribute("aria-current", i === now));
    });
    list.hidden = false;
  });
}

// --- Focus ring: one ring glides from tile to tile, its leading edges ahead of the trailing ones
const main = document.querySelector("main");
const tiles = $$(".tile");
const ring = document.createElement("div");
ring.className = "ring";
main.append(ring);
let focused = null;
let box = null;

function boxOf(tile) {
  const outer = main.getBoundingClientRect();
  const r = tile.getBoundingClientRect();
  return { left: r.left - outer.left, top: r.top - outer.top, right: outer.right - r.right, bottom: outer.bottom - r.bottom };
}

function moveRing(tile, glide = true) {
  const to = boxOf(tile);
  const time = (ahead) => (ahead ? "110ms" : "230ms");
  ring.style.transition = glide && box && !still.matches
    ? `left ${time(to.left < box.left)} ease-out, right ${time(to.right < box.right)} ease-out, ` +
      `top ${time(to.top < box.top)} ease-out, bottom ${time(to.bottom < box.bottom)} ease-out`
    : "none";
  for (const side in to) ring.style[side] = `${to[side]}px`;
  ring.style.opacity = 1;
  focused = tile;
  box = to;
}

tiles.forEach((tile) => {
  tile.tabIndex = -1;
  tile.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") moveRing(tile); });
  tile.addEventListener("focusin", () => moveRing(tile));
});
new ResizeObserver(() => { if (focused) moveRing(focused, false); }).observe(main);

// h j k l: the nearest tile on that side, by geometry
const directions = {
  h: (a, b) => [a.left - b.right, a, b, "y"], l: (a, b) => [b.left - a.right, a, b, "y"],
  k: (a, b) => [a.top - b.bottom, a, b, "x"], j: (a, b) => [b.top - a.bottom, a, b, "x"],
};
function step(key) {
  const middle = innerHeight / 2;
  if (!focused) {
    const near = (t) => { const r = t.getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - middle); };
    return tiles.reduce((a, b) => (near(b) < near(a) ? b : a));
  }
  const from = focused.getBoundingClientRect();
  let best = null;
  for (const tile of tiles) {
    if (tile === focused) continue;
    const to = tile.getBoundingClientRect();
    const [distance, , , across] = directions[key](from, to);
    if (distance < -1) continue;
    const overlap = across === "y"
      ? Math.min(from.bottom, to.bottom) - Math.max(from.top, to.top)
      : Math.min(from.right, to.right) - Math.max(from.left, to.left);
    if (overlap <= 0) continue;
    if (!best || distance < best.distance - 1 || (Math.abs(distance - best.distance) <= 1 && overlap > best.overlap)) {
      best = { tile, distance, overlap };
    }
  }
  return best?.tile;
}

// --- Looks: a button changes the picture and the colours of the page
const looks = $$("[data-theme]");
function wear(name) {
  root.dataset.look = name;
  looks.forEach((b) => b.setAttribute("aria-pressed", b.dataset.theme === name));
  $$(".previews figure").forEach((f) => f.classList.toggle("shown", f.id === `look-${name}`));
  document.querySelector("meta[name=theme-color]").content = getComputedStyle(root).getPropertyValue("--ground").trim();
}
looks.forEach((b) => b.addEventListener("click", () => wear(b.dataset.theme)));
wear("default");

// --- Which-key menu: "?" opens it, then one key acts
$$("[data-menu]").forEach((el) => el.addEventListener("click", () => menu.showModal()));
menu.querySelector("[data-next-theme]").addEventListener("click", () => {
  const now = looks.findIndex((b) => b.dataset.theme === root.dataset.look);
  wear(looks[(now + 1) % looks.length].dataset.theme);
});
menu.addEventListener("click", (e) => {
  if (e.target === menu || e.target.closest("a, button")) menu.close();
});
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (menu.open) {
    const item = menu.querySelector(`[data-key="${CSS.escape(e.key)}"]`);
    if (!item) return;
    e.preventDefault();
    item.click();
  } else if (e.key === "?") {
    menu.showModal();
  } else if (Object.hasOwn(directions, e.key)) {
    const tile = step(e.key);
    if (!tile) return;
    tile.focus({ preventScroll: true });
    tile.scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" });
  }
});

// --- Mark the current section's tab
const tabs = new Map($$(".bar nav a").map((a) => [a.hash.slice(1), a]));
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) tabs.get(target.id).toggleAttribute("aria-current", isIntersecting);
}, { rootMargin: "-45% 0px -55% 0px" });
tabs.forEach((_, id) => observer.observe(document.getElementById(id)));
