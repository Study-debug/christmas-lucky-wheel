"use strict";

const prizes = [
  { name: "暖冬羽绒", detail: "羽绒服一件", theme: "coat", boxName: "金铃礼盒", wrap: "gold" },
  { name: "甜蜜年票", detail: "一年奶茶，每月 2 杯", theme: "tea", boxName: "红绒礼盒", wrap: "berry" },
  { name: "红运 188", detail: "188 元红包", theme: "red", boxName: "松绿礼盒", wrap: "pine" },
];

const wheel = document.getElementById("wheel-face");
const wheelStage = document.getElementById("wheel-stage");
const spinButton = document.getElementById("spin-button");
const drawStatus = document.getElementById("draw-status");
const resultDialog = document.getElementById("result-dialog");
const giftPreview = document.getElementById("gift-preview");
const resultIcon = document.getElementById("result-icon");
const resultKicker = document.getElementById("result-kicker");
const resultTitle = document.getElementById("result-title");
const resultDetail = document.getElementById("result-detail");
const resultAction = document.getElementById("result-action");
const resultClose = document.getElementById("result-close");
const celebration = document.getElementById("celebration");
const motionToggle = document.getElementById("motion-toggle");
const sectorAngle = 360 / prizes.length;

let rotation = 0;
let spinning = false;
let wrappedPrize = null;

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

function giftBox(wrap) {
  const box = textElement("span", "gift-box", "");
  box.dataset.wrap = wrap;
  box.append(textElement("span", "gift-box__body", ""), textElement("span", "gift-box__lid", ""));
  return box;
}

function renderGiftBoxes() {
  prizes.forEach((prize, index) => {
    const angle = index * sectorAngle;
    const radians = angle * Math.PI / 180;
    const labelAngle = angle > 90 && angle < 270 ? angle - 180 : angle;
    const label = textElement("div", "wheel-gift", "");
    label.style.setProperty("--x", `${50 + 29 * Math.sin(radians)}%`);
    label.style.setProperty("--y", `${50 - 29 * Math.cos(radians)}%`);
    label.style.setProperty("--label-angle", `${labelAngle}deg`);
    label.append(giftBox(prize.wrap));
    wheel.append(label);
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
  wrappedPrize = prize;
  wheelStage.classList.remove("is-spinning");
  spinButton.disabled = false;
  motionToggle.disabled = false;
  spinButton.textContent = "拆开礼盒";
  drawStatus.textContent = `已转到${prize.boxName}`;

  celebration.replaceChildren();
  giftPreview.replaceChildren(giftBox(prize.wrap));
  giftPreview.hidden = false;
  resultIcon.replaceChildren();
  resultIcon.hidden = true;
  resultKicker.hidden = true;
  resultTitle.textContent = prize.boxName;
  resultDetail.textContent = "";
  resultDetail.hidden = true;
  resultAction.textContent = "拆开礼盒";
  resultDialog.showModal();
}

function openGift() {
  const prize = wrappedPrize;
  resultAction.disabled = true;
  resultClose.disabled = true;
  resultDialog.classList.add("is-opening");

  window.setTimeout(() => {
    wrappedPrize = null;
    giftPreview.hidden = true;
    resultIcon.replaceChildren(prizeGlyph(prize.theme));
    resultIcon.hidden = false;
    resultKicker.hidden = false;
    resultTitle.textContent = prize.name;
    resultDetail.textContent = prize.detail;
    resultDetail.hidden = false;
    resultAction.textContent = "再转一次";
    resultAction.disabled = false;
    resultClose.disabled = false;
    resultDialog.classList.remove("is-opening");
    spinButton.textContent = "再转一次";
    drawStatus.textContent = "每项中奖概率 1/3";
    scatterConfetti();
    resultAction.focus();
  }, motionToggle.checked ? 310 : 0);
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

renderGiftBoxes();
motionToggle.checked = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
document.body.classList.toggle("motion-off", !motionToggle.checked);
motionToggle.addEventListener("change", () => {
  document.body.classList.toggle("motion-off", !motionToggle.checked);
});
spinButton.addEventListener("click", () => {
  if (wrappedPrize) resultDialog.showModal();
  else spin();
});
resultAction.addEventListener("click", () => {
  if (wrappedPrize) {
    openGift();
    return;
  }
  resultDialog.close();
  spin();
});
resultDialog.addEventListener("cancel", event => {
  if (resultAction.disabled) event.preventDefault();
});
resultDialog.addEventListener("close", () => {
  if (!spinning) spinButton.focus();
});
