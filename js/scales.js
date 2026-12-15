// Toutes les gammes jouables sur un accord (ou sur toute une grille), avec leur couleur et quand les utiliser.
import { SCALES, CHORDS, mod12 } from './theory.js';

// Couleur sonore et usage de chaque gamme (relatif à la note de départ)
export const SCALE_INFO = {
  ionian:     { color:'Lumineuse, stable, « chanson »', when:'Sur l\'accord de tonique majeur (I). La note 4 (11) frotte avec la tierce : passez dessus sans vous y poser.' },
  lydian:     { color:'Rêveuse, flottante, « musique de film »', when:'Sur un accord majeur qui n\'est pas la tonique (IV surtout) ou un maj7#11. Le #4 donne l\'éclat.' },
  mixolydian: { color:'Majeure mais relâchée, rock et blues', when:'Sur les accords de septième de dominante (V7, I7 du blues). La b7 enlève le côté « sage » du majeur.' },
  dorian:     { color:'Mineure mais ouverte, funky, jazzy', when:'Sur un accord mineur qui n\'est pas la tonique (ii), ou en vamp funk / Herbie Hancock (Cantaloupe Island). La sixte majeure éclaire le mineur.' },
  aeolian:    { color:'Mineure naturelle, mélancolique', when:'Sur l\'accord de tonique mineur (i) ou le vi d\'une tonalité majeure.' },
  phrygian:   { color:'Sombre, hispanisante, tendue', when:'Sur le iii d\'une tonalité majeure, ou en metal. La b2 juste au-dessus de la fondamentale fait tout.' },
  locrian:    { color:'Instable, très sombre', when:'Sur les accords demi-diminués (m7♭5, ii° en mineur). Rarement en gamme « de base ».' },
  harmMin:    { color:'Orientale, classique, dramatique', when:'Sur la tonique mineure quand le V est majeur (V7 en mineur) : la sensible (7e majeure) tire vers la tonique.' },
  melMin:     { color:'Mineure moderne, jazz', when:'Sur un accord mineur majeur 7 (mMaj7) ou une tonique mineure jazz : mineur en bas, majeur en haut.' },
  phrygDom:   { color:'Espagnole, flamenco, orientale', when:'Sur le V majeur d\'une tonalité mineure (E7 en La mineur), ou sur l\'accord de tonique en flamenco.' },
  penta:      { color:'Simple, joyeuse, country-pop', when:'Sur un accord majeur, sans aucune fausse note possible. Le plus facile pour débuter sur du majeur.' },
  pentaMin:   { color:'Rock, blues, directe', when:'Sur un accord mineur, ou sur un accord de 7 / un accord de quinte (5) en blues-rock (la b3 contre la tierce majeure fait la « blue note »).' },
  bluesMin:   { color:'Blues, rugueuse, expressive', when:'Pentatonique mineure + la « blue note » (b5). Sur tout un blues, ou un accord mineur rock. Ne restez pas sur la b5 : glissez dessus.' },
  bluesMaj:   { color:'Blues joyeux, country, gospel', when:'Pentatonique majeure + b3 de passage. Sur un accord majeur ou de 7 en blues/country : très « B.B. King » en majeur.' },
  altered:    { color:'Très tendue, jazz moderne', when:'Sur un accord de 7 qui va se résoudre (V7 → I) : toutes les tensions (b9, #9, b5, #5) avant de retomber.' },
  dimHW:      { color:'Symétrique, tendue, jazz', when:'Sur un accord de 7♭9 ou un diminué 7 : alternance demi-ton / ton.' },
  lydDom:     { color:'Dominante brillante, jazz / bossa', when:'Sur un accord de 7 qui ne se résout pas vers une quinte plus bas (bVII7, II7, sous-tritonique).' },
  wholeTone:  { color:'Floue, irréelle (Debussy)', when:'Sur un accord augmenté ou un 7(#5) : six tons entiers, sans repère.' },
  harmMaj:    { color:'Majeure avec une couleur sombre', when:'Sur un accord majeur quand la grille emprunte le iv mineur (b6).' }
};

// Gammes complémentaires (non listées dans theory.js)
export const EXTRA = {
  lydDom:    { name:'Lydien dominant',     iv:[0,2,4,6,7,9,10] },
  wholeTone: { name:'Par tons',            iv:[0,2,4,6,8,10] },
  harmMaj:   { name:'Majeur harmonique',   iv:[0,2,4,5,7,8,11] }
};
export const ALL_SCALES = Object.assign({}, SCALES, EXTRA);

// Ordre d'essai (simple → coloré)
const ORDER = ['pentaMin','penta','bluesMin','bluesMaj','ionian','aeolian','dorian','mixolydian','lydian','phrygian','harmMin','melMin','phrygDom','locrian','lydDom','altered','dimHW','wholeTone','harmMaj'];
const SIMPLE = ['penta','pentaMin','bluesMin','bluesMaj'];
const BLUESY = ['blues','rock','funk','country','neosoul','gospel','punk','metal','lofi','afro','reggae'];

// Notes qui contredisent un intervalle de l'accord si l'intervalle manque dans la gamme
const CONFLICT = { 7:[6,8], 10:[11], 11:[10], 9:[8,10], 2:[1], 1:[2], 5:[4,6], 6:[5,7], 8:[7] };

