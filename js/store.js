// Profils : chaque profil a ses propres réglages et sa progression.
// Par défaut (lien normal) : le profil principal. Avec ?profil=nom dans l'adresse : un profil séparé.
const q = new URLSearchParams(location.search).get('profil');
export const PROFILE = q ? q.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20) : '';
export const K = k => 'plab_' + (PROFILE ? PROFILE + '_' : '') + k;
