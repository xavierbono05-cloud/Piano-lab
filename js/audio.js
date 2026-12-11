// Moteur audio : piano (échantillons d'un vrai piano), piano électrique, orgue, synthé, basse, batterie, métronome.
// Les échantillons de piano sont chargés une fois (≈ 1 Mo) puis gardés en cache hors connexion.
import { midiFreq, mod12, CHORDS } from './theory.js';

let ctx = null, master, comp, reverb, revSend, buses = {}, lfo = null;
let currentVol = { piano: 0.85, bass: 0.7, drums: 0.6, click: 0.5 };

export function ensureCtx() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.ratio.value = 3; comp.attack.value = 0.008; comp.release.value = 0.25;
  master = ctx.createGain(); master.gain.value = 0.9;
  master.connect(comp); comp.connect(ctx.destination);
  // réverbe de salle (réponse impulsionnelle générée)
  reverb = ctx.createConvolver();
  const len = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.5); }
  reverb.buffer = ir;
  revSend = ctx.createGain(); revSend.gain.value = 0.2;
  revSend.connect(reverb); reverb.connect(master);
  // oscillateur lent partagé : effet « Leslie » de l'orgue et trémolo du piano électrique
  lfo = ctx.createOscillator(); lfo.frequency.value = 5.6; lfo.start();
  newBuses();
  loadSamples();
  return ctx;
}

// Les « bus » sont recréés à chaque arrêt : tout ce qui était programmé se tait immédiatement.
function newBuses() {
  const old = buses;
  buses = {};
  for (const b of ['piano', 'bass', 'drums', 'click']) {
    buses[b] = ctx.createGain();
    buses[b].gain.value = currentVol[b] ?? 0.7;
    buses[b].connect(master);
    if (b !== 'click') buses[b].connect(revSend);
  }
  // modulation d'amplitude pour orgue / piano électrique
  buses.trem = ctx.createGain(); buses.trem.gain.value = 1;
  const depth = ctx.createGain(); depth.gain.value = 0.12; lfo.connect(depth); depth.connect(buses.trem.gain);
  buses.trem.connect(buses.piano);
  buses.depth = depth;
  for (const k in old) {
    const node = old[k];
    try { node.gain.setTargetAtTime(0, ctx.currentTime, 0.02); } catch {}
    setTimeout(() => { try { node.disconnect(); } catch {} }, 400);
  }
}
export function setVolumes(v) {
  currentVol = Object.assign(currentVol, v);
  if (!ctx) return;
  for (const k of ['piano', 'bass', 'drums', 'click']) buses[k].gain.value = currentVol[k] ?? 0.7;
}

// ---------------- Piano acoustique : échantillons (une note toutes les tierces mineures, transposées)
const SAMPLE_NOTES = [];
for (let o = 1; o <= 7; o++) for (const [n, pc] of [['C', 0], ['Ds', 3], ['Fs', 6], ['A', 9]]) SAMPLE_NOTES.push({ name: n + o, midi: 12 * (o + 1) + pc });
SAMPLE_NOTES.push({ name: 'C8', midi: 108 });
const samples = new Map();
let loading = null;
export let samplesReady = false;
export function loadSamples() {
  if (loading) return loading;
  loading = Promise.all(SAMPLE_NOTES.map(s => fetch('samples/' + s.name + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
    .then(b => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej))).then(buf => samples.set(s.midi, buf)).catch(() => {})))
    .then(() => { samplesReady = samples.size > 20; });
  return loading;
}
function nearestSample(midi) {
  let best = null;
  for (const m of samples.keys()) if (best === null || Math.abs(m - midi) < Math.abs(best - midi)) best = m;
  return best;
}
function pianoNote(t, midi, vel, dur, out) {
  const s = nearestSample(midi);
  if (s === null) return synthPiano(t, midi, vel, dur, out);
  const src = ctx.createBufferSource();
  src.buffer = samples.get(s);
  src.playbackRate.value = Math.pow(2, (midi - s) / 12);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.value = 1800 + vel * vel * 9000; // jouer doucement = son plus feutré, comme un vrai piano
  const g = ctx.createGain();
  const peak = 0.5 * Math.pow(vel, 1.4);
  const end = t + dur;
  g.gain.setValueAtTime(peak, t);
  g.gain.setValueAtTime(peak, end);
  g.gain.setTargetAtTime(0, end, 0.09); // étouffoir : la note s'arrête quand on relâche la touche
  src.connect(lp); lp.connect(g); g.connect(out);
  src.start(t, 0.025); src.stop(end + 0.6);
}
// Piano de secours (si les échantillons ne sont pas encore chargés) : synthèse additive avec légère inharmonicité
function synthPiano(t, midi, vel, dur, out) {
  const f = midiFreq(midi), g = ctx.createGain();
  const decay = 2.6 * Math.pow(220 / f, 0.5);
  [1, 2, 3, 4, 5].forEach((h, i) => {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.value = f * h * (1 + 0.0004 * h * h);
    const og = ctx.createGain(); const a = 0.3 * vel / (1 + i * 1.3);
    og.gain.setValueAtTime(a, t); og.gain.exponentialRampToValueAtTime(a * 0.001 + 1e-5, t + decay / (1 + i * 0.6));
    o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.5);
  });
  g.gain.setValueAtTime(1, t); g.gain.setValueAtTime(1, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.08);
  g.connect(out);
}

