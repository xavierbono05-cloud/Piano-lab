import { K, PROFILE } from './store.js';
import { D, toEnglish, toneName, KEYS, CHORDS, SCALES, mod12, noteName, simplify, enrich, roman, chordPcs, intervalLabel, intervalRole, scaleForChord, SHARP, FR, spellMidi, spellPlain, recognize, noteFr, inversionName } from './theory.js';
import { profileFor, voiceProgression, alternatives, fingers } from './voicings.js';
import { generate, METHODS, methodsFor } from './harmony.js';
import { patternsFor, PATTERNS, barEvents, rhythmGrid } from './rhythm.js';
import * as audio from './audio.js';
import { keyboard, voicingKeyboard, voicingMarks, scaleKeyboard, grandStaff, roleColor, DEG_LEGEND, isBlack } from './svg.js';
import { exercisesFor, scaleForProgression, scaleFingering, getProgress, saveProgress } from './exercises.js';
import { scaleOptions, gridScaleOptions, ALL_SCALES } from './scales.js';
import { parseProgression, analyze, substitutions } from './custom.js';
import * as midi from './midi.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const rnd = a => a[Math.floor(Math.random() * a.length)];

// ------------------------------------------------------------ Instruments et styles
const INSTS = {
  grand:  { name:'Piano', icon:'🎹', full:'Piano acoustique', styles:['pop','ballade','classique','jazz','bossa','chanson','swing','blues','latin','cinema','gospel','country','flamenco','celtic'] },
  rhodes: { name:'Électrique', icon:'✨', full:'Piano électrique (type Rhodes)', styles:['neosoul','lofi','funk','jazz','bossa','pop','reggae','gospel','afro'] },
  organ:  { name:'Orgue', icon:'⛪', full:'Orgue (type Hammond)', styles:['gospel','blues','rock','reggae','funk','celtic','afro'] },
  synth:  { name:'Synthé', icon:'🌌', full:'Synthétiseur (nappes)', styles:['cinema','pop','rock','metal','punk','lofi','afro'] }
};
const STYLES = {
  pop:{ name:'Pop', bpm:96 }, ballade:{ name:'Ballade piano', bpm:68 }, classique:{ name:'Classique / néo-classique', bpm:72 }, rock:{ name:'Rock', bpm:112 },
  blues:{ name:'Blues / boogie-woogie', bpm:92 }, funk:{ name:'Funk', bpm:100 }, jazz:{ name:'Jazz', bpm:120 }, bossa:{ name:'Bossa nova', bpm:124 },
  neosoul:{ name:'Néo-soul / R&B', bpm:76 }, reggae:{ name:'Reggae', bpm:78 }, flamenco:{ name:'Espagnol / rumba', bpm:104 }, swing:{ name:'Ragtime / stride / swing', bpm:132 },
  country:{ name:'Country / honky-tonk', bpm:108 }, gospel:{ name:'Gospel / soul', bpm:72 }, metal:{ name:'Metal', bpm:120 }, punk:{ name:'Punk', bpm:160 },
  celtic:{ name:'Celtique', bpm:104 }, latin:{ name:'Latin (salsa, boléro)', bpm:96 }, lofi:{ name:'Lo-fi / hip-hop', bpm:78 }, cinema:{ name:'Musique de film', bpm:72 },
  afro:{ name:'Afro / highlife', bpm:110 }, chanson:{ name:'Chanson française', bpm:92 }
};
const INFL = {
  pop:'Elton John, Coldplay, Adele, Billy Joel', ballade:'Adele (Someone Like You), John Legend, Yann Tiersen', classique:'Mozart, Chopin, Satie, Ludovico Einaudi',
  rock:'Elton John, Jerry Lee Lewis, Queen, Ben Folds', blues:'Pinetop Perkins, Professor Longhair, Dr. John, Ray Charles', funk:'Stevie Wonder (clavinet), Herbie Hancock, Vulfpeck',
  jazz:'Bill Evans, Oscar Peterson, Herbie Hancock, Brad Mehldau', bossa:'Antônio Carlos Jobim, Eliane Elias', neosoul:'Robert Glasper, D\'Angelo, Alicia Keys, Cory Henry',
  reggae:'Jackie Mittoo, Bob Marley & the Wailers (orgue)', flamenco:'Chano Domínguez, Michel Camilo', swing:'Scott Joplin, Fats Waller, Art Tatum, Teddy Wilson',
  country:'Floyd Cramer, Jerry Lee Lewis', gospel:'Aretha Franklin, Ray Charles, Kirk Franklin, Cory Henry', metal:'Dream Theater (Jordan Rudess), Nightwish',
  punk:'The Stranglers, Ben Folds Five', celtic:'Musique traditionnelle irlandaise, Enya', latin:'Rubén González, Eddie Palmieri, Chucho Valdés',
  lofi:'Nujabes, Joe Hisaishi (repris en lo-fi), J Dilla', cinema:'Hans Zimmer, Yann Tiersen, Joe Hisaishi, Ludovico Einaudi', afro:'Fela Kuti, Tony Allen, Ebo Taylor',
  chanson:'Michel Legrand, Jacques Brel, Véronique Sanson, Michel Berger'
};
const SOUND = {
  grand: { _:'Gardez le poignet souple et jouez avec le poids du bras plutôt qu\'avec les doigts seuls.', ballade:'Pédale de sustain changée à chaque accord (on relève puis on renfonce juste après l\'attaque).', classique:'Pédale légère et changée souvent ; faites chanter la note du haut.', jazz:'Peu de pédale, accords courts et précis, en swing.', blues:'Main gauche régulière comme une horloge, accents sur 2 et 4.', swing:'Main gauche légère sur les accords « pah », plus appuyée sur les basses.' },
  rhodes: { _:'Toucher léger : le piano électrique répond à la vitesse d\'attaque, jouez legato.', neosoul:'Laissez traîner les accords, un peu de trémolo et beaucoup d\'espace.', funk:'Attaques sèches et courtes, très rythmiques.' },
  organ: { _:'L\'orgue ne s\'éteint pas tout seul : relâchez les touches au bon moment, c\'est votre « pédale ».', gospel:'Accords pleins, main gauche sur la basse ; faites tourner le « Leslie » pour les montées.', reggae:'Le « bubble » : petits accords courts et réguliers.', rock:'Accords tenus et puissants, quelques glissandos.' },
  synth: { _:'Le son monte doucement : anticipez légèrement les changements d\'accord.', cinema:'Accords tenus et larges, laissez respirer.' }
};
const FN_S = { x:'Chromatique', T:'Tonique', SD:'Sous-dom.', D:'Dominante', sec:'Dom. sec.', tri:'Tritonique', EMP:'Emprunt', MOD:'Modal', NR:'Néo-R.', pass:'Passage', blues:'Blues' };
const FN = { x:'Hors tonalité', T:'Tonique', SD:'Sous-dominante', D:'Dominante', sec:'Dom. secondaire', tri:'Subst. tritonique', EMP:'Emprunt', MOD:'Modal', NR:'Néo-riemannien', pass:'Passage', blues:'Blues' };
const LVL_N = { deb:'Débutant', int:'Intermédiaire', adv:'Avancé' };

// ------------------------------------------------------------ État
const methodName = m => m === 'custom' ? 'Ma grille' : METHODS[m].name;
const DEF = { inst:'grand', level:'deb', style:'pop', key:'auto', mode:'auto', tempo:'auto', method:'auto', nbars:8, pattern:'auto', labels:'iv', hands:'acc', locks:{ inst:true, level:true } };
const LOCKS = ['inst','level','style','key','mode','tempo','method','nbars','pattern'];
const LOCK_NAMES = { inst:'instrument', level:'niveau', style:'style', key:'tonalité', mode:'mode', tempo:'tempo', method:'méthode', nbars:'longueur', pattern:'rythmique' };
const firstVisit = !localStorage.getItem(K('settings'));
if (PROFILE) { const h = document.querySelector('header.top h1'); if (h) h.insertAdjacentHTML('afterend', `<span class="prof" title="Profil séparé : ses réglages et sa progression ne touchent pas au profil principal">profil ${PROFILE}</span>`); }
let S = Object.assign({}, DEF, load(K('settings'), {}));
if (!INSTS[S.inst]) S.inst = 'grand';
S.locks = Object.assign({}, DEF.locks, S.locks || {});
let song = null, selected = 0, playState = { rh:true, lh:true, bass: S.hands === 'impro', drums:true, metro:false }, bpm = 80;
// Voicing affiché et joué : accompagnement (basse MG + accords MD) ou impro (accords MG, la MD libre pour la gamme)
const impro = () => S.hands === 'impro';
const V = c => impro() ? c.vi : c.v;
function makeImpro(c) {
  let lh = c.v.rh.map(m => m - 12);
  if (Math.min(...lh) < 40) lh = lh.map(m => m + 12);
  return { lh, rh: [], fingersLH: fingers(lh, 'L'), fingersRH: [], type: 'Accord à la main gauche', inv: c.v.inv };
}
function chordScale(c) {
  const code = ['sec', 'blues', 'tri'].includes(c.fn) ? (c.fn === 'tri' ? 'sec' : c.fn) : (song.scale === 'phrygDom' ? 'flam' : c.deg);
  return scaleForChord(c.q, song.style === 'blues' && c.q.includes('7') ? 'blues' : code);
}
let history = load(K('hist'), []);

function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1900); }

