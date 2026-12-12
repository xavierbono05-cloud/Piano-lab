// Dessins SVG : clavier de piano et portée (clé de sol + clé de fa).
import { D, mod12, intervalLabel, intervalRole, noteName, accSym, toneName } from './theory.js';

const ROLE_COL = { R:'#ef4444', '3':'#3b82f6', '5':'#10b981', '7':'#f59e0b', x:'#a855f7' };
export const DEG_COL = { 0:'#ef4444', 1:'#14b8a6', 2:'#14b8a6', 3:'#3b82f6', 4:'#3b82f6', 5:'#ec4899', 6:'#ec4899', 7:'#10b981', 8:'#a855f7', 9:'#a855f7', 10:'#f59e0b', 11:'#f59e0b' };
export const SC_LAB = ['R','b2','2','b3','3','4','#4','5','b6','6','b7','7'];
export const DEG_LEGEND = [['R','#ef4444','tonique'],['2','#14b8a6','seconde'],['3','#3b82f6','tierce'],['4','#ec4899','quarte'],['5','#10b981','quinte'],['6','#a855f7','sixte'],['7','#f59e0b','septième']];
export const roleColor = r => ROLE_COL[r] || '#64748b';
export const isBlack = m => [1, 3, 6, 8, 10].includes(mod12(m));

