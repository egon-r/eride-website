// What needs this script is hidden in the markup; without it the video keeps its native controls
// and the three theme pictures stand below each other.
const root = document.documentElement;
const stage = document.getElementById("tour");
const cover = stage.querySelector(".play");
const menu = document.getElementById("whichkey");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const $$ = (selector) => [...document.querySelectorAll(selector)];

root.classList.add("js");
$$("[data-menu], .play, .themes").forEach((el) => { el.hidden = false; });

// --- Video: the same tour once per theme. The takes share one timeline, so another theme can take
// over at the moment the shown one is at.
let video = stage.querySelector("video");
const takes = { default: video };
let markChapter = () => {};  // set once the chapters are there
const captions = stage.dataset.captions === "on";

/** Native controls take over once the cover is gone. */
function uncover() {
  cover.hidden = true;
  video.controls = true;
}

function equip(take) {
  take.controls = false;
  take.addEventListener("play", () => { if (take === video) uncover(); });
  take.addEventListener("timeupdate", () => { if (take === video) markChapter(); });
  if (!captions) return;
  take.append(Object.assign(document.createElement("track"), {
    kind: "captions", src: "media/tour.vtt", srclang: "en", label: "English", default: true,
  }));
}

/** The take of a theme; made on first use, so a visitor loads only what is watched. */
function takeOf(name) {
  if (takes[name]) return takes[name];
  const take = video.cloneNode(true);
  take.querySelectorAll("track").forEach((track) => track.remove());
  take.poster = `media/start-${name}.webp`;
  take.querySelectorAll("source").forEach((source) => { source.src = source.src.replace(/tour-\w+/, `tour-${name}`); });
  take.classList.add("waiting");
  take.preload = "none";
  equip(take);
  video.after(take);
  return (takes[name] = take);
}

const event = (target, name) => new Promise((done) => target.addEventListener(name, done, { once: true }));
const frame = () => new Promise(requestAnimationFrame);

/** Brings `take` to `time` with the picture ready to show. */
async function seek(take, time) {
  take.preload = "auto";
  if (take.readyState < 1) {
    const ready = event(take, "loadedmetadata");
    if (take.networkState !== take.NETWORK_LOADING) take.load();
    await ready;
  }
  const there = event(take, "seeked");
  take.currentTime = Math.min(time, take.duration);
  await there;
  while (take.readyState < 3 && !take.ended && take.currentTime < take.duration) await frame();
}

let wanted = "default";
async function watch(name) {
  wanted = name;
  const old = video;
  const next = takeOf(name);
  if (next === old) return;
  const started = cover.hidden;
  if (started) {
    // The next take waits a little ahead, and starts when the shown one gets there.
    for (let ahead = 0.25; ; ahead *= 2) {
      const at = old.currentTime;
      await seek(next, old.paused ? at : at + ahead);
      if (wanted !== name || video !== old) return;
      if (old.paused ? old.currentTime === at : old.currentTime <= next.currentTime + 0.02 || ahead > 4) break;
    }
    const apart = () => Math.abs(old.currentTime - next.currentTime);
    const lead = apart();
    while (!old.paused && old.currentTime < next.currentTime && apart() <= lead + 0.1) await frame();
    if (wanted !== name || video !== old) return;
    if (apart() > 0.3) return watch(name);  // a chapter or the scrubber was used meanwhile
    next.volume = old.volume;
    next.muted = old.muted;
    next.playbackRate = old.playbackRate;
    if (!old.paused) await next.play().catch(() => {});
  }
  const focused = document.activeElement === old;
  video = next;
  next.controls = started;
  next.classList.remove("waiting");
  old.classList.add("waiting");
  old.controls = false;
  markChapter();
  if (focused) next.focus({ preventScroll: true });
  setTimeout(() => { if (video !== old) old.pause(); }, 400);  // it fades out moving
}

equip(video);
$$("[data-play]").forEach((el) => {
  el.addEventListener("click", () => {
    video.play().catch(uncover);
    if (el === cover) video.focus({ preventScroll: true });
  });
});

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
    markChapter = () => {
      const now = chapters.findLastIndex(({ t }) => t <= video.currentTime + 0.05);
      buttons.forEach((b, i) => i === now && cover.hidden ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
    };
    markChapter();
    list.hidden = false;
  });
}

// --- Loops: short silent clips that play while in view. With reduced motion they stay on their poster,
// with the native controls to play them by hand.
for (const loop of $$("video.loop")) {
  let seen = false;
  const run = () => {
    loop.controls = still.matches;
    if (still.matches || !seen) loop.pause();
    else loop.play().catch(() => { loop.controls = true; });
  };
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run(); }, { threshold: 0.4 }).observe(loop);
  still.addEventListener("change", run);
  // a click stops and starts it, as movement that lasts must be stoppable
  loop.addEventListener("click", () => {
    if (!loop.controls) loop.paused ? loop.play() : loop.pause();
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
  watch(name);
  looks.forEach((b) => b.setAttribute("aria-pressed", b.dataset.theme === name));
  $$(".previews figure").forEach((f) => f.classList.toggle("shown", f.id === `look-${name}`));
  document.querySelector("meta[name=theme-color]").content = getComputedStyle(root).getPropertyValue("--ground").trim();
}
looks.forEach((b) => b.addEventListener("click", () => wear(b.dataset.theme)));
// once the tour has started, a take begins to load when the pointer or the focus reaches its button
for (const type of ["pointerenter", "focus"]) {
  looks.forEach((b) => b.addEventListener(type, () => { if (cover.hidden) takeOf(b.dataset.theme).preload = "auto"; }));
}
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
