// A simple utility to play synthesized sounds using the Web Audio API without needing mp3 files.
// This prevents missing asset issues and ensures immediate playback.

let audioCtx = null;

const initAudio = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
};

const playTone = (freq, type, duration, vol = 0.1) => {
  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  
  gain.gain.setValueAtTime(vol, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
};

export const playPop = () => {
  playTone(600, 'sine', 0.1, 0.1);
  setTimeout(() => playTone(800, 'sine', 0.15, 0.1), 50);
};

export const playCoin = () => {
  playTone(987.77, 'sine', 0.1, 0.1); // B5
  setTimeout(() => playTone(1318.51, 'sine', 0.4, 0.1), 100); // E6
};

export const playFanfare = () => {
  // A joyful C major arpeggio
  const notes = [
    { freq: 261.63, delay: 0 },   // C4
    { freq: 329.63, delay: 150 }, // E4
    { freq: 392.00, delay: 300 }, // G4
    { freq: 523.25, delay: 450 }, // C5
  ];
  
  notes.forEach(note => {
    setTimeout(() => {
      playTone(note.freq, 'triangle', 0.4, 0.15);
      // Harmonize
      playTone(note.freq * 1.5, 'sine', 0.4, 0.05); 
    }, note.delay);
  });
};

const meowAudio = new Audio('/meow.mp3');
meowAudio.volume = 0.5;

export const playMeow = () => {
  meowAudio.currentTime = 0;
  meowAudio.play().catch(e => console.log('Meow playback blocked safely:', e));
};
