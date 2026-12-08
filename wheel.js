"use strict";

const wraps = ["gold", "berry", "pine"];
const letterStages = {
  sealed: { title: "一封节日来信", action: "拆信" },
  rewards: { title: "信里的节日奖励", action: "使用方式" },
  instructions: { title: "使用方式", action: "收下祝福" },
  greeting: { title: "双旦快乐", action: "再转一次" },
  cat: { title: "橘猫来啦", action: "看" },
  "cat-rest": { title: "橘猫来啦", action: "返回" },
  movie: { title: "《何须问》白蛇浮生定情曲 MV", action: "返回橘猫" },
};

const wheel = document.getElementById("wheel-face");
const wheelStage = document.getElementById("wheel-stage");
const wheelLights = document.getElementById("wheel-lights");
const spinButton = document.getElementById("spin-button");
const drawStatus = document.getElementById("draw-status");
const resultDialog = document.getElementById("result-dialog");
const resultTitle = document.getElementById("result-title");
const resultAction = document.getElementById("result-action");
const resultClose = document.getElementById("result-close");
const summonCat = document.getElementById("summon-cat");
const skipMovie = document.getElementById("skip-movie");
const catMovie = document.getElementById("cat-movie");
const movieStatus = document.getElementById("mv-status");
const letterPanels = document.querySelectorAll("[data-letter-panel]");
const rewardCard = document.getElementById("reward-card");
const letterGlitter = document.getElementById("letter-glitter");
const bear = document.getElementById("bear");
const bearMouth = document.getElementById("bear-mouth");
const bearVoice = document.getElementById("bear-voice");
const celebration = document.getElementById("celebration");
const motionToggle = document.getElementById("motion-toggle");
const soundToggle = document.getElementById("sound-toggle");
const sectorAngle = 360 / wraps.length;

let rotation = 0;
let spinning = false;
let letterStage = null;
let catReturnStage = null;
let audioContext;
let soundOutput;
let bearAnalyser;
let bearFrame;

function randomIndex(count) {
  // Reject the short tail so every remainder occurs equally often.
  const word = new Uint32Array(1);
  const totalValues = 2 ** 32;
  const exclusiveLimit = totalValues - (totalValues % count);

  do {
    window.crypto.getRandomValues(word);
  } while (word[0] >= exclusiveLimit);

  return word[0] % count;
}

function textElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function giftBox(wrap) {
  const box = textElement("span", "gift-box", "");
  box.dataset.wrap = wrap;
  box.append(textElement("span", "gift-box__body", ""), textElement("span", "gift-box__lid", ""));
  return box;
}

function renderGiftBoxes() {
  wraps.forEach((wrap, index) => {
    const angle = index * sectorAngle;
    const radians = angle * Math.PI / 180;
    const labelAngle = angle > 90 && angle < 270 ? angle - 180 : angle;
    const label = textElement("div", "wheel-gift", "");
    label.style.setProperty("--x", `${50 + 29 * Math.sin(radians)}%`);
    label.style.setProperty("--y", `${50 - 29 * Math.cos(radians)}%`);
    label.style.setProperty("--label-angle", `${labelAngle}deg`);
    label.append(giftBox(wrap));
    wheel.append(label);
  });
}

function renderWheelLights() {
  const lights = document.createDocumentFragment();
  const count = 36;
  for (let index = 0; index < count; index++) {
    const angle = index * 2 * Math.PI / count;
    const light = textElement("span", "wheel-light", "");
    light.style.setProperty("--x", `${50 + 46.3 * Math.sin(angle)}%`);
    light.style.setProperty("--y", `${50 - 46.3 * Math.cos(angle)}%`);
    light.style.setProperty("--phase", `${-index * 22}ms`);
    lights.append(light);
  }
  wheelLights.append(lights);
}

function renderSnow() {
  const snow = document.getElementById("winter-air");
  const flakes = document.createDocumentFragment();
  for (let index = 0; index < 28; index++) {
    const flake = textElement("span", "winter-flake", "");
    flake.style.setProperty("--flake-x", `${index * 37 % 100}%`);
    flake.style.setProperty("--flake-size", `${2 + index * 3 % 5}px`);
    flake.style.setProperty("--flake-sway", `${index * 29 % 110 - 55}px`);
    flake.style.setProperty("--fall-time", `${11 + index * 7 % 13}s`);
    flake.style.setProperty("--fall-delay", `${-index * .83}s`);
    flakes.append(flake);
  }
  snow.append(flakes);
}

function normalizeAngle(angle) {
  return ((angle % 360) + 360) % 360;
}

function enableSound() {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!soundToggle.checked || !AudioEngine) return;

  if (!audioContext) {
    audioContext = new AudioEngine();
    soundOutput = audioContext.createGain();
    soundOutput.connect(audioContext.destination);
  }
  if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
}

