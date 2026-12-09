"use strict";

const openingScreen = document.getElementById("opening-screen");
const openingVideo = document.getElementById("opening-video");
const openingPlay = document.getElementById("opening-play");
const openingLabel = document.getElementById("opening-label");
const reduceOpeningMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let openingTimeout;

function enterWheel() {
  if (!openingScreen.open || openingScreen.classList.contains("is-leaving")) return;

  window.clearTimeout(openingTimeout);
  openingVideo.pause();
  if (reduceOpeningMotion.matches) {
    openingScreen.close();
    document.getElementById("spin-button").focus({ preventScroll: true });
    return;
  }

  openingScreen.classList.add("is-leaving");
  window.setTimeout(() => {
    openingScreen.close();
    document.getElementById("spin-button").focus({ preventScroll: true });
  }, 400);
}

function playOpening() {
  openingPlay.disabled = true;
  openingLabel.textContent = "正在打开…";
  openingTimeout = window.setTimeout(enterWheel, 8500);
  openingVideo.play().catch(() => {
    window.clearTimeout(openingTimeout);
    if (openingScreen.open && !openingScreen.classList.contains("is-leaving")) {
      openingPlay.disabled = false;
      openingLabel.textContent = "点我";
    }
  });
}

openingPlay.addEventListener("click", playOpening);
openingScreen.addEventListener("cancel", event => event.preventDefault());
openingVideo.addEventListener("playing", () => {
  window.clearTimeout(openingTimeout);
  openingScreen.classList.add("is-playing");
  openingPlay.hidden = true;
});
openingVideo.addEventListener("ended", enterWheel);
openingVideo.addEventListener("error", enterWheel);
openingVideo.addEventListener("timeupdate", () => {
  if (openingVideo.duration > 0) {
    openingScreen.style.setProperty("--opening-progress", openingVideo.currentTime / openingVideo.duration);
  }
});

openingScreen.showModal();