// La gamme (iv, relatifs à la fondamentale de l'accord) est-elle jouable sur l'accord ?
function fits(scaleIv, q, sk) {
  const ch = CHORDS[q]; if (!ch) return false;
  const tones = [...new Set(ch.iv.map(i => i % 12))];
  const set = new Set(scaleIv);
  // notes de passage des gammes blues (b5 de la gamme blues, b3 du blues majeur) : tolérées
  if (sk === 'bluesMin' && tones.includes(7)) set.delete(6);
  if (sk === 'bluesMaj' && tones.includes(4)) set.delete(3);
  // une gamme qui contient l'autre tierce, ou l'autre quinte, contredit l'accord
  const CLASH = { 3:[4], 4:[3], 6:[7], 8:[7] };
  // accord de 7 de dominante : #9 (b3), b5 et #5 sont des tensions admises (gammes altérée, diminuée)
  const dom = tones.includes(4) && tones.includes(10);
  for (const t of tones) if (set.has(t) && (CLASH[t] || []).some(x => set.has(x) && !tones.includes(x) && !(dom && x === 3))) return false;
  if (!set.has(0)) return false;
  for (const t of tones) {
    if (t === 0 || set.has(t)) continue;
    if (t === 3 || t === 4) return false;        // la tierce fait l'accord : obligatoire
    if (dom && t === 7) continue;                 // quinte altérée admise sur une dominante
    const conf = CONFLICT[t] || [];
    // note de l'accord absente de la gamme : acceptable seulement si aucune note voisine ne la contredit
    if (conf.some(x => set.has(x) && !tones.includes(x))) return false;
  }
  return true;
}
// Exception « blue note » : pentatonique mineure / blues sur un accord majeur ou de 7 dans les styles bluesy
function bluesException(sk, q, style) {
  if (!['pentaMin','bluesMin'].includes(sk)) return false;
  if (!['', '7', '9', '13', '7#9', '5', '6'].includes(q)) return false;
  return BLUESY.includes(style) || q === '7#9';
}

function keyScalePcs(song, keyScale) {
  if (!keyScale) return null;
  const iv = (ALL_SCALES[keyScale] || SCALES.ionian).iv;
  const pcs = new Set(iv.map(i => mod12(song.key + i)));
  if (song.mode === 'minor') pcs.add(mod12(song.key + 11)); // sensible (V majeur) : fait partie du langage mineur
  return pcs;
}

// Liste des gammes valables pour un accord, la conseillée en premier.
// Chaque entrée : { sk, tonic, name, iv, tags:[], color, when, out:[pcs hors tonalité] }
export function scaleOptions(c, song, recommended, keyScale, max = 6) {
  const kp = keyScalePcs(song, keyScale);
  const list = [];
  for (const sk of ORDER) {
    const sc = ALL_SCALES[sk];
    const ok = fits(sc.iv, c.q, sk) || bluesException(sk, c.q, song.style);
    if (!ok && sk !== recommended) continue;
    const pcs = sc.iv.map(i => mod12(c.root + i));
    const out = kp ? pcs.filter(p => !kp.has(p)) : [];
    let score = SIMPLE.includes(sk) ? 2 : 0;
    score += kp ? (out.length === 0 ? 3 : out.length === 1 ? 1 : -out.length) : 0;
    if (bluesException(sk, c.q, song.style) && !fits(sc.iv, c.q, sk)) score -= 1;
    if (['altered','dimHW','wholeTone','lydDom','harmMaj','locrian'].includes(sk) && song.level === 'deb') score -= 4;
    if (sk === recommended) score += 100;
    list.push({ sk, tonic: c.root, name: sc.name, iv: sc.iv, out, score,
      tags: [sk === recommended ? 'Conseillée' : null, SIMPLE.includes(sk) ? 'Facile' : null,
        kp && out.length === 0 ? 'Dans la tonalité' : null,
        bluesException(sk, c.q, song.style) && !fits(sc.iv, c.q, sk) ? 'Blue note' : null].filter(Boolean),
      color: SCALE_INFO[sk]?.color || '', when: SCALE_INFO[sk]?.when || '' });
  }
  // une seule gamme blues/penta mineure si elles se ressemblent trop ? on garde tout, triées
  list.sort((a, b) => b.score - a.score);
  return list.slice(0, max);
}

// Gammes pour toute la grille (même tonique) : combien d'accords chacune couvre
export function gridScaleOptions(song, mainScale, max = 6) {
  if (!mainScale) return [];
  const cands = song.mode === 'minor'
    ? ['aeolian','pentaMin','bluesMin','dorian','harmMin','melMin','phrygian','phrygDom']
    : ['ionian','penta','bluesMaj','mixolydian','lydian','pentaMin','bluesMin'];
  if (!cands.includes(mainScale)) cands.unshift(mainScale);
  const uniq = [];
  for (const c of song.chords) if (!uniq.some(u => u.root === c.root && u.q === c.q)) uniq.push(c);
  const res = [];
  for (const sk of cands) {
    const sc = ALL_SCALES[sk];
    const pcs = new Set(sc.iv.map(i => mod12(song.key + i)));
    let ok = 0; const bad = [];
    for (const c of uniq) {
      const rel = [...pcs].map(p => mod12(p - c.root));
      const blue = ['pentaMin', 'bluesMin'].includes(sk) && BLUESY.includes(song.style) && ['7', '9', '13', '5', '7#9'].includes(c.q);
      if (pcs.has(c.root) && (fits(rel, c.q, sk) || blue)) ok++; else bad.push(c.name);
    }
    const cover = ok / uniq.length;
    if (sk !== mainScale && cover < 0.5 && !SIMPLE.includes(sk)) continue;
    if (SIMPLE.includes(sk) && cover < 0.25) continue;
    res.push({ sk, tonic: song.key, name: sc.name, iv: sc.iv, cover, ok, bad, total: uniq.length, main: sk === mainScale,
      color: SCALE_INFO[sk]?.color || '', when: SCALE_INFO[sk]?.when || '' });
  }
  res.sort((a, b) => (b.main - a.main) || (SIMPLE.includes(b.sk) - SIMPLE.includes(a.sk)) || (b.cover - a.cover));
  return res.slice(0, max);
}