function playTone(frequency, { length, delay = 0, volume, type = "sine", end = frequency }) {
  if (!soundToggle.checked || !audioContext || audioContext.state === "closed") return;

  const at = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, at);
  oscillator.frequency.exponentialRampToValueAtTime(end, at + length);
  gain.gain.setValueAtTime(.001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + .006);
  gain.gain.exponentialRampToValueAtTime(.001, at + length);
  oscillator.connect(gain).connect(soundOutput);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
  oscillator.start(at);
  oscillator.stop(at + length);
}

function playBells(notes, { gap = .11, length = .55, delay = 0 } = {}) {
  notes.forEach((note, index) => {
    const start = delay + index * gap;
    playTone(note, { length, delay: start, volume: .09 });
    playTone(note * 2.76, { length: length * .58, delay: start, volume: .035 });
  });
}

function playBearVoice() {
  enableSound();
  if (audioContext && !bearAnalyser) {
    bearAnalyser = audioContext.createAnalyser();
    bearAnalyser.fftSize = 512;
    audioContext.createMediaElementSource(bearVoice).connect(bearAnalyser);
    bearAnalyser.connect(soundOutput);
    bear.classList.add("audio-driven");
  }
  bearVoice.currentTime = 0;
  bearVoice.play().catch(() => {});
}

function startBearAnimation() {
  resultDialog.classList.add("bear-speaking");
  if (!bearAnalyser || !motionToggle.checked) return;

  cancelAnimationFrame(bearFrame);
  const samples = new Float32Array(bearAnalyser.fftSize);
  let opening = 0;
  function animateMouth() {
    bearAnalyser.getFloatTimeDomainData(samples);
    const meanSquare = samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length;
    const target = Math.min(1, Math.max(0, Math.sqrt(meanSquare) * 12 - .1));
    opening += (target - opening) * .48;
    bearMouth.style.setProperty("--mouth-open", opening.toFixed(2));
    bearFrame = requestAnimationFrame(animateMouth);
  }
  bearFrame = requestAnimationFrame(animateMouth);
}

function stopBearAnimation() {
  cancelAnimationFrame(bearFrame);
  bearMouth.style.removeProperty("--mouth-open");
  resultDialog.classList.remove("bear-speaking");
}

