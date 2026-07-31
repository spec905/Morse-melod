// MORSE CODE 
const MORSE_MAP = {
  'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.',
  'F': '..-.', 'G': '--.', 'H': '....', 'I': '..', 'J': '.---',
  'K': '-.-', 'L': '.-..', 'M': '--', 'N': '-.', 'O': '---',
  'P': '.--.', 'Q': '--.-', 'R': '.-.', 'S': '...', 'T': '-',
  'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-', 'Y': '-.--',
  'Z': '--..', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '0': '-----', ' ': '/'
};

// Piano frequencies (Hz)
const NOTE_MAP = {
  'A': 261.63, 'B': 293.66, 'C': 329.63, 'D': 349.23, 'E': 392.00,
  'F': 440.00, 'G': 493.88, 'H': 523.25, 'I': 587.33, 'J': 659.25,
  'K': 698.46, 'L': 783.99, 'M': 880.00, 'N': 987.77, 'O': 1046.50,
  'P': 277.18, 'Q': 311.13, 'R': 369.99, 'S': 415.30, 'T': 466.16,
  'U': 554.37, 'V': 622.25, 'W': 739.99, 'X': 830.61, 'Y': 932.33,
  'Z': 1108.73,
  '1': 261.63, '2': 293.66, '3': 329.63, '4': 349.23, '5': 392.00,
  '6': 440.00, '7': 493.88, '8': 523.25, '9': 587.33, '0': 659.25
};

// DOM 
const beatSpeed      = document.getElementById('beatSpeed');
const beatSpeedVal   = document.getElementById('beatSpeedVal');
const beatVolume     = document.getElementById('beatVolume');
const beatVolumeVal  = document.getElementById('beatVolumeVal');
const pianoPitch     = document.getElementById('pianoPitch');
const pianoPitchVal  = document.getElementById('pianoPitchVal');
const pianoVolume    = document.getElementById('pianoVolume');
const pianoVolumeVal = document.getElementById('pianoVolumeVal');
const harmonyToggle  = document.getElementById('harmonyToggle');
const echoToggle     = document.getElementById('echoToggle');

beatSpeed.addEventListener('input',   () => beatSpeedVal.textContent  = beatSpeed.value);
beatVolume.addEventListener('input',  () => beatVolumeVal.textContent = beatVolume.value);
pianoPitch.addEventListener('input',  () => pianoPitchVal.textContent = pianoPitch.value);
pianoVolume.addEventListener('input', () => pianoVolumeVal.textContent= pianoVolume.value);

function textToMorse(text) {
  return text.toUpperCase().split('').map(c => MORSE_MAP[c] || '').join(' ');
}

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// Echo 
const delayNode = audioCtx.createDelay(1.0);
delayNode.delayTime.value = 0.22;
const feedbackGain = audioCtx.createGain();
feedbackGain.gain.value = 0.12;
const wetGain = audioCtx.createGain();
wetGain.gain.value = 0;

delayNode.connect(feedbackGain);
feedbackGain.connect(delayNode);
delayNode.connect(wetGain);
wetGain.connect(audioCtx.destination);

echoToggle.addEventListener('change', () => {
  wetGain.gain.value = echoToggle.checked ? 0.18 : 0;
});


const noiseBuffer = (() => {
  const len = Math.floor(audioCtx.sampleRate * 0.4);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
})();

// --- Sound generators ---
function schedulePiano(freq, startTime, duration, vol, pitch) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  osc.type = 'triangle';
  osc.frequency.value = freq * pitch;

  filter.type = 'lowpass';
  filter.frequency.value = 2200;
  filter.Q.value = 0.7;

  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(0.22 * vol, startTime + 0.035);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration + 0.05);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  gain.connect(delayNode);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.15);
}

function scheduleKick(startTime, duration, vol) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, startTime);
  osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.14);

  filter.type = 'lowpass';
  filter.frequency.value = 900;

  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(0.75 * vol, startTime + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.08);
}

