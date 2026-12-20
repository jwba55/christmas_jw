"use strict";

(() => {
  const canvas = document.getElementById("snow");
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let flakes = [], frame, previous = 0;

  function resize() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    flakes = Array.from({length: Math.min(150, Math.ceil(innerWidth / 10))}, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      size: 1 + Math.floor(Math.random() * 3), phase: Math.random() * 6
    }));
    if (still.matches) draw(0);
  }
  function draw(time) {
    const dt = Math.min(80, time - previous) / 1000;
    previous = time;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    for (const f of flakes) {
      f.y = (f.y + dt * (9 + 7 * f.size)) % canvas.height;
      f.x = (f.x + dt * 5) % canvas.width;
      const drift = 15 * Math.sin(f.phase + time / 1800);
      ctx.globalAlpha = .56 + Math.sin(time / 820 + f.phase) * .29;
      ctx.fillRect(Math.round(f.x + drift), Math.round(f.y), f.size, f.size);
    }
    if (!still.matches && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    draw(performance.now());
  }
  resize();
  sync();
  window.addEventListener("resize", resize);
  still.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
})();