// ---------------- Piano électrique (synthèse FM type « Rhodes »)
function rhodesNote(t, midi, vel, dur, out) {
  const f = midiFreq(midi);
  const car = ctx.createOscillator(); car.frequency.value = f;
  const mod = ctx.createOscillator(); mod.frequency.value = f;
  const mg = ctx.createGain();
  const idx = f * (0.6 + vel * 1.6);
  mg.gain.setValueAtTime(idx, t); mg.gain.exponentialRampToValueAtTime(idx * 0.08, t + 0.9);
  mod.connect(mg); mg.connect(car.frequency);
  // « tine » : petit tintement métallique à l'attaque
  const tine = ctx.createOscillator(); tine.frequency.value = f * 7.02;
  const tg = ctx.createGain(); tg.gain.setValueAtTime(0.06 * vel, t); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  tine.connect(tg);
  const g = ctx.createGain();
  const peak = 0.32 * vel, decay = 3.2 * Math.pow(220 / f, 0.35);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004);
  g.gain.setTargetAtTime(peak * 0.15, t + 0.005, decay / 2.5);
  g.gain.setTargetAtTime(0, t + Math.max(dur, 0.01), 0.07);
  car.connect(g); tg.connect(g); g.connect(out);
  [car, mod, tine].forEach(o => { o.start(t); o.stop(t + dur + 0.6); });
}
// ---------------- Orgue (tirettes 16' 8' 5 1/3' 4' 2 2/3' 2')
const DRAW = [[0.5, 0.7], [1, 0.8], [1.5, 0.55], [2, 0.4], [3, 0.22], [4, 0.18]];
function organNote(t, midi, vel, dur, out) {
  const f = midiFreq(midi), g = ctx.createGain();
  DRAW.forEach(([h, a]) => { const o = ctx.createOscillator(); o.frequency.value = f * h; const og = ctx.createGain(); og.gain.value = a * 0.09; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.2); });
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9 + vel * 0.2, t + 0.008);
  g.gain.setValueAtTime(0.9 + vel * 0.2, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.06);
  g.connect(out);
  // clic de touche
  const n = noiseSrc(0.012), hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
  const ng = ctx.createGain(); ng.gain.value = 0.04; n.connect(hp); hp.connect(ng); ng.connect(out); n.start(t); n.stop(t + 0.012);
}
// ---------------- Synthé (nappe)
function synthNote(t, midi, vel, dur, out) {
  const f = midiFreq(midi), g = ctx.createGain();
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
  lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(1400 + vel * 1500, t + 0.4);
  [-7, 7].forEach(cents => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = cents; o.connect(lp); o.start(t); o.stop(t + dur + 0.8); });
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09 * (0.6 + vel), t + 0.12);
  g.gain.setValueAtTime(0.09 * (0.6 + vel), t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
  lp.connect(g); g.connect(out);
}

