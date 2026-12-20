"use strict";

// Original music-box loop. Create the audio context only after a user gesture.
const music = (() => {
  const button = document.getElementById("audio");
  const sounds = {
    start: [0, 4, 7, 12], flip: [9], miss: [4, 2], pair: [7, 12, 16],
    win: [0, 4, 7, 12, 14, 19], letter: [12, 16, 19, 24]
  };
  const tune = [
    12, null, 16, 19, 14, null, 7, null, 9, 12, 16, null, 14, null, null, null,
    9, null, 12, 16, 19, null, 21, null, 19, 16, 14, null, 12, null, null, null,
    17, null, 16, 12, 9, null, 5, null, 7, 11, 14, null, 19, null, null, null,
    16, null, 19, 24, 21, null, 19, 16, 14, null, 11, null, 12, null, null, null
  ];
  let audio, timer, step = 0, enabled = false;
  function bell(note, when, gain, duration) {
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.frequency.value = 261.626 * 2 ** (note / 12);
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(gain, when + .016);
    envelope.gain.exponentialRampToValueAtTime(.0001, when + duration);
    oscillator.connect(envelope).connect(audio.destination);
    oscillator.start(when);
    oscillator.stop(when + duration);
  }
  function tick() {
    if (tune[step] !== null) bell(tune[step], audio.currentTime, .042, 1.7);
    if (step % 4 === 0) bell([-12,-5,-3,-5,-7,-12,-5,-12][step >> 3], audio.currentTime, .041, 2);
    step = (step + 1) % tune.length;
  }
  function sync() {
    clearInterval(timer);
    if (enabled && !document.hidden) {
      audio.resume();
      tick();
      timer = setInterval(tick, 345);
    } else audio?.suspend();
  }
  button.addEventListener("click", () => {
    if (!window.AudioContext) {
      button.title = "이 브라우저에서는 소리를 지원하지 않아요";
      return;
    }
    audio ??= new AudioContext();
    enabled = !enabled;
    button.setAttribute("aria-pressed", String(enabled));
    button.title = enabled ? "소리 끄기" : "소리 켜기";
    button.querySelector("img").src = enabled ? "img/sound.svg" : "img/mute.svg";
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  return {
    play(name) {
      if (enabled) sounds[name].forEach((n, i) => bell(n, audio.currentTime + i * .1, .082, .55));
    }
  };
})();
