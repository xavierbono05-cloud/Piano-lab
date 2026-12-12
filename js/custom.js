// « Ma grille » : lecture d'accords tapés par l'utilisateur, détection de la tonalité,
// analyse harmonique de chaque accord et idées de substitutions.
import { CHORDS, mod12, noteName, D } from './theory.js';
const nF = (r, f) => D(noteName(r, f));

const ROOTS = { C:0, D:2, E:4, F:5, G:7, A:9, B:11, DO:0, RE:2, 'RÉ':2, MI:4, FA:5, SOL:7, LA:9, SI:11 };
// Suffixes reconnus → qualité interne (du plus long au plus court)
const QUAL = [
  ['maj7#11','maj7#11'], ['Δ#11','maj7#11'], ['maj9','maj9'], ['Δ9','maj9'], ['M9','maj9'],
  ['m(maj7)','mMaj7'], ['mMaj7','mMaj7'], ['mmaj7','mMaj7'], ['mM7','mMaj7'], ['-Δ','mMaj7'],
  ['maj7','maj7'], ['Maj7','maj7'], ['Δ7','maj7'], ['M7','maj7'], ['7M','maj7'], ['Δ','maj7'],
  ['m7b5','m7b5'], ['m7♭5','m7b5'], ['-7b5','m7b5'], ['ø7','m7b5'], ['ø','m7b5'],
  ['dim7','dim7'], ['°7','dim7'], ['o7','dim7'], ['dim','dim'], ['°','dim'],
  ['7sus4','7sus4'], ['7sus','7sus4'], ['sus4','sus4'], ['sus2','sus2'], ['sus','sus4'],
  ['add9','add9'], ['add2','add9'], ['6/9','6/9'], ['69','6/9'],
  ['m11','m11'], ['-11','m11'], ['m9','m9'], ['-9','m9'], ['min7','m7'], ['m7','m7'], ['-7','m7'], ['m6','m6'], ['-6','m6'],
  ['min','m'], ['m','m'], ['-','m'],
  ['aug','aug'], ['+','aug'], ['7b9','7b9'], ['7♭9','7b9'], ['7#9','7#9'], ['7♯9','7#9'],
  ['13','13'], ['11','7sus4'], ['9','9'], ['7','7'], ['6','6'], ['5','5'], ['maj',''], ['M',''], ['','']
];

