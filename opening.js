"use strict";

const openingScreen = document.getElementById("opening-screen");
const openingVideo = document.getElementById("opening-video");
const openingPlay = document.getElementById("opening-play");
const openingLabel = document.getElementById("opening-label");
const reduceOpeningMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let openingTimeout;

function stopOpeningWait() {
  window.clearTimeout(openingTimeout);
  openingTimeout = undefined;
}

function startOpeningWait() {
  if (openingTimeout !== undefined || !openingScreen.open || openingScreen.classList.contains("is-leaving")) return;
  openingTimeout = window.setTimeout(enterWheel, 4500);
}

function enterWheel() {
  if (!openingScreen.open || openingScreen.classList.contains("is-leaving")) return;

  stopOpeningWait();
  const discardVideo = !openingVideo.ended;
  openingVideo.pause();
  function finishOpening() {
    openingScreen.close();
    if (discardVideo) {
      openingVideo.removeAttribute("src");
      openingVideo.load();
    }
    document.getElementById("spin-button").focus({ preventScroll: true });
  }
  if (reduceOpeningMotion.matches) {
    finishOpening();
    return;
  }

  openingScreen.classList.add("is-leaving");
  window.setTimeout(finishOpening, 400);
}

async function playOpening() {
  openingPlay.disabled = true;
  openingLabel.textContent = "加载中…";
  startOpeningWait();
  try {
    await openingVideo.play();
  } catch (error) {
    if (error.name !== "NotAllowedError") {
      enterWheel();
      return;
    }
    openingVideo.muted = true;
    await openingVideo.play().catch(enterWheel);
  }
}

openingPlay.addEventListener("click", playOpening);
openingScreen.addEventListener("cancel", event => event.preventDefault());
openingVideo.addEventListener("playing", () => {
  stopOpeningWait();
  openingScreen.classList.add("is-playing");
});
openingVideo.addEventListener("waiting", () => { if (openingPlay.disabled) startOpeningWait(); });
openingVideo.addEventListener("ended", enterWheel);
openingVideo.addEventListener("error", enterWheel);
openingScreen.showModal();