export function playNote(t, midi, { inst = 'grand', vel = 0.7, dur = 1.5 } = {}) {
  ensureCtx();
  if (inst === 'rhodes') return rhodesNote(t, midi, vel, dur, buses.trem);
  if (inst === 'organ') return organNote(t, midi, vel, dur, buses.trem);
  if (inst === 'synth') return synthNote(t, midi, vel, dur, buses.piano);
  return pianoNote(t, midi, vel, dur, buses.piano);
}
export function setInstrument(inst) {
  if (!ctx) return;
  buses.depth.gain.value = inst === 'organ' ? 0.22 : inst === 'rhodes' ? 0.1 : 0;
}
// Accord plaqué (légèrement arpégé par le bas pour un rendu naturel)
export function playChord(midis, inst = 'grand', { t = null, dur = 1.8, vel = 0.68, roll = 0.012 } = {}) {
  ensureCtx(); setInstrument(inst);
  t = t ?? ctx.currentTime + 0.03;
  midis.slice().sort((a, b) => a - b).forEach((m, i) => playNote(t + i * roll, m, { inst, vel, dur }));
}
export function playMidiSeq(midis, inst = 'grand', gap = 0.32) {
  ensureCtx(); setInstrument(inst);
  const t0 = ctx.currentTime + 0.05;
  midis.forEach((m, i) => (Array.isArray(m) ? m : [m]).forEach(x => playNote(t0 + i * gap, x, { inst, vel: 0.7, dur: gap * 0.95 })));
}
// Note jouée au clavier (écran ou MIDI) : maintenue jusqu'au relâchement (ou pédale)
const held = new Map();
let sustain = false;
const sustained = new Set();
const FN_INST = { grand: pianoNote, rhodes: rhodesNote, organ: organNote, synth: synthNote };
export function noteOn(midi, vel = 0.7, inst = 'grand') {
  ensureCtx(); setInstrument(inst);
  release(midi, 0.03);
  const out = ctx.createGain();
  out.connect(inst === 'rhodes' || inst === 'organ' ? buses.trem : buses.piano);
  FN_INST[inst](ctx.currentTime + 0.005, midi, vel, 30, out);
  held.set(midi, out);
  sustained.delete(midi);
}
export function noteOff(midi) {
  if (sustain) { sustained.add(midi); return; }
  release(midi, 0.1);
}
function release(midi, tc) {
  const out = held.get(midi); if (!out) return;
  held.delete(midi);
  out.gain.setTargetAtTime(0, ctx.currentTime, tc);
  setTimeout(() => { try { out.disconnect(); } catch {} }, 1500);
}
export function setSustain(on) {
  sustain = on;
  if (!on) { for (const m of sustained) release(m, 0.12); sustained.clear(); }
}

// ---------------- Basse
function bassNote(t, midi, dur, vel = 0.8) {
  const f = midiFreq(midi);
  const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = f;
  const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2;
  const g2 = ctx.createGain(); g2.gain.value = 0.18;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.5;
  lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(380, t + 0.18);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.55 * vel, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.32 * vel, t + 0.2);
  g.gain.setValueAtTime(0.32 * vel, t + Math.max(0.05, dur - 0.05));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(buses.bass);
  o1.start(t); o2.start(t); o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
}
// Lignes de basse par style, sur une grille de 16 doubles croches : [pas, intervalle, durée en pas]
// Intervalles : 0 = fondamentale, 7 = quinte, 12 = octave, 'A' = note d'approche vers l'accord suivant, 'W' = walking
const BASS = {
  pop:        [[0,0,6],[6,0,2],[8,0,4],[12,7,4]],
  rock:       [[0,0,2],[2,0,2],[4,0,2],[6,0,2],[8,0,2],[10,0,2],[12,0,2],[14,0,2]],
  blues:      [[0,0,3],[4,4,3],[8,7,3],[12,9,3]],
  funk:       [[0,0,1],[3,12,1],[6,0,1],[7,10,1],[10,0,2],[14,'A',2]],
  jazz:       'W',
  bossa:      [[0,0,6],[6,7,2],[8,7,6],[14,0,2]],
  neosoul:    [[0,0,5],[6,0,2],[10,7,3],[14,'A',2]],
  reggae:     [[2,0,3],[6,7,2],[8,0,4],[12,12,2],[14,7,2]],
  flamenco:   [[0,0,4],[6,7,2],[8,0,4],[12,7,4]],
  ballade:    [[0,0,8],[8,7,6],[14,'A',2]],
  classique:  [[0,0,8],[8,7,8]],
  country:    [[0,0,4],[8,7,4]],
  gospel:     [[0,0,6],[6,0,2],[8,7,4],[12,12,2],[14,'A',2]],
  metal:      [[0,0,2],[2,0,2],[4,0,2],[6,0,2],[8,0,2],[10,0,2],[12,0,2],[14,0,2]],
  punk:       [[0,0,2],[2,0,2],[4,0,2],[6,0,2],[8,0,2],[10,0,2],[12,0,2],[14,0,2]],
  swing:        'W',
  celtic:     [[0,0,6],[6,7,2],[8,0,6],[14,7,2]],
  latin:      [[3,0,3],[6,7,2],[11,0,3],[14,7,2]],
  lofi:       [[0,0,5],[7,0,3],[10,7,4],[14,'A',2]],
  cinema:     [[0,0,16]],
  afro:       [[0,0,3],[3,7,1],[6,0,2],[8,12,3],[12,7,2],[14,0,2]],
  chanson:    [[0,0,6],[8,7,6]]
};
function bassMidi(pc) { let m = 28 + mod12(pc - 4); return m; } // de Mi1 (28) à Ré#2
function playBassBar(t0, sd, chords, nextRoot, style) {
  const pat = BASS[style] || BASS.pop;
  const at = step => chords.length > 1 && step >= 8 ? chords[1] : chords[0];
  if (pat === 'W') {
    // walking bass : 4 noires, fondamentale, notes de l'accord, approche chromatique
    for (let b = 0; b < 4; b++) {
      const c = at(b * 4); const root = bassMidi(c.root);
      const iv = CHORDS[c.q].iv;
      let m;
      if (b === 0 || (chords.length > 1 && b === 2)) m = root;
      else if (b === 3 || (chords.length > 1 && b === 1)) {
        const tgt = bassMidi(b === 1 ? chords[1].root : nextRoot);
        m = tgt + (Math.random() < 0.5 ? -1 : 1);
      } else m = root + (Math.random() < 0.5 ? iv[1] : iv[2]);
      bassNote(t0 + b * 4 * sd, m, sd * 3.6, b === 0 ? 0.9 : 0.75);
    }
    return;
  }
  for (const [step, iv, len] of pat) {
    const c = at(step);
    let m = bassMidi(c.root);
    if (iv === 'A') {
      const tgt = bassMidi(step >= 8 || chords.length === 1 ? nextRoot : chords[1].root);
      m = tgt - 1;
    } else m += iv;
    if (iv === 4 && CHORDS[c.q].iv.includes(3)) m -= 1; // tierce mineure si l'accord est mineur
    bassNote(t0 + step * sd, m, len * sd * 0.95, step === 0 ? 0.95 : 0.8);
  }
}

