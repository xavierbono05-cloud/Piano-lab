// Voicings de piano : comment répartir les notes d'un accord entre la main gauche et la main droite.
// Le choix dépend du niveau, du style et de l'instrument, puis la conduite des voix
// choisit, d'un accord à l'autre, les renversements qui font bouger la main droite le moins possible.
import { CHORDS, mod12, intervalLabel } from './theory.js';

// Types de voicings de main droite (intervalles depuis la fondamentale)
// close : toutes les notes de l'accord serrées dans l'octave (avec tous les renversements)
// rootless A/B : voicings « sans fondamentale » du jazz (Bill Evans), la basse joue la fondamentale
const ROOTLESS = {
  'maj7':  [[4, 7, 11, 14], [11, 14, 16, 19]],
  'maj9':  [[4, 7, 11, 14], [11, 14, 16, 19]],
  '6':     [[4, 7, 9, 14], [9, 14, 16, 19]],
  '6/9':   [[4, 7, 9, 14], [9, 14, 16, 19]],
  'm7':    [[3, 7, 10, 14], [10, 14, 15, 19]],
  'm9':    [[3, 7, 10, 14], [10, 14, 15, 19]],
  'm11':   [[3, 5, 10, 14], [10, 14, 15, 17]],
  'm6':    [[3, 7, 9, 14], [9, 14, 15, 19]],
  '7':     [[4, 9, 10, 14], [10, 14, 16, 21]],
  '9':     [[4, 9, 10, 14], [10, 14, 16, 21]],
  '13':    [[4, 9, 10, 14], [10, 14, 16, 21]],
  '7b9':   [[4, 9, 10, 13], [10, 13, 16, 21]],
  '7#9':   [[4, 10, 15, 19], [10, 15, 16, 19]],
  '7sus4': [[5, 7, 10, 14], [10, 14, 17, 19]],
  'm7b5':  [[3, 6, 10, 12], [10, 12, 15, 18]],
  'mMaj7': [[3, 7, 11, 14], [11, 14, 15, 19]],
  'maj7#11':[[4, 6, 11, 14], [11, 14, 16, 18]]
};
// Voicing en quartes « So What » (Bill Evans / Miles Davis) pour les accords mineurs en harmonie modale
const SOWHAT = [0, 5, 10, 15, 19];

// Profil : qui joue quoi selon le niveau, le style et l'instrument
export function profileFor(inst, style, level, q) {
  const p = { lh: 'root', rh: 'close', rhSize: level === 'deb' ? 3 : 4, center: 66, label: '' };
  const jazzy = ['jazz', 'bossa', 'neosoul', 'lofi', 'gospel', 'swing'].includes(style);
  if (level === 'deb') {
    Object.assign(p, { lh: ['rock', 'punk', 'metal', 'ballade', 'cinema', 'classique', 'gospel'].includes(style) ? 'oct' : 'root',
      label: 'Main gauche : la fondamentale. Main droite : l\'accord de 3 notes, renversé pour bouger le moins possible.' });
  } else if (level === 'int') {
    Object.assign(p, { lh: jazzy ? 'shell' : ['ballade', 'classique', 'cinema', 'pop', 'chanson'].includes(style) ? 'r5' : 'oct',
      label: jazzy ? 'Main gauche : « shell » (fondamentale + septième). Main droite : les autres notes, serrées.'
                   : 'Main gauche : fondamentale + quinte (ou octave). Main droite : l\'accord complet à 4 notes, renversé au plus près.' });
    if (jazzy) p.rh = 'upper';
  } else {
    if (jazzy || style === 'funk') Object.assign(p, { lh: 'r7', rh: 'rootless',
      label: 'Voicings « sans fondamentale » type A et B (Bill Evans) à la main droite, fondamentale et septième à la main gauche.' });
    else if (['ballade', 'classique', 'cinema', 'chanson', 'pop', 'celtic'].includes(style)) Object.assign(p, { lh: 'open', rh: 'close',
      label: 'Main gauche ouverte (fondamentale, quinte, octave), main droite serrée avec la mélodie en haut : le son « grand piano ».' });
    else Object.assign(p, { lh: 'oct', label: 'Octaves à la main gauche, accords complets à la main droite.' });
  }
  if (inst === 'organ') { p.lh = level === 'deb' ? 'root' : 'r5'; p.center = 64; }
  if (inst === 'synth') { p.center = 64; }
  if (inst === 'rhodes' && level !== 'deb') p.center = 64;
  if (q === '5') Object.assign(p, { lh: 'oct', rh: 'power', label: 'Quintes et octaves (« power chords ») : le son rock/metal au clavier.' });
  if (['m7', 'm9', 'm11'].includes(q) && level === 'adv' && ['funk', 'neosoul', 'lofi', 'cinema'].includes(style)) p.rh = 'quartal';
  return p;
}