// Glyphes musicaux (police Noto Music, licence OFL), en unités de 1/250 d'interligne, ligne de base = ligne du bas
const TREBLE = 'M314 801Q300 854 291 906Q282 958 282 1012Q282 1059 288 1100Q295 1142 307 1177Q320 1217 341 1252Q362 1288 386 1311Q409 1334 427 1334Q451 1334 493 1249Q514 1206 524 1156Q534 1106 534 1049Q534 978 515 908Q496 837 460 775Q423 713 372 666L407 498Q422 500 432 501Q442 502 447 502Q508 502 556 468Q604 433 632 377Q661 321 661 254Q661 177 622 116Q582 54 503 25Q508 8 532 -117Q538 -147 541 -164Q544 -182 545 -195Q546 -208 546 -225Q546 -275 522 -314Q497 -354 456 -376Q414 -398 363 -398Q311 -398 271 -378Q231 -359 208 -324Q185 -290 185 -245Q185 -197 212 -165Q238 -133 287 -133Q329 -133 356 -164Q382 -194 382 -236Q382 -272 357 -299Q332 -326 292 -326H282Q308 -365 364 -365Q433 -365 472 -320Q511 -275 511 -205Q511 -188 507 -160Q503 -131 493 -91Q483 -51 478 -25Q472 1 470 12Q436 2 390 2Q304 2 222 52Q142 102 96 184Q50 266 50 361Q50 451 91 530Q132 609 192 675Q253 741 314 801ZM341 826Q364 838 390 870Q416 903 440 945Q464 987 479 1030Q494 1072 494 1106Q494 1142 483 1163Q472 1184 445 1184Q421 1184 398 1162Q376 1140 358 1104Q341 1067 331 1022Q321 977 321 930Q321 898 328 872Q334 846 341 826ZM495 55Q593 97 593 227Q593 270 571 306Q549 341 512 362Q475 383 429 383ZM398 379Q371 373 347 354Q323 334 308 306Q294 279 294 248Q294 223 307 196Q320 170 339 154Q352 142 365 136Q380 129 380 123Q380 120 370 117Q332 126 302 151Q271 176 254 212Q236 247 236 287Q236 330 254 370Q271 410 302 442Q334 474 374 490L345 641Q229 547 174 456Q120 366 120 277Q120 212 154 156Q188 100 247 66Q306 31 380 31Q400 31 420 35Q441 39 464 45Z';
const BASS = 'M50 123Q216 231 288 301Q336 348 373 408Q410 469 432 536Q453 603 453 669Q453 728 435 774Q417 819 383 845Q349 871 302 871Q284 871 264 867Q245 863 224 855Q181 839 158 814Q135 788 135 765Q135 756 143 752Q151 748 158 748Q168 748 183 752Q190 754 196 755Q203 756 210 756Q248 756 272 734Q296 711 296 674Q296 638 266 612Q236 586 195 586Q146 586 111 617Q76 648 76 697Q76 756 109 802Q142 848 198 874Q255 900 324 900Q400 900 460 867Q520 834 556 776Q591 719 591 646Q591 551 538 464Q511 419 476 379Q442 339 389 298Q336 256 256 208Q176 160 57 101ZM687 809Q710 809 726 793Q742 777 742 754Q742 731 726 716Q710 700 687 700Q664 700 648 716Q632 731 632 754Q632 777 648 793Q664 809 687 809ZM687 589Q710 589 726 573Q742 557 742 534Q742 511 726 496Q710 480 687 480Q664 480 648 496Q632 511 632 534Q632 557 648 573Q664 589 687 589Z';
const FLAT = 'M50 615H81V225Q118 262 165 262Q197 262 223 240Q249 219 249 178Q249 146 230 119Q211 92 179 65L110 6Q91 -10 76 -26Q61 -41 50 -55ZM81 12Q107 40 125 64Q143 87 153 105Q164 124 170 140Q175 156 175 170Q175 198 162 210Q149 223 134 223Q118 223 102 212Q87 200 81 180Z';
const NAT = 'M226 316V-221H195V-9L50 -46V486H83V279ZM197 84V212L81 183V56Z';
const SHARP = 'M97 46V189L50 177V277L97 290V486H128V298L195 314V509H226V322L275 333V234L226 220V77L275 89V-14L226 -26V-214H195V-34L128 -52V-247H97V-59L50 -71V32ZM195 70V214L128 197V54Z';
const DSHARP = 'M224 0V45Q224 64 212 75Q199 86 181 86Q162 86 149 75Q136 64 136 47V0H50V86H105Q119 86 128 100Q136 114 136 131Q136 147 126 162Q117 176 111 176H50V262H136V209Q136 195 149 186Q162 176 181 176Q196 176 210 185Q224 194 224 207V262H310V176H259Q246 176 235 160Q224 145 224 131Q224 114 234 100Q243 86 259 86H310V0Z';
const DFLAT = 'M218 107Q210 95 192 78Q175 61 147 39Q92 -4 50 -55V615H79V225Q125 262 163 262Q195 262 218 242V615H249V225Q286 262 333 262Q365 262 391 240Q417 219 417 178Q417 146 398 119Q379 92 347 65L278 6Q239 -28 218 -55ZM249 12Q289 54 316 96Q343 137 343 170Q343 198 330 210Q317 223 302 223Q286 223 270 212Q255 200 249 180ZM79 12 120 59Q149 92 161 117Q173 142 173 170Q173 221 132 221Q116 221 100 210Q85 198 79 180Z';