// ---------------- Batterie
function noiseSrc(dur) {
  const len = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = b; return s;
}
const DRUM = {
  kick(t, v) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    o.connect(g); g.connect(buses.drums); o.start(t); o.stop(t + 0.4);
  },
  snare(t, v) {
    const n = noiseSrc(0.2), bp = ctx.createBiquadFilter(); bp.type = 'highpass'; bp.frequency.value = 1500;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.45 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    n.connect(bp); bp.connect(g); g.connect(buses.drums); n.start(t); n.stop(t + 0.2);
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.06);
    og.gain.setValueAtTime(0.35 * v, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    o.connect(og); og.connect(buses.drums); o.start(t); o.stop(t + 0.1);
  },
  hat(t, v, open) {
    const d = open ? 0.25 : 0.045;
    const n = noiseSrc(d), hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7500;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.2 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    n.connect(hp); hp.connect(g); g.connect(buses.drums); n.start(t); n.stop(t + d);
  },
  ride(t, v) {
    const n = noiseSrc(0.5), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 6200; bp.Q.value = 2.5;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.22 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    n.connect(bp); bp.connect(g); g.connect(buses.drums); n.start(t); n.stop(t + 0.5);
  },
  rim(t, v) {
    const o = ctx.createOscillator(), g = ctx.createGain(), bp = ctx.createBiquadFilter();
    o.type = 'square'; o.frequency.value = 1700; bp.type = 'bandpass'; bp.frequency.value = 1700;
    g.gain.setValueAtTime(0.18 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    o.connect(bp); bp.connect(g); g.connect(buses.drums); o.start(t); o.stop(t + 0.04);
  },
  shaker(t, v) {
    const n = noiseSrc(0.06), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 5000;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12 * v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    n.connect(bp); bp.connect(g); g.connect(buses.drums); n.start(t); n.stop(t + 0.07);
  },
  clap(t, v) {
    for (let i = 0; i < 3; i++) {
      const tt = t + i * 0.012, n = noiseSrc(0.08), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.3 * v, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + 0.08);
      n.connect(bp); bp.connect(g); g.connect(buses.drums); n.start(tt); n.stop(tt + 0.09);
    }
  }
};
// Grooves (16 pas). Chiffres = vélocité 1..9, '.' = rien, 'o' = charley ouvert
const GROOVES = {
  pop:        { kick:'9.....6.9.......', snare:'....9.......9...', hat:'6.4.6.4.6.4.6.4.' },
  rock:       { kick:'9.....9.9.....6.', snare:'....9.......9...', hat:'7.7.7.7.7.7.7.7.' },
  blues:      { kick:'8.......7.......', snare:'....8.......8...', ride:'7...5.7.7...5.7.' },
  funk:       { kick:'9..6..9...6.....', snare:'....9..3.3..9..4', hat:'5454545454545o54' },
  jazz:       { kick:'3...............', hat:'....6.......6...', ride:'7...6.6.7...6.6.' },
  bossa:      { kick:'7..6.7..7..6.7..', rim:'6..6..6...6..6..', shaker:'5353535353535353' },
  neosoul:    { kick:'9.....5..7......', snare:'....8.......8..3', hat:'5.4.5.45.4.5.4.4' },
  reggae:     { kick:'........9.......', snare:'........9.......', hat:'..5...5...5...5.', rim:'....5.......5...' },
  flamenco:   { clap:'....7.......7...', kick:'7.......6.......', shaker:'4.4.4.4.4.4.4.4.' },
  ballade:    { kick:'7.......6.......', snare:'........6.......', hat:'4...4...4...4...' },
  classique:  { kick:'5.......4.......', shaker:'3.3.3.3.3.3.3.3.' },
  country:    { kick:'8.......8.......', snare:'....7.......7...', hat:'5.3.5.3.5.3.5.3.' },
  gospel:     { kick:'8.......7.....5.', clap:'....8.......8...', hat:'5.4.5.4.5.4.5.4.' },
  metal:      { kick:'9.9.9.9.9.9.9.9.', snare:'....9.......9...', hat:'7...7...7...7...' },
  punk:       { kick:'9...9.9.9...9.9.', snare:'....9.......9...', hat:'7.7.7.7.7.7.7.7.' },
  swing:        { snare:'....4.......4...', ride:'6...5.5.6...5.5.' },
  celtic:     { kick:'7.......7.......', rim:'....6.......6...', shaker:'4.3.4.3.4.3.4.3.' },
  latin:      { rim:'7..7...7..7.7...', kick:'6.....6.6.....6.', shaker:'5353535353535353' },
  lofi:       { kick:'8......6..7.....', snare:'....7.......7...', hat:'4.3.4.34.3.4.3.4' },
  cinema:     { kick:'7...............', snare:'............5...', shaker:'3...3...3...3...' },
  afro:       { kick:'8..6..8...6..6..', rim:'..5...5...5...5.', shaker:'5454545454545454', snare:'....6.......6...' },
  chanson:    { kick:'6.......5.......', rim:'....5.......5...' }
};
function playDrumStep(t, step, style) {
  const g = GROOVES[style] || GROOVES.pop;
  for (const inst in g) {
    const ch = g[inst][step];
    if (!ch || ch === '.') continue;
    if (ch === 'o') DRUM.hat(t, 0.6, true);
    else DRUM[inst](t, (+ch) / 9);
  }
}
function click(t, accent) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = accent ? 1600 : 1000;
  g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  o.connect(g); g.connect(buses.click); o.start(t); o.stop(t + 0.06);
}

