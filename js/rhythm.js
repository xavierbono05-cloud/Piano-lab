// Motifs d'accompagnement au piano, par style : ce que joue chaque main, pas par pas.
// Main droite : X accord tenu · x accord piqué (staccato) · a / d arpège montant / descendant
//               u note du haut (mélodie) · m notes intérieures · l note du bas · - rien (on tient)
// Main gauche : R fondamentale · O octave · F quinte · 8 octave seule · T dixième · S accord de main gauche (voicing)
//               C accord « pah » du stride (médium) · i j k basse d'Alberti (bas, milieu, haut)
//               W walking bass · P Q K boogie (fondamentale + quinte / sixte / septième)
import { CHORDS, mod12 } from './theory.js';

const P = (id, name, lvl, steps, lh, rh, tip, extra = {}) => Object.assign({ id, name, lvl, steps, lh, rh, tip }, extra);
export const PATTERNS = {
  pop: [
    P('p1', 'Accords plaqués en noires', 'deb', 8, 'R - - - - - - -', 'X - X - X - X -', 'Main gauche : la fondamentale tenue toute la mesure. Main droite : l\'accord sur chaque temps, poignet souple.'),
    P('p2', 'Basse + accords en blanches', 'deb', 8, 'R - - - F - - -', 'X - - - X - - -', 'La main gauche alterne fondamentale et quinte, la main droite rejoue l\'accord en même temps.'),
    P('p3', 'Pop syncopée (3-3-2)', 'int', 8, 'O - - - - - O -', 'X - - X - - X -', 'Le rythme « 3-3-2 » de la pop : comptez 1-2-3, 1-2-3, 1-2. Les deux mains attaquent ensemble sur le 1.'),
    P('p4', 'Arpèges à la main droite', 'int', 8, 'R - - - - - - -', 'a a a a a a a a', 'Les notes de l\'accord une par une, en montant. Gardez la pédale enfoncée pendant tout l\'accord.', { ped: true }),
    P('p5', 'Pop en doubles croches', 'adv', 16, 'O - - - - - - O - - O - - - - -', 'X - - X - - X - - - X - X - - -', 'Comptez « 1-e-et-a ». Les accents tombent sur des contretemps : gardez la pulsation dans le pied.')
  ],
  ballade: [
    P('ba1', 'Accord tenu + basse', 'deb', 8, 'R - - - - - - -', 'X - - - - - - -', 'Une attaque par mesure, laissez sonner. Écoutez la résonance : c\'est le son de la ballade.', { ped: true }),
    P('ba2', 'Arpège brisé', 'deb', 8, 'R - - - - - - -', '- a a a - a a a', 'Basse sur le 1, puis la main droite égrène l\'accord. Pédale changée à chaque accord.', { ped: true }),
    P('ba3', 'Arpège de main gauche (1-5-8-10)', 'int', 8, 'R F 8 T 8 F R F', 'X - - - X - - -', 'La main gauche couvre plus d\'une octave en arpège (fondamentale, quinte, octave, dixième) : le grand son de la ballade.', { ped: true }),
    P('ba4', 'Ballade en doubles croches', 'adv', 16, 'R - F - 8 - T - 8 - F - R - F -', 'X - - - - - u - X - - - - - u -', 'Main gauche fluide en arpège, main droite : accord puis note du haut qui « répond ».', { ped: true })
  ],
  classique: [
    P('cl1', 'Basse d\'Alberti', 'deb', 8, 'i k j k i k j k', 'u - - - u - - -', 'Le grand classique de Mozart : bas-haut-milieu-haut à la main gauche, la mélodie au-dessus.'),
    P('cl2', 'Arpèges brisés aux deux mains', 'int', 8, 'R F 8 F R F 8 F', '- - a a - - a a', 'Les deux mains se partagent l\'arpège : la main gauche en bas, la main droite prend le relais.', { ped: true }),
    P('cl3', 'Arpège romantique', 'adv', 16, 'R F 8 T 8 F R F R F 8 T 8 F R F', 'X - - - - - - - u - - - u - - -', 'Main gauche en arpèges larges style Chopin, main droite chantante. Changez la pédale à chaque basse.', { ped: true })
  ],
  rock: [
    P('r1', 'Croches régulières', 'deb', 8, 'O - O - O - O -', 'x x x x x x x x', 'Huit accords piqués par mesure, les octaves de main gauche sur les temps. Relâchez bien le poignet.'),
    P('r2', 'Rock « piano-voix »', 'int', 8, 'O - - O - - O -', 'X - x X - x X -', 'Octaves syncopées à la main gauche, accords plaqués à la main droite : le son Elton John / Billy Joel.'),
    P('r3', 'Rock en doubles croches', 'adv', 16, 'O - O - O - O - O - O - O - O -', 'X - - x - - X - - x - - X - x -', 'Main gauche motrice en croches, main droite syncopée. Gardez les avant-bras détendus.')
  ],
  blues: [
    P('b1', 'Shuffle simple', 'deb', 8, 'R - F - R - F -', '- - X - - - X -', 'Jouez « ternaire » (long-court). La main droite répond sur les temps 2 et 4.', { swing: true }),
    P('b2', 'Boogie-woogie (main gauche)', 'int', 8, 'P P Q Q K K Q Q', 'X - - - - x - -', 'Le motif boogie : quinte, sixte, septième, sixte, deux fois chaque. Travaillez la main gauche seule d\'abord.', { swing: true }),
    P('b3', 'Boogie + riff main droite', 'adv', 8, 'P P Q Q K K Q Q', 'x - x x - x - x', 'Indépendance des mains : la main gauche ne s\'arrête jamais, la main droite joue des accords syncopés.', { swing: true })
  ],
  funk: [
    P('f1', 'Staccato à contretemps', 'deb', 8, 'O - - - O - - -', '- x - x - x - x', 'Accords très courts entre les temps. Le silence compte autant que les notes.'),
    P('f2', 'Clavinet en doubles croches', 'int', 16, 'O - - O - - O - - - O - - - - -', 'x - x x - x - x x - x - x x - x', 'Comme un clavinet : attaques sèches, touches relâchées aussitôt.'),
    P('f3', 'Stabs syncopés', 'adv', 16, 'O - - - - - O - - O - - - - - -', 'x - - x - - x - - - - x - x - -', 'Accords « coups de poing » très précis sur les doubles croches.')
  ],
  jazz: [
    P('j1', 'Accords sur 1 et 3', 'deb', 8, 'R - - - F - - -', 'X - - - X - - -', 'Simple et efficace : basse et accord ensemble sur les temps 1 et 3, en swing.', { swing: true }),
    P('j2', 'Charleston', 'int', 8, 'S - - - - - - -', 'X - - x - - - -', 'Temps 1 et « et » du 2 : la rythmique de comping la plus courante en jazz.', { swing: true }),
    P('j3', 'Walking bass + comping', 'adv', 8, 'W - W - W - W -', '- - - X - - x -', 'La main gauche marche sur chaque temps (fondamentale, notes de l\'accord, approche chromatique), la main droite anticipe.', { swing: true })
  ],
  bossa: [
    P('bo1', 'Bossa simple', 'deb', 8, 'R - - - F - - -', 'X - - X - - X -', 'Main gauche : fondamentale sur 1, quinte sur 3. Main droite : le motif décalé de la bossa.'),
    P('bo2', 'Bossa traditionnelle', 'int', 16, 'R - - - - - F - R - - - - - F -', 'X - - X - - X - - - X - - X - -', 'La main gauche imite le surdo (temps 1 et 3 + anticipation), la main droite joue le motif de la guitare.'),
    P('bo3', 'Bossa avec anticipations', 'adv', 16, 'R - - - - - F - R - - - - - F -', '- - X - - X - - - X - - X - - X', 'Le dernier accord anticipe la mesure suivante : très typique de Jobim.')
  ],
  neosoul: [
    P('n1', 'Accords tenus et basse', 'deb', 8, 'R - - - - - - -', 'X - - - - - X -', 'Laissez respirer : un accord, puis une petite relance à la fin de la mesure.'),
    P('n2', 'Néo-soul « laid-back »', 'int', 16, 'S - - - - - - - - - - S - - - -', '- - X - - - - - - - - - X - - -', 'Jouez un peu en retard sur la batterie, comme D\'Angelo ou Robert Glasper.'),
    P('n3', 'Arpège glissé', 'adv', 16, 'S - - - - - - - - - - - - - - -', 'a - a - a - a - d - d - d - X -', 'Arpège qui monte et redescend, très legato : le son du piano électrique.', { ped: true })
  ],
  reggae: [
    P('re1', 'Skank (temps 2 et 4)', 'deb', 8, '- - - - - - - -', '- - x - - - x -', 'Accords piqués sur 2 et 4 uniquement. La main gauche se tait, la basse fait le travail.'),
    P('re2', 'Skank doublé', 'int', 8, '- - - - - - - -', '- - x x - - x x', 'Deux accords rapides sur chaque contretemps, très courts.'),
    P('re3', 'Bubble (orgue reggae)', 'adv', 16, '- - - - - - - - - - - - - - - -', '- - x - x - x x - - x - x - x x', 'Le « bubble » de l\'orgue : petits accords en doubles croches autour des contretemps.')
  ],
  flamenco: [
    P('fl1', 'Octaves et accords', 'deb', 8, 'O - - - O - - -', 'X - - X - - X -', 'Basse en octaves bien appuyées, accords en 3-3-2.'),
    P('fl2', 'Rumba', 'int', 8, 'O - - O - - O -', 'x - x x - x x -', 'Accords répétés comme un rasgueado de guitare.'),
    P('fl3', 'Rumba en doubles croches', 'adv', 16, 'O - - - - - O - O - - - - - O -', '- - x - x x - x - - x - x x - x', 'Accents décalés : écoutez les palmas de la batterie.')
  ],
  latin: [
    P('la1', 'Basse + accords syncopés', 'deb', 8, 'R - - - F - - -', '- - X - - X - -', 'La main droite joue à contretemps, la main gauche marque 1 et 3.'),
    P('la2', 'Montuno', 'int', 16, '- - - R - - F - - - - R - - F -', 'x - x - - x - x - x - - x - x -', 'Le montuno de la salsa : motif syncopé répété, la main gauche joue le « tumbao » décalé.'),
    P('la3', 'Montuno alterné', 'adv', 16, '- - - R - - F - - - - R - - F -', 'u - m - - u - m - u - - m - u -', 'La main droite alterne la note du haut et les notes intérieures : vrai montuno de piano cubain.')
  ],
  swing: [
    P('sw1', 'Stride simple (basse – accord)', 'deb', 8, 'R - C - R - C -', 'X - - - - - - -', 'La main gauche saute : basse sur 1 et 3, accord dans le médium sur 2 et 4. C\'est la base du ragtime.', { swing: true }),
    P('sw2', 'Stride (basse alternée)', 'int', 8, 'R - C - F - C -', 'X - - x - - X -', 'Basse alternée fondamentale / quinte, accords sur 2 et 4. Regardez la basse pendant le saut.', { swing: true }),
    P('sw3', 'Stride en octaves', 'adv', 8, 'O - C - O - C -', 'X - - X - - x -', 'Octaves de basse et accords « pah » : le style de Fats Waller et Art Tatum.', { swing: true })
  ],
  country: [
    P('co1', 'Boom-chick', 'deb', 8, 'R - - - F - - -', '- - X - - - X -', 'Basse sur 1 et 3, accord sur 2 et 4 : le « boom-chick » du piano country.'),
    P('co2', 'Boom-chick avec relance', 'int', 8, 'R - - - F - - -', '- - x - - - x x', 'Ajoutez un accord rapide à la fin de la mesure pour relancer.'),
    P('co3', 'Honky-tonk', 'adv', 8, 'O - C - F - C -', 'x - x - x - x -', 'Stride léger à la main gauche, accords piqués à la main droite : le piano de saloon.', { swing: true })
  ],
  gospel: [
    P('go1', 'Accords pleins sur 1 et 3', 'deb', 8, 'O - - - - - - -', 'X - - - X - - -', 'Octave grave à la main gauche, accords pleins et appuyés.'),
    P('go2', 'Gospel ternaire', 'int', 8, 'O - - - O - - -', 'X - X - X - X -', 'Un accord par temps, en ternaire, accent sur 2 et 4 avec les claquements de mains.', { swing: true }),
    P('go3', 'Gospel syncopé', 'adv', 16, 'O - - - - - - O - - O - - - - -', 'X - - x - - X - - - X - - x - -', 'Octaves de main gauche et accords syncopés : le son d\'église moderne.')
  ],
  metal: [
    P('me1', 'Octaves et quintes', 'deb', 8, 'O - O - O - O -', 'X - - - X - - -', 'Octaves martelées à la main gauche, quintes à la main droite.'),
    P('me2', 'Galop', 'int', 16, 'O - O O O - O O O - O O O - O O', 'X - - - - - - - X - - - - - - -', 'Le « galop » du metal à la main gauche : long-court-court.'),
    P('me3', 'Double croches', 'adv', 16, 'O O O O O O O O O O O O O O O O', 'X - - X - - X - - - X - - X - -', 'Main gauche en doubles croches continues : poignet détendu, petits gestes.')
  ],
  punk: [
    P('pu1', 'Croches aux deux mains', 'deb', 8, 'O O O O O O O O', 'x x x x x x x x', 'Énergie maximale : croches régulières aux deux mains.'),
    P('pu2', 'Accents sur 2 et 4', 'int', 8, 'O O O O O O O O', 'x x X x x x X x', 'Appuyez plus fort sur les temps 2 et 4.')
  ],
  celtic: [
    P('ce1', 'Bourdon + accords', 'deb', 8, 'O - - - - - - -', 'X - X - X - X -', 'Octave tenue comme un bourdon de cornemuse, accords en noires.'),
    P('ce2', 'Arpège en croches', 'int', 8, 'S - - - - - - -', 'a a a a a a a a', 'Arpège régulier qui imite la harpe celtique.', { ped: true }),
    P('ce3', 'Rythme de gigue', 'adv', 8, 'O - - O - - O -', 'x - x x - x x -', 'Les accents de la gigue irlandaise, en ternaire.', { swing: true })
  ],
  lofi: [
    P('lo1', 'Accord tenu', 'deb', 8, 'R - - - - - - -', 'X - - - - - - -', 'Un seul accord par mesure, attaque douce, comme un piano feutré.', { ped: true }),
    P('lo2', 'Lo-fi décalé', 'int', 16, 'S - - - - - - - - - - - - - - -', '- - - X - - - - - - X - - - - -', 'Accords en retard sur le temps : le côté « paresseux » du lo-fi.'),
    P('lo3', 'Arpège rêveur', 'adv', 16, 'S - - - - - - - - - - - - - - -', 'a - a - a - - - d - d - X - - -', 'Arpège lent et legato, puis l\'accord. Pédale enfoncée.', { ped: true })
  ],
  cinema: [
    P('ci1', 'Accords tenus', 'deb', 8, 'O - - - - - - -', 'X - - - - - - -', 'Grands accords tenus : laissez la résonance faire monter l\'émotion.', { ped: true }),
    P('ci2', 'Ostinato en croches', 'int', 8, 'O - - - - - - -', 'a a a a a a a a', 'Un arpège répété sans relâche (ostinato) : la technique de Hans Zimmer et Ludovico Einaudi.', { ped: true }),
    P('ci3', 'Ostinato en doubles croches', 'adv', 16, 'O - - - - - - - O - - - - - - -', 'a a a a a a a a a a a a a a a a', 'Ostinato rapide et régulier : la tension monte toute seule.', { ped: true })
  ],
  afro: [
    P('af1', 'Contretemps', 'deb', 8, 'R - - - F - - -', '- x - x - x - x', 'Accords piqués entre les temps, comme la guitare highlife.'),
    P('af2', 'Motif répété', 'int', 16, 'R - - - - - F - R - - - - - F -', 'x - u - x - u - x - u - x - u -', 'Accord puis note du haut, en boucle : la transe vient de la répétition.'),
    P('af3', 'Motif imbriqué', 'adv', 16, 'R - - R - - F - R - - R - - F -', 'u - m - u m - m u - m - u m - m', 'Les deux mains s\'imbriquent comme plusieurs guitares africaines.')
  ],
  chanson: [
    P('ch1', 'Basse + accord', 'deb', 8, 'R - - - F - - -', '- - X - - - X -', 'Basse sur 1 et 3, accord sur 2 et 4 : l\'accompagnement de la chanson.'),
    P('ch2', 'Arpège', 'int', 8, 'R - - - - - - -', 'a a a a a a a a', 'Arpège régulier à la main droite, pour accompagner une voix.', { ped: true }),
    P('ch3', 'Valse-musette (en 4 temps)', 'adv', 8, 'R - C - F - C -', 'X - - - - - - -', 'Basse et accords alternés à la main gauche : l\'esprit de l\'accordéon musette.')
  ]
};