// ---------------------------------------------------------------- Clavier
// marks : { midi: { fill, label, finger, hand } }
export function keyboard(lo, hi, marks = {}, opts = {}) {
  if (opts.snap === false) { if (isBlack(lo)) lo--; if (isBlack(hi)) hi++; }
  else { while (![0, 5].includes(mod12(lo))) lo--; while (![4, 11].includes(mod12(hi))) hi++; }
  const ww = opts.ww || 22, wh = opts.wh || 92, bw = ww * 0.62, bh = wh * 0.6;
  const top = opts.fingers ? 18 : 2;
  const whites = []; for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
  const W = whites.length * ww + 2, handH = opts.hands ? 20 : 0, H = top + wh + handH + 4;
  const xOf = m => { if (!isBlack(m)) return 1 + whites.indexOf(m) * ww; return 1 + whites.indexOf(m - 1) * ww + ww - bw / 2; };
  let s = `<svg viewBox="0 0 ${W} ${H}" class="kb${opts.cls ? ' ' + opts.cls : ''}" role="img" aria-label="Clavier">`;
  for (const m of whites) {
    const k = marks[m], x = xOf(m);
    s += `<rect x="${x}" y="${top}" width="${ww - 1}" height="${wh}" rx="3" fill="${k ? k.fill : '#f8fafc'}" stroke="#334155" stroke-width="1" data-m="${m}"/>`;
    if (k && k.label) s += `<text x="${x + ww / 2 - .5}" y="${top + wh - 8}" class="kb-l" text-anchor="middle">${k.label}</text>`;
    else if (opts.cLabels && mod12(m) === 0) s += `<text x="${x + ww / 2 - .5}" y="${top + wh - 7}" class="kb-c" text-anchor="middle">${opts.cLabels === 'fr' ? 'Do' : 'C'}${Math.floor(m / 12) - 1}</text>`;
    if (k && k.finger && opts.fingers) s += `<text x="${x + ww / 2 - .5}" y="${top - 5}" class="kb-f" text-anchor="middle">${k.finger}</text>`;
  }
  for (let m = lo; m <= hi; m++) {
    if (!isBlack(m)) continue;
    const k = marks[m], x = xOf(m);
    s += `<rect x="${x}" y="${top}" width="${bw}" height="${bh}" rx="2" fill="${k ? k.fill : '#1e293b'}" stroke="#0f172a" stroke-width="1" data-m="${m}"/>`;
    if (k) s += `<rect x="${x + 1.5}" y="${top + 1}" width="${bw - 3}" height="${bh - 3}" rx="2" fill="none" stroke="#fff" stroke-width="1.2" opacity=".75"/>`;
    if (k && k.label) s += `<text x="${x + bw / 2}" y="${top + bh - 6}" class="kb-l kb-lb" text-anchor="middle">${k.label}</text>`;
    if (k && k.finger && opts.fingers) s += `<text x="${x + bw / 2}" y="${top - 5}" class="kb-f" text-anchor="middle">${k.finger}</text>`;
  }
  if (opts.hands) {
    for (const [hand, col, txt] of [['L', '#f59e0b', 'Main gauche'], ['R', '#38bdf8', 'Main droite']]) {
      const ms = Object.keys(marks).map(Number).filter(m => marks[m].hand === hand);
      if (!ms.length) continue;
      const a = xOf(Math.min(...ms)), b = xOf(Math.max(...ms)) + (isBlack(Math.max(...ms)) ? bw : ww - 1);
      const y = top + wh + 5;
      s += `<rect x="${a}" y="${y}" width="${Math.max(b - a, ww)}" height="4" rx="2" fill="${col}"/><text x="${(a + b) / 2}" y="${y + 15}" class="kb-h" fill="${col}" text-anchor="middle">${b - a > 60 ? txt : hand === 'L' ? 'M.G.' : 'M.D.'}</text>`;
    }
  }
  return s + '</svg>';
}

// Marques d'un voicing (deux mains) colorées par fonction dans l'accord
export function voicingMarks(v, root, q, opts = {}) {
  const marks = {};
  const put = (notes, fingers, hand) => notes.forEach((m, i) => {
    const iv = mod12(m - root);
    marks[m] = { fill: roleColor(intervalRole(iv)), label: opts.labels === 'notes' ? D(toneName(root, iv, q, noteName(root, opts.flat))) : intervalLabel(iv, q), finger: fingers ? fingers[i] : '', hand };
  });
  if (opts.lh !== false) put(v.lh, v.fingersLH, 'L');
  put(v.rh, v.fingersRH, 'R');
  return marks;
}
// Clavier d'un voicing complet (deux mains)
export function voicingKeyboard(v, root, q, opts = {}) {
  const all = (opts.lh === false ? [] : v.lh).concat(v.rh);
  const lo = Math.min(...all) - (opts.pad ?? 2);
  let hi = Math.max(...all) + (opts.pad ?? 2);
  if (opts.span) hi = Math.max(hi, lo + opts.span); // largeur constante : les claviers d'une même rangée ont la même échelle
  return keyboard(lo, hi, voicingMarks(v, root, q, opts), opts);
}