function trackWheelClicks() {
  let lastDetent = 0;
  let lastClick = -Infinity;
  function tick(now) {
    if (!spinning) return;

    if (soundToggle.checked && now - lastClick >= 37) {
      const transform = new DOMMatrixReadOnly(getComputedStyle(wheel).transform);
      const angle = normalizeAngle(Math.atan2(transform.b, transform.a) * 180 / Math.PI);
      const detent = Math.floor(angle / 24);
      if (detent !== lastDetent) {
        lastDetent = detent;
        lastClick = now;
        playTone(640, { end: 270, length: .036, volume: .067, type: "triangle" });
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function scatterConfetti(style) {
  if (!motionToggle.checked) return;

  const particles = document.createDocumentFragment();
  const count = style === "snow" ? 30 : 22;
  celebration.dataset.effect = style;

  for (let index = 0; index < count; index++) {
    const symbol = style === "snow" && index % 4 === 0 ? "❄" : "✦";
    const particle = textElement("span", "confetti", symbol);
    const angle = index * (2 * Math.PI / count);
    const distance = 58 + (index % 6) * 23;
    particle.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    particle.style.setProperty("--dy", `${Math.sin(angle) * distance - 22}px`);
    particle.style.setProperty("--turn", `${90 + index * 31}deg`);
    particle.style.setProperty("--delay", `${(index % 5) * 38}ms`);
    particles.append(particle);
  }

  celebration.replaceChildren(particles);
}

function showLetterStage(stage) {
  letterStage = stage;
  resultDialog.dataset.stage = stage;
  resultTitle.textContent = letterStages[stage].title;
  resultAction.textContent = letterStages[stage].action;
  for (const panel of letterPanels) panel.hidden = !panel.dataset.letterPanel.split(" ").includes(stage);
  rewardCard.setAttribute("aria-hidden", String(stage !== "rewards"));
  if (stage !== "instructions") bearVoice.pause();
  if (stage !== "movie") catMovie.pause();
  if (resultDialog.open) resultAction.focus();
}

function finishSpin() {
  spinning = false;
  wheelStage.classList.remove("is-spinning");
  spinButton.disabled = false;
  motionToggle.disabled = false;
  spinButton.textContent = "查看来信";
  drawStatus.textContent = "你的信已送达";

  celebration.replaceChildren();
  showLetterStage("sealed");
  resultDialog.showModal();
  scatterConfetti("gold");
  playBells([659.25, 880, 1318.51]);
}

function openLetter() {
  enableSound();
  playTone(340, { end: 190, length: .11, volume: .06, type: "triangle" });
  playBells([783.99, 987.77, 1567.98], { delay: .2, gap: .085 });
  if (!motionToggle.checked) {
    showLetterStage("rewards");
    return;
  }

  resultAction.disabled = true;
  resultClose.disabled = true;
  resultDialog.classList.add("is-opening");
  scatterConfetti("gold");
  letterGlitter.currentTime = 0;
  letterGlitter.play().catch(() => {});

  function finishOpening() {
    resultDialog.classList.remove("is-opening");
    resultAction.disabled = false;
    resultClose.disabled = false;
    showLetterStage("rewards");
  }

  const paperLift = rewardCard.getAnimations().find(animation => animation.animationName === "lift-sheet");
  if (paperLift) paperLift.finished.then(finishOpening, finishOpening);
  else finishOpening();
}

function spin() {
  if (spinning) return;
  enableSound();

  const sector = randomIndex(wraps.length);
  const offsetWithinSector = randomIndex(55) - 27;
  const destination = normalizeAngle(-sector * sectorAngle + offsetWithinSector);
  rotation += 360 * 5 + normalizeAngle(destination - normalizeAngle(rotation));

  spinning = true;
  letterStage = null;
  wheelStage.classList.add("is-spinning");
  spinButton.disabled = true;
  motionToggle.disabled = true;
  spinButton.textContent = "转盘转动中…";
  drawStatus.textContent = "转盘转动中";
  wheel.style.transform = `rotate(${rotation}deg)`;

  const duration = motionToggle.checked ? 3650 : 0;
  if (duration) {
    playTone(450, { end: 310, length: .07, volume: .07, type: "triangle" });
    trackWheelClicks();
  }
  window.setTimeout(finishSpin, duration);
}

renderGiftBoxes();
renderWheelLights();
renderSnow();
motionToggle.checked = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
soundToggle.addEventListener("change", () => {
  enableSound();
  if (soundOutput) soundOutput.gain.value = Number(soundToggle.checked);
  if (!soundToggle.checked) bearVoice.pause();
});
document.body.classList.toggle("motion-off", !motionToggle.checked);
motionToggle.addEventListener("change", () => {
  document.body.classList.toggle("motion-off", !motionToggle.checked);
});
spinButton.addEventListener("click", () => {
  if (letterStage) resultDialog.showModal();
  else spin();
});
summonCat.addEventListener("click", () => {
  catReturnStage = letterStage;
  showLetterStage("cat");
  enableSound();
  playBells([783.99, 1046.5, 1318.51], { gap: .085, length: .42 });
  scatterConfetti("gold");
});
skipMovie.addEventListener("click", () => showLetterStage("cat-rest"));
resultAction.addEventListener("click", () => {
  switch (letterStage) {
    case "sealed": openLetter(); break;
    case "rewards":
      showLetterStage("instructions");
      if (soundToggle.checked) playBearVoice();
      break;
    case "instructions":
      showLetterStage("greeting");
      scatterConfetti("snow");
      playBells([523.25, 659.25, 783.99, 1046.5]);
      break;
    case "greeting":
      resultDialog.close();
      spin();
      break;
    case "cat":
      showLetterStage("movie");
      movieStatus.textContent = "";
      catMovie.currentTime = 0;
      catMovie.play().catch(error => {
        if (letterStage === "movie" && error.name === "NotAllowedError") {
          movieStatus.textContent = "点播放器里的播放键继续。";
        }
      });
      break;
    case "movie":
      showLetterStage("cat-rest");
      break;
    case "cat-rest":
      showLetterStage(catReturnStage);
      summonCat.focus();
      break;
  }
});
resultDialog.addEventListener("cancel", event => {
  if (resultAction.disabled) event.preventDefault();
});
resultDialog.addEventListener("close", () => {
  bearVoice.pause();
  catMovie.pause();
  letterGlitter.pause();
  letterGlitter.classList.remove("is-playing");
  if (!spinning) spinButton.focus();
});
letterGlitter.addEventListener("playing", () => letterGlitter.classList.add("is-playing"));
letterGlitter.addEventListener("ended", () => letterGlitter.classList.remove("is-playing"));
bearVoice.addEventListener("playing", startBearAnimation);
bearVoice.addEventListener("pause", stopBearAnimation);
bearVoice.addEventListener("ended", stopBearAnimation);
catMovie.addEventListener("playing", () => { movieStatus.textContent = ""; });
catMovie.addEventListener("error", () => { movieStatus.textContent = "视频暂时无法播放，刷新网页后可以重试。"; });