const LVL = { deb: 0, int: 1, adv: 2 };
export function patternsFor(style, level) {
  const list = PATTERNS[style] || PATTERNS.pop;
  const ok = list.filter(p => LVL[p.lvl] <= LVL[level]);
  return ok.length ? ok : [list[0]];
}

// Notes de main gauche dans le registre grave
function lhBase(c, v) { return v.lh[0]; }
function thirdOf(q) { const iv = CHORDS[q].iv; return iv.includes(4) ? 4 : iv.includes(3) ? 3 : iv.includes(5) ? 5 : iv.includes(2) ? 2 : 4; }
function fifthOf(q) { const iv = CHORDS[q].iv; return iv.includes(7) ? 7 : iv.includes(6) ? 6 : iv.includes(8) ? 8 : 7; }
function sevOf(q) { const iv = CHORDS[q].iv; return iv.includes(10) ? 10 : iv.includes(11) ? 11 : iv.includes(9) ? 9 : 10; }
// accord « pah » du stride : triade ou 7e serrée entre Mi3 et Mi4
function midChord(c) {
  const ivs = [...new Set(CHORDS[c.q].iv.map(i => i % 12))].filter((i, k, a) => a.length <= 3 || i !== 0).slice(0, 3);
  const out = ivs.map(i => { let m = 52 + mod12(c.root + i - 52); return m; }).sort((a, b) => a - b);
  return out;
}