// ---------------- Lecteur (transport)
// ---------------- Lecteur (transport)
// song : { bars:[{ chords:[{root,q}], pianoEv:[{step, notes, dur, vel, hand}], pSteps }], style, swing, inst }
let timer = null, playing = false;
export function isPlaying() { return playing; }
export function stop() { const was = playing; playing = false; clearTimeout(timer); timer = null; if (ctx && was) newBuses(); }
export function hush() { if (ctx) newBuses(); }

export function playPianoBar(t0, sd, B, inst, { rh = true, lh = true, swingOffset = () => 0 } = {}) {
  const mult = 16 / B.pSteps;
  for (const ev of B.pianoEv) {
    if (ev.hand === 'R' && !rh) continue;
    if (ev.hand === 'L' && !lh) continue;
    const step = ev.step * mult;
    const hum = (Math.random() - 0.5) * 0.01;
    const roll = ev.roll ?? (ev.notes.length > 2 ? 0.008 : 0);
    ev.notes.forEach((m, i) => playNote(t0 + step * sd + swingOffset(step) + hum + i * roll, m,
      { inst, vel: (ev.vel ?? 0.65) * (0.92 + Math.random() * 0.12), dur: Math.max(0.06, ev.dur * mult * sd * 0.98) }));
  }
}

