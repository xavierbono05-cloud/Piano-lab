import { K } from './store.js';
// Exercices générés à partir de la grille en cours : mêmes accords, même gamme, même rythme.
// Ils travaillent ce qui est propre au piano : renversements, indépendance des mains, doigtés, lecture.
import { D, mod12, CHORDS, SCALES, noteName, spellMidi, spellPlain, intervalLabel } from './theory.js';
import { voicingKeyboard, scaleKeyboard, grandStaff, keyboard, roleColor } from './svg.js';
import { fingers } from './voicings.js';

const LV = { deb: 0, int: 1, adv: 2 };
const uniqChords = song => song.chords.filter((c, i, a) => a.findIndex(x => x.name === c.name) === i);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));

export function scaleForProgression(song) {
  if (song.scale) return song.scale;
  if (song.style === 'blues') return 'bluesMin';
  if (song.method === 'neo') return null;
  return song.mode === 'minor' ? 'aeolian' : 'ionian';
}

// ---------------------------------------------------------------- Doigtés de gamme
// Règle du piano : le pouce ne va jamais sur une touche noire, et la main avance par groupes de 3 et 4 doigts.
// On teste tous les découpages possibles et on garde le plus classique.
const black = m => [1, 3, 6, 8, 10].includes(mod12(m));
export function scaleFingering(notes, hand) {
  // notes : une octave montante (n notes + l'octave). Main gauche : on calcule en descendant (miroir).
  const seq = hand === 'R' ? notes : notes.slice().reverse();
  const n = notes.length - 1;
  const groupsets = [];
  const rec = (acc, sum) => { if (sum === n) { groupsets.push(acc); return; } for (const g of [3, 4, 2]) if (sum + g <= n) rec(acc.concat(g), sum + g); };
  rec([], 0);
  let best = null;
  for (const gs of groupsets) {
    for (let rot = 0; rot < gs.length; rot++) {
      const g = gs.slice(rot).concat(gs.slice(0, rot));
      for (let off = 0; off < g[0]; off++) {
        // cycle de doigts
        const cyc = []; g.forEach(len => { for (let i = 1; i <= len; i++) cyc.push(i); });
        const f = seq.map((_, i) => cyc[(i + off) % cyc.length]);
        if (seq.some((m, i) => f[i] === 1 && black(m))) continue;
        // la dernière note : on termine avec l'auriculaire si possible
        const last = f.length - 1;
        const fin = f.slice(); if (fin[last] === 1 && !black(seq[last])) fin[last] = Math.min(5, fin[last - 1] + 1);
        let score = 0;
        if (fin[0] !== 1) score += 2;                       // commencer par le pouce
        score += g.filter(x => x === 2).length * 3;          // groupes de 2 : rares
        if (g[0] === 4 && !black(seq[0])) score += 0.5;      // tradition : 1-2-3 puis 1-2-3-4
        score += g.length * 0.2;
        // tradition des gammes à touches noires : le pouce se place juste après une touche noire
        if (black(seq[0])) seq.forEach((m, i) => { if (i > 0 && f[i] === 1 && !black(seq[i - 1])) score += 1.5; });
        if (!best || score < best.score) best = { score, f: fin };
      }
    }
  }
  if (!best) return notes.map(() => '');
  return hand === 'R' ? best.f : best.f.slice().reverse();
}

