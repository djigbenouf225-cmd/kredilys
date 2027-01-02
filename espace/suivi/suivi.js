{
  const $ = (i) => document.getElementById(i), CLE = 'kredilys-suivi'; let D = null;
  const dire = (t, g) => { $('info').textContent = t; $('info').className = g || ''; $('info').hidden = !t; };
  const appel = async (c) => {
    if (!SERVEUR) throw new Error('Le service n’est pas encore installé.');
    let r; try { r = await (await fetch(SERVEUR, { method: 'POST', body: JSON.stringify(c) })).json(); } catch (e) { throw new Error('Le service ne répond pas. Vérifiez votre connexion, puis réessayez.'); }
    if (!r.ok) { if (r.fin) fermer(); throw new Error(r.message); } return r;
  };
  const fermer = () => { sessionStorage.removeItem(CLE); D = null; $('bord').hidden = $('sortir').hidden = true; $('porte').hidden = false; };
  const el = (n, t, c) => { const e = document.createElement(n); if (t != null) e.textContent = t; if (c) e.className = c; return e; };
  const duree = (m) => { m = Math.round(m); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
  const jour = (x, o) => new Date(x).toLocaleDateString('fr-FR', o || { day: 'numeric', month: 'short', year: 'numeric' });
  const clef = (d) => { d = new Date(d); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
  // « Banque X », « BANQUE  X » et « banque x » comptent pour un seul établissement
  const norme = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const table = (t, tetes, lignes, vide) => {
    const h = el('thead'), b = el('tbody'), tr = el('tr'); tetes.forEach(([n, d]) => { const c = el('th', n, d ? 'd' : ''); c.scope = 'col'; tr.append(c); }); h.append(tr);
    lignes.forEach((l) => { const r = el('tr'); l.forEach((v, i) => { const c = el(i ? 'td' : 'th', Array.isArray(v) ? v[0] : v, tetes[i][1] ? 'd' : ''); if (!i) c.scope = 'row'; if (Array.isArray(v) && v[1]) c.append(el('small', v[1])); r.append(c); }); b.append(r); });
    if (!lignes.length) { const r = el('tr'), c = el('td', vide, 'vide'); c.colSpan = tetes.length; r.append(c); b.append(r); } t.replaceChildren(h, b);
  };
  const graphe = (S, now) => {
    const J = [...Array(30)].map((_, i) => { const d = new Date(now); d.setHours(12); d.setDate(d.getDate() - 29 + i); return { d, k: clef(d), m: 0, q: new Set() }; }), par = Object.fromEntries(J.map((j) => [j.k, j]));
    S.forEach((s) => { const j = par[clef(s.debut)]; if (j) { j.m += s.minutes; j.q.add(s.courriel); } });
    const haut = Math.max(...J.map((j) => j.m)), pas = [10, 30, 60, 120, 300, 600, 1200, 3000, 6000].find((p) => haut / p <= 4) || 12000, max = Math.max(pas, Math.ceil(haut / pas) * pas);
    const NS = 'http://www.w3.org/2000/svg', n = (t, a, x) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; return e; };
    const s = n('svg', { viewBox: '0 0 1160 270', role: 'group', 'aria-label': 'Temps d’utilisation par jour' }), y = (m) => 230 - m / max * 210, L = 70, w = (1160 - L) / 30;
    for (let m = 0; m <= max; m += pas) s.append(n('line', { x1: L, x2: 1160, y1: y(m), y2: y(m) }), n('text', { x: L - 10, y: y(m) + 5, 'text-anchor': 'end' }, m ? duree(m).replace(' h 00', ' h') : '0'));
    J.forEach((j, i) => {
      const x = L + i * w, h = j.m ? Math.max(3, 230 - y(j.m)) : 0, t = `${jour(j.d, { weekday: 'long', day: 'numeric', month: 'long' })} : ${duree(j.m)}, ${j.q.size} gestionnaire${j.q.size > 1 ? 's' : ''}`;
      const g = n('g', j.m ? { tabindex: 0, role: 'img', 'aria-label': t } : {}); g.append(n('rect', { x, y: 10, width: w, height: 220, fill: 'transparent' }));
      if (h) g.append(n('rect', { class: 'b', x: x + 6, y: 230 - h, width: w - 12, height: h, rx: Math.min(4, h / 2) }));
      if (h > 6) g.append(n('rect', { class: 'b', x: x + 6, y: 226, width: w - 12, height: 4 }));
      const montre = () => { $('bulle').textContent = t; }; g.addEventListener('pointerenter', montre); g.addEventListener('focus', montre); g.addEventListener('pointerdown', montre); s.append(g);
      if (i % 5 === 4) s.append(n('text', { x: i === 29 ? 1160 : x + w / 2, y: 254, 'text-anchor': i === 29 ? 'end' : 'middle' }, jour(j.d, { day: 'numeric', month: 'short' })));
    });
    $('jours').replaceChildren(s); $('bulle').textContent = haut ? 'Survolez ou touchez une barre pour lire le détail du jour.' : 'Aucune utilisation sur cette période.';
  };
  const gens = () => {
    const q = norme($('cherche').value), now = new Date(D.maintenant);
    table($('gens'), [['Gestionnaire'], ['Établissement'], ['Poste'], ['Inscrit le'], ['Statut'], ['Origine'], ['Dernière activité'], ['Connexions', 1], ['Temps', 1]],
      D.G.filter((g) => !q || norme(`${g.nom} ${g.etablissement} ${g.courriel}`).includes(q)).map((g) => [[g.nom, g.courriel], [g.etablissement, g.type], g.poste, jour(g.le), g.statut === 'Actif' && !(new Date(g.fin) > now) ? 'Expiré' : g.statut, [g.origine, `jusqu’au ${jour(g.fin)}`], !g.vu ? 'Jamais entré' : now - g.vu < 300000 ? 'En ligne' : jour(g.vu), g.essais ? `${g.entrees} sur ${g.essais}` : String(g.nb), duree(g.m)]), q ? 'Aucun résultat pour cette recherche.' : 'Aucune inscription pour le moment.');
  };
  const lien = (c) => new URL('../#cle=' + c, location.href).href;
  const cles = () => {
    $('etat').textContent = `${D.acces.cle ? 'L’accès est réservé : il faut une clé pour s’inscrire.' : 'L’accès est libre : toute personne inscrite reçoit un code gratuit.'} Clés de vente utilisées : ${D.ventes.utilisees} sur ${D.ventes.creees}.`;
    $('exiger').checked = D.acces.cle; $('achat').value = D.acces.achat;
    table($('invitations'), [['Établissement invité'], ['Lien à envoyer'], ['Places prises', 1], ['Essais par personne', 1], ['Durée', 1]], D.invitations.map((i) => [i.libelle, lien(i.cle), `${i.prises} sur ${i.places}`, String(i.essais), `${i.jours} jours`]), 'Aucune invitation pour le moment.');
  };
  const charger = async () => {
    D = await appel({ action: 'suivi', jeton: sessionStorage.getItem(CLE) }); const now = new Date(D.maintenant), S = D.seances;
    D.G = D.inscrits.map((g) => { const s = S.filter((x) => x.courriel === g.courriel); return { ...g, nb: s.length, m: s.reduce((a, x) => a + x.minutes, 0), vu: s.length ? Math.max(...s.map((x) => +new Date(x.signe))) : 0 }; }).sort((a, b) => b.m - a.m || new Date(b.le) - new Date(a.le));
    const E = new Map(); D.G.forEach((g) => { const k = norme(g.etablissement), e = E.get(k) || { n: g.etablissement, t: g.type, i: 0, a: 0, m: 0 }; e.i++; if (g.nb) e.a++; e.m += g.m; E.set(k, e); });
    $('tuiles').replaceChildren(...[['Gestionnaires inscrits', D.G.length], ['Établissements', E.size], ['Actifs ces 7 derniers jours', D.G.filter((g) => now - g.vu < 6048e5).length], ['Temps total d’utilisation', duree(D.G.reduce((a, g) => a + g.m, 0))]].map(([t, v]) => { const d = el('div'); d.append(el('dt', t), el('dd', v)); return d; }));
    graphe(S, now);
    table($('etabs'), [['Établissement'], ['Inscrits', 1], ['Ont utilisé l’outil', 1], ['Temps total', 1]], [...E.values()].sort((a, b) => b.m - a.m || b.i - a.i).map((e) => [[e.n, e.t], String(e.i), String(e.a), duree(e.m)]), 'Aucune inscription pour le moment.');
    gens(); cles(); $('maj').textContent = `Relevé à ${now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.`;
    if (/^https:\/\/docs\.google\.com\//.test(D.feuille)) $('feuille').href = D.feuille;
    dire(''); $('porte').hidden = true; $('bord').hidden = $('sortir').hidden = false; $('jours').scrollLeft = 9999;
  };
  const fait = (b, f) => async (e) => { e.preventDefault(); b.disabled = true; try { await f(); } catch (x) { dire(x.message, 'non'); } finally { b.disabled = false; } };
  $('demander').onclick = fait($('demander'), async () => { dire((await appel({ action: 'codeSuivi' })).message); $('code').focus(); });
  $('ouvrir').onsubmit = fait($('ouvrir').querySelector('button'), async () => { sessionStorage.setItem(CLE, (await appel({ action: 'entrerSuivi', code: $('code').value })).jeton); $('code').value = ''; await charger(); });
  const resultat = (t) => { $('resultat').textContent = t; $('resultat').hidden = false; };
  const admin = (id, f) => { const b = $(id).querySelector('button'); $(id).onsubmit = async (e) => { e.preventDefault(); b.disabled = true; $('resultat').hidden = true; try { const t = await f(sessionStorage.getItem(CLE)); await charger(); resultat(t); } catch (x) { if (D) resultat(x.message); else dire(x.message, 'non'); } finally { b.disabled = false; } }; };
  admin('reglage', async (jeton) => { const r = await appel({ action: 'reglerAcces', jeton, cle: $('exiger').checked, achat: $('achat').value.trim() }); return r.cle ? 'Enregistré : une clé est maintenant nécessaire pour s’inscrire.' : 'Enregistré : l’inscription est libre.'; });
  admin('vente', async (jeton) => {
    const r = await appel({ action: 'creerCles', jeton, pour: 'Vente', nombre: $('v-nombre').value, jours: $('v-jours').value }), a = el('a'), u = URL.createObjectURL(new Blob([r.cles.join('\r\n') + '\r\n'], { type: 'text/plain' }));
    a.href = u; a.download = `cles-kredilys-${r.cles.length}.txt`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000);
    return `${r.cles.length} clés créées et téléchargées. Elles restent aussi dans l’onglet « Clés » de la feuille Google.`;
  });
  admin('invite', async (jeton) => { const n = $('i-nom').value, r = await appel({ action: 'creerCles', jeton, pour: 'Invitation', libelle: n, nombre: $('i-nombre').value, jours: $('i-jours').value, essais: $('i-essais').value }); $('i-nom').value = ''; return `Invitation créée pour ${n}. Envoyez ce lien : ${lien(r.cles[0])}`; });
  $('relire').onclick = fait($('relire'), charger); $('sortir').onclick = () => { fermer(); dire(''); }; $('cherche').oninput = gens;
  if (sessionStorage.getItem(CLE)) charger().catch((x) => dire(x.message, 'non'));
}