// Toutes les façons de jouer un ensemble d'intervalles en position serrée (renversements), dans une zone
function closePositions(rootPc, ivs, lo, hi) {
  const pcs = [...new Set(ivs.map(i => mod12(rootPc + i)))].sort((a, b) => a - b); // ordre croissant : position vraiment serrée
  const out = [];
  for (let k = 0; k < pcs.length; k++) {
    const order = pcs.slice(k).concat(pcs.slice(0, k));
    for (let base = lo - 12; base <= hi; base++) {
      if (mod12(base) !== order[0]) continue;
      const notes = [base];
      for (let i = 1; i < order.length; i++) { let n = notes[i - 1] + 1; while (mod12(n) !== order[i]) n++; notes.push(n); }
      if (notes[0] >= lo && notes[notes.length - 1] <= hi) out.push({ notes, inv: k });
    }
  }
  return out;
}
function placed(rootPc, ivs, lo, hi) {
  const out = [];
  for (let b = lo - 24; b <= hi; b++) {
    if (mod12(b) !== rootPc) continue;
    const notes = ivs.map(i => b + i);
    if (notes[0] >= lo && notes[notes.length - 1] <= hi) out.push(notes);
  }
  return out;
}

// Choix des notes de la main droite (candidats)
function rhCandidates(c, prof) {
  const ch = CHORDS[c.q];
  const lo = 55, hi = 81;
  const list = [];
  const add = (notes, type, extra = {}) => list.push(Object.assign({ notes, type }, extra));
  if (prof.rh === 'power') {
    placed(c.root, [0, 7, 12], lo, hi).forEach(n => add(n, 'Quinte + octave'));
    return list;
  }
  if (prof.rh === 'rootless' && ROOTLESS[c.q]) {
    ROOTLESS[c.q].forEach((iv, k) => placed(c.root, iv, 52, 79).forEach(n => add(n, k ? 'Sans fondamentale B' : 'Sans fondamentale A')));
    if (list.length) return list;
  }
  if (prof.rh === 'quartal') {
    placed(c.root, SOWHAT.slice(1, 4), 55, 82).forEach(n => add(n, 'Quartes « So What »'));
    if (list.length) return list;
  }
  let ivs = ch.iv.map(i => i % 12);
  if (prof.rh === 'upper') {
    // la main gauche tient fondamentale + 7e (ou 3ce) : la main droite joue le reste, la 3ce et la 7e toujours présentes
    const ext = ch.iv.filter(i => i > 12).map(i => i % 12);
    ivs = ch.iv.filter(i => i !== 0 && i < 12);
    if (ext.length) ivs = ivs.filter(i => i !== 7).concat(ext);
    if (ivs.length > 4) ivs = ivs.filter(i => i !== 7);
  } else if (ivs.length > prof.rhSize) {
    // trop de notes pour une main : on enlève la quinte, puis la fondamentale (jouée par la main gauche)
    ivs = ivs.filter(i => i !== 7);
    if (ivs.length > prof.rhSize) ivs = ivs.filter(i => i !== 0);
  }
  closePositions(c.root, ivs, lo, hi).forEach(({ notes, inv }) => add(notes, prof.rh === 'upper' ? 'Notes du haut (3ce, 7e, extensions)' : 'Serré', { inv }));
  return list;
}

// Main gauche
function lhNotes(c, prof, rhLow) {
  const bassPc = c.slash !== undefined && c.slash !== null ? mod12(c.root + c.slash) : c.root;
  let r = 36 + mod12(bassPc - 0); // de Do2 (36) à Si2 (47)
  if (r > 45) r -= 12;             // au-delà de La2, on descend (Sib1–Si1) pour garder de la place
  const ch = CHORDS[c.q];
  const has = i => ch.iv.includes(i);
  const sev = has(10) ? 10 : has(11) ? 11 : has(9) && (c.q === 'dim7' || c.q === '6' || c.q === 'm6') ? 9 : null;
  const third = has(4) ? 4 : has(3) ? 3 : null;
  const fifth = has(7) ? 7 : has(6) ? 6 : has(8) ? 8 : 7;
  let n;
  const slash = bassPc !== c.root;
  switch (slash ? 'root' : prof.lh) {
    case 'oct': n = [r, r + 12]; break;
    case 'r5': n = [r, r + fifth]; break;
    case 'shell': n = sev !== null ? [r, r + sev] : [r, r + fifth]; break;
    case 'r7': n = sev !== null ? [r, r + sev] : [r, r + fifth]; break;
    case 'open': n = [r, r + fifth, r + 12]; break; // fondamentale-quinte-octave : une octave, jouable par toutes les mains
    default: n = slash ? [r, r + 12] : [r];
  }
  while (n[n.length - 1] >= rhLow) n = n.slice(0, -1);
  return n.length ? n : [r];
}