// Clavier d'une gamme (et des notes d'un accord)
export function scaleKeyboard(tonicPc, scaleIv, opts = {}) {
  const lo = opts.lo ?? 48 + tonicPc, hi = opts.hi ?? lo + 24;
  const marks = {};
  const chord = opts.chordPcs;
  for (let m = lo; m <= hi; m++) {
    const iv = mod12(m - tonicPc);
    const inScale = scaleIv.map(mod12).includes(iv);
    const inChord = chord && chord.includes(mod12(m));
    if (!inScale && !inChord) continue;
    const fill = inChord ? roleColor(intervalRole(mod12(m - opts.chordRoot))) : chord ? '#64748b' : DEG_COL[iv];
    marks[m] = { fill, label: inChord ? intervalLabel(mod12(m - opts.chordRoot), opts.q) : opts.labels === 'notes' ? D(noteName(m, opts.flat)) : SC_LAB[iv], finger: opts.fingerMap ? opts.fingerMap[m] : '' };
  }
  return keyboard(lo, hi, marks, Object.assign({ fingers: !!opts.fingerMap }, opts));
}

// ---------------------------------------------------------------- Portée
const G = 8;                     // interligne (px)
const TREBLE_TOP = 38, BASS_TOP = 26; // positions diatoniques des lignes du haut (Fa5, La3)
function glyph(d, x, yBase, scale = 1) {
  const k = G / 250 * scale;
  return `<path d="${d}" transform="translate(${x} ${yBase}) scale(${k} ${-k})"/>`;
}
const ACC = { '-2': DFLAT, '-1': FLAT, '0': NAT, '1': SHARP, '2': DSHARP };