// ------------------------------------------------------------ Réglages
function renderSettings() {
  $('#inst').innerHTML = Object.entries(INSTS).map(([k, g]) => `<button data-v="${k}" class="${S.inst === k ? 'on' : ''}"><span class="i">${g.icon}</span>${g.name}</button>`).join('');
  $$('#lvl button').forEach(b => b.classList.toggle('on', b.dataset.v === S.level));
  const rec = INSTS[S.inst].styles;
  if (!STYLES[S.style]) S.style = rec[0];
  const opt = k => `<option value="${k}" ${S.style === k ? 'selected' : ''}>${STYLES[k].name}</option>`;
  $('#style').innerHTML = `<optgroup label="Conseillés : ${INSTS[S.inst].full}">${rec.map(opt).join('')}</optgroup><optgroup label="Autres styles">${Object.keys(STYLES).filter(k => !rec.includes(k)).map(opt).join('')}</optgroup>`;
  $('#key').innerHTML = `<option value="auto">Auto (adaptée au niveau)</option>` + KEYS.map(k => `<option value="${k.pc}" ${String(S.key) === String(k.pc) ? 'selected' : ''}>${D(k.n)}</option>`).join('');
  $('#method').innerHTML = Object.entries(METHODS).map(([k, m]) => `<option value="${k}" ${S.method === k ? 'selected' : ''}>${m.name}</option>`).join('');
  $('#method-desc').textContent = METHODS[S.method].desc;
  $('#nbars').value = S.nbars;
  $('#mode').value = S.mode;
  const tempos = []; for (let t = 40; t <= 200; t += 5) tempos.push(t);
  if (S.tempo !== 'auto' && !tempos.includes(+S.tempo)) tempos.push(+S.tempo), tempos.sort((a, b) => a - b);
  $('#tempo').innerHTML = `<option value="auto">Auto (${autoBpm()} BPM)</option>` + tempos.map(t => `<option value="${t}" ${String(S.tempo) === String(t) ? 'selected' : ''}>${t} BPM</option>`).join('');
  $$('.lk').forEach(b => { const on = !!S.locks[b.dataset.lk]; b.classList.toggle('on', on); b.textContent = on ? '🔒' : '🔓'; b.title = on ? 'Verrouillé : le dé n\'y touche pas' : 'Ouvert : le dé peut le changer'; });
  const pats = patternsFor(S.style, S.level);
  if (S.pattern !== 'auto' && !pats.find(p => p.id === S.pattern)) S.pattern = 'auto';
  $('#pattern').innerHTML = `<option value="auto">Variée (au hasard)</option>` + pats.map(p => `<option value="${p.id}" ${S.pattern === p.id ? 'selected' : ''}>${p.name}</option>`).join('');
  $('#labels').value = S.labels;
  const snd = SOUND[S.inst];
  $('#gtip').innerHTML = `<b>${INSTS[S.inst].full} · ${STYLES[S.style].name}</b><br>${snd[S.style] || snd._}<br><span class="small">🎧 À écouter : ${INFL[S.style] || ''}</span>` + (rec.includes(S.style) ? '' : `<br><i>Ce style n'est pas le terrain naturel de cet instrument, mais tout reste jouable.</i>`);
  $('#top-sub').innerHTML = `${INSTS[S.inst].name} · ${LVL_N[S.level]}`;
  const keyTxt = S.key === 'auto' ? 'tonalité auto' : 'en ' + D(KEYS.find(k => String(k.pc) === String(S.key)).n) + (S.mode === 'minor' ? ' mineur' : S.mode === 'major' ? ' majeur' : '');
  const modeTxt = S.mode === 'auto' || S.key !== 'auto' ? '' : S.mode === 'minor' ? ' · mineur' : ' · majeur';
  const nLock = LOCKS.filter(k => S.locks[k]).length;
  $('#sum').innerHTML = `<b>${INSTS[S.inst].icon} ${INSTS[S.inst].name} · ${STYLES[S.style].name}</b><br>${LVL_N[S.level]} · ${METHODS[S.method].name} · ${keyTxt}${modeTxt} · ${S.nbars} mes.${S.tempo !== 'auto' ? ' · ' + S.tempo + ' BPM' : ''}${nLock ? ` · 🔒${nLock}` : ''}`;
  save(K('settings'), S);
}
function bindSettings() {
  $('#inst').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.inst = b.dataset.v; if (!INSTS[S.inst].styles.includes(S.style)) S.style = INSTS[S.inst].styles[0]; renderSettings(); if (song) { song.inst = S.inst; } audio.ensureCtx(); audio.playChord([60, 64, 67], S.inst); });
  $('#lvl').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.level = b.dataset.v; renderSettings(); });
  $('#style').onchange = e => { S.style = e.target.value; S.pattern = 'auto'; renderSettings(); };
  $('#key').onchange = e => { S.key = e.target.value; save(K('settings'), S); };
  $('#method').onchange = e => { S.method = e.target.value; renderSettings(); };
  $('#nbars').onchange = e => { S.nbars = +e.target.value; save(K('settings'), S); };
  $('#pattern').onchange = e => { S.pattern = e.target.value; save(K('settings'), S); };
  $('#labels').onchange = e => { S.labels = e.target.value; save(K('settings'), S); if (song) renderSong(); };
  $('#mode').onchange = e => { S.mode = e.target.value; renderSettings(); };
  $('#tempo').onchange = e => { S.tempo = e.target.value; renderSettings(); if (song) { bpm = S.tempo === 'auto' ? autoBpm() : +S.tempo; updateBpmLabels(); } };
  $('#settings').addEventListener('click', e => { const b = e.target.closest('.lk'); if (!b) return; e.preventDefault(); e.stopPropagation(); S.locks[b.dataset.lk] = !S.locks[b.dataset.lk]; renderSettings(); });
  $('#gen').onclick = () => { $('#settings').open = false; $('#dice-note').textContent = ''; newSong(); };
  $('#dice').onclick = () => { const b = $('#dice'); b.classList.remove('roll'); void b.offsetWidth; b.classList.add('roll'); surprise(); };
  // première visite : on joue tout de suite, les réglages restent repliés
}

// ------------------------------------------------------------ Construction d'une grille
function chooseKey(prog) {
  if (S.key !== 'auto') return +S.key;
  const minor = prog.mode === 'minor';
  let pool;
  if (prog.scale === 'phrygDom') pool = [4, 9, 2];
  else if (S.level === 'deb') pool = minor ? [9, 4, 2] : [0, 7, 5, 2];          // peu de touches noires
  else if (['jazz', 'bossa', 'lofi', 'neosoul', 'swing'].includes(S.style)) pool = minor ? [2, 7, 0, 5] : [5, 10, 3, 0, 8]; // tonalités « bémol » du jazz
  else if (S.style === 'gospel') pool = minor ? [5, 0, 7] : [8, 3, 10, 1, 5];   // gospel : Lab, Mib, Réb…
  else if (S.style === 'blues') pool = minor ? [9, 0, 7] : [7, 0, 5, 10];
  else pool = minor ? [9, 4, 2, 7, 0] : [0, 7, 2, 9, 5, 10, 3];
  return rnd(pool);
}
function useFlat(keyPc, mode) {
  const ref = mode === 'minor' ? mod12(keyPc + 3) : keyPc;
  return KEYS.find(k => k.pc === ref).flat;
}
function adaptQuality(q) {
  let r = simplify(q, S.level);
  if (S.level === 'adv') r = enrich(r, S.style);
  if (['metal', 'punk'].includes(S.style) && ['', 'm', 'maj7', 'm7', '7', 'sus4', 'sus2'].includes(r) && S.level === 'deb') r = '5';
  return r;
}
function spellFlat(off, q, keyFlat) {
  if ((q === 'dim7' || q === 'dim') && [1, 6, 8].includes(off)) return false;
  if ([1, 3, 8, 10].includes(off)) return true;
  return keyFlat;
}
function displayQ(q) { return q.replace('m7b5', 'm7♭5').replace('7b9', '7♭9').replace('7#9', '7♯9').replace('#11', '♯11'); }
const FIG = c => c.slash === undefined || c.slash === null ? '' : ({ 3:'⁶', 4:'⁶', 7:'⁶₄', 6:'⁶₄', 8:'⁶₄', 10:'⁴₂', 11:'⁴₂' }[c.slash] || '');

function buildSong(prog, keyPc, patternId) {
  gridPick = null; detailPick = null;
  const flat = useFlat(keyPc, prog.mode);
  const chords = [];
  prog.bars.forEach((bar, bi) => bar.forEach((c, k) => {
    const root = mod12(keyPc + c.off);
    const q = prog.method === 'custom' || (prog.method === 'cliche' && S.level !== 'deb') ? c.q : (prog.method === 'cliche' ? (c.q === 'aug' || c.q === 'mMaj7' ? c.q : adaptQuality(c.q)) : adaptQuality(c.q));
    const fl = prog.method === 'custom' ? !!c.flatSpelled || (flat && !c.src?.includes('#')) : spellFlat(c.off, q, flat);
    let name = c.src && prog.method === 'custom' ? c.src : noteName(root, fl) + displayQ(q);
    if (c.slash !== undefined && c.slash !== null && prog.method !== 'custom') name += '/' + noteName(root + c.slash, fl);
    chords.push(Object.assign({}, c, { root, q, fl, origQ: c.q, bar: bi, half: bar.length > 1 ? k : -1, name, rn: roman(c.off, q) + FIG(c) }));
  }));
  const vs = voiceProgression(chords, q => profileFor(S.inst, S.style, S.level, q));
  chords.forEach((c, i) => { c.v = vs[i]; c.vi = makeImpro(c); });
  const pats = patternsFor(S.style, S.level);
  let pattern = (patternId && Object.values(PATTERNS).flat().find(p => p.id === patternId)) || (S.pattern !== 'auto' && pats.find(p => p.id === S.pattern));
  if (!pattern) {
    const atLvl = pats.filter(p => p.lvl === S.level);
    const pool = (atLvl.length ? atLvl.concat(pats) : pats).filter(p => !song || !song.pattern || p.id !== song.pattern.id);
    pattern = rnd(pool.length ? pool : pats);
  }
  const s = { prog, key: keyPc, flat, mode: prog.mode, scale: prog.scale, method: prog.method, style: S.style, inst: S.inst, level: S.level,
    chords, pattern, swing: !!pattern.swing || ['blues', 'jazz', 'swing'].includes(S.style),
    title: prog.title, why: prog.why, tip: prog.tip };
  s.bars = prog.bars.map((bar, bi) => ({ chords: chords.filter(c => c.bar === bi), pSteps: pattern.steps }));
  rebuildEvents(s);
  return s;
}
function rebuildEvents(s) {
  s.bars.forEach((b, bi) => {
    const next = s.bars[(bi + 1) % s.bars.length].chords[0];
    if (S.hands === 'impro') {
      // la rythmique de la main droite est jouée par la main gauche, avec l'accord dans le médium
      const pat = Object.assign({}, s.pattern, { lh: s.pattern.lh.split(' ').map(() => '-').join(' ') });
      const fake = b.chords.map(c => Object.assign({}, c, { v: { rh: c.vi.lh, lh: [c.vi.lh[0]] } }));
      b.pianoEv = barEvents(pat, fake, next.root).filter(e => e.hand === 'R').map(e => Object.assign(e, { hand: 'L' }));
    } else b.pianoEv = barEvents(s.pattern, b.chords, next.root);
    b.pSteps = s.pattern.steps;
  });
}

function autoBpm() { return STYLES[S.style].bpm - (S.level === 'deb' ? 24 : S.level === 'int' ? 10 : 0); }
// Génère une grille en respectant le mode demandé (majeur / mineur) quand c'est possible
function genProg() {
  let prog = null;
  for (let i = 0; i < 30; i++) {
    const p = generate({ style: S.style, method: S.method, bars: S.nbars, level: S.level, avoid: i < 15 ? history : [] });
    if (S.mode === 'auto' || p.mode === S.mode) return p;
    prog = prog || p;
  }
  toast(`Pas de grille ${S.mode === 'minor' ? 'mineure' : 'majeure'} avec ce style et cette méthode`);
  return prog;
}
function pickW(w) { const e = Object.entries(w).filter(([, v]) => v > 0); let t = Math.random() * e.reduce((a, [, v]) => a + v, 0); for (const [k, v] of e) if ((t -= v) <= 0) return k; return e[0][0]; }
// 🎲 Surprise : tire au hasard les réglages non verrouillés, en restant cohérent pour un pianiste
function surprise() {
  const L = S.locks;
  if (!L.level) S.level = rnd(['deb', 'int', 'adv']);
  const okStyles = INSTS[S.inst].styles;
  if (!L.style && !L.inst) { S.inst = rnd(['grand', 'grand', 'grand', 'rhodes', 'organ', 'synth']); S.style = rnd(INSTS[S.inst].styles.filter(x => x !== S.style)) || S.style; }
  else if (!L.style) S.style = rnd(okStyles.filter(x => x !== S.style)) || S.style;
  else if (!L.inst) { const is = Object.keys(INSTS).filter(k => INSTS[k].styles.includes(S.style)); if (is.length) S.inst = rnd(is.length > 1 ? is.filter(k => k !== S.inst) : is); }
  if (!L.method) S.method = pickW(methodsFor(S.style));
  if (!L.nbars) S.nbars = rnd([4, 8, 8, 8, 12, 16]);
  if (!L.pattern) S.pattern = 'auto';
  if (!L.mode) S.mode = 'auto';
  if (!L.key) S.key = 'auto';
  if (!L.tempo) S.tempo = 'auto';
  if (S.method === 'neo' && S.mode !== 'auto') S.method = 'auto';
  newSong(true, true);
  // fixe les valeurs tirées pour qu'elles soient visibles (et rejouables) dans les réglages
  if (!L.mode) S.mode = song.mode;
  if (!L.key) S.key = String(song.key);
  if (!L.tempo) { const t = Math.round((autoBpm() + (Math.random() * 20 - 10)) / 5) * 5; bpm = Math.max(40, Math.min(200, t)); S.tempo = String(bpm); updateBpmLabels(); }
  renderSettings();
  const kept = LOCKS.filter(k => L[k]).map(k => LOCK_NAMES[k]);
  $('#dice-note').textContent = `🎲 ${INSTS[S.inst].name} · ${STYLES[S.style].name} · ${keyLabel(song)} · ${bpm} BPM` + (kept.length ? ` — gardé : ${kept.join(', ')}` : '');
}