export function play(song, opts) {
  ensureCtx(); stop();
  setInstrument(song.inst);
  playing = true;
  const { rh = true, lh = true, bass = false, drums = true, metro = false, countIn = true, loop = true,
          onBar = () => {}, onBeat = () => {}, onLoop = () => {}, onEnd = () => {} } = opts;
  const getBpm = typeof opts.bpm === 'function' ? opts.bpm : () => opts.bpm || 90;
  const from = Math.max(0, opts.from ?? 0);
  const to = Math.min(song.bars.length - 1, opts.to ?? song.bars.length - 1);
  const swing = song.swing;
  let t = ctx.currentTime + 0.12;
  let bar = countIn ? -1 : from;
  let loops = 0;
  const later = (time, fn) => setTimeout(() => playing && fn(), Math.max(0, (time - ctx.currentTime) * 1000));
  function scheduleBar() {
    if (!playing) return;
    const sd = 60 / getBpm() / 4;
    const swingOffset = step => (swing && step % 4 === 2) ? sd * 0.66 : 0;
    const t0 = t;
    if (bar === -1) {
      for (let b = 0; b < 4; b++) { click(t0 + b * 4 * sd, b === 0); later(t0 + b * 4 * sd, () => onBeat(-1, b)); }
      later(t0, () => onBar(-1));
    } else {
      const B = song.bars[bar];
      const nextRoot = song.bars[bar + 1 <= to ? bar + 1 : from].chords[0].root;
      if (drums) for (let s = 0; s < 16; s++) playDrumStep(t0 + s * sd + swingOffset(s), s, song.style);
      if (metro) for (let b = 0; b < 4; b++) click(t0 + b * 4 * sd, b === 0);
      if (bass) playBassBar(t0, sd, B.chords, nextRoot, song.style);
      playPianoBar(t0, sd, B, song.inst, { rh, lh, swingOffset });
      const b = bar;
      later(t0, () => onBar(b));
      for (let k = 0; k < 4; k++) later(t0 + k * 4 * sd, () => onBeat(b, k));
    }
    t += 16 * sd;
    bar = bar === -1 ? from : bar + 1;
    if (bar > to) {
      if (!loop) { later(t, () => { playing = false; onEnd(); }); return; }
      bar = from; loops++;
      onLoop(loops);
    }
    timer = setTimeout(scheduleBar, Math.max(0, (t - ctx.currentTime - 0.3) * 1000));
  }
  scheduleBar();
}

// Séquence de notes (exercices) : seq : [{ t (en pas), midi:[...], d (durée en pas) }], total = pas par tour
export function playSequence(seq, { stepDur, total, loop = true, inst = 'grand', metro = true, stepsPerBeat = 2, onStep = null, onEnd = () => {} }) {
  ensureCtx(); stop(); setInstrument(inst); playing = true;
  let t0 = ctx.currentTime + 0.15;
  const later = (time, fn) => setTimeout(() => playing && fn(), Math.max(0, (time - ctx.currentTime) * 1000));
  const tour = () => {
    if (!playing) return;
    seq.forEach((n, i) => {
      n.midi.forEach(m => playNote(t0 + n.t * stepDur, m, { inst, vel: n.vel ?? 0.66, dur: stepDur * (n.d || 1) * 0.97 }));
      if (onStep) later(t0 + n.t * stepDur, () => onStep(i));
    });
    if (metro) for (let s = 0; s < total; s += stepsPerBeat) click(t0 + s * stepDur, s % (stepsPerBeat * 4) === 0);
    t0 += total * stepDur;
    if (!loop) { timer = setTimeout(() => { playing = false; onEnd(); }, Math.max(0, (t0 - ctx.currentTime) * 1000)); return; }
    timer = setTimeout(tour, Math.max(0, (t0 - ctx.currentTime - 0.3) * 1000));
  };
  tour();
}

export function playMetronome(bpm) {
  ensureCtx(); stop(); playing = true;
  const beat = 60 / bpm; let t = ctx.currentTime + 0.1, n = 0;
  (function tick() {
    if (!playing) return;
    while (t < ctx.currentTime + 0.3) { click(t, n % 4 === 0); t += beat; n++; }
    timer = setTimeout(tick, 100);
  })();
}
export function getCtx() { return ensureCtx(); }
