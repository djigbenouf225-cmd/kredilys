// Ouvre l'outil chiffré avec la clé remise par le serveur après contrôle du code.
// Temps d'utilisation : page visible et geste depuis moins de 3 minutes. Aucun contenu de dossier n'est envoyé.
function mesurer(a) {
  const PAS = 5, corps = () => JSON.stringify({ action: 'temps', seance: a.seance, secondes: a.secondes });
  let geste = Date.now(), envoye = a.secondes;
  for (const e of ['pointerdown', 'pointermove', 'keydown', 'scroll', 'change']) addEventListener(e, () => { geste = Date.now(); }, { passive: true, capture: true });
  const garder = () => { if (sessionStorage.getItem('kredilys-acces')) sessionStorage.setItem('kredilys-acces', JSON.stringify(a)); };
  const envoyer = async () => {
    envoye = a.secondes;
    try { const r = await (await fetch(SERVEUR, { method: 'POST', body: corps() })).json(); if (r.fin) alerte(); } catch (e) { /* hors ligne : le total repartira au prochain envoi */ }
  };
  const alerte = () => { const t = document.querySelector('#espace span'); t.textContent = 'Votre séance est terminée. Enregistrez votre dossier, puis reconnectez-vous ou contactez AIF SARL.'; sessionStorage.removeItem('kredilys-acces'); clearInterval(h); };
  const h = setInterval(() => { if (document.visibilityState !== 'visible' || Date.now() - geste > 180000) return; a.secondes += PAS; garder(); if (a.secondes - envoye >= 120) envoyer(); }, PAS * 1000);
  addEventListener('pagehide', () => { if (a.secondes > envoye) { envoye = a.secondes; navigator.sendBeacon(SERVEUR, corps()); } });
  envoyer(); return envoyer;
}
(async () => {
  const sortir = () => { sessionStorage.removeItem('kredilys-acces'); location.replace('../#code'); };
  let a; try { a = JSON.parse(sessionStorage.getItem('kredilys-acces')); } catch (e) { /* absent */ }
  if (!a || !a.cle) return sortir();
  const oct = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  try {
    const k = await crypto.subtle.importKey('raw', oct(a.cle), 'AES-GCM', false, ['decrypt']);
    const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: oct(window.KREDILYS.iv) }, k, oct(window.KREDILYS.donnees));
    const b = document.createElement('div'), t = document.createElement('span'), q = document.createElement('button');
    b.id = 'espace'; t.textContent = `Espace de ${a.profil.nom}, ${a.profil.poste}, ${a.profil.etablissement}${a.essai ? `. ${a.essai}` : ''}`; q.textContent = 'Se déconnecter';
    let dernier = null; q.onclick = async () => { q.disabled = true; if (dernier) await Promise.race([dernier(), new Promise((f) => setTimeout(f, 2500))]); sessionStorage.removeItem('kredilys-acces'); location.href = '../#code'; };
    b.append(t, q); document.body.prepend(b);
    const s = document.createElement('script'); s.src = URL.createObjectURL(new Blob([clair], { type: 'text/javascript' })); document.body.append(s);
    dernier = mesurer(a);
  } catch (e) { sortir(); }
})();
