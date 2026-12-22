// Controls that need this script are hidden in the markup; without it the video keeps its native controls.
const video = document.querySelector("#demo video");
const cover = document.querySelector(".play");
const menu = document.getElementById("whichkey");

document.querySelectorAll("[data-menu], .play").forEach((el) => { el.hidden = false; });

// Demo: native controls take over once the cover is gone
function uncover() {
  cover.hidden = true;
  video.controls = true;
}
video.controls = false;
video.addEventListener("play", uncover);
document.querySelectorAll("[data-play]").forEach((el) => {
  el.addEventListener("click", () => {
    video.play().catch(uncover);
    if (el === cover) video.focus({ preventScroll: true });
  });
});

// Which-key menu: "?" opens it, then one key jumps to a section
document.querySelectorAll("[data-menu]").forEach((el) => {
  el.addEventListener("click", () => menu.showModal());
});
menu.addEventListener("click", (e) => {
  if (e.target === menu || e.target.closest("a")) menu.close();
});
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!menu.open) {
    if (e.key === "?") menu.showModal();
    return;
  }
  const link = menu.querySelector(`[data-key="${CSS.escape(e.key)}"]`);
  if (link) {
    e.preventDefault();
    link.click();
  }
});

// Mark the current section's tab
const tabs = new Map([...document.querySelectorAll(".bar nav a")].map((a) => [a.hash.slice(1), a]));
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const tab = tabs.get(target.id);
    if (isIntersecting) tab.setAttribute("aria-current", "true");
    else tab.removeAttribute("aria-current");
  }
}, { rootMargin: "-40% 0px -60% 0px" });
tabs.forEach((_, id) => observer.observe(document.getElementById(id)));