// Construit les événements d'une mesure : [{ step, notes, dur, vel, hand }]
export function barEvents(pattern, cs, nextRoot) {
  const steps = pattern.steps;
  const lh = pattern.lh.split(' '), rh = pattern.rh.split(' ');
  const evs = [];
  const chordAt = k => cs.length > 1 && k >= steps / 2 ? cs[1] : cs[0];
  const segEnd = k => cs.length > 1 && k < steps / 2 ? steps / 2 : steps;
  let arp = 0, arpDir = 1, lastChord = null;
  const nextEvent = (arr, k) => { for (let j = k + 1; j < segEnd(k); j++) if (arr[j] !== '-') return j; return segEnd(k); };
  for (let k = 0; k < steps; k++) {
    const c = chordAt(k), v = c.v;
    if (c !== lastChord) { arp = 0; lastChord = c; }
    // main droite
    const tr = rh[k];
    if (tr && tr !== '-') {
      const end = pattern.ped ? segEnd(k) : nextEvent(rh, k);
      const dur = end - k;
      const rhN = v.rh;
      const pool = rhN.concat([rhN[0] + 12]);
      let notes = null, d = dur, vel = 0.62;
      if (tr === 'X') notes = rhN;
      else if (tr === 'x') { notes = rhN; d = Math.min(dur, steps === 16 ? 0.9 : 0.55); vel = 0.6; }
      else if (tr === 'a') { notes = [pool[arp % pool.length]]; arp++; vel = 0.55; }
      else if (tr === 'd') { notes = [pool[(pool.length - 1 - (arp % pool.length) + pool.length) % pool.length]]; arp++; vel = 0.55; }
      else if (tr === 'u') { notes = [rhN[rhN.length - 1]]; vel = 0.64; if (!pattern.ped) d = Math.min(dur, 1.5); }
      else if (tr === 'm') { notes = rhN.slice(0, -1); d = Math.min(dur, 1.2); vel = 0.52; }
      else if (tr === 'l') notes = [rhN[0]];
      if (notes) evs.push({ step: k, notes, dur: d, vel, hand: 'R', tok: tr });
    }
    // main gauche
    const tl = lh[k];
    if (tl && tl !== '-') {
      const end = pattern.ped ? segEnd(k) : nextEvent(lh, k);
      const dur = end - k;
      const r = lhBase(c, v), q = c.q;
      let notes = null, d = dur, vel = 0.66;
      switch (tl) {
        case 'R': notes = [r]; break;
        case 'O': notes = [r, r + 12]; break;
        case 'F': notes = [r + fifthOf(q)]; break;
        case '8': notes = [r + 12]; break;
        case 'T': notes = [r + 12 + thirdOf(q)]; break;
        case 'S': notes = v.lh; break;
        case 'C': notes = midChord(c); d = Math.min(dur, 1.4); vel = 0.5; break;
        case 'i': notes = [r + 12]; vel = 0.5; break;
        case 'j': notes = [r + 12 + thirdOf(q)]; vel = 0.45; break;
        case 'k': notes = [r + 12 + fifthOf(q)]; vel = 0.45; break;
        case 'P': notes = [r, r + fifthOf(q)]; break;
        case 'Q': notes = [r, r + 9]; break;
        case 'K': notes = [r, r + sevOf(q)]; break;
        case 'W': {
          const beat = Math.floor(k / (steps / 4));
          const nr = cs.length > 1 && beat === 1 ? cs[1] : null;
          const tgtRoot = beat === 3 || (cs.length > 1 && beat === 1) ? (beat === 1 ? cs[1].root : nextRoot) : null;
          if (beat === 0 || (cs.length > 1 && beat === 2)) notes = [r];
          else if (tgtRoot !== null) { const t = r + mod12(tgtRoot - mod12(r)); notes = [t + (Math.random() < 0.5 ? -1 : 1) - (t - r > 6 ? 12 : 0)]; }
          else notes = [r + (Math.random() < 0.5 ? thirdOf(q) : fifthOf(q))];
          d = steps / 4 * 0.9; vel = 0.62;
          void nr;
          break;
        }
      }
      if (notes) evs.push({ step: k, notes, dur: d, vel, hand: 'L', tok: tl });
    }
  }
  return evs;
}

