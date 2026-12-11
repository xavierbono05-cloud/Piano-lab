// Clavier MIDI (piano numérique branché en USB ou Bluetooth) et clavier de l'ordinateur.
// Les notes tenues sont suivies en direct : reconnaissance d'accord et vérification des exercices.
const listeners = new Set();
export const held = new Set();
let access = null;
export let midiName = '';

export function onNotes(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(type, note, vel) { for (const fn of listeners) fn({ type, note, vel, held: [...held].sort((a, b) => a - b) }); }
export function press(note, vel = 0.7, src = 'screen') { held.add(note); emit('on', note, vel, src); }
export function release(note) { held.delete(note); emit('off', note, 0); }

export const midiSupported = () => !!navigator.requestMIDIAccess;
export async function connectMidi(onState) {
  if (!navigator.requestMIDIAccess) throw new Error('unsupported');
  access = await navigator.requestMIDIAccess();
  const bind = () => {
    const names = [];
    for (const input of access.inputs.values()) { input.onmidimessage = handle; names.push(input.name); }
    midiName = names.join(', ');
    onState && onState(names);
  };
  access.onstatechange = bind;
  bind();
}
function handle(e) {
  const [st, d1, d2] = e.data;
  const cmd = st & 0xf0;
  if (cmd === 0x90 && d2 > 0) { held.add(d1); emit('on', d1, d2 / 127); }
  else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) { held.delete(d1); emit('off', d1, 0); }
  else if (cmd === 0xb0 && d1 === 64) emit('pedal', d2 >= 64 ? 1 : 0, 0);
}

// Clavier de l'ordinateur : rangée Q S D F G H J K L (touches blanches) et Z E T Y U O P (noires), disposition AZERTY et QWERTY
const MAP_AZ = { q:0, z:1, s:2, e:3, d:4, f:5, t:6, g:7, y:8, h:9, u:10, j:11, k:12, o:13, l:14, p:15, m:16 };
const MAP_QW = { a:0, w:1, s:2, e:3, d:4, f:5, t:6, g:7, y:8, h:9, u:10, j:11, k:12, o:13, l:14, p:15, ';':16 };
export function computerKeys(getBase, enabled) {
  const down = new Set();
  const layout = () => (navigator.language || '').startsWith('fr') ? MAP_AZ : MAP_QW;
  window.addEventListener('keydown', e => {
    if (!enabled() || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/input|textarea|select/i.test(document.activeElement?.tagName || '')) return;
    const k = e.key.toLowerCase(), off = layout()[k];
    if (off === undefined) return;
    e.preventDefault();
    const n = getBase() + off; down.add(k); press(n, 0.7, 'keys');
  });
  window.addEventListener('keyup', e => {
    const k = e.key.toLowerCase(), off = layout()[k];
    if (off === undefined || !down.has(k)) return;
    down.delete(k); release(getBase() + off);
  });
}
