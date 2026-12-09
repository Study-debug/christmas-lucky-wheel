"use strict";

const dajuSound = (() => {
  let context;
  let stepNoise;

  function unlock() {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) return;

    context ??= new AudioEngine();
    if (context.state === "suspended") context.resume().catch(() => {});
  }

  function play() {
    if (!context || context.state !== "running") return () => {};

    const base = context.currentTime + .025;
    const output = context.createGain();
    output.gain.value = 1.8;
    output.connect(context.destination);
    const voices = [];

    function tone(offset, seconds, from, to, level) {
      const start = base + offset;
      const voice = context.createOscillator();
      const envelope = context.createGain();
      voice.frequency.setValueAtTime(from, start);
      voice.frequency.exponentialRampToValueAtTime(to, start + seconds);
      envelope.gain.setValueAtTime(.001, start);
      envelope.gain.exponentialRampToValueAtTime(level, start + .008);
      envelope.gain.exponentialRampToValueAtTime(.001, start + seconds);
      voice.connect(envelope).connect(output);
      voice.start(start);
      voice.stop(start + seconds);
      voices.push(voice);
    }

    if (!stepNoise) {
      const samples = Math.ceil(context.sampleRate * .075);
      stepNoise = context.createBuffer(1, samples, context.sampleRate);
      const noise = stepNoise.getChannelData(0);
      for (let i = 0; i < samples; i++) {
        noise[i] = (Math.random() * 2 - 1) * (1 - i / samples) ** 3;
      }
    }

    tone(.02, .22, 530, 280, .075);
    tone(.12, .36, 988, 982, .06);
    tone(.25, .42, 1319, 1308, .043);

    for (let step = 0; step < 10; step++) {
      const offset = .8 + step * .194;
      const start = base + offset;
      const paw = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const level = context.createGain();
      paw.buffer = stepNoise;
      filter.type = "lowpass";
      filter.frequency.value = step % 2 ? 670 : 890;
      level.gain.value = step % 2 ? .18 : .24;
      paw.connect(filter).connect(level).connect(output);
      paw.start(start);
      voices.push(paw);
      tone(offset, .092, step % 2 ? 112 : 142, 63, .085);
    }

    tone(2.77, .23, 660, 650, .055);
    tone(2.88, .44, 1047, 1038, .048);

    const cleanup = window.setTimeout(() => output.disconnect(), 3500);
    return () => {
      window.clearTimeout(cleanup);
      output.disconnect();
      for (const voice of voices) voice.stop();
    };
  }

  return { unlock, play };
})();
