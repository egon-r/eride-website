// Click-to-play hero: the poster screenshot is swapped for the video on first click.
(function () {
  var stage = document.getElementById("demo");
  if (!stage) return;

  function play() {
    if (stage.querySelector("video")) return;
    var v = document.createElement("video");
    v.src = stage.dataset.video;
    v.poster = stage.dataset.poster;
    v.controls = true;
    v.autoplay = true;
    v.playsInline = true;
    v.preload = "auto";
    v.setAttribute("aria-label", "eride demo");
    stage.replaceChildren(v);
    stage.classList.add("playing");
    v.play().catch(function () { /* controls stay visible if autoplay is blocked */ });
  }

  stage.querySelector(".play").addEventListener("click", play);
  document.querySelectorAll("[data-play]").forEach(function (a) {
    a.addEventListener("click", function () { setTimeout(play, 350); });
  });
})();