// ---------------------------------------------------------------- Affichage de la rythmique
const SYM_R = { X:'■', x:'▪', a:'↗', d:'↘', u:'˄', m:'◆', l:'˅' };
const SYM_L = { R:'●', O:'◉', F:'5', '8':'8', T:'10', S:'◼', C:'▲', i:'1', j:'3', k:'5', W:'♩', P:'5', Q:'6', K:'7' };
const LEG = { X:'accord tenu', x:'accord piqué', a:'arpège montant', d:'arpège descendant', u:'note du haut', m:'notes du milieu', l:'note du bas',
  R:'fondamentale', O:'octave', F:'quinte', '8':'octave (seule)', T:'dixième', S:'accord de main gauche', C:'accord « pah » (médium)', i:'Alberti : basse', j:'Alberti : tierce', k:'Alberti : quinte',
  W:'walking bass', P:'fond. + quinte', Q:'fond. + sixte', K:'fond. + septième' };
const COUNT8 = ['1','&','2','&','3','&','4','&'];
const COUNT16 = ['1','e','&','a','2','e','&','a','3','e','&','a','4','e','&','a'];
export function rhythmGrid(pattern) {
  const c = pattern.steps === 16 ? COUNT16 : COUNT8;
  const lh = pattern.lh.split(' '), rh = pattern.rh.split(' ');
  const row = (lab, arr, sym, cls) => `<div class="rg-lab">${lab}</div>` + arr.map((t, i) => `<div class="rg-c ${cls} ${t === '-' ? '' : 'on'} ${i % (pattern.steps / 4) === 0 ? 'beat' : ''}">${t === '-' ? '' : sym[t] || t}</div>`).join('');
  const used = [...new Set(rh.concat(lh).filter(t => t !== '-'))];
  return `<div class="rg" style="--n:${pattern.steps}"><div class="rg-lab"></div>${c.map((x, i) => `<div class="rg-h ${i % (pattern.steps / 4) === 0 ? 'beat' : ''}">${x}</div>`).join('')}
    ${row('M.D.', rh, SYM_R, 'r')}${row('M.G.', lh, SYM_L, 'l')}</div>
    <p class="muted small">${used.map(t => `<b>${(SYM_R[t] && rh.includes(t)) ? SYM_R[t] : SYM_L[t] || t}</b> ${LEG[t]}`).join(' · ')}${pattern.ped ? ' · <b>Ped.</b> pédale de sustain enfoncée, changée à chaque accord' : ''}${pattern.swing ? ' · croches ternaires (swing)' : ''}</p>`;
}
