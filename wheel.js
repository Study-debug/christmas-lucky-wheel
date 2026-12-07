"use strict";

const prizes = [
  { name: "暖冬羽绒", detail: "羽绒服一件", theme: "coat" },
  { name: "甜蜜年票", detail: "一年奶茶，每月 2 杯", theme: "tea" },
  { name: "红运 188", detail: "188 元红包", theme: "red" },
];

const wheel = document.getElementById("wheel-face");
const wheelStage = document.getElementById("wheel-stage");
const prizeList = document.getElementById("prize-list");
const spinButton = document.getElementById("spin-button");
const drawStatus = document.getElementById("draw-status");
const resultDialog = document.getElementById("result-dialog");
const spinAgain = document.getElementById("spin-again");
const celebration = document.getElementById("celebration");
const motionToggle = document.getElementById("motion-toggle");
const sectorAngle = 360 / prizes.length;

let rotation = 0;
let spinning = false;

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

function prizeGlyph(theme) {
  const glyph = textElement("span", "prize-glyph", "");
  glyph.dataset.theme = theme;
  glyph.setAttribute("aria-hidden", "true");
  return glyph;
}

function renderPrizes() {
  prizes.forEach((prize, index) => {
    const angle = index * sectorAngle;
    const radians = angle * Math.PI / 180;
    const labelAngle = angle > 90 && angle < 270 ? angle - 180 : angle;
    const label = textElement("div", "wheel-label", "");
    label.dataset.theme = prize.theme;
    label.style.setProperty("--x", `${50 + 29 * Math.sin(radians)}%`);
    label.style.setProperty("--y", `${50 - 29 * Math.cos(radians)}%`);
    label.style.setProperty("--label-angle", `${labelAngle}deg`);
    const wheelIcon = textElement("span", "wheel-label__icon", "");
    wheelIcon.append(prizeGlyph(prize.theme));
    label.append(wheelIcon, textElement("span", "wheel-label__name", prize.name));
    wheel.append(label);

    const card = textElement("li", "prize-card", "");
    card.dataset.theme = prize.theme;
    const icon = textElement("span", "prize-icon", "");
    icon.append(prizeGlyph(prize.theme));
    const copy = textElement("div", "prize-copy", "");
    copy.append(textElement("h3", "prize-name", prize.name), textElement("p", "prize-detail", prize.detail));
    card.append(icon, copy);
    prizeList.append(card);
  });
}

function normalizeAngle(angle) {
  return ((angle % 360) + 360) % 360;
}

function scatterConfetti() {
  const particles = document.createDocumentFragment();

  for (let index = 0; index < 18; index++) {
    const particle = textElement("span", "confetti", "");
    const angle = index * (2 * Math.PI / 18);
    const distance = 65 + (index % 4) * 29;
    particle.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    particle.style.setProperty("--dy", `${Math.sin(angle) * distance - 22}px`);
    particle.style.setProperty("--turn", `${90 + index * 31}deg`);
    particle.style.setProperty("--delay", `${(index % 3) * 28}ms`);
    particles.append(particle);
  }

  celebration.replaceChildren(particles);
}

function finishSpin(prize) {
  spinning = false;
  wheelStage.classList.remove("is-spinning");
  spinButton.disabled = false;
  motionToggle.disabled = false;
  spinButton.textContent = "再转一次";
  drawStatus.textContent = `本次抽中 ${prize.name} · ${prize.detail}`;

  document.getElementById("result-icon").replaceChildren(prizeGlyph(prize.theme));
  document.getElementById("result-title").textContent = prize.name;
  document.getElementById("result-detail").textContent = prize.detail;
  scatterConfetti();
  resultDialog.showModal();
}

function spin() {
  if (spinning) return;

  const winner = randomIndex(prizes.length);
  const offsetWithinSector = randomIndex(55) - 27;
  const destination = normalizeAngle(-winner * sectorAngle + offsetWithinSector);
  rotation += 360 * 5 + normalizeAngle(destination - normalizeAngle(rotation));

  spinning = true;
  wheelStage.classList.add("is-spinning");
  spinButton.disabled = true;
  motionToggle.disabled = true;
  spinButton.textContent = "转盘转动中…";
  drawStatus.textContent = "正在抽奖";
  wheel.style.transform = `rotate(${rotation}deg)`;

  const duration = motionToggle.checked ? 3650 : 0;
  window.setTimeout(() => finishSpin(prizes[winner]), duration);
}

renderPrizes();
motionToggle.checked = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
document.body.classList.toggle("motion-off", !motionToggle.checked);
motionToggle.addEventListener("change", () => {
  document.body.classList.toggle("motion-off", !motionToggle.checked);
});
spinButton.addEventListener("click", spin);
spinAgain.addEventListener("click", () => {
  resultDialog.close();
  spin();
});
resultDialog.addEventListener("close", () => {
  if (!spinning) spinButton.focus();
});