// Coût de passage d'un voicing de main droite à un autre (conduite des voix)
function move(a, b) {
  const n = Math.min(a.length, b.length);
  let c = 0;
  for (let i = 0; i < n; i++) c += Math.abs(a[i] - b[i]);
  c += Math.abs(a.length - b.length) * 3;
  c += Math.abs(a[a.length - 1] - b[b.length - 1]) * 0.6; // la voix du haut (mélodie) doit être fluide
  return c;
}

// Pour toute la grille : choisit le voicing de chaque accord en minimisant les déplacements (programmation dynamique)
export function voiceProgression(chords, profFn) {
  const cands = chords.map(c => {
    const prof = profFn(c.q);
    const list = rhCandidates(c, prof);
    const mean = n => n.reduce((a, b) => a + b, 0) / n.length;
    list.forEach(v => { v.score = Math.abs(mean(v.notes) - prof.center) * 0.35 + (v.notes[v.notes.length - 1] > 79 ? 3 : 0); v.prof = prof; });
    return list.length ? list : [{ notes: [60 + mod12(c.root - 0)], type: 'Note seule', score: 0, prof }];
  });
  const n = chords.length, cost = [], back = [];
  for (let i = 0; i < n; i++) {
    cost.push([]); back.push([]);
    cands[i].forEach((v, j) => {
      if (i === 0) { cost[i][j] = v.score; back[i][j] = -1; return; }
      let best = Infinity, bk = 0;
      cands[i - 1].forEach((u, k) => { const x = cost[i - 1][k] + v.score + move(u.notes, v.notes); if (x < best) { best = x; bk = k; } });
      cost[i][j] = best; back[i][j] = bk;
    });
  }
  const res = new Array(n);
  let j = cost[n - 1].indexOf(Math.min(...cost[n - 1]));
  for (let i = n - 1; i >= 0; i--) { res[i] = cands[i][j]; j = back[i][j]; }
  return res.map((v, i) => finish(chords[i], v));
}

// Voicings alternatifs pour un accord (détail)
export function alternatives(c, prof, limit = 6) {
  const list = rhCandidates(c, prof);
  const mean = n => n.reduce((a, b) => a + b, 0) / n.length;
  list.sort((a, b) => Math.abs(mean(a.notes) - prof.center) - Math.abs(mean(b.notes) - prof.center));
  const seen = new Set(), out = [];
  for (const v of list) { const k = v.notes.map(mod12).join(); if (seen.has(k)) continue; seen.add(k); out.push(finish(c, Object.assign({ prof }, v))); if (out.length >= limit) break; }
  return out;
}

function finish(c, v) {
  const rh = v.notes.slice();
  const lh = lhNotes(c, v.prof, rh[0]);
  return { rh, lh, type: v.type, inv: invLabel(c, rh), fingersRH: fingers(rh, 'R'), fingersLH: fingers(lh, 'L') };
}
function invLabel(c, rh) {
  const iv = mod12(rh[0] - c.root);
  if (iv === 0) return 'fondamentale en bas';
  const l = intervalLabel(iv, c.q);
  return ({ '3':'tierce', 'b3':'tierce', '5':'quinte', 'b5':'quinte', '#5':'quinte', '7':'septième', 'b7':'septième', 'bb7':'septième', '6':'sixte', '9':'neuvième', 'b9':'neuvième', '11':'onzième', '13':'treizième' }[l] || l) + ' en bas';
}

// Doigtés usuels pour un accord plaqué (1 = pouce, 5 = auriculaire)
export function fingers(notes, hand) {
  const n = notes.length;
  if (n === 1) return hand === 'R' ? [1] : [5];
  let f;
  if (n === 2) { const w = notes[1] - notes[0]; f = w >= 7 ? [1, 5] : w >= 5 ? [1, 4] : w >= 3 ? [1, 3] : [1, 2]; return hand === 'R' ? f : [f[1], f[0]]; }
  else if (n === 3) {
    if (hand === 'R') f = [1, notes[2] - notes[1] >= 5 ? 2 : 3, 5];
    else f = [5, notes[1] - notes[0] >= 5 ? 2 : 3, 1];
    if (notes[2] - notes[0] > 12) f = hand === 'R' ? [1, 2, 5] : [5, 2, 1];
    return f;
  } else if (n === 4) {
    if (hand === 'R') f = notes[3] - notes[2] <= 2 ? [1, 2, 4, 5] : [1, 2, 3, 5];
    else f = notes[1] - notes[0] <= 2 ? [5, 4, 2, 1] : [5, 3, 2, 1];
    return f;
  }
  return hand === 'R' ? [1, 2, 3, 4, 5].slice(0, n) : [5, 4, 3, 2, 1].slice(5 - n);
}
