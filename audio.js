/**
 * RomanticAudio — Self-contained Web Audio API Instrumental Synthesizer
 * Plays a warm, reverb-drenched romantic felt-piano & strings ballad
 * with zero external audio dependencies (works offline & on Android Chrome).
 */
(function () {
  'use strict';

  const AudioCtx = window.AudioContext || window.webkitAudioContext;

  let ctx = null;
  let masterGain = null;
  let reverbBus = null;
  let isPlaying = false;
  let schedulerId = null;
  let stepIndex = 0;

  // Romantic progression in F Major (frequencies in Hz)
  // Fmaj7 -> C/E -> Dm7 -> Bbmaj7
  const PROGRESSION = [
    { bass: 174.61, pad: [261.63, 329.63, 440.0], arp: [349.23, 440.0, 523.25, 659.25, 523.25, 440.0] },
    { bass: 164.81, pad: [261.63, 329.63, 392.0], arp: [329.63, 392.0, 523.25, 659.25, 523.25, 392.0] },
    { bass: 146.83, pad: [220.0, 261.63, 349.23], arp: [293.66, 349.23, 440.0, 523.25, 440.0, 349.23] },
    { bass: 116.54, pad: [233.08, 293.66, 349.23], arp: [233.08, 349.23, 440.0, 587.33, 440.0, 349.23] }
  ];

  function ensureContext() {
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(ctx.destination);

      // Warm stereo delay-reverb bus
      reverbBus = ctx.createGain();
      reverbBus.gain.value = 0.42;

      const delayL = ctx.createDelay(1.0);
      const delayR = ctx.createDelay(1.0);
      delayL.delayTime.value = 0.31;
      delayR.delayTime.value = 0.43;

      const feedback = ctx.createGain();
      feedback.gain.value = 0.36;

      const lpFilter = ctx.createBiquadFilter();
      lpFilter.type = 'lowpass';
      lpFilter.frequency.value = 1800;

      reverbBus.connect(delayL);
      reverbBus.connect(delayR);
      delayL.connect(lpFilter);
      delayR.connect(lpFilter);
      lpFilter.connect(feedback);
      feedback.connect(delayL);
      lpFilter.connect(masterGain);
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playPianoNote(freq, duration, volume, delaySec = 0) {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime + delaySec;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(650, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);

    gain.connect(masterGain);
    gain.connect(reverbBus);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  function playWarmPad(freqs, duration) {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;

    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);

      filter.type = 'lowpass';
      filter.frequency.value = 900;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.9);
      gain.gain.linearRampToValueAtTime(0.03, now + duration - 0.8);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      gain.connect(reverbBus);

      osc.start(now);
      osc.stop(now + duration + 0.1);
    });
  }

  function scheduleBeat() {
    if (!isPlaying || !ctx) return;

    const chordIdx = Math.floor(stepIndex / 6) % PROGRESSION.length;
    const noteIdx = stepIndex % 6;
    const chord = PROGRESSION[chordIdx];

    if (noteIdx === 0) {
      // Bass + warm strings pad at start of each bar
      playPianoNote(chord.bass, 3.6, 0.14);
      playWarmPad(chord.pad, 3.8);
    }

    // Gentle arpeggio note
    const arpFreq = chord.arp[noteIdx];
    playPianoNote(arpFreq, 2.1, 0.09);

    // Occasional high bell sparkle
    if (noteIdx === 3) {
      playPianoNote(arpFreq * 2, 1.8, 0.03, 0.08);
    }

    stepIndex += 1;
  }

  function updateUI() {
    const btn = document.getElementById('music-toggle');
    if (!btn) return;
    const label = btn.querySelector('.music-label');
    btn.classList.toggle('is-playing', isPlaying);
    btn.setAttribute('aria-pressed', String(isPlaying));
    if (label) {
      label.textContent = isPlaying ? 'Music On' : 'Music Off';
    }
  }

  function start() {
    const audio = ensureContext();
    if (!audio || isPlaying) return;

    isPlaying = true;
    const now = audio.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
    masterGain.gain.linearRampToValueAtTime(0.85, now + 1.1);

    scheduleBeat();
    schedulerId = window.setInterval(scheduleBeat, 620);
    updateUI();
  }

  function stop() {
    if (!isPlaying) return;
    isPlaying = false;
    if (schedulerId) {
      clearInterval(schedulerId);
      schedulerId = null;
    }
    if (ctx && masterGain) {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    }
    updateUI();
  }

  function toggle() {
    if (isPlaying) {
      stop();
    } else {
      start();
    }
    return isPlaying;
  }

  function playChime() {
    const audio = ensureContext();
    if (!audio) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      playPianoNote(f, 1.3, 0.08, idx * 0.09);
    });
  }

  function playCandleBlow() {
    const audio = ensureContext();
    if (!audio) return;
    const bufferSize = audio.sampleRate * 0.5;
    const buffer = audio.createBuffer(1, bufferSize, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }

    const noise = audio.createBufferSource();
    noise.buffer = buffer;

    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 650;

    const gain = audio.createGain();
    gain.gain.value = 0.22;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    noise.start();
  }

  function playFireworkPop() {
    const audio = ensureContext();
    if (!audio || !isPlaying) return;
    playPianoNote(880 + Math.random() * 440, 0.55, 0.03);
  }

  window.RomanticAudio = {
    start,
    stop,
    toggle,
    isPlaying: () => isPlaying,
    playChime,
    playCandleBlow,
    playFireworkPop
  };
})();
