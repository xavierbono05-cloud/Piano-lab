// Générateurs de progressions. Plusieurs approches harmoniques réelles :
// grilles célèbres, grammaire des fonctions tonales, chaînes de Markov,
// réharmonisation jazz, emprunts modaux, transformations néo-riemanniennes, vamps modaux.
import { mod12, CHORDS as CHORD_Q } from './theory.js';

const rnd = a => a[Math.floor(Math.random() * a.length)];
const chance = p => Math.random() < p;
function weighted(obj) {
  const entries = Object.entries(obj);
  let t = entries.reduce((a, [, w]) => a + w, 0), r = Math.random() * t;
  for (const [k, w] of entries) { if ((r -= w) <= 0) return k; }
  return entries[0][0];
}

// Degrés diatoniques (décalage en demi-tons, qualité en accords de septième)
const DIA = {
  major: { I:[0,'maj7'], ii:[2,'m7'], iii:[4,'m7'], IV:[5,'maj7'], V:[7,'7'], vi:[9,'m7'], 'vii°':[11,'m7b5'] },
  minor: { i:[0,'m7'], 'ii°':[2,'m7b5'], bIII:[3,'maj7'], iv:[5,'m7'], v:[7,'m7'], V:[7,'7'], bVI:[8,'maj7'], bVII:[10,'7'] }
};

// Rôle harmonique d'un degré
const ROLE = {
  major: { I:['T','Tonique : le point de repos, la « maison ».'], ii:['SD','Sous-dominante : prépare la dominante, crée un départ.'],
    iii:['T','Substitut de tonique (partage 2 notes avec I) : repos plus doux.'], IV:['SD','Sous-dominante : éloignement, ouverture.'],
    V:['D','Dominante : tension maximale (triton 3–7) qui veut revenir sur I.'], vi:['T','Relatif mineur : tonique « triste », substitut de I.'],
    'vii°':['D','Fonction de dominante (c\'est un V7 sans fondamentale).'] },
  minor: { i:['T','Tonique mineure : le repos.'], 'ii°':['SD','Sous-dominante demi-diminuée : prépare le V.'], bIII:['T','Relatif majeur : couleur lumineuse dans le mineur.'],
    iv:['SD','Sous-dominante mineure : sombre, mélancolique.'], v:['D','Dominante mineure (modale) : tension faible, son « éolien ».'],
    V:['D','Dominante majeure (vient du mineur harmonique) : vraie tension vers i.'], bVI:['SD','Sixième degré : grande couleur épique.'], bVII:['D','Sous-tonique : remplace le V en rock/pop, cadence modale.'] }
};

function C(off, q, fn, why, extra = {}) { return Object.assign({ off: mod12(off), q, fn, why }, extra); }
function dia(mode, deg, why) {
  const [off, q] = DIA[mode][deg];
  const [fn, txt] = ROLE[mode][deg];
  return C(off, q, fn, why || txt, { deg });
}