function scheduleSnare(startTime, duration, vol) {
  const noise = audioCtx.createBufferSource();
  noise.buffer = noiseBuffer;

  const bp = audioCtx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1800;
  bp.Q.value = 0.8;

  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 4500;

  const noiseGain = audioCtx.createGain();
  noiseGain.gain.setValueAtTime(0, startTime);
  noiseGain.gain.linearRampToValueAtTime(0.42 * vol, startTime + 0.004);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  noise.connect(bp);
  bp.connect(lp);
  lp.connect(noiseGain);
  noiseGain.connect(audioCtx.destination);
  noiseGain.connect(delayNode);

  noise.start(startTime);
  noise.stop(startTime + duration + 0.06);

  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(190, startTime);
  osc.frequency.exponentialRampToValueAtTime(95, startTime + duration);

  g.gain.setValueAtTime(0, startTime);
  g.gain.linearRampToValueAtTime(0.22 * vol, startTime + 0.005);
  g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(g);
  g.connect(audioCtx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.06);
}

// Timing 
function buildSchedule(text, unit) {
  let t = 0;
  const events = [];

  for (const char of text.toUpperCase()) {
    if (char === ' ') {
      t += unit * 7; 
      continue;
    }

    const morse = MORSE_MAP[char];
    if (!morse) continue;

    const letterStart = t;

    for (const symbol of morse) {
      if (symbol === '.') {
        events.push({ type: 'snare', time: t, duration: unit * 1.15 });
        t += unit * 2;
      } else if (symbol === '-') {
        events.push({ type: 'kick', time: t, duration: unit * 2.9 });
        t += unit * 4;
      }
    }

    t += unit * 2; 

    if (NOTE_MAP[char]) {
      const letterDur = t - letterStart - unit * 2;
      events.push({
        type: 'piano',
        time: letterStart,
        duration: Math.max(letterDur, unit * 1.5),
        freq: NOTE_MAP[char]
      });
    }
  }

  return { events, total: t };
}

// Play 
function playMorse(text) {
  const min = Number(beatSpeed.min) || 40;
  const max = Number(beatSpeed.max) || 250;
  const raw = Number(beatSpeed.value);

  const unitMs = Math.max(35, Math.min(280, max + min - raw));
  const unit = unitMs / 1000;

  const beatVol  = Number(beatVolume.value) / 100;
  const pianoVol = Number(pianoVolume.value) / 100;
  const pitch    = Math.max(0.4, Math.min(2.5, Number(pianoPitch.value) / 100)); 

  const { events, total } = buildSchedule(text, unit);
  const startTime = audioCtx.currentTime + 0.08;

  for (const ev of events) {
    const abs = startTime + ev.time;

    if (ev.type === 'snare') {
      scheduleSnare(abs, ev.duration, beatVol);
    } else if (ev.type === 'kick') {
      scheduleKick(abs, ev.duration, beatVol);
    } else if (ev.type === 'piano') {
      schedulePiano(ev.freq, abs, ev.duration, pianoVol, pitch);
      if (harmonyToggle.checked) {
        schedulePiano(ev.freq * 1.5, abs, ev.duration, pianoVol * 0.38, pitch);
      }
    }
  }

  return total * 1000 + 400;
}

// controls 
const msjInput     = document.getElementById('msj');
const playBtn      = document.getElementById('playbtn');
const revealBtn    = document.getElementById('revealbtn');
const morseDisplay = document.getElementById('morse');

revealBtn.addEventListener('click', () => {
  morseDisplay.innerText = textToMorse(msjInput.value);
});

playBtn.addEventListener('click', async () => {
  if (audioCtx.state === 'suspended') await audioCtx.resume();

  const text = msjInput.value.trim();
  if (!text) return;

  morseDisplay.innerText = textToMorse(text);

  playBtn.disabled = true;
  const totalMs = playMorse(text);
  setTimeout(() => { playBtn.disabled = false; }, totalMs);
});