export function parseChord(tok) {
  const m = tok.match(/^(do|ré|re|mi|fa|sol|la|si|[A-Ga-g])([#♯b♭]?)(.*)$/i);
  if (!m) return null;
  let root = ROOTS[m[1].toUpperCase()];
  if (root === undefined) return null;
  if (m[2] === '#' || m[2] === '♯') root++;
  if (m[2] === 'b' || m[2] === '♭') root--;
  let rest = m[3];
  let bass = null;
  const slash = rest.match(/^(.*?)\/([A-Ga-g][#b]?)$/);
  if (slash && !rest.endsWith('6/9')) { rest = slash[1]; bass = slash[2]; }
  const hit = QUAL.find(([k]) => rest === k) || QUAL.find(([k]) => k && rest.startsWith(k));
  if (!hit || (hit[0] === '' && rest !== '')) return null;
  return { root: mod12(root), q: hit[1], bass, src: tok, flatSpelled: m[2] === 'b' || m[2] === '♭' };
}

// Texte → mesures. « | » sépare les mesures ; sans « | », un accord par mesure.
export function parseProgression(text) {
  const errors = [];
  const clean = text.replace(/[,;]/g, ' ').trim();
  if (!clean) return { bars: [], errors: ['Tapez au moins un accord.'] };
  const rawBars = clean.includes('|') ? clean.split('|') : clean.split(/\s+/);
  const bars = [];
  for (const rb of rawBars) {
    const toks = rb.trim().split(/\s+/).filter(Boolean);
    if (!toks.length) continue;
    const chs = [];
    for (const t of toks) {
      const c = parseChord(t);
      if (!c) errors.push(`« ${D(t)} » n'est pas reconnu`);
      else chs.push(c);
    }
    if (chs.length > 2) errors.push(`Mesure « ${rb.trim().split(/\s+/).map(D).join(" ")} » : 2 accords maximum par mesure, les suivants sont ignorés.`);
    if (chs.length) bars.push(chs.slice(0, 2));
  }
  if (bars.length > 32) { errors.push('32 mesures maximum.'); bars.length = 32; }
  return { bars, errors };
}

function family(q) {
  if (['7','9','13','7b9','7#9','7sus4'].includes(q)) return 'dom';
  if (['m','m7','m9','m11','m6','mMaj7'].includes(q)) return 'min';
  if (['m7b5','dim'].includes(q)) return 'hdim';
  if (q === 'dim7') return 'dim7';
  if (q === 'aug') return 'aug';
  return 'maj';
}
// Degrés attendus dans chaque mode : décalage → [familles acceptées, chiffrage, fonction, explication]
const EXPECT = {
  major: {
    0:[['maj'],'I','T','Tonique : le repos, la « maison ».'], 2:[['min'],'ii','SD','Sous-dominante : prépare la dominante.'],
    4:[['min'],'iii','T','Substitut de tonique (2 notes communes avec I).'], 5:[['maj'],'IV','SD','Sous-dominante : départ, ouverture.'],
    7:[['maj','dom'],'V','D','Dominante : tension qui veut revenir sur I.'], 9:[['min'],'vi','T','Relatif mineur : tonique plus sombre.'],
    11:[['hdim'],'vii°','D','Fonction de dominante (V7 sans fondamentale).']
  },
  minor: {
    0:[['min'],'i','T','Tonique mineure : le repos.'], 2:[['hdim'],'ii°','SD','Sous-dominante demi-diminuée.'],
    3:[['maj'],'bIII','T','Relatif majeur : couleur lumineuse.'], 5:[['min'],'iv','SD','Sous-dominante mineure.'],
    7:[['min','dom','maj'],'V','D','Dominante : tension vers i.'], 8:[['maj'],'bVI','SD','Sixième degré : couleur épique.'],
    10:[['maj','dom'],'bVII','D','Sous-tonique : cadence modale (rock, pop).']
  }
};

export function detectKey(flat) {
  let best = null;
  for (const mode of ['major', 'minor']) for (let k = 0; k < 12; k++) {
    let sc = 0, fit = 0;
    flat.forEach((c, i) => {
      const e = EXPECT[mode][mod12(c.root - k)];
      const f = family(c.q);
      if (e && e[0].includes(f)) { sc += 2; fit++; }
      else if (e) sc += 0.4;
    });
    const first = flat[0], last = flat[flat.length - 1];
    const tonicFam = mode === 'major' ? 'maj' : 'min';
    if (first.root === k && family(first.q) === tonicFam) sc += 1.6;
    if (last.root === k && family(last.q) === tonicFam) sc += 1.2;
    // une dominante qui se résout sur l'accord suivant désigne fortement la tonalité (cadence V7 → I)
    for (let i = 0; i + 1 < flat.length; i++) {
      const a = flat[i], b = flat[i + 1];
      if (family(a.q) === 'dom' && mod12(b.root - a.root) === 5 && b.root === k && family(b.q) === tonicFam) {
        sc += 1.5;
        const p = flat[i - 1]; // ii–V–I complet : indice encore plus fort
        if (p && ['min','hdim'].includes(family(p.q)) && mod12(a.root - p.root) === 5) sc += 2;
      }
    }
    if (mode === 'major') sc += 0.05;
    if (!best || sc > best.sc) best = { key: k, mode, sc, fit };
  }
  return best;
}

// Analyse : fonction et explication de chaque accord dans la tonalité détectée
export function analyze(bars) {
  const flat = bars.flat();
  const K = detectKey(flat);
  const outBars = bars.map(b => b.map(c => Object.assign({}, c)));
  const all = outBars.flat();
  all.forEach((c, i) => {
    const o = mod12(c.root - K.key), f = family(c.q);
    const next = all[(i + 1) % all.length];
    const e = EXPECT[K.mode][o];
    c.off = o;
    if (e && e[0].includes(f)) { c.deg = e[1]; c.fn = e[2]; c.why = e[3]; return; }
    if (f === 'dom' && next && mod12(next.root - c.root) === 5) {
      c.fn = 'sec'; c.why = `Dominante secondaire : elle se résout une quinte plus bas, sur ${nF(next.root, c.flatSpelled)}. C'est une mini-cadence V7 → I vers cet accord.`; c.deg = 'V7/…'; return;
    }
    if (f === 'dom' && next && mod12(next.root - c.root) === 11) {
      c.fn = 'tri'; c.why = 'Substitution tritonique : dominante placée un demi-ton au-dessus de l\'accord suivant (même triton que le V7 d\'origine).'; return;
    }
    if (f === 'dim7') { c.fn = 'pass'; c.why = 'Diminué : accord de passage chromatique, ou dominante sans fondamentale (un demi-ton sous l\'accord suivant).'; return; }
    if (K.mode === 'major') {
      const borrowed = { 5:['min','iv'], 8:['maj','bVI'], 10:['maj','bVII'], 3:['maj','bIII'], 2:['hdim','ii°'] }[o];
      if (borrowed && (borrowed[0] === f || (borrowed[1] === 'bVII' && f === 'dom'))) {
        c.fn = 'EMP'; c.deg = borrowed[1]; c.why = `Emprunt au mode mineur parallèle (${borrowed[1]}) : une couleur plus sombre dans une tonalité majeure.`; return;
      }
      if (o === 2 && f === 'maj') { c.fn = 'MOD'; c.why = 'II majeur : la note #4 évoque le mode lydien (ou c\'est la dominante de V).'; return; }
    } else if (o === 0 && f === 'maj') { c.fn = 'EMP'; c.why = 'Tonique majeure dans un morceau mineur : « tierce picarde », effet lumineux.'; return; }
    c.fn = 'x'; c.why = 'Accord hors de la tonalité : couleur chromatique ou passage vers une autre tonalité (modulation).';
  });
  const names = all.map(c => noteName(c.root, c.flatSpelled) + c.q);
  const inKey = all.filter(c => ['T','SD','D'].includes(c.fn)).length;
  const special = all.filter(c => !['T','SD','D'].includes(c.fn));
  const kName = nF(K.key, all[0].flatSpelled);
  const why = `Tonalité détectée : ${kName} ${K.mode === 'major' ? 'majeur' : 'mineur'}. ${inKey} accord(s) sur ${all.length} appartiennent à cette tonalité.` +
    (special.length ? ` Les autres apportent de la couleur : ${[...new Set(special.map(c => nF(c.root, c.flatSpelled) + c.q))].join(', ')} (voir leur rôle en touchant chaque accord).` : ' Grille entièrement diatonique : tout sonne « dans la gamme ».');
  return {
    method: 'custom', title: 'Ma grille', mode: K.mode, key: K.key, bars: outBars, why,
    tip: 'Touchez chaque accord pour voir son rôle et des idées de substitution. Essayez ensuite d\'en remplacer un pour entendre la différence.',
    src: names.join(' ')
  };
}

// Idées de substitutions pour un accord (affichées dans le détail)
export function substitutions(c, next, flat) {
  const n = (r, q) => nF(r, flat) + q;
  const f = family(c.q);
  const out = [];
  if (f === 'dom') {
    out.push({ name: nF(c.root + 6, true) + '7', why: 'Substitution tritonique : même triton, basse chromatique vers l\'accord suivant.' });
    out.push({ name: `${n(c.root + 7, 'm7')} → ${n(c.root, '7')}`, why: 'Précédez-le de son ii (« ii–V ») pour plus de mouvement.' });
    out.push({ name: n(c.root, '7sus4'), why: 'Version adoucie, sans triton : couleur néo-soul.' });
  } else if (f === 'maj') {
    out.push({ name: n(c.root + 9, 'm7'), why: 'Relatif mineur : 3 notes en commun, couleur plus douce.' });
    out.push({ name: n(c.root + 4, 'm7'), why: 'Accord de médiante : 3 notes communes, son plus flottant.' });
    out.push({ name: n(c.root, 'maj9'), why: 'Enrichi d\'une 9e : même fonction, son plus jazz.' });
  } else if (f === 'min') {
    out.push({ name: n(c.root + 3, 'maj7'), why: 'Relatif majeur : mêmes notes de base, couleur plus lumineuse.' });
    out.push({ name: n(c.root, 'm9'), why: 'Ajoutez la 9e : son néo-soul.' });
    out.push({ name: n(c.root, '7'), why: 'En majeur (dominante) : il « tire » vers l\'accord une quarte au-dessus.' });
  } else if (f === 'hdim') {
    out.push({ name: n(c.root + 3, 'm6'), why: 'Même notes vues autrement : m6 sur la tierce.' });
  }
  if (next && family(next.q) !== 'dom' && mod12(next.root - c.root) !== 5) {
    out.push({ name: `… ${n(next.root + 7, '7')}`, why: `Ajoutez une dominante secondaire en fin de mesure pour amener ${n(next.root, next.q)}.` });
  }
  return out.slice(0, 4);
}
