"use strict";

(() => {
  const canvas = document.getElementById("stardust");
  const context = canvas.getContext("2d");
  if (!context) return;

  const wheel = document.getElementById("wheel-stage");
  const opening = document.getElementById("opening-screen");
  const motion = document.getElementById("motion-toggle");
  const circle = 2 * Math.PI;

  function glowSprite(color) {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    const brush = sprite.getContext("2d");
    const gradient = brush.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, "#fff5ff");
    gradient.addColorStop(.19, color + "dd");
    gradient.addColorStop(.46, color + "52");
    gradient.addColorStop(1, color + "00");
    brush.fillStyle = gradient;
    brush.fillRect(0, 0, 32, 32);
    return sprite;
  }

  const sprites = ["#ffc3e6", "#df8acc", "#ba9beb"].map(glowSprite);
  const stars = Array.from({ length: 165 }, (_, index) => ({
    x: Math.random(),
    y: Math.random(),
    size: 1.7 + Math.random() ** 2 * 5.5,
    alpha: .24 + Math.random() * .45,
    speed: .65 + Math.random() * 1.9,
    phase: Math.random() * circle,
    color: index % sprites.length,
  }));
  const ribbon = Array.from({ length: 300 }, (_, index) => ({
    distance: Math.floor(index / 2) / 150,
    lower: index % 2 === 0,
    spread: Math.random() + Math.random() - 1,
    size: 2.4 + Math.random() ** 2 * 6.2,
    alpha: .26 + Math.random() * .58,
    speed: .019 + Math.random() * .012,
    phase: Math.random() * circle,
    color: index % 6 === 0 ? 2 : index % 2,
  }));
  let width = 0;
  let height = 0;
  let centerX = 0;
  let centerY = 0;
  let radius = 0;
  let time = 0;
  let lastDraw = 0;
  let frame = 0;

  function followWheel() {
    const box = wheel.getBoundingClientRect();
    centerX = box.left + box.width / 2;
    centerY = box.top + box.height / 2;
    radius = box.width / 2;
  }

  function glow(x, y, size, alpha, color) {
    context.globalAlpha = alpha;
    context.drawImage(sprites[color], x - size / 2, y - size / 2, size, size);
  }

  function paint() {
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = "lighter";

    for (const star of stars) {
      const x = (star.x * width + Math.sin(time * .13 + star.phase) * 16 + width) % width;
      const y = (star.y * height - time * star.speed % height + height) % height;
      const twinkle = .62 + .38 * Math.sin(time * .7 + star.phase);
      glow(x, y, star.size, star.alpha * twinkle, star.color);
    }

    for (const dust of ribbon) {
      const progress = (dust.distance + time * dust.speed) % 1;
      const tips = Math.sin(progress * Math.PI) ** .7;
      const shimmer = .73 + .27 * Math.sin(time * 1.33 + dust.phase);

      if (dust.lower) {
        const x = width * (progress * 1.12 - .06);
        const baseline = Math.max(height * .79, centerY + radius * 1.25);
        const curve = Math.sin(progress * Math.PI * 1.7 + .45) * height * .09;
        const y = baseline + curve + dust.spread * Math.min(37, height * .052);
        glow(x, y, dust.size, dust.alpha * tips * shimmer, dust.color);
        continue;
      }

      const angle = progress * circle * 1.35 - 1.7;
      const spread = dust.spread * radius * (.13 + .15 * progress);
      const orbit = radius * (1.06 + .53 * progress) + spread;
      const arcX = orbit * Math.cos(angle);
      const arcY = orbit * Math.sin(angle);
      const x = centerX + arcX;
      const y = centerY + arcY * .69 + arcX * -.32 + spread * .44;
      glow(x, y, dust.size, dust.alpha * tips * shimmer, dust.color);
    }

    context.globalAlpha = 1;
  }

  function animate(now) {
    if (!lastDraw) lastDraw = now;
    const elapsed = now - lastDraw;
    if (elapsed >= 31) {
      time += Math.min(.075, elapsed / 1000);
      lastDraw = now;
      paint();
    }
    frame = requestAnimationFrame(animate);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    lastDraw = 0;
    if (motion.checked && !document.hidden && !opening.open) {
      frame = requestAnimationFrame(animate);
    }
  }

  function fitCanvas() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    followWheel();
    paint();
  }

  window.addEventListener("resize", fitCanvas);
  window.addEventListener("scroll", () => {
    followWheel();
    if (!motion.checked) paint();
  }, { passive: true });
  document.addEventListener("visibilitychange", updateMotion);
  opening.addEventListener("close", updateMotion);
  motion.addEventListener("change", updateMotion);
  fitCanvas();
  updateMotion();
})();