// measures : [{ chords:[{ name, rh:[{step,acc}], lh:[{step,acc}] }] }]  — accords tenus (rondes ou blanches)
export function grandStaff(measures, opts = {}) {
  const narrow = typeof window !== 'undefined' && window.innerWidth < 600 && opts.perLine === 4;
  const perLine = narrow ? 2 : opts.perLine || 4, mw = narrow ? 170 : opts.mw || 150, left = 46, right = 8;
  const lines = Math.ceil(measures.length / perLine);
  const sysH = 178, W = left + perLine * mw + right, H = lines * sysH + 10;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="staff" role="img" aria-label="Partition">`;
  for (let L = 0; L < lines; L++) {
    const y0 = 34 + L * sysH, yb = y0 + 4 * G + 58; // haut de la portée de sol, haut de la portée de fa
    const n = Math.min(perLine, measures.length - L * perLine);
    const x1 = left + n * mw;
    for (let i = 0; i < 5; i++) {
      s += `<line x1="8" y1="${y0 + i * G}" x2="${x1}" y2="${y0 + i * G}" class="st-l"/>`;
      s += `<line x1="8" y1="${yb + i * G}" x2="${x1}" y2="${yb + i * G}" class="st-l"/>`;
    }
    s += `<line x1="8" y1="${y0}" x2="8" y2="${yb + 4 * G}" class="st-b"/>`;
    s += `<path d="M5 ${y0} q -6 ${(yb + 4 * G - y0) / 2} 0 ${yb + 4 * G - y0}" class="st-brace"/>`;
    s += `<g class="st-g">${glyph(TREBLE, 11, y0 + 4 * G)}${glyph(BASS, 11, yb + 4 * G)}</g>`;
    for (let k = 0; k < n; k++) {
      const M = measures[L * perLine + k];
      const mx = left + k * mw;
      s += `<line x1="${mx + mw}" y1="${y0}" x2="${mx + mw}" y2="${yb + 4 * G}" class="st-b"/>`;
      if (opts.numbers !== false) s += `<text x="${mx + 3}" y="${y0 - 16}" class="st-n">${L * perLine + k + 1}</text>`;
      const cw = mw / M.chords.length;
      M.chords.forEach((c, ci) => {
        const cx = mx + ci * cw + cw / 2 + 4;
        if (c.name) s += `<text x="${cx}" y="${y0 - 14}" class="st-c" text-anchor="middle">${esc(D(c.name))}</text>`;
        const kind = opts.kind || (M.chords.length > 1 ? 'half' : 'whole');
        s += chordGlyphs(c.rh, cx, y0, TREBLE_TOP, kind, 34);
        s += chordGlyphs(c.lh, cx, yb, BASS_TOP, kind, 22);
        if (c.fgR) s += `<text x="${cx}" y="${y0 - 3}" class="st-f" text-anchor="middle">${c.fgR}</text>`;
        if (c.fgL) s += `<text x="${cx}" y="${yb + 4 * G + 30}" class="st-f" text-anchor="middle">${c.fgL}</text>`;
      });
    }
  }
  return s + '</svg>';
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));

function chordGlyphs(notes, cx, yTop, topStep, kind, mid) {
  const half = kind !== 'whole', filled = kind === 'quarter';
  if (!notes || !notes.length) return '';
  const ns = notes.slice().sort((a, b) => a.step - b.step);
  const yOf = st => yTop + (topStep - st) * G / 2;
  const bottom = topStep - 8;
  let s = '';
  // lignes supplémentaires
  const minS = ns[0].step, maxS = ns[ns.length - 1].step;
  for (let st = bottom - 2; st >= minS; st -= 2) s += `<line x1="${cx - 8}" y1="${yOf(st)}" x2="${cx + 8}" y2="${yOf(st)}" class="st-l"/>`;
  for (let st = topStep + 2; st <= maxS; st += 2) s += `<line x1="${cx - 8}" y1="${yOf(st)}" x2="${cx + 8}" y2="${yOf(st)}" class="st-l"/>`;
  // décalage des secondes : têtes alternées
  const up = (ns.reduce((a, n) => a + n.step, 0) / ns.length) < mid;
  const xs = ns.map(() => 0);
  for (let i = 1; i < ns.length; i++) if (ns[i].step - ns[i - 1].step === 1 && xs[i - 1] === 0) xs[i] = up ? 10 : -10;
  ns.forEach((n, i) => {
    const x = cx + xs[i], y = yOf(n.step);
    s += `<ellipse cx="${x}" cy="${y}" rx="${half ? 5 : 5.8}" ry="${half ? 3.9 : 4}" transform="rotate(${half ? -22 : -12} ${x} ${y})" class="st-h"/>`;
    if (!filled) s += `<ellipse cx="${x}" cy="${y}" rx="${half ? 3.3 : 2.6}" ry="${half ? 1.6 : 2.3}" transform="rotate(${half ? -22 : 40} ${x} ${y})" class="st-hole"/>`;
  });
  if (half) {
    const sx = up ? cx + 5.2 : cx - 5.2;
    const y1 = up ? yOf(ns[0].step) : yOf(ns[ns.length - 1].step);
    const y2 = up ? yOf(ns[ns.length - 1].step) - 3.5 * G : yOf(ns[0].step) + 3.5 * G;
    s += `<line x1="${sx}" y1="${y1}" x2="${sx}" y2="${y2}" class="st-stem"/>`;
  }
  // altérations (colonnes si elles sont proches)
  const cols = [];
  ns.slice().reverse().forEach((n, k) => {
    if (!n.acc && !n.nat) return;
    let c = 0;
    while (cols[c] && cols[c].some(st => Math.abs(st - n.step) < 6)) c++;
    (cols[c] = cols[c] || []).push(n.step);
    const minX = Math.min(...xs);
    s += `<g class="st-g">${glyph(ACC[String(n.acc)], cx + minX - 16 - c * 9, yOf(n.step) + (n.acc < 0 ? G * 0.4 : 0))}</g>`;
  });
  return s;
}
