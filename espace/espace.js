{
  const $ = (id) => document.getElementById(id), info = $('info');
  const dire = (texte, genre) => { info.textContent = texte; info.className = genre || ''; info.hidden = !texte; if (texte) info.focus(); };
  const voir = (v) => { for (const n of ['inscrire', 'entrer']) { $(n).hidden = n !== v; $('v-' + n).setAttribute('aria-pressed', n === v); } };
  $('v-inscrire').onclick = () => { dire(''); voir('inscrire'); }; $('v-entrer').onclick = () => { dire(''); voir('entrer'); };
  if (location.hash === '#code') voir('entrer');
  const offerte = location.hash.match(/^#cle=([A-Za-z0-9-]{12,40})$/); if (offerte) { $('cle').value = offerte[1].toUpperCase(); history.replaceState(null, '', location.pathname); }
  const appel = async (corps) => {
    if (!SERVEUR) throw new Error('Les inscriptions ne sont pas encore ouvertes.');
    let r; try { r = await (await fetch(SERVEUR, { method: 'POST', body: JSON.stringify(corps) })).json(); }
    catch (e) { throw new Error('Le service ne répond pas. Vérifiez votre connexion, puis réessayez.'); }
    if (!r.ok) throw new Error(r.message); return r;
  };
  // Accès réservé ou libre : réglé par le propriétaire depuis son tableau de bord
  appel({ action: 'ouverture' }).then((r) => { $('cle').required = r.cle; if (!r.cle) $('cle').placeholder = 'Facultative pendant les tests'; if (/^https:\/\//.test(r.achat)) { $('acheter').href = r.achat; $('acheter').hidden = false; } }).catch(() => { /* le serveur contrôlera à l'envoi */ });
  const valide = (f) => {
    f.querySelectorAll('[aria-invalid]').forEach((c) => c.removeAttribute('aria-invalid'));
    const faux = [...f.elements].find((c) => c.willValidate && (!c.checkValidity() || (c.required && !c.value.trim())));
    if (!faux) return true;
    dire(faux.type === 'checkbox' ? 'Cochez l’accord pour recevoir votre code.' : faux.type === 'email' ? 'Indiquez une adresse e-mail valide.' : `Remplissez le champ « ${f.querySelector(`label[for=${faux.id}]`).textContent} ».`, 'non');
    faux.setAttribute('aria-invalid', 'true'); faux.focus(); return false;
  };
  const envoi = (f, faire) => f.addEventListener('submit', async (e) => {
    e.preventDefault(); if (!valide(f)) return;
    const b = f.querySelector('.ok'), t = b.textContent; b.disabled = true; b.textContent = 'Un instant…';
    try { await faire(Object.fromEntries(new FormData(f))); } catch (x) { dire(x.message, 'non'); } finally { b.disabled = false; b.textContent = t; }
  });
  envoi($('inscrire'), async (d) => {
    const r = await appel({ ...d, accord: true, action: 'inscrire' });
    $('courriel2').value = d.courriel; if (r.attente) $('inscrire').reset(); else voir('entrer'); dire(r.message, 'oui');
  });
  envoi($('entrer'), async (d) => {
    const r = await appel({ ...d, action: 'entrer' }), p = r.profil;
    try {
      sessionStorage.setItem('kredilys-acces', JSON.stringify({ cle: r.cle, essai: r.essai || '', seance: r.seance, secondes: 0, profil: p }));
      // Le profil signe les rapports : prérempli à la première entrée, remplacé si une autre personne utilise ce poste
      const avant = JSON.parse(localStorage.getItem('kredilys-profil') || '{}');
      if (avant.courriel !== p.courriel) localStorage.setItem('kredilys-profil', JSON.stringify({ nom: p.nom, fonction: p.poste, etablissement: p.etablissement, courriel: p.courriel }));
    } catch (e) { throw new Error('Votre navigateur bloque le stockage local. Autorisez-le pour ce site, puis réessayez.'); }
    location.href = 'outil/';
  });
  $('renvoyer').onclick = async (e) => {
    const c = $('courriel2'); if (!c.value.trim() || !c.checkValidity()) { dire('Indiquez d’abord votre adresse e-mail.', 'non'); c.focus(); return; }
    e.target.disabled = true; try { dire((await appel({ action: 'renvoyer', courriel: c.value })).message, 'oui'); } catch (x) { dire(x.message, 'non'); } finally { e.target.disabled = false; }
  };
}