// ---------------------------------------------------------------- Aides de présentation
function chordKbRow(items) {
  return `<div class="kbrow">${items.map(it => `<div class="kbi"><b>${esc(it.title)}</b>${it.svg}${it.sub ? `<span class="muted small">${esc(it.sub)}</span>` : ''}</div>`).join('')}</div>`;
}
function measuresFromChords(list) {
  // list : [{ name, root, q, rhName, rh:[midi], lh:[midi], fr, fl }]
  return list.map(c => ({ chords: [{ name: c.name, rh: c.rh.map(m => spellMidi(m, c.root, c.q, c.rootName)), lh: c.lh.map(m => spellMidi(m, c.root, c.q, c.rootName)) }] }));
}
const rootName = c => c.name.replace(/^([A-G][#b]?).*$/, '$1');

// ---------------------------------------------------------------------------
export const EXERCISES = [
  {
    id: 'rh', name: 'Les accords de la grille à la main droite', lvl: 'deb', midi: true,
    why: 'Au piano, on ne joue presque jamais les accords « en position fondamentale » les uns après les autres : on choisit le renversement le plus proche pour que la main bouge à peine. C\'est ce qui rend l\'enchaînement fluide et facile.',
    how: 'Posez les doigts indiqués (1 = pouce). Jouez chaque accord sur le temps 1 et tenez-le 4 temps. Repérez les notes communes : elles ne bougent pas d\'un accord à l\'autre.',
    build(song) {
      const cs = song.chords;
      const items = uniqChords(song).map(c => ({ title: D(c.name), svg: voicingKeyboard({ rh: c.v.rh, lh: [], fingersRH: c.v.fingersRH }, c.root, c.q, { lh: false, fingers: true, ww: 16, wh: 64, pad: 1, span: 22 }), sub: c.v.inv }));
      const seq = cs.map((c, i) => ({ t: i * 8, midi: c.v.rh, d: 8 }));
      return { html: chordKbRow(items), seq, steps: 8, bpm: [50, 60, 70, 80, 90, 100], targets: cs.map(c => ({ name: c.name, pcs: [...new Set(c.v.rh.map(mod12))] })) };
    }
  },
  {
    id: 'lh', name: 'La main gauche seule', lvl: 'deb',
    why: 'La main gauche porte la basse et le rythme. La travailler seule, jusqu\'à ce qu\'elle devienne automatique, libère l\'attention pour la main droite.',
    how: 'Jouez uniquement la ligne M.G. de la rythmique ci-dessous, sur toute la grille, en regardant le moins possible le clavier.',
    type: 'hand', hand: 'L'
  },
  {
    id: 'hands', name: 'Mains ensemble, lentement', lvl: 'deb',
    why: 'L\'indépendance des mains est LA difficulté du piano. On la construit lentement : une main joue pendant que l\'application joue l\'autre, puis les deux ensemble.',
    how: 'Étape 1 : l\'application joue la main gauche, vous la main droite. Étape 2 : l\'inverse. Étape 3 : les deux mains, au tempo le plus lent.',
    type: 'hands'
  },
  {
    id: 'inv', name: 'Les renversements de chaque accord', lvl: 'deb', midi: true,
    why: 'Un accord de 3 notes a 3 positions (fondamentale, 1er et 2e renversement), un accord de 4 notes en a 4. Les connaître toutes permet de toujours trouver la plus proche.',
    how: 'Montez puis redescendez les renversements de chaque accord, main droite, en gardant la même forme de main. Doigtés : 1-3-5 en fondamentale, 1-2-5 au 1er renversement, 1-3-5 au 2e.',
    build(song, level) {
      const list = uniqChords(song).slice(0, 6);
      const seq = [], measures = [];
      let t = 0;
      list.forEach(c => {
        const ivs = [...new Set(CHORDS[c.q].iv.filter(i => i < 12))].slice(0, level === 'deb' ? 3 : 4);
        const base = 60 + mod12(c.root);
        const start = base > 65 ? base - 12 : base;
        const invs = ivs.map((_, k) => { const rot = ivs.slice(k).concat(ivs.slice(0, k).map(i => i + 12)); return rot.map(i => start + i); });
        const all = invs.concat([invs[0].map(m => m + 12)]);
        all.concat(all.slice(0, -1).reverse()).forEach(n => { seq.push({ t, midi: n, d: 2 }); t += 2; });
        invs.forEach((n, k) => measures.push({ name: k === 0 ? c.name : '', root: c.root, q: c.q, rootName: rootName(c), rh: n, lh: [] }));
      });
      const staff = grandStaff(measuresFromChords(measures).map((m, i) => { m.chords[0].fgR = fingers(measures[i].rh, 'R').join('-'); return m; }), { perLine: 4, mw: 130, numbers: false });
      return { html: `<div class="staffw">${staff}</div>`, seq, steps: 8, bpm: [60, 70, 80, 90, 100, 110], targets: list.map(c => ({ name: c.name, pcs: [...new Set(CHORDS[c.q].iv.filter(i => i < 12).slice(0, 4).map(i => mod12(c.root + i)))] })) };
    }
  },
  {
    id: 'scale', name: 'La gamme de la grille, avec les bons doigtés', lvl: 'deb',
    why: 'Les gammes au piano, c\'est surtout apprendre à passer le pouce sous la main (et la main par-dessus le pouce) sans à-coup. Avec la gamme de la grille, vous apprenez aussi les notes pour improviser.',
    how: 'Main droite seule, puis main gauche seule, sur 2 octaves, en montant et en descendant. Le pouce passe sous les doigts aux endroits indiqués. Puis mains ensemble.',
    build(song) {
      const sk = scaleForProgression(song) || 'ionian';
      const iv = SCALES[sk].iv;
      const tonic = song.key;
      const r0 = 60 + mod12(tonic) - (mod12(tonic) > 6 ? 12 : 0);
      const oct = iv.map(i => r0 + i).concat([r0 + 12]);
      const fR = scaleFingering(oct, 'R');
      const fL = scaleFingering(oct.map(m => m - 24), 'L');
      const up = iv.map(i => r0 + i).concat(iv.map(i => r0 + 12 + i), [r0 + 24]);
      const line = up.concat(up.slice(0, -1).reverse());
      const seq = line.map((m, i) => ({ t: i, midi: [m, m - 24], d: 1 }));
      const fmR = {}, fmL = {};
      oct.forEach((m, i) => { fmR[m] = fR[i]; });
      oct.forEach((m, i) => { fmL[m - 24] = fL[i]; });
      const kbR = scaleKeyboard(tonic, iv, { lo: r0, hi: r0 + 12, fingerMap: fmR, ww: 20, wh: 70, labels: 'notes', flat: song.flat });
      const kbL = scaleKeyboard(tonic, iv, { lo: r0 - 24, hi: r0 - 12, fingerMap: fmL, ww: 20, wh: 70, labels: 'notes', flat: song.flat });
      const notes = oct.map(m => ({ chords: [{ name: '', rh: [spellPlain(m, song.flat)], lh: [spellPlain(m - 24, song.flat)], fgR: fR[oct.indexOf(m)], fgL: fL[oct.indexOf(m)] }] }));
      const staff = grandStaff([{ chords: notes.map(n => n.chords[0]) }], { perLine: 1, mw: 420, kind: 'quarter', numbers: false });
      return {
        html: `<p class="small"><b>${D(noteName(tonic, song.flat))} ${SCALES[sk].name}</b> · Main droite (en montant) :</p>${kbR}<p class="small">Main gauche (en montant) :</p>${kbL}<div class="staffw">${staff}</div>
          <p class="muted small">Les chiffres sont les doigts (1 = pouce, 5 = auriculaire). ${iv.length === 7 ? 'Repérez où le pouce passe sous la main : juste après le 3e ou le 4e doigt.' : 'Gamme de ' + iv.length + ' notes : le pouce passe plus souvent.'}</p>`,
        seq, steps: 8, bpm: [60, 70, 80, 90, 100, 110, 120]
      };
    }
  },
  {
    id: 'arp', name: 'Arpèges des accords (1-2-3-5)', lvl: 'int',
    why: 'L\'arpège est le geste de base de l\'accompagnement (ballade, classique, film). Il travaille l\'ouverture de la main et le passage du pouce sur de grands intervalles.',
    how: 'Chaque accord en arpège sur deux octaves, en montant puis en descendant, main droite. Doigté : 1-2-3 puis le pouce passe, et 5 en haut.',
    build(song) {
      const list = song.chords;
      const seq = []; let t = 0;
      list.forEach(c => {
        const tones = [...new Set(CHORDS[c.q].iv.filter(i => i < 12))].slice(0, 4);
        const base = 60 + mod12(c.root) - (mod12(c.root) > 7 ? 12 : 0);
        const up = tones.map(i => base + i).concat(tones.map(i => base + 12 + i), [base + 24]);
        const line = up.concat(up.slice(1, -1).reverse()).slice(0, 16);
        while (line.length < 16) line.push(base);
        line.forEach((m, k) => seq.push({ t: t + k, midi: k === 0 ? [m, c.v.lh[0]] : [m], d: 1 }));
        t += 16;
      });
      const items = uniqChords(song).map(c => {
        const tones = [...new Set(CHORDS[c.q].iv.filter(i => i < 12))].slice(0, 4);
        const base = 60 + mod12(c.root) - (mod12(c.root) > 7 ? 12 : 0);
        const marks = {};
        tones.forEach((i, k) => { marks[base + i] = { fill: roleColor(i === 0 ? 'R' : [3, 4].includes(i) ? '3' : [6, 7, 8].includes(i) ? '5' : '7'), label: intervalLabel(i, c.q), finger: k + 1 }; });
        marks[base + 12] = { fill: '#ef4444', label: 'R', finger: '1' };
        return { title: D(c.name), svg: keyboard(base - 1, base + 13, marks, { fingers: true, ww: 16, wh: 60 }) };
      });
      return { html: chordKbRow(items), seq, steps: 16, bpm: [50, 60, 70, 80, 90, 100] };
    }
  },
  {
    id: 'guide', name: 'Notes guides : tierces et septièmes', lvl: 'int',
    why: 'La tierce et la septième définissent la couleur d\'un accord (majeur/mineur, maj7/7). Enchaînées, elles bougent d\'un demi-ton ou restent sur place : c\'est la conduite des voix du jazz, et la meilleure façon d\'entendre l\'harmonie.',
    how: 'Main gauche : la fondamentale. Main droite : seulement la tierce et la septième de chaque accord, en cherchant le chemin le plus court.',
    build(song) {
      let prev = null; const seq = [], meas = [];
      song.chords.forEach((c, i) => {
        const iv = CHORDS[c.q].iv;
        const th = iv.includes(4) ? 4 : iv.includes(3) ? 3 : 5;
        const sv = iv.includes(10) ? 10 : iv.includes(11) ? 11 : iv.includes(9) ? 9 : 7;
        const opts = [];
        for (let b = 52; b <= 70; b++) {
          if (mod12(b) === mod12(c.root + th)) { let s = b + 1; while (mod12(s) !== mod12(c.root + sv)) s++; opts.push([b, s]); }
          if (mod12(b) === mod12(c.root + sv)) { let s = b + 1; while (mod12(s) !== mod12(c.root + th)) s++; opts.push([b, s]); }
        }
        const pick = prev ? opts.sort((a, b) => Math.abs(a[0] - prev[0]) + Math.abs(a[1] - prev[1]) - Math.abs(b[0] - prev[0]) - Math.abs(b[1] - prev[1]))[0]
          : opts.sort((a, b) => Math.abs(a[0] - 60) - Math.abs(b[0] - 60))[0];
        prev = pick;
        seq.push({ t: i * 8, midi: pick.concat([c.v.lh[0]]), d: 8 });
        meas.push({ name: c.name, root: c.root, q: c.q, rootName: rootName(c), rh: pick, lh: [c.v.lh[0]] });
      });
      return { html: `<div class="staffw">${grandStaff(measuresFromChords(meas), { perLine: 4, mw: 130 })}</div><p class="muted small">Observez : d'un accord à l'autre, chaque voix bouge d'un demi-ton ou d'un ton, ou ne bouge pas.</p>`, seq, steps: 8, bpm: [60, 70, 80, 90, 100] };
    }
  },
  {
    id: 'alberti', name: 'Basse d\'Alberti et arpèges de main gauche', lvl: 'int',
    why: 'La basse d\'Alberti (bas-haut-milieu-haut) fait sonner un accord en continu avec une seule main : c\'est l\'accompagnement de Mozart et de beaucoup de musiques de film.',
    how: 'Main gauche seule, doigté 5-1-3-1. Gardez la main posée sur les trois notes, seul le poignet bascule légèrement.',
    build(song) {
      const seq = []; const meas = [];
      song.chords.forEach((c, i) => {
        const r = c.v.lh[0] + 12 > 52 ? c.v.lh[0] : c.v.lh[0] + 12;
        const iv = CHORDS[c.q].iv;
        const th = iv.includes(4) ? 4 : iv.includes(3) ? 3 : 5, fi = iv.includes(7) ? 7 : iv.includes(6) ? 6 : 8;
        const p = [r, r + fi, r + th, r + fi];
        for (let k = 0; k < 8; k++) seq.push({ t: i * 8 + k, midi: [p[k % 4]].concat(k === 0 ? c.v.rh.slice(-1) : []), d: 1 });
        meas.push({ name: c.name, root: c.root, q: c.q, rootName: rootName(c), rh: c.v.rh.slice(-1), lh: [r, r + th, r + fi], fgL: '5-1-3-1' });
      });
      return { html: `<p class="small">Dans chaque mesure, la main gauche joue : <b>basse – quinte – tierce – quinte</b>, deux fois. La main droite tient la note du haut de l'accord (la mélodie).</p><div class="staffw">${grandStaff(measuresFromChords(meas).map((m, i) => { m.chords[0].fgL = '5-1-3-1'; return m; }), { perLine: 4, mw: 130 })}</div>`, seq, steps: 8, bpm: [60, 70, 80, 90, 100, 110] };
    }
  },
  {
    id: 'impro', name: 'Improviser : notes de l\'accord sur les temps forts', lvl: 'int',
    why: 'La règle d\'or de l\'improvisation : sur les temps forts, une note de l\'accord (elle « sonne juste ») ; entre les deux, des notes de passage de la gamme. Voici une mélodie générée selon cette règle, à imiter puis à varier.',
    how: 'Écoutez, jouez-la à la main droite avec la fondamentale à la main gauche, puis inventez la vôtre en gardant la règle.',
    build(song) {
      const sk = scaleForProgression(song) || 'ionian';
      const scale = SCALES[sk].iv.map(i => mod12(song.key + i));
      let cur = 67;
      const seq = [], meas = [];
      song.bars.forEach((b, bi) => {
        const notes = [];
        for (let k = 0; k < 8; k++) {
          const c = b.chords.length > 1 && k >= 4 ? b.chords[1] : b.chords[0];
          const tones = CHORDS[c.q].iv.map(i => mod12(c.root + i));
          const strong = k % 2 === 0;
          const pool = [];
          for (let m = 60; m <= 79; m++) if ((strong ? tones : scale.concat(tones)).includes(mod12(m))) pool.push(m);
          const near = pool.filter(m => Math.abs(m - cur) <= (strong ? 5 : 2) && m !== cur);
          cur = (near.length ? near : pool)[Math.floor(Math.random() * (near.length || pool.length))];
          notes.push(cur);
          seq.push({ t: bi * 8 + k, midi: k === 0 || (k === 4 && b.chords.length > 1) ? [cur, c.v.lh[0]] : [cur], d: 1 });
        }
        meas.push(b.chords[0]);
        b._impro = notes;
      });
      const html = song.bars.map((b, bi) => `<span class="impro"><b>${esc(D(b.chords.map(c => c.name).join(' ')))}</b> ${b._impro.map((m, k) => `<i class="${k % 2 ? '' : 'st'}">${D(noteName(m, song.flat))}</i>`).join(' ')}</span>`).join('');
      const staffM = song.bars.map(b => ({ chords: b._impro.map((m, k) => ({ name: k === 0 ? b.chords[0].name : k === 4 && b.chords.length > 1 ? b.chords[1].name : '', rh: [spellPlain(m, song.flat)], lh: [] })) }));
      return { html: `<div class="staffw">${grandStaff(staffM, { perLine: 2, mw: 260, kind: 'quarter' })}</div><div class="imprw">${html}</div><p class="muted small">En gras : les temps forts (notes de l'accord). Une note par croche. Chaque fois que vous rouvrez l'exercice, une nouvelle mélodie est générée.</p>`, seq, steps: 8, bpm: [60, 70, 80, 90, 100] };
    }
  },
  {
    id: 'rootless', name: 'Voicings sans fondamentale (types A et B)', lvl: 'adv',
    why: 'Les pianistes de jazz (Bill Evans, Wynton Kelly) laissent la fondamentale au bassiste et jouent 3ce, 7e, 9e et 13e. Deux formes, A (la tierce en bas) et B (la septième en bas), alternent sur un ii–V–I pour que les voix bougent à peine.',
    how: 'Main gauche seule d\'abord (registre du milieu, autour du Do central), avec la basse de l\'application. Puis ajoutez la fondamentale grave à la main gauche et le voicing à la main droite.',
    build(song) {
      const table = { 'maj7':[[4,7,11,14],[11,14,16,19]], 'maj9':[[4,7,11,14],[11,14,16,19]], '6':[[4,7,9,14],[9,14,16,19]], '6/9':[[4,7,9,14],[9,14,16,19]], 'm7':[[3,7,10,14],[10,14,15,19]], 'm9':[[3,7,10,14],[10,14,15,19]], 'm6':[[3,7,9,14],[9,14,15,19]], '7':[[4,9,10,14],[10,14,16,21]], '9':[[4,9,10,14],[10,14,16,21]], '13':[[4,9,10,14],[10,14,16,21]], '7b9':[[4,9,10,13],[10,13,16,21]], 'm7b5':[[3,6,10,12],[10,12,15,18]], '':[[4,7,11,14],[11,14,16,19]], 'm':[[3,7,10,14],[10,14,15,19]] };
      let prev = null; const seq = [], meas = [];
      song.chords.forEach((c, i) => {
        const T = table[c.q] || [[...new Set(CHORDS[c.q].iv.filter(x => x))].slice(0, 4)];
        const opts = [];
        T.forEach((ivs, k) => { for (let b = 36; b <= 72; b++) if (mod12(b) === mod12(c.root)) { const n = ivs.map(x => b + x); if (n[0] >= 50 && n[n.length - 1] <= 72) opts.push({ n, k }); } });
        const pick = prev ? opts.sort((a, b) => a.n.reduce((s, m, j) => s + Math.abs(m - (prev[j] ?? m)), 0) - b.n.reduce((s, m, j) => s + Math.abs(m - (prev[j] ?? m)), 0))[0] : opts.sort((a, b) => Math.abs(a.n[0] - 55) - Math.abs(b.n[0] - 55))[0];
        prev = pick.n;
        seq.push({ t: i * 8, midi: pick.n.concat([36 + mod12(c.root)]), d: 8 });
        meas.push({ name: c.name + (T.length > 1 ? (pick.k ? ' (B)' : ' (A)') : ''), root: c.root, q: c.q, rootName: rootName(c), rh: pick.n.filter(m => m >= 60), lh: [36 + mod12(c.root)].concat(pick.n.filter(m => m < 60)) });
      });
      return { html: `<div class="staffw">${grandStaff(measuresFromChords(meas), { perLine: 4, mw: 130 })}</div><p class="muted small">Ici la fondamentale grave est ajoutée pour l'écoute : avec un bassiste, on ne joue que le voicing.</p>`, seq, steps: 8, bpm: [60, 70, 80, 90, 100, 120] };
    }
  },
  {
    id: 'transpose', name: 'Transposer la grille', lvl: 'adv',
    why: 'Au piano, chaque tonalité a sa géographie (touches noires, doigtés). Transposer une grille connue est le meilleur moyen de penser en degrés (I, IV, V…) plutôt qu\'en noms d\'accords.',
    how: 'Jouez la grille dans les tonalités proposées, en suivant le cycle des quintes. Dites à voix haute les degrés pendant que vous jouez.',
    build(song) {
      const keys = [7, 5, 2, 10].map(d => mod12(song.key + d));
      const html = keys.map(k => {
        const d = mod12(k - song.key);
        const names = song.chords.map(c => noteName(c.root + d, [1, 3, 5, 8, 10].includes(mod12(song.key + d))) + c.name.replace(/^[A-G][#b]?/, '').replace(/\/[A-G][#b]?$/, ''));
        return `<div class="tr"><b>En ${D(noteName(k, [1, 3, 5, 8, 10].includes(k)))}</b> : ${names.map(n => esc(D(n))).join(' · ')}</div>`;
      }).join('');
      const seq = [];
      keys.forEach((k, ki) => { const d = mod12(k - song.key); const dd = d > 6 ? d - 12 : d; song.chords.forEach((c, i) => seq.push({ t: (ki * song.chords.length + i) * 8, midi: c.v.rh.map(m => m + dd).concat([c.v.lh[0] + dd]), d: 8 })); });
      return { html: `<p class="small">Grille d'origine : ${song.chords.map(c => esc(D(c.name))).join(' · ')} (degrés : ${song.chords.map(c => esc(c.rn)).join(' · ')})</p>${html}`, seq, steps: 8, bpm: [60, 70, 80, 90] };
    }
  }
];
export function exercisesFor(level) { return EXERCISES.filter(e => LV[e.lvl] <= LV[level]); }

const PKEY = K('progress');
export function getProgress() { try { return JSON.parse(localStorage.getItem(PKEY)) || {}; } catch { return {}; } }
export function saveProgress(id, data) {
  const p = getProgress();
  p[id] = Object.assign(p[id] || {}, data, { date: Date.now() });
  try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch {}
}