function newSong(scroll = true, fromDice = false) {
  audio.stop(); setPlayBtn(false);
  if (!fromDice) $('#dice-note').textContent = '';
  const prog = genProg();
  history = [prog.sig].concat(history.filter(h => h !== prog.sig)).slice(0, 40);
  save(K('hist'), history);
  song = buildSong(prog, chooseKey(prog));
  bpm = S.tempo === 'auto' ? autoBpm() : +S.tempo;
  selected = 0;
  renderSong();
  if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ------------------------------------------------------------ Affichage de la grille
function keyLabel(s) {
  const n = nn(s.key, s.flat);
  if (s.method === 'neo') return `départ sur ${n}`;
  if (s.method === 'custom') return `${n} ${s.mode === 'minor' ? 'mineur' : 'majeur'} (détectée)`;
  if (s.scale === 'phrygDom') return `${n} phrygien dominant`;
  return `${n} ${s.mode === 'minor' ? 'mineur' : 'majeur'}`;
}
const kbOpts = c => ({ flat: c.fl ?? song.flat, labels: S.labels === 'notes' ? 'notes' : 'iv' });
function miniKb(c) {
  const v = impro() ? { rh: c.vi.lh, lh: [] } : c.v;
  return voicingKeyboard(v, c.root, c.q, Object.assign({ lh: false, ww: 13, wh: 46, pad: 1, cls: 'mini', span: 22 }, kbOpts(c)));
}
const lhText = c => impro() ? 'accord · M.D. : impro' : 'M.G. ' + c.v.lh.map(m => nn(m, c.fl ?? song.flat)).join('+');
function nn(pc, flat) { return D(noteName(pc, flat)); }
function songStaff(s, perLine = 4, mw = 150) {
  const meas = s.bars.map(b => ({ chords: b.chords.map(c => {
    const rn = c.name.replace(/^([A-G][#b]?).*$/, '$1');
    const v = V(c);
    return { name: c.name, rh: v.rh.map(m => spellMidi(m, c.root, c.q, rn)), lh: v.lh.map(m => spellMidi(m, c.root, c.q, rn)) };
  }) }));
  return grandStaff(meas, { perLine, mw });
}
function renderSong() {
  const s = song;
  const scaleK = scaleForProgression(s);
  const barsHtml = s.bars.map((b, bi) => `<div class="bar ${b.chords.length > 1 ? 'two' : ''}" data-bar="${bi}"><span class="n">${bi + 1}</span>${b.chords.map(c => {
    const idx = s.chords.indexOf(c);
    return `<button class="ch" data-i="${idx}" aria-label="Explorer ${esc(D(c.name))}"><span class="s">${esc(D(c.name))}</span>${miniKb(c)}<span class="lht">${esc(lhText(c))}</span><span class="meta"><span class="r">${esc(c.rn)}</span><span class="f f-${c.fn}">${FN_S[c.fn] || c.fn}</span></span></button>`;
  }).join('')}</div>`).join('');
  const gOpts = gridScaleOptions(s, scaleK);
  if (!gOpts.find(o => o.sk === gridPick)) gridPick = scaleK;
  const gCur = gOpts.find(o => o.sk === gridPick) || gOpts[0];
  const gLo = 60 + mod12(s.key) - (mod12(s.key) > 6 ? 12 : 0);
  const scaleHtml = scaleK && gCur ? `<div class="card" id="grid-scale"><h2>🎶 Gammes pour improviser (main droite)</h2>
      ${gOpts.length > 1 ? `<p class="muted small">Plusieurs gammes marchent sur toute la grille : chacune donne une couleur différente. Touchez-en une pour la voir sur le clavier avec son doigté.</p>
      <div class="sc-chips" id="grid-chips">${gOpts.map(o => `<button class="sc-chip ${o.sk === gCur.sk ? 'on' : ''}" data-sk="${o.sk}">${esc(o.name)}${o.main ? ' ★' : ''}</button>`).join('')}</div>` : ''}
      <p><b>${nn(s.key, s.flat)} ${gCur.name}</b> : ${gCur.iv.map(i => nn(s.key + i, s.flat)).join(' – ')}</p>
      ${scaleInfoHtml(gCur, s.key)}
      <p class="small ${gCur.ok === gCur.total ? 'ok-t' : 'muted'}">${gCur.ok === gCur.total ? `✓ Convient à tous les accords de la grille.` : `Convient à ${gCur.ok} accord${gCur.ok > 1 ? 's' : ''} sur ${gCur.total}. Sur ${esc(gCur.bad.map(D).join(', '))}, changez de gamme ou visez les notes de l'accord.`}</p>
      <div class="kbw">${scaleKeyboard(s.key, gCur.iv, { lo: gLo, hi: gLo + 24, flat: s.flat, labels: S.labels === 'notes' ? 'notes' : 'deg', ww: 20, wh: 80, fingerMap: fingerMapFor(gLo, gCur.iv) })}</div>
      ${degLegend()}
      <div class="btns"><button class="btn sec sm" id="play-scale">🔊 Écouter la gamme</button><button class="btn sec sm" id="go-scale">🎯 Exercice de doigtés</button></div></div>`
    : `<div class="card"><h2>🎶 Improviser</h2><p>Ici la tonalité change à chaque accord : improvisez avec les notes de chaque accord (touchez un accord pour voir ses gammes).</p></div>`;

  $('#result').innerHTML = `
    <div class="card hl">
      <span class="badge m">${methodName(s.method)}</span><span class="badge">${STYLES[s.style].name}</span><span class="badge">${esc(keyLabel(s))}</span>
      <h2 style="margin-top:6px">${esc(s.title)}</h2>
      <div class="seg hands" id="hands"><button data-v="acc" class="${impro() ? '' : 'on'}">🎹 Accompagner<small>basse MG · accords MD</small></button><button data-v="impro" class="${impro() ? 'on' : ''}">🎷 Improviser<small>accords MG · gamme MD</small></button></div>
      <div class="bars" id="bars">${barsHtml}</div>
      <p class="muted small">${impro() ? 'Mode impro : le petit clavier montre l\'accord de la main gauche (dans le médium). La main droite improvise avec la gamme ci-dessous ; en mode jeu, la gamme de chaque accord s\'affiche en direct.' : 'Le petit clavier montre la main droite'} (couleurs : <b style="color:#ef4444">fondamentale</b>, <b style="color:#3b82f6">tierce</b>, <b style="color:#10b981">quinte</b>, <b style="color:#f59e0b">septième</b>, <b style="color:#a855f7">extension</b>). Touchez un accord pour les deux mains et les doigtés.</p>
      <div class="btns noprint">
        <button class="btn stage-go" id="b-stage">🎬 Mode jeu plein écran</button>
        <button class="btn" id="b-play">▶ Écouter</button>
        <button class="btn alt" id="b-var">🔁 Autre grille</button>
      </div>
    </div>
    <div class="card">
      <h2>🎼 Partition (deux mains)</h2>
      <div class="staffw">${songStaff(s)}</div>
      <p class="muted small">Clé de sol : main droite. Clé de fa : main gauche. Les accords sont écrits tels qu'ils sont joués ici, avec les renversements choisis pour enchaîner sans sauter.</p>
    </div>
    <div class="card">
      <h2>🧠 Pourquoi ça marche</h2>
      <div class="why">${esc(s.why)}</div>
      <div class="legend"><span><i style="background:var(--T)"></i>Tonique (repos)</span><span><i style="background:var(--SD)"></i>Sous-dominante (départ)</span><span><i style="background:var(--D)"></i>Dominante (tension)</span><span><i style="background:#e11d48"></i>Dominante secondaire</span><span><i style="background:var(--X)"></i>Couleur (emprunt, modal…)</span></div>
      <div class="tip">🖐 <b>Voicings :</b> ${esc(s.chords[0].v ? profileFor(S.inst, S.style, S.level, s.chords[0].q).label : '')}</div>
      ${s.level === 'deb' && s.chords.some(c => c.origQ !== c.q) ? '<p class="muted small">Niveau débutant : les accords enrichis sont simplifiés en accords de 3 notes. Passez en Intermédiaire pour les septièmes.</p>' : ''}
      <div class="btns noprint">
        <button class="btn sec sm" id="b-save">⭐ Sauvegarder</button>
        <button class="btn sec sm" id="b-img">🖼 Image</button>
        <button class="btn sec sm" id="b-pdf">📄 PDF</button>
      </div>
    </div>
    <div class="card">
      <h2>🥁 Rythmique · ${esc(s.pattern.name)}</h2>
      <div class="tip">${esc(s.pattern.tip)}</div>
      ${rhythmGrid(s.pattern)}
      <div class="btns noprint"><button class="btn sec sm" id="b-rhy">🔀 Autre rythmique</button><button class="btn sec sm" id="b-solo-l">𝄢 Écouter la main gauche seule</button><button class="btn sec sm" id="b-solo-r">𝄞 Écouter la main droite seule</button></div>
    </div>
    ${scaleHtml}
    <div class="card"><h2>💡 Pour progresser</h2><div class="tip">${esc(s.tip)}</div>
      <p>Ensuite : allez dans <b>Exercices</b>, ils reprennent exactement les accords, la gamme et la rythmique de cette grille.</p></div>`;
  $('#hands').onclick = e => {
    const b = e.target.closest('button'); if (!b || b.dataset.v === S.hands) return;
    const was = audio.isPlaying(); audio.stop(); setPlayBtn(false);
    S.hands = b.dataset.v; save(K('settings'), S);
    playState.bass = impro(); syncToggles();
    rebuildEvents(song); renderSong();
    toast(impro() ? 'Mode impro : la main gauche joue les accords, la basse est activée. À vous la main droite !' : 'Mode accompagnement : basse à gauche, accords à droite.');
    if (was) startPlay();
  };
  $('#bars').onclick = e => { const b = e.target.closest('.ch'); if (!b) return; openSheet(+b.dataset.i); };
  $('#b-play').onclick = togglePlay;
  $('#b-var').onclick = () => newSong();
  $('#b-rhy').onclick = () => { const p = song.pattern; const n = buildSong(song.prog, song.key); song.pattern = n.pattern; song.swing = n.swing; rebuildEvents(song); if (song.pattern.id === p.id) toast('Un seul motif disponible à ce niveau'); renderSong(); };
  $('#b-solo-l').onclick = () => soloHand('L');
  $('#b-solo-r').onclick = () => soloHand('R');
  $('#b-save').onclick = saveFav;
  $('#b-pdf').onclick = exportPdf;
  $('#b-img').onclick = exportImage;
  $('#b-stage').onclick = openStage;
  const ps = $('#play-scale');
  if (ps) ps.onclick = () => playScale(s.key, gCur.iv);
  const gc = $('#grid-chips');
  if (gc) gc.onclick = e => { const b = e.target.closest('[data-sk]'); if (!b) return; gridPick = b.dataset.sk; const y = window.scrollY; renderSong(); window.scrollTo(0, y); playScale(s.key, (gOpts.find(o => o.sk === gridPick) || gCur).iv); };
  const gs = $('#go-scale');
  if (gs) gs.onclick = () => { goTab('exo'); const d = $('#exo-list details[data-id="scale"]'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth' }); } };
  $('#player').classList.add('on');
  updateBpmLabels();
  renderExercises();
}
function soloHand(h) {
  audio.stop(); setPlayBtn(false);
  playState.rh = h === 'R'; playState.lh = h === 'L';
  syncToggles();
  startPlay();
  toast(h === 'L' ? 'Main gauche seule : jouez la main droite par-dessus !' : 'Main droite seule : jouez la main gauche par-dessus !');
}
function syncToggles() {
  $$('#player .tg').forEach(x => x.classList.toggle('on', !!playState[x.dataset.t]));
  $$('#stage .tg').forEach(x => x.classList.toggle('on', !!playState[x.dataset.st]));
}

let gridPick = null, detailPick = null;
const improPick = {};
const scaleBase = t => 60 + mod12(t) - (mod12(t) > 6 ? 12 : 0);
function playScale(tonic, iv) { const base = scaleBase(tonic); const up = iv.map(i => base + i).concat([base + 12]); audio.playMidiSeq(up.concat(up.slice(0, -1).reverse()), song.inst, 0.24); }
function chordScaleOpts(c) { return scaleOptions(c, song, chordScale(c), scaleForProgression(song), song.level === 'deb' ? 4 : 6); }
// Doigté main droite sur une octave montante (pouce jamais sur une touche noire)
function fingerMapFor(lo, iv) {
  const notes = iv.map(i => lo + i).concat([lo + 12]);
  const f = scaleFingering(notes, 'R');
  if (!f.some(x => x)) return null;
  if (f[0] !== 1 && !isBlack(notes[0]) && f[1] >= 2) f[0] = 1; // on part du pouce sur la tonique quand c'est possible
  const m = {}; notes.forEach((n, i) => { m[n] = f[i]; });
  return m;
}
// Repères propres au clavier : touches noires, position de la main
function pianoHint(tonic, iv) {
  const pcs = iv.map(i => mod12(tonic + i));
  const nb = pcs.filter(p => isBlack(p)).length;
  const fm = fingerMapFor(scaleBase(tonic), iv);
  let t = nb === 0 ? 'Que des touches blanches.' : nb === pcs.length ? 'Que des touches noires : la main reste posée, idéal pour improviser sans regarder.' : `${nb} touche${nb > 1 ? 's' : ''} noire${nb > 1 ? 's' : ''} : ${pcs.filter(p => isBlack(p)).map(p => nn(p, song.flat)).join(', ')}.`;
  if (fm) t += ' Doigté main droite au-dessus des touches (1 = pouce) : le pouce passe sous la main, jamais sur une touche noire.';
  else t += ' Doigté libre : pas de pouce sur les touches noires, déplacez la main par petits groupes.';
  return t;
}
function scaleInfoHtml(o, tonic) {
  const out = o.out && o.out.length ? ` · notes hors tonalité : <b>${o.out.map(p => nn(p, song.flat)).join(', ')}</b>` : '';
  const tags = (o.tags || []).map(t => `<span class="sc-tag">${esc(t)}</span>`).join('');
  return `<div class="sc-info">${tags}<div><b>Couleur :</b> ${esc(o.color)}${out}</div><div><b>Quand :</b> ${esc(o.when)}</div><div><b>Au clavier :</b> ${esc(pianoHint(tonic, o.iv))}</div></div>`;
}
function degLegend() {
  return `<div class="legend">${DEG_LEGEND.map(([l, c, n]) => `<span><i style="background:${c}"></i>${l} ${n}</span>`).join('')}</div>`;
}
function subsHtml(c) {
  const i = song.chords.indexOf(c);
  const subs = substitutions(c, song.chords[(i + 1) % song.chords.length], song.flat);
  if (!subs.length) return '';
  return `<h3>Idées de substitution</h3><div class="subs">${subs.map(x => `<div><b>${esc(x.name)}</b> · ${esc(x.why)}</div>`).join('')}</div>`;
}
const allNotes = v => v.lh.concat(v.rh);
function openSheet(i) {
  if (i !== selected) detailPick = null;
  selected = i;
  renderDetail();
  $('#sheet').classList.add('on'); $('#sheet').setAttribute('aria-hidden', 'false');
  $('.sheet-in').scrollTop = 0;
  audio.playChord(allNotes(V(song.chords[i])), song.inst);
}
function closeSheet() { $('#sheet').classList.remove('on'); $('#sheet').setAttribute('aria-hidden', 'true'); }
function renderDetail() {
  const c = song.chords[selected];
  if (!c || !c.v) { $('#detail').innerHTML = ''; return; }
  const iv = CHORDS[c.q].iv;
  const fl = c.fl ?? song.flat;
  const rnm = c.name.replace(/^([A-G][#b]?).*$/, '$1');
  const tones = iv.map(i => `<span class="tone" style="background:${roleColor(intervalRole(i))}">${D(toneName(c.root, i, c.q, rnm))} <small>${intervalLabel(i, c.q)}</small></span>`).join('');
  const sOpts = chordScaleOpts(c);
  const sCur = sOpts.find(o => o.sk === detailPick) || sOpts[0];
  const prof = profileFor(S.inst, S.style, S.level, c.q);
  const alts = alternatives(c, prof, 6);
  const altHtml = alts.map((v, i) => `<button data-a="${i}" class="${v.rh.join() === c.v.rh.join() ? 'on' : ''}">${voicingKeyboard(v, c.root, c.q, Object.assign({ lh: false, ww: 12, wh: 44, pad: 1 }, kbOpts(c)))}<span class="small">${esc(v.inv)}</span></button>`).join('');
  const simplified = c.origQ !== c.q ? `<p class="muted small">Accord d'origine : ${nn(c.root, song.flat)}${displayQ(c.origQ)} — simplifié pour votre niveau.</p>` : '';
  const rn = c.name.replace(/^([A-G][#b]?).*$/, '$1');
  const staff = grandStaff([{ chords: [{ name: c.name, rh: c.v.rh.map(m => spellMidi(m, c.root, c.q, rn)), lh: c.v.lh.map(m => spellMidi(m, c.root, c.q, rn)), fgR: c.v.fingersRH.join('-'), fgL: c.v.fingersLH.join('-') }] }], { perLine: 1, mw: 120, numbers: false });
  const lo = 60 + mod12(c.root) - (mod12(c.root) > 6 ? 12 : 0);
  $('#detail').innerHTML = `
    <h2>${esc(D(c.name))} <span class="muted" style="font-size:.9rem">· ${esc(c.rn)} · ${CHORDS[c.q].name}</span></h2>
    <span class="f f-${c.fn}" style="display:inline-block;padding:2px 8px;border-radius:6px;color:#fff;font-weight:800;font-size:.75rem">${FN[c.fn] || c.fn}</span>
    <p>${esc(c.why || '')}</p>
    ${impro() ? `<div class="tip">🎷 <b>Mode impro</b> : la main gauche joue l'accord ci-dessous dans le médium, la main droite improvise avec la gamme proposée en bas de cette fiche.</div><div class="kbw">${voicingKeyboard(c.vi, c.root, c.q, Object.assign({ fingers: true, hands: true, cLabels: 'fr', ww: 20, wh: 84 }, kbOpts(c)))}</div><h3>En accompagnement (basse + accords)</h3>` : ''}
    <div class="kbw">${voicingKeyboard(c.v, c.root, c.q, Object.assign({ fingers: true, hands: true, cLabels: 'fr', ww: 20, wh: 84 }, kbOpts(c)))}</div>
    <p class="small">Chiffres au-dessus des touches : les doigts (1 = pouce … 5 = auriculaire). Main droite : <b>${esc(c.v.type)}</b>, ${esc(c.v.inv)}.</p>
    <div class="detail"><div class="staffw sm">${staff}</div><div>
      <div class="tones">${tones}</div>
      ${simplified}
      <div class="btns"><button class="btn sm" id="d-strum">🔊 Accord</button><button class="btn sec sm" id="d-arp">🎵 Arpège</button><button class="btn sec sm" id="d-rh">𝄞 Main droite</button><button class="btn sec sm" id="d-lh">𝄢 Main gauche</button></div>
      <div class="nav-ch"><button class="btn sec sm" id="d-prev">← Préc.</button><button class="btn sec sm" id="d-next">Suiv. →</button></div>
    </div></div>
    ${subsHtml(c)}
    <h3>Autres positions de la main droite</h3>
    <div class="alts" id="alts">${altHtml}</div>
    <h3>Improviser sur cet accord (main droite) : ${sOpts.length} gamme${sOpts.length > 1 ? 's' : ''} possible${sOpts.length > 1 ? 's' : ''}</h3>
    <div class="sc-chips" id="d-chips">${sOpts.map(o => `<button class="sc-chip ${o.sk === sCur.sk ? 'on' : ''}" data-sk="${o.sk}">${esc(nn(c.root, fl))} ${esc(o.name)}</button>`).join('')}</div>
    ${scaleInfoHtml(sCur, c.root)}
    <p class="small">${sCur.iv.map(i => nn(c.root + i, fl)).join(' – ')} <button class="btn sec sm" id="d-scale">🔊 Écouter</button></p>
    <div class="kbw">${scaleKeyboard(c.root, sCur.iv, { lo, hi: lo + 24, flat: song.flat, chordPcs: chordPcs(c.root, c.q), chordRoot: c.root, q: c.q, ww: 18, wh: 74, fingerMap: fingerMapFor(lo, sCur.iv) })}</div>
    <p class="muted small">Touches colorées : les notes de l'accord (rouge = fondamentale, bleu = tierce, vert = quinte, orange = septième, violet = extensions). Touches grises : les autres notes de la gamme, pour passer d'une note de l'accord à l'autre.</p>`;
  $('#d-strum').onclick = () => audio.playChord(allNotes(V(c)), song.inst);
  $('#d-rh').onclick = () => audio.playChord(c.v.rh, song.inst);
  $('#d-scale').onclick = () => playScale(c.root, sCur.iv);
  $('#d-chips').onclick = e => { const b = e.target.closest('[data-sk]'); if (!b) return; detailPick = b.dataset.sk; const st = $('.sheet-in').scrollTop; renderDetail(); $('.sheet-in').scrollTop = st; const o = sOpts.find(x => x.sk === detailPick); if (o) playScale(c.root, o.iv); };
  $('#d-lh').onclick = () => audio.playChord(c.v.lh, song.inst);
  const n = song.chords.length;
  $('#d-prev').onclick = () => openSheet((selected - 1 + n) % n);
  $('#d-next').onclick = () => openSheet((selected + 1) % n);
  $('#d-arp').onclick = () => audio.playMidiSeq(allNotes(c.v).sort((a, b) => a - b), song.inst, 0.22);
  $('#alts').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    c.v = alts[+b.dataset.a]; c.vi = makeImpro(c);
    rebuildEvents(song);
    audio.playChord(allNotes(c.v), song.inst);
    const y = window.scrollY, st = $('.sheet-in').scrollTop; renderSong(); renderDetail(); window.scrollTo(0, y); $('.sheet-in').scrollTop = st;
  };
}

// ------------------------------------------------------------ Lecture
let wakeLock = null;
async function lockScreen(on) {
  try {
    if (on && 'wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch {}
}
function setPlayBtn(on) {
  $('#pl-play').textContent = on ? '■' : '▶';
  $('#pl-play').classList.toggle('on', on);
  const b = $('#b-play'); if (b) b.textContent = on ? '■ Arrêter' : '▶ Écouter';
  $('#st-play').textContent = on ? '■' : '▶'; $('#st-play').classList.toggle('on', on);
  if (!on) $$('.bar').forEach(x => x.classList.remove('now'));
  lockScreen(on);
}
let stageOpen = false, stageCur = -1;
const stageCfg = { from: 0, to: null, step: 0, max: 0 };
function togglePlay() {
  if (!song) return;
  if (audio.isPlaying()) { audio.stop(); setPlayBtn(false); return; }
  startPlay();
}
function startPlay() {
  audio.ensureCtx();
  setPlayBtn(true);
  const from = stageOpen ? stageCfg.from : 0;
  const to = stageOpen && stageCfg.to !== null ? stageCfg.to : song.bars.length - 1;
  stageCur = -1;
  audio.play(song, Object.assign({}, playState, {
    bpm: () => bpm, from, to,
    onBar: i => $$('.bar').forEach(x => x.classList.toggle('now', +x.dataset.bar === i)),
    onBeat: (bar, beat) => stageBeat(bar, beat, from, to),
    onLoop: n => {
      if (stageOpen && stageCfg.step > 0 && bpm < stageCfg.max) { bpm = Math.min(stageCfg.max, bpm + stageCfg.step); updateBpmLabels(); }
      if (stageOpen) $('#st-info').textContent = `Tour ${n + 1} · ${bpm} BPM` + (stageCfg.step > 0 ? (bpm >= stageCfg.max ? ' · objectif atteint 🎉' : ` · objectif ${stageCfg.max} BPM`) : '');
    }
  }));
}
function updateBpmLabels() { $('#pl-bpm').textContent = bpm + ' BPM'; $('#st-bpm').textContent = bpm + ' BPM'; }

// ------------------------------------------------------------ Mode jeu plein écran
function openStage() {
  if (!song) return;
  audio.stop(); setPlayBtn(false);
  stageOpen = true;
  const n = song.bars.length;
  if (stageCfg.to === null || stageCfg.to >= n || stageCfg.from >= n) { stageCfg.from = 0; stageCfg.to = n - 1; }
  const opts = sel => Array.from({ length: n }, (_, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${i + 1}</option>`).join('');
  $('#st-from').innerHTML = opts(stageCfg.from);
  $('#st-to').innerHTML = opts(stageCfg.to);
  stageCfg.max = stageCfg.max > bpm ? stageCfg.max : bpm + 20;
  fillMax();
  $('#st-prog').value = String(stageCfg.step);
  $('#st-info').textContent = 'Choisissez les mesures à répéter : la lecture tourne en boucle sur ce passage.';
  syncToggles();
  updateBpmLabels();
  showStageChord(song.bars[stageCfg.from].chords[0], nextChordAfter(stageCfg.from, 0, stageCfg.from, stageCfg.to), stageCfg.from);
  $$('#st-beats i').forEach(x => x.className = '');
  $('#stage').classList.add('on'); $('#stage').setAttribute('aria-hidden', 'false');
  lockScreen(true);
  try { if (document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); } catch {}
}
function fillMax() {
  const maxs = []; for (let b = bpm + 5; b <= Math.min(240, bpm + 60); b += 5) maxs.push(b);
  if (stageCfg.max <= bpm) stageCfg.max = bpm + 20;
  $('#st-max').innerHTML = maxs.map(b => `<option value="${b}" ${b === stageCfg.max ? 'selected' : ''}>${b} BPM</option>`).join('');
}
function closeStage() {
  if (!stageOpen) return;
  stageOpen = false;
  audio.stop(); setPlayBtn(false);
  $('#stage').classList.remove('on'); $('#stage').setAttribute('aria-hidden', 'true');
  try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch {}
}
function nextChordAfter(bar, ci, from, to) {
  const cs = song.bars[bar].chords;
  if (ci + 1 < cs.length) return cs[ci + 1];
  const nb = bar + 1 > to ? from : bar + 1;
  return song.bars[nb].chords[0];
}
let stageShown = null;
function showStageChord(c, nx, bar) {
  stageShown = [c, nx, bar];
  $('#st-name').textContent = D(c.name);
  $('#st-dg').innerHTML = voicingKeyboard(V(c), c.root, c.q, Object.assign({ fingers: true, hands: true, ww: 20, wh: 90 }, kbOpts(c)));
  $('#stage').classList.toggle('imp', impro());
  if (impro()) {
    const opts = chordScaleOpts(c), pk = c.root + ':' + c.q;
    const cur = opts.find(o => o.sk === improPick[pk]) || opts[0];
    const lo = 60 + mod12(c.root) - (mod12(c.root) > 6 ? 12 : 0);
    $('#st-scale').innerHTML = `<div class="st-lab">Main droite : improvisez avec ${nn(c.root, c.fl ?? song.flat)} ${cur.name}</div>` + (opts.length > 1 ? `<div class="sc-chips imp-chips" data-pk="${pk}">${opts.map(o => `<button class="sc-chip ${o.sk === cur.sk ? 'on' : ''}" data-sk="${o.sk}">${esc(o.name)}</button>`).join('')}</div>` : '') + scaleKeyboard(c.root, cur.iv, { lo, hi: lo + 19, flat: song.flat, chordPcs: chordPcs(c.root, c.q), chordRoot: c.root, q: c.q, ww: 18, wh: 66 }) + '<div class="st-lab">touches colorées = notes de l\'accord (sûres sur les temps forts) · grises = notes de passage</div>';
  } else $('#st-scale').innerHTML = '';
  $('#st-nname').textContent = nx ? D(nx.name) : '';
  $('#st-ndg').innerHTML = nx ? voicingKeyboard(impro() ? { rh: nx.vi.lh, lh: [] } : nx.v, nx.root, nx.q, Object.assign({ lh: false, ww: 12, wh: 50, pad: 1, span: 22 }, kbOpts(nx))) : '';
  $('#st-pos').textContent = `Mesure ${bar + 1} / ${song.bars.length}`;
  const m = $('.st-main'); m.classList.remove('flash'); void m.offsetWidth; m.classList.add('flash');
}
function stageBeat(bar, beat, from, to) {
  if (!stageOpen) return;
  $$('#st-beats i').forEach((x, k) => { x.classList.toggle('on', k === beat); x.classList.toggle('one', k === 0); });
  if (bar === -1) { $('#st-pos').textContent = `Prêt… ${beat + 1}`; return; }
  const cs = song.bars[bar].chords;
  const ci = cs.length > 1 && beat >= 2 ? 1 : 0;
  const idx = song.chords.indexOf(cs[ci]);
  if (idx !== stageCur || beat === 0) {
    if (idx !== stageCur) showStageChord(cs[ci], nextChordAfter(bar, ci, from, to), bar);
    else $('#st-pos').textContent = `Mesure ${bar + 1} / ${song.bars.length}`;
    stageCur = idx;
  }
}
function bindStage() {
  $('#st-x').onclick = closeStage;
  $('#st-scale').onclick = e => {
    const ch = e.target.closest('[data-sk]'); if (!ch) return;
    improPick[ch.parentElement.dataset.pk] = ch.dataset.sk;
    if (stageShown) showStageChord(...stageShown);
  };
  $('#st-play').onclick = togglePlay;
  $$('#stage .bpm button').forEach(b => b.onclick = () => { bpm = Math.max(30, Math.min(240, bpm + +b.dataset.d)); updateBpmLabels(); if (!audio.isPlaying()) fillMax(); });
  $$('#stage .tg').forEach(b => b.onclick = () => {
    const k = b.dataset.st; playState[k] = !playState[k]; syncToggles();
    if (audio.isPlaying()) { audio.stop(); startPlay(); }
  });
  const restart = () => { if (audio.isPlaying()) { audio.stop(); startPlay(); } };
  $('#st-from').onchange = e => { stageCfg.from = +e.target.value; if (stageCfg.to < stageCfg.from) { stageCfg.to = stageCfg.from; $('#st-to').value = String(stageCfg.to); } restart(); };
  $('#st-to').onchange = e => { stageCfg.to = +e.target.value; if (stageCfg.from > stageCfg.to) { stageCfg.from = stageCfg.to; $('#st-from').value = String(stageCfg.from); } restart(); };
  $('#st-prog').onchange = e => { stageCfg.step = +e.target.value; };
  $('#st-max').onchange = e => { stageCfg.max = +e.target.value; };
  document.addEventListener('keydown', e => { if (!stageOpen) return; if (e.key === 'Escape') closeStage(); if (e.key === ' ') { e.preventDefault(); togglePlay(); } });
}

// ------------------------------------------------------------ Export (image et PDF)
const EXPORT_CSS = `.kb-l{font-size:9px;font-weight:800;fill:#fff}.kb-c{font-size:8px;fill:#64748b}.kb-f{font-size:11px;font-weight:800;fill:#e2e8f0}.kb-h{font-size:10px;font-weight:700}
.st-l{stroke:#334155;stroke-width:1}.st-b{stroke:#0f172a;stroke-width:1.3}.st-g{fill:#0f172a}.st-h{fill:#0f172a}.st-hole{fill:#f8fafc}.st-stem{stroke:#0f172a;stroke-width:1.3}.st-c{font-size:13px;font-weight:800;fill:#0f172a}.st-n{font-size:9px;fill:#64748b}.st-brace{fill:none;stroke:#0f172a;stroke-width:2}.st-f{font-size:10px;font-weight:700;fill:#2563eb}`;
function sheetSVG() {
  const s = song;
  const cols = 4, cw = 250, ch = 200, pad = 40;
  const rows = Math.ceil(s.bars.length / cols);
  const W = pad * 2 + cols * cw;
  const gridTop = 170, gridBottom = gridTop + rows * ch;
  const staffSvg = songStaff(s, 4, 225);
  const vb = staffSvg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const sw = +vb[1], sh = +vb[2], scale = (W - pad * 2) / sw;
  const staffTop = gridBottom + 50;
  const H = staffTop + sh * scale + 80;
  let cells = '';
  s.bars.forEach((b, i) => {
    const x = pad + (i % cols) * cw, y = gridTop + Math.floor(i / cols) * ch;
    cells += `<rect x="${x + 6}" y="${y}" width="${cw - 12}" height="${ch - 14}" rx="16" fill="#141b2e" stroke="#2a3555"/>`;
    cells += `<text x="${x + 20}" y="${y + 24}" fill="#5b6b8f" font-size="15">${i + 1}</text>`;
    const w = (cw - 24) / b.chords.length;
    b.chords.forEach((c, k) => {
      const cx = x + 12 + k * w;
      cells += `<text x="${cx + w / 2}" y="${y + 50}" fill="#eef2ff" font-size="${b.chords.length > 1 ? 22 : 28}" font-weight="800" text-anchor="middle">${esc(D(c.name))}</text>`;
      const kb = voicingKeyboard(V(c), c.root, c.q, { ww: 12, wh: 54, pad: 1, hands: false });
      const m = kb.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
      const dw = Math.min(w - 10, +m[1] * 0.9), dh = dw * (+m[2]) / (+m[1]);
      cells += kb.replace('<svg ', `<svg x="${cx + (w - dw) / 2}" y="${y + 66}" width="${dw}" height="${dh}" `);
      cells += `<text x="${cx + w / 2}" y="${y + ch - 30}" fill="#94a3b8" font-size="15" text-anchor="middle">${esc(c.rn)}${b.chords.length > 1 ? '' : ' · ' + esc(FN_S[c.fn] || '')}</text>`;
    });
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif">
    <style>${EXPORT_CSS}</style>
    <rect width="100%" height="100%" fill="#0b1020"/>
    <text x="${pad}" y="70" fill="#eef2ff" font-size="38" font-weight="800">${esc(s.title)}</text>
    <text x="${pad}" y="112" fill="#38bdf8" font-size="21">${esc(keyLabel(s))} · ${esc(STYLES[s.style].name)} · ${esc(INSTS[s.inst].full)}</text>
    <text x="${pad}" y="144" fill="#94a3b8" font-size="18">${esc(methodName(s.method))} · rythmique : ${esc(s.pattern.name)} · ${bpm} BPM</text>
    ${cells}
    <rect x="${pad}" y="${staffTop - 16}" width="${W - pad * 2}" height="${sh * scale + 24}" rx="12" fill="#f8fafc"/>
    ${staffSvg.replace('<svg ', `<svg x="${pad}" y="${staffTop}" width="${sw * scale}" height="${sh * scale}" `)}
    <text x="${W - pad}" y="${H - 22}" fill="#5b6b8f" font-size="15" text-anchor="end">Piano Lab</text></svg>`;
  return { svg, W, H };
}
function sheetCanvas() {
  return new Promise((res, rej) => {
    const { svg, W, H } = sheetSVG();
    const img = new Image();
    img.onload = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(img, 0, 0); res(cv); };
    img.onerror = rej;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
function fileBase() { return (song.title + ' ' + keyLabel(song)).replace(/[^\w\-À-ÿ ]+/g, '').trim().replace(/\s+/g, '-'); }
async function deliver(blob, name, type) {
  const file = new File([blob], name, { type });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: song.title }); return; } }
  catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Fichier enregistré');
}
async function exportImage() {
  try { const cv = await sheetCanvas(); cv.toBlob(b => deliver(b, fileBase() + '.png', 'image/png'), 'image/png'); }
  catch { toast('Export impossible sur ce navigateur'); }
}
async function exportPdf() {
  try {
    const cv = await sheetCanvas();
    const jpg = await new Promise(r => cv.toBlob(b => b.arrayBuffer().then(r), 'image/jpeg', 0.92));
    const jb = new Uint8Array(jpg);
    const pw = 595, ph = Math.round(595 * cv.height / cv.width);
    const enc = new TextEncoder();
    const parts = [], offs = [];
    let len = 0;
    const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
    const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
    obj(3, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`));
    obj(4, () => { push(`<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jb.length} >>\nstream\n`); push(jb); push('\nendstream'); });
    const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
    obj(5, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
    const xref = len;
    push(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(n => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    deliver(new Blob(parts, { type: 'application/pdf' }), fileBase() + '.pdf', 'application/pdf');
  } catch { toast('Export PDF impossible sur ce navigateur'); }
}

// ------------------------------------------------------------ Ma grille (accords tapés)
function bindMine() {
  $('#mine-txt').value = load(K('mine'), '');
  $('#mine-go').onclick = () => {
    const txt = $('#mine-txt').value;
    save(K('mine'), txt);
    const { bars, errors } = parseProgression(toEnglish(txt));
    $('#mine-err').innerHTML = errors.map(esc).join('<br>');
    if (!bars.length) return;
    const prog = analyze(bars);
    audio.stop(); setPlayBtn(false);
    song = buildSong(prog, prog.key);
    bpm = STYLES[S.style].bpm - (S.level === 'deb' ? 24 : S.level === 'int' ? 10 : 0);
    renderSong();
    if (!errors.length) $('#mine').open = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
}
function bindPlayer() {
  $('#pl-play').onclick = togglePlay;
  $$('#player .bpm button').forEach(b => b.onclick = () => { bpm = Math.max(30, Math.min(240, bpm + +b.dataset.d)); updateBpmLabels(); });
  $$('#player .tg').forEach(b => b.onclick = () => {
    playState[b.dataset.t] = !playState[b.dataset.t]; syncToggles();
    if (audio.isPlaying()) { audio.stop(); startPlay(); }
  });
  syncToggles();
}

// ------------------------------------------------------------ Exercices
function renderExercises() {
  if (!song) { $('#exo-list').innerHTML = '<div class="card empty">Générez d\'abord une grille dans l\'onglet Grille.</div>'; return; }
  $('#exo-ctx').innerHTML = `Grille : <b>${esc(song.title)}</b> · ${esc(keyLabel(song))} · ${song.chords.map(c => esc(D(c.name))).filter((v, i, a) => a.indexOf(v) === i).join(' ')}`;
  const prog = getProgress();
  const list = exercisesFor(S.level);
  $('#exo-list').innerHTML = list.map((ex, i) => {
    const p = prog[ex.id];
    return `<details class="card ex ${p ? 'done' : ''}" data-id="${ex.id}" ${i === 0 ? 'open' : ''}>
      <summary><span>${i + 1}.</span><span>${esc(ex.name)}</span><span class="badge lv">${LVL_N[ex.lvl]}</span></summary>
      <div class="why">${esc(ex.why)}</div><p class="muted">${esc(ex.how)}</p>
      ${p && p.bpm ? `<p class="small">✅ Dernier tempo réussi : <b>${p.bpm} BPM</b></p>` : ''}
      <div class="body"></div></details>`;
  }).join('');
  $$('#exo-list details').forEach(d => {
    const fill = () => { if (!d.dataset.ok) { d.dataset.ok = 1; fillExercise(d, list.find(e => e.id === d.dataset.id)); } };
    if (d.open) fill();
    d.addEventListener('toggle', () => d.open && fill());
  });
}
function fillExercise(d, ex) {
  const body = d.querySelector('.body');
  const prog = getProgress()[ex.id] || {};
  if (ex.type === 'hand') {
    const tempo = prog.bpm ? prog.bpm + 5 : Math.max(50, bpm - 20);
    body.innerHTML = `<p><b>Motif : ${esc(song.pattern.name)}</b></p>${rhythmGrid(song.pattern)}
      <div class="staffw">${handStaff('L')}</div>
      <div class="btns"><button class="btn sm" data-listen>▶ Écouter la main gauche (${tempo} BPM)</button></div>${tempoLadder(ex, prog, tempo)}`;
    const lb = body.querySelector('[data-listen]');
    lb.onclick = () => exoToggle(lb, lb.textContent, () => audio.play(song, { bpm: tempo, rh: false, lh: true, bass: false, drums: false, metro: true, loop: true, countIn: true }));
    bindLadder(body, ex);
    return;
  }
  if (ex.type === 'hands') {
    const t0 = prog.bpm ? prog.bpm + 5 : Math.max(50, bpm - 20);
    body.innerHTML = `${rhythmGrid(song.pattern)}
      <div class="btns"><button class="btn sm" data-h="L">1️⃣ L'appli joue la main gauche</button><button class="btn sm" data-h="R">2️⃣ L'appli joue la main droite</button><button class="btn sm" data-h="B">3️⃣ Les deux mains (pour écouter)</button></div>
      <p class="muted small">Tempo de travail : ${t0} BPM, avec métronome. Vous jouez l'autre main par-dessus.</p>${tempoLadder(ex, prog, t0)}`;
    body.querySelectorAll('[data-h]').forEach(b => { const lab = b.textContent; b.onclick = () => exoToggle(b, lab, () => audio.play(song, { bpm: t0, rh: b.dataset.h !== 'L', lh: b.dataset.h !== 'R', bass: false, drums: false, metro: true, loop: true, countIn: true })); });
    bindLadder(body, ex);
    return;
  }
  const r = ex.build(song, S.level);
  const tempo = prog.bpm ? prog.bpm + 5 : r.bpm[0];
  body.innerHTML = `${r.html}<div class="btns"><button class="btn sm" data-listen>▶ Écouter en boucle (${tempo} BPM)</button></div>
    ${ex.midi && r.targets ? midiCheckHtml() : ''}${tempoLadder(ex, prog, tempo)}`;
  const lb = body.querySelector('[data-listen]');
  const lab = lb.textContent;
  lb.onclick = () => exoToggle(lb, lab, () => playSeq(r, tempo));
  if (ex.midi && r.targets) bindMidiCheck(body, r.targets);
  bindLadder(body, ex);
}
function handStaff(h) {
  // partition de la main gauche : notes de la rythmique, 2 premières mesures
  const meas = song.bars.slice(0, 4).map(b => {
    const evs = b.pianoEv.filter(e => e.hand === h).slice(0, 8);
    const c0 = b.chords[0];
    return { chords: evs.map((e, k) => ({ name: k === 0 ? b.chords.map(c => c.name).join(' ') : '', rh: [], lh: e.notes.map(m => spellPlain(m, c0.fl ?? song.flat)) })) };
  }).filter(m => m.chords.length);
  return meas.length ? grandStaff(meas, { perLine: 2, mw: 260, kind: 'quarter' }) : '';
}
function tempoLadder(ex, prog, cur) {
  return `<h3>Tempo</h3><p class="small">Jouez avec le métronome à <b>${cur} BPM</b>. Quand c'est propre 3 fois de suite, validez : le tempo suivant sera proposé la prochaine fois.</p>
    <div class="btns"><button class="btn sec sm" data-met="${cur}">⏱ Métronome ${cur}</button><button class="btn ok sm" data-ok="${cur}">✅ Réussi à ${cur} BPM</button></div>`;
}
function bindLadder(body, ex) {
  const mb = body.querySelector('[data-met]');
  const lab = mb.textContent;
  mb.onclick = () => exoToggle(mb, lab, () => audio.playMetronome(+mb.dataset.met));
  body.querySelector('[data-ok]').onclick = e => { const b = +e.target.dataset.ok; saveProgress(ex.id, { bpm: b }); audio.stop(); toast(`Bravo ! Prochain objectif : ${b + 5} BPM`); renderExercises(); };
}
function playSeq(r, tempo) {
  const step = 60 / tempo / (r.steps / 4);
  const total = Math.max(...r.seq.map(n => n.t + (n.d || 1)));
  const bars = Math.ceil(total / r.steps);
  audio.playSequence(r.seq, { stepDur: step, total: bars * r.steps, loop: true, inst: song.inst, metro: true, stepsPerBeat: r.steps / 4 });
}
let exoBtn = null;
function exoToggle(btn, label, start) {
  const wasMe = exoBtn === btn && audio.isPlaying();
  audio.stop(); setPlayBtn(false);
  if (exoBtn) { exoBtn.textContent = exoBtn.dataset.label || exoBtn.textContent; exoBtn.classList.remove('on'); }
  exoBtn = null;
  if (wasMe) return;
  btn.dataset.label = label;
  start();
  exoBtn = btn; btn.textContent = '■ Arrêter'; btn.classList.add('on');
}
// Vérification au clavier MIDI : l'accord attendu s'affiche, il passe au vert quand les bonnes notes sont jouées
function midiCheckHtml() {
  return `<div class="mcheck"><h3>🎹 Vérification au clavier</h3>
    <p class="small">Branchez un piano numérique (USB/Bluetooth, navigateur Chrome ou Edge) ou utilisez le clavier de l'ordinateur. Jouez l'accord demandé : il passe au suivant quand c'est juste.</p>
    <div class="mc-now"><span class="mc-t">–</span><span class="mc-p muted small"></span></div>
    <div class="btns"><button class="btn sec sm" data-mc>🔌 Connecter le clavier MIDI</button></div></div>`;
}
let mcUnsub = null;
function bindMidiCheck(body, targets) {
  let i = 0, ok = 0;
  const t = body.querySelector('.mc-t'), p = body.querySelector('.mc-p');
  const show = () => { t.textContent = D(targets[i].name); t.className = 'mc-t'; p.textContent = `Accord ${i + 1} / ${targets.length} · réussis : ${ok}`; };
  show();
  body.querySelector('[data-mc]').onclick = () => connectMidiUi();
  if (mcUnsub) mcUnsub();
  mcUnsub = midi.onNotes(e => {
    if (!body.isConnected) return;
    const pcs = [...new Set(e.held.map(mod12))];
    const want = targets[i].pcs;
    if (want.every(x => pcs.includes(x)) && pcs.every(x => want.includes(x))) {
      ok++; t.textContent = D(targets[i].name) + ' ✓'; t.className = 'mc-t good';
      i = (i + 1) % targets.length;
      setTimeout(show, 700);
    } else if (e.type === 'on' && pcs.length >= want.length) { t.className = 'mc-t bad'; }
  });
}
async function connectMidiUi() {
  if (!midi.midiSupported()) { toast('Ce navigateur ne gère pas le MIDI (essayez Chrome ou Edge)'); return; }
  try { await midi.connectMidi(names => { $('#midi-state').textContent = names.length ? '🎹 ' + names.join(', ') : 'Aucun clavier MIDI détecté'; toast(names.length ? 'Clavier connecté : ' + names[0] : 'Aucun clavier détecté : branchez-le puis réessayez'); }); }
  catch { toast('Accès MIDI refusé'); }
}

// ------------------------------------------------------------ Oreille et lecture
let ear = load(K('ear'), { ok: 0, tot: 0, streak: 0, best: 0 });
const EAR_MODES = {
  mm:    { name:'Majeur ou mineur ?' },
  deg:   { name:'Quel degré ?' },
  iv:    { name:'Intervalles' },
  qual:  { name:'Type d\'accord (7e)' },
  inv:   { name:'Quel renversement ?' },
  keys:  { name:'Lire les touches' },
  staff: { name:'Lire la portée' }
};
function renderEarHead() {
  $('#ear-score').innerHTML = `<span class="badge">Réussite : ${ear.tot ? Math.round(ear.ok / ear.tot * 100) : 0} %</span><span class="badge">Série : ${ear.streak} 🔥</span><span class="badge m">Record : ${ear.best} 🏆</span>`;
  $('#ear-modes').innerHTML = Object.entries(EAR_MODES).map(([k, m]) => `<button class="btn sec sm" data-m="${k}">${m.name}</button>`).join('');
  $('#ear-modes').onclick = e => { const b = e.target.closest('button'); if (b) earQuestion(b.dataset.m); };
}
function earAnswer(ok, btn, goodVal, mode) {
  ear.tot++; if (ok) { ear.ok++; ear.streak++; ear.best = Math.max(ear.best, ear.streak); } else ear.streak = 0;
  save(K('ear'), ear);
  $$('#ear-area .choices button').forEach(b => { b.disabled = true; if (b.dataset.v === goodVal) b.classList.add('good'); });
  if (!ok) btn.classList.add('bad');
  renderEarHead();
  const nx = document.createElement('div'); nx.className = 'btns';
  nx.innerHTML = `<button class="btn">Question suivante →</button>`;
  nx.firstChild.onclick = () => earQuestion(mode);
  $('#ear-area').appendChild(nx);
}
function closeTriad(root, q, inv = 0, base = 60) {
  const ivs = [...new Set(CHORDS[q].iv.filter(i => i < 12))];
  const rot = ivs.slice(inv).concat(ivs.slice(0, inv).map(i => i + 12));
  let b = base + mod12(root) - (mod12(root) > 5 ? 12 : 0);
  return rot.map(i => b + i).concat([b - 12]);
}
const FR_NOTES = ['Do', 'Do♯/Ré♭', 'Ré', 'Ré♯/Mi♭', 'Mi', 'Fa', 'Fa♯/Sol♭', 'Sol', 'Sol♯/La♭', 'La', 'La♯/Si♭', 'Si'];
function earQuestion(mode) {
  audio.ensureCtx();
  const area = $('#ear-area');
  const inst = S.inst;
  let q, choices, good, play, visual = '';
  if (mode === 'mm') {
    const r = Math.floor(Math.random() * 12), minor = Math.random() < 0.5;
    good = minor ? 'Mineur' : 'Majeur'; choices = ['Majeur', 'Mineur'];
    q = 'Écoutez l\'accord : majeur (lumineux) ou mineur (sombre) ?';
    play = () => audio.playChord(closeTriad(r, minor ? 'm' : ''), inst);
  } else if (mode === 'deg') {
    const key = Math.floor(Math.random() * 12);
    const set = S.level === 'deb' ? [['I',0,''],['IV',5,''],['V',7,''],['vi',9,'m']] : [['I',0,''],['ii',2,'m'],['iii',4,'m'],['IV',5,''],['V',7,''],['vi',9,'m']].concat(S.level === 'adv' ? [['bVII',10,''],['iv',5,'m']] : []);
    const pick = rnd(set.slice(1));
    good = pick[0]; choices = set.map(x => x[0]);
    q = 'On entend d\'abord la tonique (I), puis un autre accord. Lequel ?';
    play = () => { const t = audio.getCtx().currentTime + 0.05; audio.playChord(closeTriad(key, ''), inst, { t }); audio.playChord(closeTriad(mod12(key + pick[1]), pick[2]), inst, { t: t + 1.3 }); };
  } else if (mode === 'iv') {
    const IV = S.level === 'deb' ? [['Tierce maj.',4],['Quarte',5],['Quinte',7],['Octave',12]] : [['2de min.',1],['2de maj.',2],['Tierce min.',3],['Tierce maj.',4],['Quarte',5],['Triton',6],['Quinte',7],['6te min.',8],['6te maj.',9],['7e min.',10],['7e maj.',11],['Octave',12]];
    const pick = rnd(IV), base = 55 + Math.floor(Math.random() * 12);
    good = pick[0]; choices = IV.map(x => x[0]);
    q = 'Deux notes l\'une après l\'autre : quel est l\'écart (intervalle) ?';
    play = () => audio.playMidiSeq([base, base + pick[1]], 'grand', 0.7);
    visual = () => keyboard(base - 2, base + 14, { [base]: { fill: '#ef4444', label: '1' }, [base + pick[1]]: { fill: '#3b82f6', label: '2' } }, { ww: 18, wh: 64 });
  } else if (mode === 'qual') {
    const Q = [['maj7','maj7'],['m7','m7'],['7','7'],['m7b5','m7♭5']].concat(S.level === 'adv' ? [['dim7','dim7'],['6','6'],['9','9']] : []);
    const pick = rnd(Q), r = Math.floor(Math.random() * 12);
    good = pick[1]; choices = Q.map(x => x[1]);
    q = 'Quel type d\'accord de septième entendez-vous ?';
    play = () => { const ivs = CHORDS[pick[0]].iv; const b = 48 + r; audio.playChord([b].concat(ivs.slice(1).map(i => b + 12 + (i % 12))), inst); };
  } else if (mode === 'inv') {
    const r = Math.floor(Math.random() * 12), qq = Math.random() < 0.5 ? '' : 'm', inv = Math.floor(Math.random() * 3);
    const notes = closeTriad(r, qq, inv).slice(0, 3);
    const labs = ['Fondamentale', '1er renversement', '2e renversement'];
    good = labs[inv]; choices = labs;
    q = 'Regardez (et écoutez) l\'accord : quelle note est en bas ? La fondamentale, la tierce (1er renversement) ou la quinte (2e renversement) ?';
    const flat = [1, 3, 5, 8, 10].includes(r);
    visual = () => `<p class="small">Accord de <b>${nn(r, flat)}${qq}</b></p>` + keyboard(Math.min(...notes) - 3, Math.max(...notes) + 3, Object.fromEntries(notes.map(m => [m, { fill: '#38bdf8', label: nn(m, flat) }])), { ww: 20, wh: 70 });
    play = () => audio.playChord(notes, inst);
  } else if (mode === 'keys') {
    const m = 48 + Math.floor(Math.random() * (S.level === 'deb' ? 24 : 36));
    good = FR_NOTES[mod12(m)]; choices = S.level === 'deb' ? ['Do','Ré','Mi','Fa','Sol','La','Si'].concat(isBlack(m) ? [good] : []) : FR_NOTES;
    if (S.level === 'deb' && isBlack(m)) choices = FR_NOTES;
    q = 'Quelle est cette touche ?';
    visual = () => keyboard(m - 7, m + 7, { [m]: { fill: '#f59e0b', label: '?' } }, { ww: 22, wh: 80, cLabels: 'fr' });
    play = () => audio.playMidiSeq([m], 'grand');
  } else {
    // lecture de notes sur la portée (clé de sol ou de fa)
    const treble = S.level === 'deb' ? Math.random() < 0.65 : Math.random() < 0.5;
    const whites = []; for (let m = treble ? 57 : 36; m <= (treble ? 84 : 62); m++) if (!isBlack(m)) whites.push(m);
    const pool = S.level === 'adv' ? Array.from({ length: (treble ? 84 : 62) - (treble ? 57 : 36) }, (_, i) => (treble ? 57 : 36) + i) : whites;
    const m = rnd(pool);
    const flat = Math.random() < 0.5;
    const sp = spellPlain(m, flat);
    const nameFr = { C:'Do', D:'Ré', E:'Mi', F:'Fa', G:'Sol', A:'La', B:'Si' }[sp.letter] + (sp.acc === 1 ? '♯' : sp.acc === -1 ? '♭' : '');
    good = nameFr;
    choices = ['Do','Ré','Mi','Fa','Sol','La','Si'];
    if (sp.acc) choices = choices.map(c => c + (sp.acc === 1 ? '♯' : '♭'));
    q = `Quelle est cette note en <b>clé de ${treble ? 'sol' : 'fa'}</b> ?`;
    visual = () => grandStaff([{ chords: [{ name: '', rh: treble ? [sp] : [], lh: treble ? [] : [sp] }] }], { perLine: 1, mw: 90, numbers: false });
    play = () => audio.playMidiSeq([m], 'grand');
  }
  const vis = typeof visual === 'function' ? visual() : visual;
  const silentFirst = ['keys', 'staff'].includes(mode);
  area.innerHTML = `<h2>${EAR_MODES[mode].name}</h2><p>${q}</p>${vis ? `<div class="kbw ${mode === 'staff' ? 'staffw sm' : ''}">${vis}</div>` : ''}
    <div class="btns"><button class="btn" id="ear-play">🔊 ${silentFirst ? 'Entendre la note' : 'Écouter / réécouter'}</button></div>
    <div class="choices">${choices.map(c => `<button data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
  if (!silentFirst) play();
  $('#ear-play').onclick = play;
  area.querySelector('.choices').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; earAnswer(b.dataset.v === good, b, good, mode); if (silentFirst) play(); };
}

// ------------------------------------------------------------ Outils : clavier libre, dictionnaire d'accords, métronome
let kbBase = 48, kbSound = true;
function renderFreeKb() {
  const marks = {};
  for (const m of midi.held) marks[m] = { fill: '#38bdf8', label: nn(m, false) };
  $('#fk').innerHTML = keyboard(kbBase, kbBase + 28, marks, { ww: 30, wh: 130, cLabels: 'fr', snap: false });
  const r = recognize([...midi.held], false);
  if (!r) { $('#fk-name').textContent = '–'; $('#fk-info').textContent = 'Jouez plusieurs notes : l\'accord est reconnu.'; return; }
  if (r.interval !== undefined) {
    const N = ['unisson','2de mineure','2de majeure','tierce mineure','tierce majeure','quarte','triton','quinte','6te mineure','6te majeure','7e mineure','7e majeure'];
    $('#fk-name').textContent = N[r.interval]; $('#fk-info').textContent = 'Intervalle'; return;
  }
  $('#fk-name').textContent = D(r.name);
  $('#fk-info').textContent = r.q !== null && r.q !== undefined ? `${CHORDS[r.q].name} · ${r.inversion}` : [...midi.held].sort((a, b) => a - b).map(m => noteFr(m)).join(' ');
}
function bindTools() {
  // clavier libre : toucher (multi-doigts), clavier d'ordinateur, MIDI
  const fk = $('#fk');
  const active = new Map();
  const keyAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.dataset && el.dataset.m ? +el.dataset.m : null; };
  fk.addEventListener('pointerdown', e => { const m = keyAt(e.clientX, e.clientY); if (m === null) return; e.preventDefault(); fk.setPointerCapture?.(e.pointerId); active.set(e.pointerId, m); midi.press(m, 0.7, 'screen'); });
  const up = e => { const m = active.get(e.pointerId); if (m === undefined) return; active.delete(e.pointerId); midi.release(m); };
  fk.addEventListener('pointerup', up); fk.addEventListener('pointercancel', up);
  $('#fk-down').onclick = () => { kbBase = Math.max(24, kbBase - 12); renderFreeKb(); };
  $('#fk-up').onclick = () => { kbBase = Math.min(84, kbBase + 12); renderFreeKb(); };
  $('#fk-midi').onclick = connectMidiUi;
  $('#fk-snd').onchange = e => { kbSound = e.target.checked; };
  midi.computerKeys(() => kbBase + 12, () => $('#p-tools').classList.contains('on'));
  midi.onNotes(e => {
    if (e.type === 'on' && kbSound) audio.noteOn(e.note, e.vel, S.inst);
    if (e.type === 'off' && kbSound) audio.noteOff(e.note);
    if (e.type === 'pedal') audio.setSustain(!!e.note);
    if ($('#p-tools').classList.contains('on')) renderFreeKb();
  });
  renderFreeKb();
  // dictionnaire d'accords
  const DQ = ['', 'm', '7', 'maj7', 'm7', 'm7b5', 'dim7', 'dim', 'aug', 'sus2', 'sus4', '6', 'm6', '9', 'maj9', 'm9', 'add9', '7sus4', '13', '7b9', '7#9', 'm11', '6/9', 'mMaj7', 'maj7#11'];
  $('#dc-root').innerHTML = KEYS.map(k => `<option value="${k.pc}">${D(k.n)}</option>`).join('');
  $('#dc-q').innerHTML = DQ.map(q => `<option value="${q}">${q || 'maj'} · ${CHORDS[q].name}</option>`).join('');
  const dict = () => {
    const r = +$('#dc-root').value, q = $('#dc-q').value;
    const flat = KEYS.find(k => k.pc === r).flat;
    const name = noteName(r, flat) + displayQ(q);
    const ivs = [...new Set(CHORDS[q].iv.map(i => i % 12))];
    const n = ivs.length;
    const base = 60 + r - (r > 6 ? 12 : 0);
    const rows = [];
    for (let k = 0; k < Math.min(n, 5); k++) {
      const rot = ivs.slice(k).concat(ivs.slice(0, k).map(i => i + 12));
      const notes = rot.map(i => base + i);
      const v = { rh: notes, lh: [36 + r - (r > 7 ? 12 : 0)], fingersRH: fingers(notes, 'R'), fingersLH: [5] };
      rows.push(`<div class="kbi"><b>${k === 0 ? 'Position fondamentale' : k + (k === 1 ? 'er' : 'e') + ' renversement'}</b>${voicingKeyboard(v, r, q, { lh: false, fingers: true, ww: 16, wh: 60, pad: 1, flat, span: 22 })}<button class="btn sec sm" data-n="${notes.join(',')}">🔊</button></div>`);
    }
    $('#dc-out').innerHTML = `<p><b>${esc(D(name))}</b> · ${CHORDS[q].name} : ${CHORDS[q].iv.map(i => `${D(toneName(r, i, q, noteName(r, flat)))} (${intervalLabel(i, q)})`).join(' – ')}</p><div class="kbrow">${rows.join('')}</div>`;
  };
  $('#dc-root').onchange = dict; $('#dc-q').onchange = dict;
  $('#dc-out').onclick = e => { const b = e.target.closest('[data-n]'); if (b) audio.playChord(b.dataset.n.split(',').map(Number).concat([36 + +$('#dc-root').value]), S.inst); };
  dict();
  // métronome
  let mbpm = 80, taps = [];
  const upd = () => $('#mt-bpm').textContent = mbpm + ' BPM';
  $$('#mt-row .bpm button').forEach(b => b.onclick = () => { mbpm = Math.max(30, Math.min(240, mbpm + +b.dataset.d)); upd(); if (audio.isPlaying()) audio.playMetronome(mbpm); });
  $('#mt-go').onclick = () => {
    if (audio.isPlaying()) { audio.stop(); $('#mt-go').textContent = '▶ Démarrer'; setPlayBtn(false); return; }
    audio.playMetronome(mbpm); $('#mt-go').textContent = '■ Arrêter';
  };
  $('#mt-tap').onclick = () => {
    const now = performance.now(); taps = taps.filter(t => now - t < 3000); taps.push(now);
    if (taps.length >= 2) { const d = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); mbpm = Math.round(60000 / d); upd(); }
  };
}

// ------------------------------------------------------------ Favoris
function saveFav() {
  const favs = load(K('favs'), []);
  favs.unshift({ t: song.title, d: Date.now(), S: Object.assign({}, S), key: song.key, prog: song.prog, pat: song.pattern.id, names: song.chords.map(c => c.name) });
  save(K('favs'), favs.slice(0, 100));
  toast('Grille sauvegardée ⭐');
  renderFavs();
}
function renderFavs() {
  const favs = load(K('favs'), []);
  if (!favs.length) { $('#fav-list').innerHTML = '<div class="card empty">Aucune grille sauvegardée. Appuyez sur ⭐ sous une grille pour la garder.</div>'; return; }
  $('#fav-list').innerHTML = favs.map((f, i) => `<div class="card fav"><div class="t"><b>${esc(f.t)}</b><div class="muted small">${INSTS[f.S.inst]?.name || ''} · ${STYLES[f.S.style]?.name || ''} · ${esc(D(f.names.filter((v, k, a) => a.indexOf(v) === k).join(' ')))}</div></div>
    <button class="btn sm" data-o="${i}">Ouvrir</button><button class="btn sec sm" data-x="${i}">🗑</button></div>`).join('');
  $('#fav-list').onclick = e => {
    const o = e.target.closest('[data-o]'), x = e.target.closest('[data-x]');
    const favs = load(K('favs'), []);
    if (x) { favs.splice(+x.dataset.x, 1); save(K('favs'), favs); renderFavs(); return; }
    if (o) {
      const f = favs[+o.dataset.o];
      S = Object.assign({}, DEF, f.S); renderSettings();
      song = buildSong(f.prog, f.key, f.pat); bpm = STYLES[S.style].bpm; selected = 0;
      renderSong(); goTab('prog');
    }
  };
}

// ------------------------------------------------------------ Navigation
function goTab(p) {
  closeSheet(); closeStage();
  if (exoBtn) { audio.stop(); exoBtn.textContent = exoBtn.dataset.label; exoBtn.classList.remove('on'); exoBtn = null; }
  $$('.panel').forEach(x => x.classList.toggle('on', x.id === 'p-' + p));
  $$('.nav button').forEach(b => b.classList.toggle('on', b.dataset.p === p));
  $('#player').classList.toggle('on', !!song && (p === 'prog'));
  if (p === 'tools') renderFreeKb();
  window.scrollTo(0, 0);
}

// ------------------------------------------------------------ Démarrage
renderSettings();
bindSettings();
bindPlayer();
bindStage();
bindMine();
bindTools();
renderEarHead();
renderFavs();
$('#sheet-x').onclick = closeSheet;
$('#sheet').onclick = e => { if (e.target.id === 'sheet') closeSheet(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
$('.nav').onclick = e => { const b = e.target.closest('button'); if (b) goTab(b.dataset.p); };
// le son se prépare au premier contact avec la page (les navigateurs l'exigent)
document.addEventListener('pointerdown', () => audio.ensureCtx(), { once: true });
newSong(false);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