// ---------------------------------------------------------------- 1. Grilles célèbres
// Chaque grille : nom, mode, styles, mesures (tableau de mesures, chaque mesure = 1 ou 2 accords en degrés)
// Notation : "ii" = degré diatonique ; "V7/ii" = dominante secondaire ; "bVII7" etc. via table EXTRA.
const EXTRA = {
  'bVII':[10,'maj7','EMP','Emprunt au mode mixolydien/mineur : bVII donne un son rock « ouvert ».'],
  'bVII7':[10,'7','EMP','bVII7 « backdoor » : dominante détournée qui résout aussi sur I.'],
  'bVI':[8,'maj7','EMP','Emprunt au mineur parallèle : bVI apporte un côté épique/cinéma.'],
  'bIII':[3,'maj7','EMP','Emprunt au mineur parallèle : bIII, couleur rock/blues.'],
  'iv':[5,'m7','EMP','iv mineur emprunté au mineur parallèle : nostalgie, très utilisé en ballade.'],
  'I7':[0,'7','blues','I7 : en blues, même la tonique est un accord de septième. La 7e mineure (b7) donne la couleur « bluesy ».'],
  'IV7':[5,'7','blues','IV7 : en blues, tous les accords sont des septièmes de dominante.'],
  'V7':[7,'7','D','Dominante : tension qui ramène vers I.'],
  'II7':[2,'7','sec','II7 = V7/V : dominante secondaire, elle « tire » vers le V.'],
  'III7':[4,'7','sec','III7 = V7/vi : dominante secondaire qui tire vers vi.'],
  'VI7':[9,'7','sec','VI7 = V7/ii : dominante secondaire qui tire vers ii.'],
  'bII7':[1,'7','tri','bII7 : substitution tritonique du V7 (même triton, basse chromatique).'],
  '#i°7':[1,'dim7','pass','Diminué de passage : basse chromatique entre I et ii.'],
  'i':[0,'m7','T','Tonique mineure.'], 'IV9':[5,'9','D','IV9 dorien : l\'accord majeur sur le 4e degré typique du mode dorien.'],
  'I9':[0,'9','T','Accord de tonique « dominant » : couleur funk/mixolydienne.'],
  'V7b9':[7,'7b9','D','Dominante avec b9 (mineur harmonique) : tension expressive vers i.'],
  'bII':[1,'maj7','EMP','bII : accord napolitain/phrygien, la couleur flamenco par excellence.'],
  'Imaj7#11':[0,'maj7#11','T','Tonique lydienne : la #11 rend l\'accord aérien.'],
  'II':[2,'7','MOD','II majeur : l\'accord qui révèle le mode lydien (#4).'],
  'iii7':[4,'m7','T','iii : substitut de tonique.'],
  'Iph':[0,'','T','Centre phrygien dominant : accord majeur sur la tonique, couleur espagnole.'],
  'bIIIph':[3,'','EMP','bIII : 3e degré du mode phrygien, passage de la basse descendante.'],
  'sus':[7,'7sus4','D','V7sus4 : dominante adoucie, sans triton marqué.']
};
const ROFF = { I:0, II:2, III:4, IV:5, V:7, VI:9, VII:11 };
const GEN_WHY = {
  T:'Fonction de tonique : repos.', SD:'Fonction de sous-dominante : départ, éloignement.', D:'Fonction de dominante : tension vers la tonique.',
  EMP:'Degré abaissé, emprunté à un mode voisin : couleur modale.', sec:'Accord de septième hors gamme : dominante secondaire qui tire vers l\'accord situé une quinte plus bas.',
  pass:'Accord de passage chromatique.', tri:'Substitution tritonique.', blues:'Septième de dominante typique du blues.'
};
// Notation générique « degré:qualité », ex. « bVI:5 », « i:m6 », « #iv:dim7 »
function parseGeneric(mode, s) {
  let [r, q] = s.split(':');
  let slash = null;
  if (q.includes('/') && q !== '6/9') { const k = q.lastIndexOf('/'); slash = +q.slice(k + 1); q = q.slice(0, k); }
  const m = r.match(/^(b|#)?([ivIV]+)$/);
  if (!m || CHORD_Q[q] === undefined) throw new Error('degré inconnu ' + s);
  let off = ROFF[m[2].toUpperCase()] + (m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0);
  off = mod12(off);
  const dmaj = { 0:'T', 2:'SD', 4:'T', 5:'SD', 7:'D', 9:'T', 11:'D' }, dmin = { 0:'T', 2:'SD', 3:'T', 5:'SD', 7:'D', 8:'SD', 10:'D' };
  let fn = (mode === 'minor' ? dmin : dmaj)[off] || 'EMP';
  const dom = ['7','9','13','7b9','7#9'].includes(q);
  if (q === 'dim7') fn = 'pass';
  else if (dom && off !== 7 && !(mode === 'minor' && off === 10) && fn !== 'EMP') fn = 'sec';
  if (mode === 'major' && ['m','m6','m7','m9'].includes(q) && off === 5) fn = 'EMP';
  // explication : rôle diatonique si connu, sinon texte générique
  const key = Object.keys(DIA[mode]).find(k => DIA[mode][k][0] === off);
  const why = key && fn !== 'sec' && fn !== 'pass' ? ROLE[mode][key][1] : GEN_WHY[fn];
  const c = C(off, q, fn, why, { deg: r });
  if (slash !== null) c.slash = slash;
  return c;
}
function parseDeg(mode, s) {
  if (s.includes(':')) return parseGeneric(mode, s);
  if (s.includes('/')) {
    // dominante secondaire, ex. "V7/ii"
    const tgt = s.split('/')[1];
    const base = (DIA[mode][tgt] || DIA.major[tgt] || [0])[0];
    return C(base + 7, '7', 'sec', `Dominante secondaire de ${tgt} : elle crée une mini-cadence vers ${tgt}.`, { deg: s });
  }
  if (EXTRA[s]) { const [o, q, f, w] = EXTRA[s]; return C(o, q, f, w, { deg: s }); }
  if (DIA[mode][s]) return dia(mode, s);
  if (DIA.major[s]) return dia('major', s);
  throw new Error('degré inconnu ' + s);
}

export const LIBRARY = [
  // POP / ROCK / FOLK
  { id:'axis', name:'Axe pop I–V–vi–IV', mode:'major', styles:['pop','rock','ballade','classique','reggae'], bars:[['I'],['V'],['vi'],['IV']],
    why:'La grille la plus utilisée de la pop : on part de la tonique, on monte à la dominante, on « tombe » sur le relatif mineur puis la sous-dominante ramène au début.',
    tip:'Repère que vi et I partagent deux notes : passez d\'un accord à l\'autre en ne bougeant qu\'un doigt quand c\'est possible.' },
  { id:'sad', name:'Variante mélancolique vi–IV–I–V', mode:'major', styles:['pop','ballade','rock','classique'], bars:[['vi'],['IV'],['I'],['V']],
    why:'Même accords que l\'axe pop mais commencés sur vi : l\'oreille entend un centre mineur, d\'où le côté mélancolique.', tip:'Comparez les deux ordres : mêmes accords, émotion différente. C\'est le rôle du point de départ.' },
  { id:'doowop', name:'Années 50 I–vi–IV–V', mode:'major', styles:['pop','ballade','rock'], bars:[['I'],['vi'],['IV'],['V']],
    why:'Cycle T → T (relatif) → SD → D : un parcours fonctionnel complet en 4 mesures.', tip:'Jouez la basse descendante I–vi (Do–La) puis montante IV–V (Fa–Sol).' },
  { id:'canon', name:'Canon (basse descendante)', mode:'major', styles:['pop','ballade','classique'], bars:[['I'],['V'],['vi'],['iii'],['IV'],['I'],['IV'],['V']],
    why:'Basse qui descend par degrés conjoints (1-7-6-5-4-3-4-5) : chaque accord est harmonisé au-dessus de cette ligne.', tip:'Faites entendre la basse : pouce sur la fondamentale, puis les doigts sur les cordes aiguës.' },
  { id:'mixo', name:'Rock mixolydien I–bVII–IV–I', mode:'major', styles:['rock','pop','blues'], bars:[['I'],['bVII'],['IV'],['I']],
    why:'bVII–IV–I est une « cadence double plagale » : on arrive sur I par quartes descendantes, sans jamais utiliser le V. Son très rock classique.',
    tip:'Sur la Les Paul, jouez en power chords et laissez sonner sur les temps 1.' },
  { id:'aeol', name:'Épique éolien i–bVI–bVII–i', mode:'minor', styles:['rock','pop','ballade'], bars:[['i'],['bVI'],['bVII'],['i']],
    why:'Cadence éolienne : bVI–bVII–i monte par tons vers la tonique mineure. Très utilisée en rock et musique de film.', tip:'Improvisez avec la pentatonique mineure : elle colle aux trois accords.' },
  { id:'andal', name:'Cadence andalouse i–bVII–bVI–V', mode:'minor', styles:['flamenco','rock','ballade'], bars:[['i'],['bVII'],['bVI'],['V']],
    why:'Basse qui descend de 4 notes (La–Sol–Fa–Mi) jusqu\'à un V majeur : c\'est la signature du flamenco (mode phrygien sur le V).',
    tip:'Sur le dernier accord, jouez la gamme phrygienne dominante : c\'est la couleur espagnole.' },
  { id:'plagal', name:'Ballade avec iv emprunté', mode:'major', styles:['ballade','pop','classique'], bars:[['I'],['IV'],['iv'],['I']],
    why:'IV puis iv (mineur) : une seule note descend d\'un demi-ton (La → Lab en Do). C\'est l\'emprunt modal le plus émouvant.', tip:'Isolez la note qui change entre IV et iv, c\'est elle qui donne l\'émotion.' },
  // BLUES
  { id:'blues12', name:'Blues 12 mesures', mode:'major', styles:['blues','rock','funk'], bars:[['I7'],['I7'],['I7'],['I7'],['IV7'],['IV7'],['I7'],['I7'],['V7'],['IV7'],['I7'],['V7']],
    why:'La forme fondatrice : 4 mesures sur I, 2 sur IV, 2 sur I, puis le « turnaround » V–IV–I–V qui relance la grille.', tip:'Comptez les mesures à voix haute au début : la forme doit devenir automatique.' },
  { id:'bluesQC', name:'Blues 12 mesures « quick change »', mode:'major', styles:['blues','jazz'], bars:[['I7'],['IV7'],['I7'],['I7'],['IV7'],['IV7'],['I7'],['VI7'],['ii'],['V7'],['I7','VI7'],['ii','V7']],
    why:'Le IV7 dès la mesure 2 (quick change), et un turnaround jazz I–VI7–ii–V à la fin. Pont entre blues et jazz.', tip:'Remarquez le VI7 : c\'est une dominante secondaire qui mène au ii.' },
  { id:'blues8', name:'Blues 8 mesures', mode:'major', styles:['blues','ballade'], bars:[['I7'],['V7'],['IV7'],['IV7'],['I7'],['V7'],['I7','IV7'],['I7','V7']],
    why:'Forme plus courte et plus mobile que le 12 mesures, typique des blues lents.', tip:'Travaillez les changements sur le temps 3 des deux dernières mesures.' },
  { id:'mblues', name:'Blues mineur', mode:'minor', styles:['blues','jazz','rock'], bars:[['i'],['i'],['i'],['i'],['iv'],['iv'],['i'],['i'],['bVI'],['V'],['i'],['V']],
    why:'Le blues en mineur : iv mineur au lieu de IV7, et bVI–V pour la tension finale.', tip:'Improvisez en pentatonique mineure, ajoutez la 9e sur l\'accord bVI.' },
  // JAZZ
  { id:'251', name:'ii–V–I majeur', mode:'major', styles:['jazz','bossa','neosoul'], bars:[['ii'],['V'],['I'],['I']],
    why:'La cadence du jazz : la fondamentale descend par quintes (Ré–Sol–Do), et les septièmes de chaque accord deviennent les tierces du suivant.',
    tip:'Jouez seulement les tierces et septièmes (« guide tones ») : elles se déplacent d\'un demi-ton au plus.' },
  { id:'251m', name:'ii–V–i mineur', mode:'minor', styles:['jazz','bossa'], bars:[['ii°'],['V7b9'],['i'],['i']],
    why:'Version mineure : ii demi-diminué, V7b9 (mineur harmonique), arrivée sur i.', tip:'Sur le V7b9, la b9 descend sur la quinte de i : chantez-la.' },
  { id:'turn', name:'Turnaround I–vi–ii–V', mode:'major', styles:['jazz','bossa','pop'], bars:[['I','vi'],['ii','V'],['I','vi'],['ii','V']],
    why:'Le « rhythm changes » simplifié : un cycle de quintes (vi–ii–V–I) qui tourne en boucle.', tip:'Remplacez vi par VI7 (dominante secondaire) pour plus de tension.' },
  { id:'cycle', name:'Cycle des quintes diatonique', mode:'major', styles:['jazz','bossa','ballade'], bars:[['I'],['IV'],['vii°'],['iii'],['vi'],['ii'],['V'],['I']],
    why:'Toutes les fondamentales descendent de quinte (ou montent de quarte) à travers les 7 degrés. C\'est le mouvement le plus « naturel » de l\'harmonie tonale.',
    tip:'C\'est l\'enchaînement de base de nombreux standards : apprenez-le dans plusieurs tonalités.' },
  { id:'royal', name:'« Royal road » IV–III7–vi–I7', mode:'major', styles:['neosoul','jazz','pop'], bars:[['IV'],['III7'],['vi'],['I7']],
    why:'IVmaj7 → III7 (dominante secondaire de vi) → vi → I7 (dominante secondaire de IV) : la boucle se relance toute seule.',
    tip:'Repérez les deux dominantes secondaires et leurs cibles.' },
  // BOSSA
  { id:'bossa1', name:'Bossa I–II7–ii–bII7', mode:'major', styles:['bossa','jazz'], bars:[['I'],['I'],['II7'],['II7'],['ii'],['bII7'],['I'],['bII7']],
    why:'II7 (V/V) amène ii, puis bII7 remplace le V7 par substitution tritonique : basse chromatique Ré–Réb–Do.',
    tip:'Jouez la basse au pouce sur 1 et 3, les accords syncopés aux doigts.' },
  { id:'bossa2', name:'Bossa mineure i–iv–V7b9', mode:'minor', styles:['bossa','jazz'], bars:[['i'],['i'],['iv'],['iv'],['ii°'],['V7b9'],['i'],['V7b9']],
    why:'Mineur avec la sous-dominante iv, puis ii°–V7b9 pour revenir à i : couleur saudade.', tip:'Sur i, essayez la sixte (m6) : son typique bossa.' },
  // FUNK / NEO-SOUL / REGGAE
  { id:'funk1', name:'Vamp dorien i7–IV9', mode:'minor', styles:['funk','neosoul'], bars:[['i'],['i'],['IV9'],['IV9']],
    why:'Le mode dorien : mineur avec une 6te majeure. L\'accord IV9 contient cette 6te, il révèle le mode.', tip:'Cocotte en doubles croches, main droite qui ne s\'arrête jamais.' },
  { id:'funk2', name:'Funk mixolydien I9–bVII–IV', mode:'major', styles:['funk','rock'], bars:[['I9'],['I9'],['bVII','IV'],['I9']],
    why:'Accord de tonique « dominant » (I9) et emprunts bVII–IV : le centre tonal est fort sans cadence classique.', tip:'Jouez les petits accords sur les cordes aiguës, très courts.' },
  { id:'neo1', name:'Néo-soul IVmaj7–iii7–ii7–I', mode:'major', styles:['neosoul','jazz','pop'], bars:[['IV'],['iii7'],['ii'],['I']],
    why:'Descente diatonique par degrés conjoints, accords de septième enrichis : son doux et « glissant ».', tip:'Faites glisser les voicings sur le manche plutôt que de changer de forme.' },
  { id:'neo2', name:'Néo-soul ii–V sus–I', mode:'major', styles:['neosoul','funk'], bars:[['ii'],['sus'],['I'],['vi']],
    why:'La dominante sus4 adoucit la tension : la 4te remplace la tierce, pas de triton.', tip:'Jouez avec le pouce sur la basse et des accords legato.' },
  { id:'reg1', name:'Reggae I–IV–V–IV', mode:'major', styles:['reggae','pop'], bars:[['I'],['IV'],['V'],['IV']],
    why:'Trois accords majeurs, mais le reggae met l\'accent sur les contretemps (« skank »).', tip:'Accords très courts sur les temps 2 et 4, main gauche qui relâche aussitôt.' },
  { id:'reg2', name:'Reggae mineur i–iv', mode:'minor', styles:['reggae','funk'], bars:[['i'],['i'],['iv'],['iv']],
    why:'Deux accords mineurs, tout est dans le groove.', tip:'Étouffez les cordes de la main gauche juste après chaque accord.' },
  // FLAMENCO
  { id:'flam1', name:'Soleá phrygienne I–bII–I', mode:'major', scale:'phrygDom', styles:['flamenco'], bars:[['Iph'],['bII'],['bII'],['Iph']],
    why:'Le mode phrygien dominant : l\'accord bII, un demi-ton au-dessus du centre, puis le retour sur l\'accord majeur central. C\'est le cœur du flamenco (Mi–Fa–Mi).',
    tip:'Rasgueado sur les accords, et laissez sonner les cordes à vide si vous êtes en Mi.' },
  { id:'flam2', name:'Flamenco iv–bIII–bII–I', mode:'major', scale:'phrygDom', styles:['flamenco'], bars:[['iv'],['bIIIph'],['bII'],['Iph']],
    why:'La cadence andalouse vue depuis son point d\'arrivée : la basse descend La–Sol–Fa–Mi (en Mi). On entend le dernier accord comme le centre.',
    tip:'En Mi, cette grille se joue avec Lam–Sol–Fa–Mi en position ouverte : parfait sur une nylon.' },
  // COUNTRY / AMERICANA
  { id:'cty1', name:'Country I–IV–V (boom-chick)', mode:'major', styles:['country','pop','classique'], bars:[['I:'],['I:'],['IV:'],['I:'],['I:'],['I:'],['V:7'],['I:']],
    why:'Trois accords, mais la basse alternée (fondamentale puis quinte) et les grattés sur les temps 2 et 4 font tout le style.', tip:'Alternez la basse avec le pouce ou le médiator : corde grave sur 1, autre corde grave sur 3.' },
  { id:'cty2', name:'Americana I–IV–II7–V7', mode:'major', styles:['country','pop','classique','chanson'], bars:[['I:'],['IV:'],['II:7'],['V:7']],
    why:'Le II7 (au lieu de ii) est la dominante du V : il crée une petite montée de tension très typique de la country et du ragtime.', tip:'Écoutez la tierce de II7 (Fa# en Do) : elle monte d\'un demi-ton vers la fondamentale du V.' },
  { id:'cty3', name:'Bluegrass I–IV–I–V–I', mode:'major', styles:['country','celtic'], bars:[['I:'],['IV:'],['I:'],['V:'],['I:'],['IV:'],['I:','V:'],['I:']],
    why:'Forme courte et rapide : tonique, sous-dominante, dominante, avec un changement sur la 2e moitié de l\'avant-dernière mesure.', tip:'Travaillez au métronome : le bluegrass se joue vite mais très régulier.' },
  // GOSPEL / SOUL
  { id:'gos1', name:'Gospel avec diminué de passage', mode:'major', styles:['gospel','neosoul','jazz'], bars:[['I:maj7'],['I:7'],['IV:maj7'],['#iv:dim7'],['I:maj7'],['vi:m7'],['ii:m7'],['V:7sus4']],
    why:'I7 transforme la tonique en dominante de IV ; puis #IV°7 fait monter la basse chromatiquement de IV vers la quinte. Sonorité d\'église et de soul.', tip:'Faites entendre la basse : Do – Do – Fa – Fa# – Sol (sur I/5).' },
  { id:'gos2', name:'Soul vi–ii–V–I', mode:'major', styles:['gospel','neosoul','pop'], bars:[['vi:m7'],['ii:m7'],['V:7'],['I:maj7'],['vi:m7'],['ii:m9'],['V:13'],['I:6/9']],
    why:'Le cycle des quintes vi–ii–V–I, enrichi (9e, 13e, 6/9) à la deuxième occurrence : même chemin, couleur plus riche.', tip:'Comparez les deux moitiés : mêmes fonctions, voicings différents.' },
  { id:'gos3', name:'Plagale gospel IV–iv–I', mode:'major', styles:['gospel','ballade','pop'], bars:[['I:'],['I:7'],['IV:'],['iv:m6'],['I:'],['vi:m7'],['IV:'],['I:']],
    why:'La cadence « Amen » IV → I, rendue plus émouvante par le iv mineur emprunté juste avant de conclure.', tip:'Sur iv6, la note qui descend d\'un demi-ton (La → Lab en Do) est la clé de l\'émotion.' },
  // METAL
  { id:'met1', name:'Riff éolien i–bVI–bVII', mode:'minor', styles:['metal','rock','punk'], bars:[['i:5'],['i:5'],['bVI:5'],['bVII:5']],
    why:'Le mineur naturel en power chords : bVI et bVII remplacent la dominante, son sombre et puissant.', tip:'Palm mute sur la tonique, accords ouverts sur bVI et bVII pour le contraste.' },
  { id:'met2', name:'Phrygien metal i–bII', mode:'minor', scale:'phrygian', styles:['metal','flamenco','cinema'], bars:[['i:5'],['bII:5'],['i:5'],['bII:5']],
    why:'Le demi-ton entre i et bII est la marque du mode phrygien : tension menaçante, utilisée par le thrash et le metal moderne.', tip:'Riff en croches sur la corde grave à vide, accents sur bII.' },
  { id:'met3', name:'Le triton (diabolus in musica)', mode:'minor', scale:'bluesMin', styles:['metal','rock'], bars:[['i:5'],['i:5'],['bV:5'],['i:5']],
    why:'L\'intervalle de triton (3 tons) entre i et bV est l\'intervalle le plus instable : il a fondé le son du heavy metal.', tip:'Jouez lentement et laissez la saturation faire vibrer le triton.' },
  { id:'met4', name:'Mineur harmonique i–bVI–V', mode:'minor', scale:'harmMin', styles:['metal','cinema','flamenco'], bars:[['i:m'],['bVI:'],['V:'],['V:7']],
    why:'Le V majeur vient du mineur harmonique (sensible à un demi-ton de la tonique) : son néo-classique.', tip:'Improvisez avec le mineur harmonique : écoutez la seconde augmentée entre la 6te et la 7e.' },
  // PUNK
  { id:'pun1', name:'Pop-punk I–V–vi–IV', mode:'major', styles:['punk','pop','rock'], bars:[['I:5'],['V:5'],['vi:5'],['IV:5']],
    why:'L\'axe pop en power chords et en croches rapides : énergie maximale.', tip:'Tout en coups vers le bas, avant-bras relâché.' },
  { id:'pun2', name:'Punk I–IV–V', mode:'major', styles:['punk','rock'], bars:[['I:5'],['I:5'],['IV:5'],['V:5']],
    why:'Trois accords, la base du rock\'n\'roll et du punk.', tip:'Gardez la main droite en croches régulières même pendant les changements.' },
  { id:'pun3', name:'Punk mineur i–bVI–bIII–bVII', mode:'minor', styles:['punk','metal','rock','cinema'], bars:[['i:5'],['bVI:5'],['bIII:5'],['bVII:5']],
    why:'Grille mineure épique : aucun accord de dominante, uniquement des degrés du mineur naturel.', tip:'Les quatre power chords tiennent sur deux cordes graves : changements rapides.' },
  // MANOUCHE
  { id:'man1', name:'Grille manouche mineure i6–iv6–V7', mode:'minor', styles:['swing','jazz','chanson'], bars:[['i:m6'],['i:m6'],['iv:m6'],['iv:m6'],['V:7'],['V:7'],['i:m6'],['i:m6']],
    why:'La couleur du jazz manouche : accords mineurs avec sixte (m6) et dominante simple. La sixte majeure sur un accord mineur donne ce son « tzigane ».', tip:'La « pompe » : basse sur 1 et 3, accord court étouffé sur 2 et 4.' },
  { id:'man2', name:'Pompe majeure I6–VI7–ii7–V7', mode:'major', styles:['swing','jazz','chanson'], bars:[['I:6'],['VI:7'],['ii:m7'],['V:7']],
    why:'Turnaround avec VI7 (dominante secondaire vers ii). L\'accord de tonique est joué en 6 plutôt qu\'en maj7 : typique du swing.', tip:'Pompe : temps 2 et 4 très courts, main gauche qui relâche.' },
  { id:'man3', name:'Diminué de passage I6–#i°7–ii7–V7', mode:'major', styles:['swing','jazz','gospel'], bars:[['I:6','#i:dim7'],['ii:m7','V:7'],['I:6','#i:dim7'],['ii:m7','V:7']],
    why:'Entre I et ii, le diminué #I°7 crée une basse chromatique (Do – Do# – Ré). Un classique du swing.', tip:'Le même doigté de diminué se déplace de 3 cases en 3 cases.' },
  // CELTIQUE
  { id:'cel1', name:'Celtique mixolydien I–bVII–I–IV', mode:'major', scale:'mixolydian', styles:['celtic','rock','country'], bars:[['I:'],['bVII:'],['I:'],['IV:']],
    why:'Les airs irlandais et écossais sont souvent mixolydiens : la 7e mineure (accord bVII) donne ce caractère ancien.', tip:'Laissez sonner les cordes à vide comme une cornemuse.' },
  { id:'cel2', name:'Dorien i–bVII–i–IV', mode:'minor', scale:'dorian', styles:['celtic','rock','funk'], bars:[['i:m'],['bVII:'],['i:m'],['IV:']],
    why:'Le mode dorien : mineur avec une 6te majeure, révélée par l\'accord IV majeur. Très présent dans les ballades celtiques.', tip:'Mettez en valeur la 6te majeure dans vos mélodies.' },
  { id:'cel3', name:'Suspendus et bourdons', mode:'major', styles:['celtic','classique','cinema','ballade'], bars:[['I:sus2'],['V:sus4'],['vi:m'],['IV:sus2']],
    why:'Accords sans tierce (sus2, sus4) : ni majeur ni mineur, son ouvert et aérien qui laisse résonner les cordes.', tip:'Gardez une corde aiguë à vide commune à tous les accords comme bourdon.' },
  // LATIN
  { id:'lat1', name:'Son cubain I–IV–V7–IV', mode:'major', styles:['latin','afro','reggae'], bars:[['I:'],['IV:'],['V:7'],['IV:']],
    why:'Grille de base du son et de la salsa ; tout le style est dans le « montuno », motif syncopé qui répète les accords.', tip:'Comptez la clave 3-2 à voix haute : ta – ta – ta … ta – ta.' },
  { id:'lat2', name:'Boléro mineur', mode:'minor', styles:['latin','chanson','ballade','bossa'], bars:[['i:m'],['iv:m'],['V:7'],['i:m'],['i:m7'],['iv:m7'],['ii:m7b5'],['V:7b9']],
    why:'Mineur romantique : i–iv–V7 puis la cadence ii°–V7b9, la tension expressive du boléro.', tip:'Faites chanter la b9 du dernier accord.' },
  { id:'lat3', name:'Guajira I–IV–V–I', mode:'major', styles:['latin','pop'], bars:[['I:'],['I:'],['IV:'],['V:7']],
    why:'Grille paysanne cubaine : très simple, la richesse vient du rythme.', tip:'Alternez basse et accord syncopé.' },
  // LO-FI
  { id:'lof1', name:'Lo-fi ii9–V9–Imaj9–vi9', mode:'major', styles:['lofi','neosoul','jazz'], bars:[['ii:m9'],['V:9'],['I:maj9'],['vi:m9']],
    why:'Un ii–V–I tout en accords de 9e : doux et « jazzy », la base du lo-fi hip-hop.', tip:'Jouez légèrement en retard (« laid back ») par rapport à la batterie.' },
  { id:'lof2', name:'Lo-fi IVmaj7–iii7–vi9', mode:'major', styles:['lofi','neosoul','pop'], bars:[['IV:maj7'],['iii:m7'],['vi:m9'],['vi:m9']],
    why:'Descente IV–iii–vi, sans dominante : l\'harmonie flotte, sans vraie résolution.', tip:'Ajoutez un petit glissé avant chaque accord.' },
  { id:'lof3', name:'Lo-fi mineur i9–iv9–bVII9–bIIImaj7', mode:'minor', styles:['lofi','neosoul'], bars:[['i:m9'],['iv:m9'],['bVII:9'],['bIII:maj7']],
    why:'Mineur enrichi : la boucle tourne entre sous-dominante et relatif majeur, ambiance nocturne.', tip:'Volume de la guitare baissé, attaque douce au pouce.' },
  // CINÉMA
  { id:'cin1', name:'Épique i–bVI–bIII–bVII', mode:'minor', styles:['cinema','rock','metal','pop'], bars:[['i:m'],['bVI:'],['bIII:'],['bVII:']],
    why:'La grille des bandes-annonces : trois accords majeurs autour d\'une tonique mineure, grandeur et mélancolie.', tip:'Montez en intensité à chaque tour : arpèges, puis grattés, puis power chords.' },
  { id:'cin2', name:'Médiantes chromatiques I–bVI–I–III', mode:'major', styles:['cinema','metal'], bars:[['I:'],['bVI:'],['I:'],['III:']],
    why:'Accords majeurs séparés d\'une tierce : une seule note commune, effet « héroïque » ou « magique » typique des musiques de film.', tip:'Repérez la note commune entre chaque paire d\'accords.' },
  // AFRO
  { id:'afr1', name:'Highlife I–IV–V–I', mode:'major', styles:['afro','latin','reggae'], bars:[['I:'],['IV:'],['V:'],['I:']],
    why:'Grille majeure lumineuse du highlife ghanéen et nigérian : la guitare joue des arpèges en boucle très réguliers.', tip:'Arpèges piqués sur les cordes aiguës, sans s\'arrêter.' },
  { id:'afr2', name:'Blues du désert (vamp mineur)', mode:'minor', scale:'pentaMin', styles:['afro','blues'], bars:[['i:m'],['i:m'],['iv:m'],['i:m']],
    why:'Un seul centre mineur et la pentatonique : la transe vient de la répétition et des petites variations.', tip:'Mélangez basse au pouce et notes de pentatonique aux doigts.' },
  // CHANSON
  { id:'cha1', name:'Chanson mineure i–iv–V7–i', mode:'minor', styles:['chanson','swing','ballade'], bars:[['i:m'],['iv:m'],['V:7'],['i:m'],['bVI:'],['iv:m'],['V:7'],['i:m']],
    why:'La grille de nombreuses chansons réalistes : cadence parfaite en mineur, avec le bVI pour élargir au milieu.', tip:'Jouez le V7 avec sa tierce (sensible) bien audible : elle monte vers la tonique.' },
  { id:'cha2', name:'Chanson majeure I–iii–IV–V', mode:'major', styles:['chanson','pop','ballade'], bars:[['I:'],['iii:m'],['IV:'],['V:']],
    why:'La basse monte par degrés (1-3-4-5) : sensation d\'élan, de récit qui avance.', tip:'Faites entendre la basse qui monte.' },

  // PIANO : basse qui descend avec accords renversés, ragtime, cadence classique
  { id:'pslash', name:'Ballade piano (basse descendante)', mode:'major', styles:['ballade','pop','classique','chanson','gospel'], bars:[['I:'],['V:/4'],['vi:m'],['I:/7'],['IV:'],['I:/4'],['ii:m'],['V:']],
    why:'La main gauche descend la gamme note par note (Do–Si–La–Sol–Fa–Mi–Ré) pendant que la main droite garde des accords simples : on obtient des accords « renversés » (Sol/Si, Do/Sol, Do/Mi). C\'est le son des ballades au piano.',
    tip:'Jouez d\'abord la basse seule à la main gauche : vous entendrez la ligne qui descend. Puis ajoutez les accords à la main droite sans bouger la main.' },
  { id:'prag', name:'Ragtime : cycle des dominantes', mode:'major', styles:['swing','jazz','country','chanson'], bars:[['I:'],['I:'],['VI:7'],['VI:7'],['II:7'],['II:7'],['V:7'],['V:7']],
    why:'Chaque accord de septième est la dominante du suivant (La7 → Ré7 → Sol7 → Do) : la grille « tombe » de quinte en quinte. C\'est le moteur du ragtime et du stride (Scott Joplin, Fats Waller).',
    tip:'Main gauche stride : basse sur 1 et 3, accord dans le médium sur 2 et 4. Commencez très lentement.' },
  { id:'pcad', name:'Cadence classique I–IV–I⁶₄–V7–I', mode:'major', styles:['classique','ballade','gospel','chanson'], bars:[['I:'],['IV:'],['I:/7','V:7'],['I:']],
    why:'La cadence de la musique classique : la « quarte et sixte de cadence » (I avec la quinte à la basse) retarde la dominante, puis V7 résout sur I. Toute la musique de Mozart à Chopin l\'utilise.',
    tip:'Sur I⁶₄ → V7, gardez la même basse (Sol en Do) : seules les voix de la main droite descendent.' },
  { id:'pchop', name:'Romantique i–iv–VII–III–VI–ii°–V–i', mode:'minor', styles:['classique','cinema','ballade','chanson'], bars:[['i:m'],['iv:m'],['bVII:'],['bIII:'],['bVI:'],['ii:dim'],['V:7'],['i:m']],
    why:'Le cycle des quintes complet en mineur : chaque fondamentale descend de quinte. C\'est la grille des « Feuilles mortes » et de nombreuses pièces romantiques.',
    tip:'Main gauche en arpèges larges (fondamentale–quinte–dixième), main droite en accords tenus avec la pédale changée à chaque accord.' },
  { id:'lyd', name:'Lydien I–II', mode:'major', scale:'lydian', styles:['neosoul','pop','ballade','classique'], bars:[['Imaj7#11'],['II'],['Imaj7#11'],['II']],
    why:'Le mode lydien : majeur avec une 4te augmentée. L\'accord II majeur contient cette #4 : son rêveur, « musique de film ».',
    tip:'Faites sonner la #11 (Fa# en Do) dans la mélodie.' }
];

// Conseils propres au piano (remplacent les conseils génériques)
const PIANO_TIPS = {
"axis": "Au piano, ne sautez pas d'une position fondamentale à l'autre : gardez les notes communes. Do–Sol/Si–La m–Fa/La… la main droite bouge à peine.",
"sad": "Comparez les deux ordres : mêmes accords, émotion différente. C'est le rôle du point de départ.",
"canon": "Main gauche : jouez la basse en octaves pour qu'elle chante. Main droite : renversements proches, presque immobile.",
"mixo": "Main gauche en octaves bien appuyées, main droite en accords plaqués sur les temps : son rock à la Elton John.",
"plagal": "Isolez la note qui change entre IV et iv (La → Lab en Do) : jouez-la avec le même doigt, elle descend d'une touche.",
"bossa1": "Main gauche : fondamentale sur 1, quinte sur 3. Main droite : accords légers et syncopés, sans pédale.",
"funk1": "Accords très courts (staccato) à la main droite, main gauche en octaves sur la fondamentale : laissez des silences.",
"funk2": "Main droite piquée en doubles croches, comme un clavinet. Relâchez les touches tout de suite.",
"neo1": "Gardez la même forme de main et glissez de degré en degré : la main droite descend sans changer de doigté.",
"neo2": "Pédale légère, accords legato, laissez la sus4 « flotter » avant de résoudre.",
"reg1": "Main droite : accords très courts sur les temps 2 et 4 (« skank »). Main gauche quasi absente, la basse fait le travail.",
"reg2": "Accords piqués à contretemps, aucun son sur le temps 1 : c'est le « one drop ».",
"flam1": "Main gauche en octaves, main droite qui alterne rapidement les accords : imitez le rasgueado par des accords répétés.",
"flam2": "Jouez la basse descendante en octaves à la main gauche (La–Sol–Fa–Mi en Mi) : c'est elle qui porte la couleur.",
"cty1": "Main gauche « boom » (fondamentale puis quinte), main droite « chick » sur 2 et 4 : le piano honky-tonk.",
"met1": "Octaves graves martelées à la main gauche, quintes à la main droite : le son metal se joue au synthé ou à l'orgue.",
"met2": "Main gauche en octaves répétées sur la tonique, accent sur bII à la main droite.",
"met3": "Jouez le triton seul (deux touches à 6 demi-tons) et écoutez son instabilité.",
"pun1": "Croches régulières aux deux mains, poignets souples : ne crispez pas les avant-bras.",
"pun2": "Octaves à la main gauche en croches, accords à la main droite : énergie maximale.",
"pun3": "Les quatre accords se jouent en quintes et octaves : changements très rapides.",
"man1": "Style stride : basse sur 1 et 3 à la main gauche, accord dans le médium sur 2 et 4. Le saut de main gauche est le cœur de l'exercice.",
"man2": "Main gauche stride (basse, accord, basse, accord) ; regardez la basse, pas l'accord, pendant le saut.",
"man3": "L'accord diminué est symétrique : la même forme se déplace de 3 touches en 3 touches (tierces mineures).",
"cel1": "Gardez une quinte à vide (tonique + quinte) à la main gauche comme un bourdon de cornemuse.",
"cel3": "Laissez la pédale de sustain mélanger les accords suspendus : son aérien.",
"lof3": "Attaque douce, pédale légère, et jouez un peu en retard sur la batterie.",
"cin1": "Montez en intensité à chaque tour : accords tenus, puis arpèges, puis octaves aux deux mains.",
"afr1": "Main droite : petits motifs répétés et piqués dans l'aigu, comme une guitare highlife.",
"afr2": "Main gauche : bourdon sur la tonique, main droite : notes de la pentatonique en boucle.",
"lat1": "Le « montuno » : la main droite répète un motif syncopé en octaves, la main gauche suit le « tumbao » de la basse.",
"lat3": "Alternez basse à la main gauche et accord syncopé à la main droite.",
"cty2": "Écoutez la tierce de II7 (Fa# en Do) : elle monte d'un demi-ton vers la fondamentale du V.",
"aeol": "Improvisez avec la pentatonique mineure à la main droite : elle colle aux trois accords.",
"andal": "Main gauche en octaves qui descendent (La–Sol–Fa–Mi), main droite : renversements qui bougent le moins possible."
};
function fromLibrary(item) {
  const bars = item.bars.map(b => b.map(d => parseDeg(item.mode, d)));
  return { method:'library', title:item.name, mode:item.mode, scale:item.scale, bars, why:item.why, tip:PIANO_TIPS[item.id] || item.tip, id:item.id };
}

// ---------------------------------------------------------------- 2. Grammaire des fonctions tonales
// Règles de la syntaxe tonale (Riemann, Rohrmeier) : T → SD → D → T, avec prolongations.
const FUNC_CHOICES = {
  major: { T:{I:5, vi:3, iii:1}, SD:{IV:4, ii:4}, D:{V:6, 'vii°':1} },
  minor: { T:{i:5, bIII:2}, SD:{iv:4, 'ii°':2, bVI:3}, D:{V:5, bVII:3, v:1} }
};
function genFunctional(mode, nBars, style) {
  const seq = [];
  let state = 'T';
  const ch = FUNC_CHOICES[mode];
  while (seq.length < nBars) {
    seq.push(state);
    const left = nBars - seq.length;
    if (left === 1) { state = 'D'; continue; } // la dernière mesure prépare le retour (cadence)
    if (state === 'T') state = weighted({ T:1, SD:5, D:2 });
    else if (state === 'SD') state = weighted({ SD:1.5, D:5, T:1.5 });
    else state = weighted({ T:6, D:0.8, SD: style === 'pop' ? 0.6 : 0.2 });
  }
  let prev = null;
  const bars = seq.map((f, i) => {
    let deg, tries = 0;
    do { deg = weighted(ch[f]); tries++; } while (deg === prev && tries < 6);
    prev = deg;
    const c = dia(mode, deg);
    c.why = describeMove(f, seq[i - 1], i) + ' ' + c.why;
    return [c];
  });
  bars[0][0] = dia(mode, mode === 'major' ? 'I' : 'i', 'On établit la tonique.');
  return { method:'functional', title:'Parcours fonctionnel T → SD → D', mode, bars,
    why:'Généré par la grammaire des fonctions tonales : chaque accord a un rôle (Tonique = repos, Sous-dominante = départ, Dominante = tension). On enchaîne T → SD → D → T, avec des répétitions possibles. C\'est la logique de la plupart des musiques tonales.',
    tip:'Notez T, SD ou D sous chaque accord en jouant : vous apprendrez à « entendre » les fonctions.' };
}
function describeMove(f, prev, i) {
  if (i === 0) return '';
  if (prev === 'D' && f === 'T') return 'Résolution D → T (cadence).';
  if (prev === 'SD' && f === 'T') return 'Cadence plagale SD → T (« Amen »).';
  if (prev === 'T' && f === 'SD') return 'Départ T → SD.';
  if (prev === 'SD' && f === 'D') return 'Préparation SD → D.';
  if (prev === f) return 'Prolongation de la même fonction.';
  if (prev === 'D' && f === 'SD') return 'Rétrogression D → SD (fréquente en rock/pop).';
  return '';
}

// ---------------------------------------------------------------- 3. Chaînes de Markov
// Probabilités de transition entre degrés, approximations de tendances observées dans des corpus
// (pop/rock : type Hooktheory/Billboard ; jazz : standards ; blues). Valeurs arrondies, à visée pédagogique.
const MARKOV = {
  pop: { mode:'major', start:'I', t: {
    I:{V:30, IV:30, vi:25, ii:8, iii:4, bVII:3}, ii:{V:50, IV:15, I:15, vi:10, iii:10}, iii:{IV:45, vi:35, ii:10, I:10},
    IV:{I:35, V:35, vi:12, ii:8, iv:5, iii:5}, V:{I:45, vi:35, IV:15, ii:5}, vi:{IV:50, V:25, ii:12, iii:8, I:5},
    iv:{I:80, V:20}, bVII:{IV:60, I:40} } },
  rock: { mode:'major', start:'I', t: {
    I:{IV:30, bVII:25, V:25, vi:15, bIII:5}, IV:{I:45, V:25, bVII:15, vi:15}, V:{IV:35, I:40, vi:25},
    vi:{IV:45, V:30, bVII:15, I:10}, bVII:{IV:55, I:45}, bIII:{IV:50, bVII:50} } },
  jazz: { mode:'major', start:'I', t: {
    I:{vi:25, ii:25, IV:15, VI7:15, iii:10, '#i°7':10}, ii:{V:75, bII7:20, iii:5}, V:{I:75, vi:15, iii:10}, bII7:{I:100},
    vi:{ii:70, II7:20, IV:10}, VI7:{ii:100}, II7:{ii:30, V:70}, iii:{vi:60, VI7:40}, IV:{iv:30, V:25, iii:25, ii:20}, iv:{I:60, iii:40}, '#i°7':{ii:100} } },
  minor: { mode:'minor', start:'i', t: {
    i:{iv:30, bVI:25, bVII:25, V:12, bIII:8}, iv:{V:30, i:30, bVII:25, bVI:15}, bVI:{bVII:50, V:25, iv:15, bIII:10},
    bVII:{i:45, bIII:35, bVI:20}, bIII:{bVI:35, iv:35, bVII:30}, V:{i:85, bVI:15}, 'ii°':{V:100} } }
};
function genMarkov(style, nBars) {
  const famKey = { jazz:'jazz', bossa:'jazz', neosoul:'jazz', lofi:'jazz', gospel:'jazz', swing:'jazz', rock:'rock', blues:'rock', funk:'rock', punk:'rock', country:'rock', flamenco:'minor', metal:'minor', cinema:'minor' }[style]
    || (chance(0.3) ? 'minor' : 'pop');
  const M = MARKOV[famKey];
  const mode = M.mode;
  const seq = [M.start];
  while (seq.length < nBars) {
    const cur = seq[seq.length - 1];
    const row = M.t[cur] || M.t[M.start];
    let next = weighted(row);
    if (seq.length === nBars - 1) { // dernière mesure : choisir un accord qui mène à la tonique
      const toTonic = Object.keys(M.t).filter(k => M.t[k][M.start] >= 35 && k !== M.start);
      const cands = Object.keys(row).filter(k => toTonic.includes(k));
      if (cands.length) next = rnd(cands);
    }
    seq.push(next);
  }
  const bars = seq.map((d, i) => {
    const c = parseDeg(mode, d);
    if (i > 0) {
      const p = (M.t[seq[i - 1]] || {})[d];
      const tot = Object.values(M.t[seq[i - 1]] || {}).reduce((a, b) => a + b, 0) || 1;
      if (p) c.why = `Probabilité ${seq[i - 1]} → ${d} ≈ ${Math.round(p / tot * 100)} %. ` + c.why;
    }
    return [c];
  });
  const famName = { pop:'pop', rock:'rock', jazz:'jazz', minor:'mineur' }[famKey];
  return { method:'markov', title:`Chaîne de Markov (corpus ${famName})`, mode, bars,
    why:`Chaque accord est tiré au sort selon la probabilité qu'il suive le précédent dans un répertoire ${famName}. Les probabilités sont des approximations de tendances observées dans de grands corpus de chansons. Résultat : des grilles crédibles mais imprévisibles.`,
    tip:'Lisez les pourcentages : un enchaînement rare (moins de 15 %) est souvent celui qui surprend l\'oreille.' };
}

// ---------------------------------------------------------------- 4. Réharmonisation jazz
// Prend une grille simple et applique des techniques classiques de réharmonisation.
function genReharm(nBars, level) {
  const base = rnd(LIBRARY.filter(p => p.mode === 'major' && !p.scale && p.bars.length >= 4 && p.bars.every(b => b.length === 1) && !p.id.startsWith('blues')));
  let prog = fromLibrary(base);
  let flat = prog.bars.map(b => b[0]);
  while (flat.length < nBars) flat = flat.concat(flat.map(c => Object.assign({}, c)));
  flat = flat.slice(0, nBars);
  const applied = new Set();
  const bars = [];
  for (let i = 0; i < flat.length; i++) {
    const c = Object.assign({}, flat[i]);
    const next = flat[(i + 1) % flat.length];
    const nextIsTonic = next.off === 0;
    let bar = [c];
    const r = Math.random();
    if (c.q === '7' && c.off === 7 && nextIsTonic && r < 0.45) {
      // substitution tritonique
      bar = [C(1, '7', 'tri', 'Substitution tritonique : bII7 remplace V7. Les deux accords partagent le même triton (3ce et 7e inversées), et la basse descend d\'un demi-ton vers I.', { deg:'bII7' })];
      applied.add('tritonique');
    } else if (c.q === '7' && c.off === 7 && r < 0.8) {
      // ii–V : précéder la dominante de son ii
      bar = [C(2, 'm7', 'SD', 'ii–V : on fait précéder la dominante de son ii relatif (« ii-V-isation »).', { deg:'ii' }), c];
      applied.add('ii–V');
    } else if (next && next.off !== 0 && !['7'].includes(next.q) && chance(0.5)) {
      // dominante secondaire vers l'accord suivant (sur la 2e moitié de la mesure)
      const sec = C(next.off + 7, level === 'adv' ? '7b9' : '7', 'sec',
        `Dominante secondaire (V7 de l'accord suivant) : elle crée une mini-cadence vers ${next.deg || 'l\'accord suivant'}.`, { deg:'V7/' + (next.deg || '?') });
      bar = [c, sec];
      applied.add('dominantes secondaires');
    } else if (c.off === 0 && next.off === 2 && chance(0.7)) {
      bar = [c, C(1, 'dim7', 'pass', 'Diminué de passage #I°7 : basse chromatique I → #I → ii.', { deg:'#i°7' })];
      applied.add('diminué de passage');
    } else if (c.off === 5 && chance(0.4)) {
      bar = [c, C(10, '7', 'EMP', 'Dominante « backdoor » bVII7 : elle résout sur I par la sous-dominante mineure.', { deg:'bVII7' })];
      applied.add('backdoor');
    } else if (c.q === 'maj7' && c.off === 0 && chance(0.3)) {
      c.q = '6/9'; c.why = 'Tonique en 6/9 : la couleur jazz/bossa.';
    }
    bars.push(bar);
  }
  // dernière mesure : turnaround vers la tonique
  return { method:'reharm', title:`Réharmonisation jazz de « ${base.name} »`, mode:'major', bars,
    why:`On part de la grille « ${base.name} » et on applique des techniques de réharmonisation : ${[...applied].join(', ') || 'enrichissements'}. Les accords d'origine restent reconnaissables, mais la ligne de basse et les tensions changent.`,
    tip:'Jouez d\'abord la grille d\'origine, puis la version réharmonisée : écoutez ce que chaque substitution apporte.' };
}

// ---------------------------------------------------------------- 5. Emprunts modaux
const BORROW = [
  { deg:'iv', from:'mineur parallèle', test:o => o === 5 },
  { deg:'bVI', from:'mineur parallèle', test:o => o === 9 || o === 5 },
  { deg:'bVII', from:'mixolydien / mineur', test:o => o === 7 || o === 2 },
  { deg:'bIII', from:'mineur parallèle', test:o => o === 4 },
  { deg:'ii°', from:'mineur parallèle', test:o => o === 2 }
];
function genBorrow(nBars) {
  const base = rnd(LIBRARY.filter(p => p.mode === 'major' && !p.scale && p.bars.every(b => b.length === 1) && !p.id.startsWith('blues') && !['mixo','lyd','plagal'].includes(p.id)));
  let flat = fromLibrary(base).bars.map(b => b[0]);
  while (flat.length < nBars) flat = flat.concat(flat);
  flat = flat.slice(0, nBars);
  const used = [];
  const bars = flat.map((c, i) => {
    if (i === 0 || c.off === 0) return [Object.assign({}, c)];
    const opts = BORROW.filter(b => b.test(c.off));
    if (opts.length && chance(0.55)) {
      const b = rnd(opts);
      const nc = b.deg === 'ii°' ? C(2, 'm7b5', 'EMP', 'ii° emprunté au mineur : sous-dominante plus sombre.', { deg:'ii°' }) : parseDeg('major', b.deg);
      nc.why = `Emprunt au ${b.from} (remplace ${c.deg}). ` + nc.why;
      used.push(b.deg);
      return [nc];
    }
    return [Object.assign({}, c)];
  });
  if (!used.length) { // garantir au moins un emprunt
    const i = bars.findIndex((b, k) => k > 0 && b[0].off === 5);
    const k = i > 0 ? i : bars.length - 1;
    bars[k] = [parseDeg('major', k === bars.length - 1 ? 'bVII' : 'iv')];
    used.push(bars[k][0].deg);
  }
  return { method:'borrow', title:`Emprunts modaux sur « ${base.name} »`, mode:'major', bars,
    why:`On garde la tonalité majeure mais on « emprunte » des accords au mode mineur parallèle (même tonique) : ${[...new Set(used)].join(', ')}. C'est ce qui donne des couleurs inattendues aux Beatles, à Radiohead ou aux musiques de film.`,
    tip:'Sur un accord emprunté, adaptez votre gamme : jouez les notes du mode d\'où vient l\'accord.' };
}

// ---------------------------------------------------------------- 6. Néo-riemannien
// Transformations de triades : P (parallèle), R (relatif), L (Leittonwechsel).
function triadPLR(root, minor, op) {
  if (op === 'P') return { root, minor: !minor };
  if (op === 'R') return minor ? { root: mod12(root + 3), minor: false } : { root: mod12(root + 9), minor: true };
  /* L */ return minor ? { root: mod12(root + 8), minor: false } : { root: mod12(root + 4), minor: true };
}
const PLR_TXT = {
  P:'P (Parallèle) : la tierce bouge d\'un demi-ton, majeur ↔ mineur sur la même fondamentale.',
  R:'R (Relatif) : une seule note bouge d\'un ton, on passe au relatif (Do ↔ La m).',
  L:'L (Sensible) : une note bouge d\'un demi-ton (Do ↔ Mi m), échange par la sensible.',
  PL:'PL : deux mouvements chromatiques, tierce majeure de distance (Do → Lab). Médiante chromatique, son « cinéma ».',
  LP:'LP : médiante chromatique vers le haut (Do → Mi). Son lumineux et inattendu.',
  RP:'RP : saut de tierce mineure (Do → Mib). Couleur héroïque.',
  PR:'PR : tierce mineure vers le bas (Do → La). Chaleureux.'
};
function genNeoRiemann(nBars) {
  let cur = { root: 0, minor: false };
  const bars = [[C(0, '', 'T', 'Triade de départ.', { deg:'I' })]];
  const ops = ['P','R','L','PL','LP','RP','PR'];
  let last = '';
  while (bars.length < nBars) {
    let op;
    do { op = rnd(ops); } while (op === last || (op === 'P' && last === 'P'));
    last = op;
    for (const o of op.split('')) cur = triadPLR(cur.root, cur.minor, o);
    bars.push([C(cur.root, cur.minor ? 'm' : '', 'NR', PLR_TXT[op], { deg: op })]);
  }
  // retour à la tonique par la transformation la plus douce
  return { method:'neo', title:'Transformations néo-riemanniennes', mode:'major', bars,
    why:'Ici, pas de tonalité classique : on passe d\'une triade à l\'autre en déplaçant le moins de notes possible (opérations P, R, L de la théorie néo-riemannienne). C\'est la technique des musiques de film (Hans Zimmer, John Williams) et de nombreux morceaux de rock progressif.',
    tip:'Pour chaque changement, trouvez la ou les notes qui bougent : ce sont elles qu\'il faut faire chanter.' };
}

// ---------------------------------------------------------------- 7. Vamps modaux
const MODAL = [
  { scale:'dorian', mode:'minor', name:'Dorien', chords:[[0,'m7','i'],[5,'7','IV7'],[2,'m7','ii'],[10,'maj7','bVII']], note:'la 6te majeure (révélée par IV7)', styles:['funk','neosoul','jazz','rock','celtic','lofi','afro'] },
  { scale:'mixolydian', mode:'major', name:'Mixolydien', chords:[[0,'7','I7'],[10,'maj7','bVII'],[5,'maj7','IV'],[7,'m7','v']], note:'la 7e mineure (révélée par bVII)', styles:['rock','funk','blues','reggae','pop','celtic','country','afro'] },
  { scale:'lydian', mode:'major', name:'Lydien', chords:[[0,'maj7','I'],[2,'7','II'],[7,'maj7','V'],[11,'m7','vii']], note:'la 4te augmentée (révélée par II)', styles:['neosoul','pop','ballade','classique','cinema','lofi'] },
  { scale:'phrygian', mode:'minor', name:'Phrygien', chords:[[0,'m7','i'],[1,'maj7','bII'],[3,'7','bIII7'],[10,'m7','bvii']], note:'la 2de mineure (révélée par bII)', styles:['flamenco','rock','metal','cinema'] },
  { scale:'aeolian', mode:'minor', name:'Éolien', chords:[[0,'m7','i'],[8,'maj7','bVI'],[10,'7','bVII'],[5,'m7','iv']], note:'la 6te mineure (révélée par bVI)', styles:['rock','pop','ballade','reggae'] }
];
function genModal(style, nBars) {
  const pool = MODAL.filter(m => m.styles.includes(style));
  const M = rnd(pool.length ? pool : MODAL);
  const bars = [];
  const pattern = rnd([[0,1],[0,0,1,1],[0,1,0,2],[0,2,1,0],[0,0,3,1]]);
  for (let i = 0; i < nBars; i++) {
    const [o, q, d] = M.chords[pattern[i % pattern.length]];
    const isT = o === 0;
    bars.push([C(o, q, isT ? 'T' : 'MOD', isT ? `Centre modal : on revient toujours sur cet accord.` : `Accord caractéristique : il contient ${M.note}.`, { deg:d })]);
  }
  return { method:'modal', title:`Vamp ${M.name}`, mode:M.mode, scale:M.scale, bars,
    why:`Harmonie modale : pas de cadence V–I, on reste sur un centre et on alterne avec un accord qui fait entendre la note caractéristique du mode ${M.name.toLowerCase()} : ${M.note}.`,
    tip:`Improvisez avec la gamme ${M.name.toLowerCase()} et appuyez sur ${M.note}.` };
}

// ---------------------------------------------------------------- 8. Ligne cliché
// L'accord reste le même, une voix intérieure descend (ou monte) chromatiquement.
function genCliche(nBars) {
  const minor = chance(0.6);
  const bars = minor
    ? [[C(0,'m','T','Point de départ : accord mineur.',{deg:'i'})], [C(0,'mMaj7','T','La fondamentale doublée descend d\'un demi-ton : on obtient la 7e majeure.',{deg:'i'})],
       [C(0,'m7','T','Elle descend encore : 7e mineure.',{deg:'i'})], [C(0,'m6','T','Encore un demi-ton : sixte. La ligne chromatique est complète.',{deg:'i'})],
       [C(5,'m','SD','On quitte la tonique vers la sous-dominante.',{deg:'iv'})], [C(8,'maj7','SD','bVI : la descente continue dans la basse.',{deg:'bVI'})],
       [C(7,'7','D','Dominante : on prépare le retour.',{deg:'V'})], [C(7,'7','D','Tension maximale.',{deg:'V'})]]
    : [[C(0,'','T','Point de départ : accord majeur.',{deg:'I'})], [C(0,'aug','T','La quinte monte d\'un demi-ton : accord augmenté.',{deg:'I+'})],
       [C(0,'6','T','Elle monte encore : sixte.',{deg:'I6'})], [C(0,'7','sec','Encore un demi-ton : 7e mineure. L\'accord devient dominante de IV.',{deg:'I7'})],
       [C(5,'','SD','Résolution naturelle de I7 sur IV.',{deg:'IV'})], [C(5,'m','EMP','iv emprunté : la tierce descend.',{deg:'iv'})],
       [C(0,'','T','Retour à la tonique.',{deg:'I'})], [C(7,'7','D','Dominante pour relancer.',{deg:'V'})]];
  let out = bars.slice(0, Math.max(4, nBars));
  while (out.length < nBars) out = out.concat(bars);
  out = out.slice(0, nBars);
  return { method:'cliche', title: minor ? 'Ligne cliché mineure' : 'Ligne cliché majeure (quinte qui monte)', mode: minor ? 'minor' : 'major', bars: out,
    why:'Une « ligne cliché » garde le même accord mais fait bouger une seule voix intérieure par demi-tons. Technique omniprésente en chanson, en pop des années 60, dans les musiques de film et les standards de jazz.',
    tip:'Au piano, la ligne est facile à voir : un seul doigt descend (ou monte) d\'une touche à chaque accord. Jouez-la seule, puis avec l\'accord.' };
}

// ---------------------------------------------------------------- 9. Cycles de tierces (Coltrane)
function genColtrane(nBars) {
  const bars = [
    [C(2,'m7','SD','ii : point de départ d\'un ii–V–I classique…',{deg:'ii'}), C(3,'7','sec','… mais au lieu d\'aller à V, on part vers la dominante de bVI.',{deg:'V7/bVI'})],
    [C(8,'maj7','EMP','Premier centre tonal : bVI (une tierce majeure sous I).',{deg:'bVI'}), C(11,'7','sec','Dominante du centre suivant (III).',{deg:'V7/III'})],
    [C(4,'maj7','EMP','Deuxième centre : III (encore une tierce majeure).',{deg:'III'}), C(7,'7','D','Dominante de la tonique.',{deg:'V'})],
    [C(0,'maj7','T','Retour à la tonique : l\'octave a été divisée en trois tierces majeures (Do – Lab – Mi).',{deg:'I'})]
  ];
  let out = bars.slice();
  while (out.length < nBars) out = out.concat(bars.map(b => b.map(c => Object.assign({}, c))));
  return { method:'coltrane', title:'Cycles de tierces (substitution de Coltrane)', mode:'major', bars: out.slice(0, Math.max(4, nBars)),
    why:'John Coltrane remplace le simple ii–V–I par un parcours qui visite trois tonalités séparées par des tierces majeures, chacune amenée par sa dominante. C\'est l\'harmonie de « Giant Steps », un sommet de difficulté en jazz.',
    tip:'Commencez très lentement, en ne jouant que les fondamentales, puis les tierces de chaque accord.' };
}


// ---------------------------------------------------------------- 10. Marches harmoniques (séquences)
// Un motif de deux accords répété plusieurs fois, chaque fois un degré plus bas (ou plus haut) : l'oreille anticipe la suite.
const SEQS = [
  { name:'Marche par quintes descendantes (septièmes)', mode:'major', styles:['classique','jazz','ballade','swing','chanson'],
    bars:['I:maj7','IV:maj7','vii:m7b5','iii:m7','vi:m7','ii:m7','V:7','I:maj7'],
    why:'La marche la plus célèbre du baroque (Vivaldi, Bach, Haendel) : chaque fondamentale descend de quinte, et le motif de deux accords se répète un ton plus bas. Les septièmes s\'enchaînent : la septième de chaque accord descend d\'un demi-ton ou d\'un ton vers la tierce du suivant.',
    tip:'Main droite : gardez les accords en renversements alternés (fondamentale puis 2e renversement) : la main descend lentement, sans jamais sauter.' },
  { name:'Marche par quintes en mineur', mode:'minor', styles:['classique','cinema','chanson','ballade','swing'],
    bars:['i:m7','iv:m7','bVII:7','bIII:maj7','bVI:maj7','ii:m7b5','V:7','i:m'],
    why:'La même marche en mineur : i–iv, puis le motif se répète un ton plus bas (VII–III), puis encore (VI–ii°), avant la dominante. C\'est la grille des « Feuilles mortes » et de beaucoup de pièces baroques.',
    tip:'Chantez la ligne du haut de la main droite : elle descend par degrés tout au long de la marche.' },
  { name:'Cycle des dominantes (marche chromatique)', mode:'major', styles:['swing','jazz','classique','gospel','chanson'],
    bars:['I:','III:7','VI:7','II:7','V:7','I:'],
    why:'Chaque accord de septième est la dominante du suivant : la grille tombe de quinte en quinte, mais avec des tierces majeures partout (Mi7–La7–Ré7–Sol7–Do en Do). On l\'entend chez Bach, dans le ragtime et dans « Sweet Georgia Brown ».',
    tip:'Repérez les guide-tones : la septième de chaque accord descend d\'un demi-ton vers la tierce du suivant.' },
  { name:'Marche en sixtes (fauxbourdon)', mode:'major', styles:['classique','ballade','chanson','cinema'],
    bars:['I:','vii:dim/3','vi:m/3','V:/4','IV:/4','iii:m/3','ii:m/3','V:7','I:'],
    why:'Tous les accords sont au 1er renversement (tierce à la basse) et descendent la gamme ensemble : technique de la Renaissance et du baroque, encore très utilisée pour les transitions. Basse et mélodie descendent en parallèle.',
    tip:'Gardez la même forme de main droite (accord au 1er renversement) et descendez touche blanche par touche blanche.' },
  { name:'Marche par tierces descendantes', mode:'major', styles:['classique','ballade','pop','cinema','chanson'],
    bars:['I:','vi:m','IV:','ii:m','vii:dim','V:','iii:m','I:'],
    why:'Chaque fondamentale descend d\'une tierce : deux notes communes entre chaque accord, donc un enchaînement très doux. C\'est le principe de la « Romanesca » et de nombreuses ballades.',
    tip:'Entre deux accords, une seule note bouge à la main droite : trouvez-la et ne bougez qu\'elle.' },
  { name:'Marche ascendante (« 5-6 »)', mode:'major', styles:['classique','gospel','ballade','cinema'],
    bars:['I:','vi:m/3','ii:m','vii:dim/3','iii:m','I:/4','IV:','V:7'],
    why:'La basse monte la gamme pendant que les accords alternent position fondamentale et 1er renversement : l\'énergie monte, idéal pour amener un refrain ou un final.',
    tip:'Main gauche : basse qui monte d\'une touche à chaque accord. Main droite : la quinte devient sixte, puis on recommence un cran plus haut.' }
];
function genSequence(style, nBars) {
  let pool = SEQS.filter(x => x.styles.includes(style));
  if (!pool.length) pool = SEQS;
  const S0 = rnd(pool);
  let bars = S0.bars.map((d, i) => {
    const c = parseDeg(S0.mode, d);
    if (i > 0 && i < S0.bars.length - 2) c.why = (i % 2 ? 'Le motif se répète, décalé d\'un cran. ' : 'Début d\'un nouveau maillon de la marche. ') + c.why;
    return [c];
  });
  while (bars.length < nBars) bars = bars.concat(bars.map(b => b.map(c => Object.assign({}, c))));
  bars = bars.slice(0, Math.max(nBars, S0.bars.length));
  return { method:'sequence', title:S0.name, mode:S0.mode, bars, why:S0.why, tip:S0.tip, id:'seq-' + SEQS.indexOf(S0) };
}

// ---------------------------------------------------------------- 11. Basse pédale
// La main gauche tient (ou répète) une même note pendant que les accords changent au-dessus.
const PEDALS = [
  { name:'Pédale de tonique', mode:'major', pedal:0, styles:['classique','ballade','gospel','cinema','pop','celtic'],
    bars:['I:','IV:','V:7','I:','ii:m7','IV:','V:7sus4','I:'],
    why:'La basse reste sur la tonique pendant tout le passage : les accords de sous-dominante et de dominante frottent contre elle, puis la tension se relâche quand l\'accord revient sur la basse. Très utilisé en début et en fin de morceau.' },
  { name:'Pédale de dominante', mode:'major', pedal:7, styles:['classique','gospel','ballade','cinema','jazz'],
    bars:['V:','I:','IV:','V:7','I:','ii:m7','IV:','V:7'],
    why:'La basse martèle la dominante pendant que les accords tournent : c\'est la grande préparation avant le retour de la tonique, typique des fins de fugues de Bach et des montées de gospel.' },
  { name:'Pédale mineure (musique de film)', mode:'minor', pedal:0, styles:['cinema','ballade','rock','metal','classique'],
    bars:['i:m','bVI:','iv:m','bVII:','i:m','bVI:','V:','i:m'],
    why:'Une note grave obstinée et des accords qui changent au-dessus : la recette des musiques de film pour créer une tension sourde. Les accords qui ne contiennent pas la basse (bVII, V) créent les frottements les plus forts.' },
  { name:'Pédale mixolydienne', mode:'major', pedal:0, styles:['rock','gospel','celtic','pop','cinema'],
    bars:['I:','bVII:','IV:','I:','bVII:','IV:','bVII:','I:'],
    why:'bVII et IV au-dessus d\'une basse de tonique tenue : le son des hymnes rock et gospel, et des cornemuses.' }
];
function genPedal(style, nBars) {
  let pool = PEDALS.filter(x => x.styles.includes(style));
  if (!pool.length) pool = PEDALS;
  const P = rnd(pool);
  let bars = P.bars.map(d => {
    const c = parseDeg(P.mode, d);
    const sl = mod12(P.pedal - c.off);
    if (sl) { c.slash = sl; c.why = 'Au-dessus de la pédale : la basse ne fait pas partie de l\'accord (ou n\'en est pas la fondamentale), d\'où un frottement. ' + c.why; }
    else c.why = 'L\'accord rejoint la basse : détente. ' + c.why;
    return [c];
  });
  while (bars.length < nBars) bars = bars.concat(bars.map(b => b.map(c => Object.assign({}, c))));
  bars = bars.slice(0, Math.max(nBars, 4));
  return { method:'pedal', title:P.name, mode:P.mode, bars, why:P.why,
    tip:'Main gauche : tenez la note pédale en octave (ou répétez-la en croches), sans jamais la changer. Main droite : enchaînez les accords en renversements proches. Écoutez les frottements.', id:'ped-' + PEDALS.indexOf(P) };
}

// ---------------------------------------------------------------- Point d'entrée
export const METHODS = {
  auto:       { name:'Auto (selon le style)', desc:'Choisit la méthode la plus pertinente pour le style.' },
  library:    { name:'Grilles célèbres', desc:'Des progressions réelles, utilisées dans des milliers de morceaux.' },
  functional: { name:'Fonctions tonales', desc:'Grammaire Tonique → Sous-dominante → Dominante.' },
  markov:     { name:'Chaîne de Markov', desc:'Probabilités d\'enchaînement observées dans des répertoires.' },
  reharm:     { name:'Réharmonisation jazz', desc:'Substitutions tritoniques, ii–V, dominantes secondaires.' },
  borrow:     { name:'Emprunts modaux', desc:'Accords empruntés au mineur parallèle.' },
  neo:        { name:'Néo-riemannien', desc:'Triades reliées par mouvement minimal (musique de film).' },
  modal:      { name:'Vamps modaux', desc:'Harmonie modale : dorien, mixolydien, lydien…' },
  cliche:     { name:'Ligne cliché', desc:'Une voix intérieure bouge par demi-tons sous un accord fixe.' },
  coltrane:   { name:'Cycles de tierces (Coltrane)', desc:'Trois centres tonaux à une tierce majeure d\'écart.' },
  sequence:   { name:'Marches harmoniques', desc:'Un motif d\'accords répété un cran plus bas ou plus haut (Bach, Vivaldi, ragtime).' },
  pedal:      { name:'Basse pédale', desc:'La main gauche tient une note pendant que les accords changent au-dessus.' }
};
const AUTO = {
  pop:{ library:5, markov:3, functional:2, borrow:2, neo:0.5 }, rock:{ library:5, markov:3, modal:2, borrow:1 , pedal:1},
  blues:{ library:8, modal:1 }, jazz:{ library:4, reharm:4, markov:2, functional:1 , sequence:1}, bossa:{ library:5, reharm:3, markov:1 },
  funk:{ modal:5, library:4, markov:1 }, neosoul:{ library:4, modal:3, reharm:2, borrow:1 }, reggae:{ library:5, modal:2, markov:2 },
  flamenco:{ library:6, modal:3 }, ballade:{ library:5, borrow:3, functional:2, neo:1, cliche:1 , sequence:2, pedal:1}, classique:{ library:5, borrow:2, functional:2, neo:2, modal:1, cliche:1 , sequence:3, pedal:2},
  country:{ library:7, markov:2 }, gospel:{ library:6, reharm:2, borrow:1 , pedal:2, sequence:1}, metal:{ library:6, modal:2, neo:1 , pedal:1}, punk:{ library:6, markov:2 },
  swing:{ library:6, reharm:2, cliche:1 , sequence:2}, celtic:{ library:5, modal:4 , pedal:1}, latin:{ library:6, markov:1 }, lofi:{ library:5, reharm:2, modal:1 },
  cinema:{ library:4, neo:4, cliche:2, borrow:1 , pedal:3, sequence:1}, afro:{ library:6, modal:2 }, chanson:{ library:5, cliche:2, functional:2, borrow:1 , sequence:2, pedal:1}
};

// Méthodes cohérentes avec un style (pondérées)
export function methodsFor(style) { return AUTO[style] || AUTO.pop; }

export function generate({ style, method, bars, level, avoid = [] }) {
  let best = null;
  for (let attempt = 0; attempt < 12; attempt++) {
    const m = method === 'auto' ? weighted(AUTO[style] || AUTO.pop) : method;
    let p;
    if (m === 'library') {
      let pool = LIBRARY.filter(x => x.styles.includes(style));
      if (!pool.length) pool = LIBRARY;
      const fresh = pool.filter(x => !avoid.includes('lib:' + x.id));
      p = fromLibrary(rnd(fresh.length ? fresh : pool));
      // compléter jusqu'au nombre de mesures demandé (sauf formes fixes comme le blues)
      if (!p.id.startsWith('blues') && p.id !== 'mblues') {
        const src = p.bars;
        while (p.bars.length < bars) p.bars = p.bars.concat(src);
        if (p.bars.length > bars && bars >= 4) p.bars = p.bars.slice(0, Math.max(bars, src.length));
      }
    }
    else if (m === 'functional') p = genFunctional(style === 'flamenco' || chance(0.25) ? 'minor' : 'major', bars, style);
    else if (m === 'markov') p = genMarkov(style, bars);
    else if (m === 'reharm') p = genReharm(bars, level);
    else if (m === 'borrow') p = genBorrow(bars);
    else if (m === 'neo') p = genNeoRiemann(bars);
    else if (m === 'cliche') p = genCliche(bars);
    else if (m === 'coltrane') p = genColtrane(bars);
    else if (m === 'sequence') p = genSequence(style, bars);
    else if (m === 'pedal') p = genPedal(style, bars);
    else p = genModal(style, bars);
    p.sig = signature(p);
    if (!avoid.includes(p.sig) && !avoid.includes('lib:' + p.id)) return p;
    best = p;
  }
  return best;
}
function signature(p) {
  return p.method === 'library' ? 'lib:' + p.id : p.method + ':' + p.bars.map(b => b.map(c => c.off + c.q).join('.')).join('|');
}
