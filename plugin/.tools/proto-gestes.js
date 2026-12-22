#!/usr/bin/env node
'use strict';
/* Joue les GESTES d'un proto jusqu'à leur état final, avec une vraie souris et un vrai
   clavier, et dit si la personne arrive quelque part (hydra-maquette § Rendu & QA, « Un
   geste va au bout »).

   Pourquoi : la galerie dit si un contrôle RÉPOND, pas s'il MÈNE quelque part ; les
   captures montrent l'état de chargement. Un bouton qui ouvre un objet vide et impossible à
   remplir, ou un ajout qui arrive sous la ligne de flottaison, passe les deux.

   Usage : node .tools/proto-gestes.js <sujet> [proto…]     (sans proto : tous ceux du sujet)

   Les gestes se déclarent DANS le proto, qui reste un fichier auto-contenu :
     <script type="application/json" data-hydra-gestes>
     [{ "geste": "ce que la personne accomplit",
        "etapes": [ { "clic": "Ajouter" }, { "taper": "Dupont", "dans": "Nom" }, { "touche": "Enter" } ],
        "voir": [ "Dupont est inscrit" ] }]
     </script>
   ou, quand la piste ne propose aucun geste : { "sansGeste": "le motif" }.
   - montrer (facultatif, sur un geste ou à côté de « sansGeste ») : l'élément qui porte ce que la
     piste change, nommé comme dans « clic ». La capture de la piste dans le rapport et le brief se
     cadre dessus ; sans lui, sur le premier contrôle du premier geste ;
   - clic / dans : le nom visible du contrôle (texte, aria-label, valeur, placeholder), ou un
     sélecteur CSS s'il commence par # . ou [ ; taper une valeur réaliste, celle qui remplit ;
   - aussi : { "choisir": "valeur", "dans": "liste" } dans une liste déroulante, et
     { "glisser": "nom", "de": [dx, dy] } en pixels ;
   - voir : ce que la personne doit avoir sous les yeux à la fin, sans défiler — un texte, le nom
     d'un contrôle, ou un sélecteur CSS ; quelque chose qui n'y était pas avant le geste, et qui
     n'est pas la valeur du champ où l'on vient de taper.

   Un geste ÉCHOUE quand : une étape est introuvable, désactivée, recouverte ou sans effet ;
   ce qui est tapé n'entre pas ou se coupe dans le champ ; un texte de « voir » n'existe pas,
   est hors de l'écran, est recouvert, ou s'y trouvait déjà avant le geste (il ne prouve rien).
   L'outil dit aussi, sans qu'on l'ait déclaré :
   - les PORTES : un contrôle qui fait apparaître du neuf (contrôles ou texte), et qu'aucun
     geste n'emprunte ;
   - les SUITES : un contrôle apparu pendant le geste, qui ne change rien, ou rien que sa
     propre apparence.

   Sorties, dans explorations/.shots/ : <proto>-geste<n>-m.png / -d.png, l'écran final tel que
   la personne le voit ; <proto>.gestes.json, le constat, avec l'empreinte du proto joué — le
   garde de fin de tour le lit, et un proto modifié depuis est à rejouer ; piste-<id>-m.png / -d.png,
   la capture de chaque piste. Le rapport et le brief sont ensuite rendus à nouveau avec elles.
   Code 0 : tout aboutit ; 1 : quelque chose est à corriger ; 2 : appel mal formé. Navigateur
   absent : le constat le dit (nonJoue), code 0 — rien ne se bloque sur ce qu'on n'a pas pu voir. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const { session, trouverNavigateur } = require(path.join(__dirname, 'hydra-mesure.js'));
const { rendusDuSujet } = require(path.join(__dirname, 'rendus.js'));
const { ecrireAtomique } = require(path.join(__dirname, 'hydra-bilan.js'));
const { nomCapture } = require(path.join(__dirname, 'mise-en-page.js'));

const VUES = { m: { w: 390, h: 844, nom: 'mobile' }, d: { w: 1280, h: 720, nom: 'desktop' } };
const EN_PARALLELE = 6;             // protos joués en même temps, chacun dans son onglet
const PORTES_MAX = 40, SUITES_MAX = 10;
const dormir = ms => new Promise(r => setTimeout(r, ms));
const empreinte = html => crypto.createHash('sha1').update(html).digest('hex');
const cheminConstat = (sujet, proto) => path.join(sujet, 'explorations', '.shots', proto + '.gestes.json');

// —— La déclaration ————————————————————————————————————————————————————————————
function lireGestes(html){
  const m = /<script\b[^>]*\bdata-hydra-gestes\b[^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if(!m) return { gestes: [] };
  let g; try { g = JSON.parse(m[1]); } catch(e){ return { gestes: [], erreur: 'déclaration des gestes illisible (' + e.message + ')' }; }
  if(g && typeof g.sansGeste === 'string' && g.sansGeste.trim()) return { gestes: [], sansGeste: g.sansGeste.trim(), montrer: g.montrer };
  const valide = Array.isArray(g) && g.every(x => x && typeof x.geste === 'string' && Array.isArray(x.etapes) && x.etapes.length
    && x.etapes.every(e => e && ['clic', 'taper', 'touche', 'choisir', 'glisser'].some(k => typeof e[k] === 'string'))
    && [].concat(x.voir || []).length);
  return valide ? { gestes: g }
    : { gestes: [], erreur: 'déclaration des gestes incomplète : chaque geste porte « geste », « etapes » (clic, taper, touche, choisir, glisser) et « voir »' };
}

// —— Dans la page ——————————————————————————————————————————————————————————————
const DANS_LA_PAGE = `window.__hg = (function(){
  var SEL = 'button, a[href], summary, input, select, textarea, [contenteditable=""], [contenteditable=true], [role=button], [role=tab], '
    + '[role=switch], [role=checkbox], [role=radio], [role=menuitem], [role=option], [role=link], [onclick]';
  var net = function(s){ return String(s == null ? '' : s).replace(/[\\s\\u00a0\\u202f]+/g, ' ').trim(); };
  var bas = function(s){ return net(s).toLowerCase(); };
  function visible(el){
    if(!el.getClientRects().length) return false;
    var r = el.getBoundingClientRect(); if(r.width < 1 || r.height < 1) return false;
    for(var n = el; n && n.nodeType === 1; n = n.parentElement) if(+getComputedStyle(n).opacity === 0) return false;
    return getComputedStyle(el).visibility !== 'hidden';
  }
  function noms(el){
    var l = [el.getAttribute('aria-label'), el.innerText, /^(button|submit|reset)$/.test(el.type) ? el.value : '',
      el.getAttribute('placeholder'), el.getAttribute('title'), el.getAttribute('name')];
    if(el.labels) [].forEach.call(el.labels, function(x){ l.push(x.innerText); });
    var i = el.querySelector && el.querySelector('img[alt]'); if(i) l.push(i.alt);
    return l.map(bas).filter(Boolean);
  }
  function nom(el){ var n = net(el.getAttribute('aria-label') || el.innerText || el.value || el.getAttribute('placeholder') || el.getAttribute('title'));
    return n ? (n.length > 48 ? n.slice(0, 48) + '…' : n) : '<' + el.tagName.toLowerCase() + '>'; }
  // Un <div> branché par script n'est un contrôle que pour la souris : le curseur le trahit.
  function controles(){ return [].filter.call(document.querySelectorAll('body *'), function(e){
    var c = e.matches(SEL) || (getComputedStyle(e).cursor === 'pointer' && getComputedStyle(e.parentElement).cursor !== 'pointer' && !e.closest(SEL) && !e.querySelector(SEL) && !e.closest('label'));
    return c && visible(e) && !e.closest('[data-hydra-suite], [inert]'); }); }
  var inactif = function(el){ return el.disabled || el.getAttribute('aria-disabled') === 'true'; };
  function trouver(q){
    if(/^[#.\\[]/.test(q)){ try { return [].filter.call(document.querySelectorAll(q), visible)[0] || null; } catch(e){ return null; } }
    var b = bas(q), C = controles();
    var rang = [function(n){ return n === b; }, function(n){ return n.indexOf(b) === 0; }, function(n){ return n.indexOf(b) >= 0; }];
    for(var i = 0; i < rang.length; i++){
      var L = C.filter(function(e){ return noms(e).some(rang[i]); });
      if(L.length) return L.filter(function(e){ return !inactif(e); })[0] || L[0];
    }
    return null;
  }
  function auPoint(el, x, y){ var t = document.elementFromPoint(x, y);
    if(!t) return null; if(t === el || el.contains(t) || t.contains(el) && t.closest('label')) return true;
    return el.labels && [].some.call(el.labels, function(l){ return l.contains(t); }) ? true : t; }
  // Mutations : ce qui a changé, et si c'est ailleurs que sur le contrôle actionné.
  var M = [], mo = new MutationObserver(function(l){ M = M.concat(l); derniere = performance.now(); }), derniere = 0, effets = 0, cible = null;
  mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  ['alert', 'confirm', 'prompt', 'open', 'print'].forEach(function(n){ window[n] = function(){ effets++; return n === 'confirm' ? true : null; }; });
  window.addEventListener('click', function(e){ var a = e.target && e.target.closest && e.target.closest('a[href]');
    if(!a || e.defaultPrevented) return; var h = a.getAttribute('href') || ''; e.preventDefault();
    if(/^#./.test(h)){ var t = document.getElementById(decodeURIComponent(h.slice(1))); if(t){ effets++; t.scrollIntoView(); } }
    else if(h && h !== '#' && !/^javascript:/i.test(h)) effets++; });
  window.addEventListener('submit', function(e){ if(!e.defaultPrevented){ e.preventDefault(); effets++; } });
  function champs(){ return [].map.call(document.querySelectorAll('input, select, textarea'), function(x){ return x.checked + '|' + x.value + '|' + x.selectedIndex; }).join(';')
    + '#' + scrollX + ',' + scrollY + '#' + [].filter.call(document.querySelectorAll('*'), function(x){ return x.scrollTop || x.scrollLeft; }).map(function(x){ return x.scrollTop + ',' + x.scrollLeft; }).join(';'); }
  var avant = '';
  function armer(el){ mo.takeRecords(); M = []; effets = 0; cible = el; avant = champs(); derniere = performance.now(); }
  // Un défilement animé déplace les contrôles sous la souris : il compte comme du mouvement.
  document.addEventListener('scroll', function(){ derniere = performance.now(); }, true);
  async function calme(){ var t0 = performance.now(); await new Promise(function(r){ setTimeout(r, 120); });
    while(performance.now() - t0 < 2500 && performance.now() - derniere < 150) await new Promise(function(r){ setTimeout(r, 40); });
    var anims = document.getAnimations ? document.getAnimations().filter(function(a){ var t = a.effect && a.effect.getComputedTiming(); return a.playState === 'running' && t && isFinite(t.endTime); }) : [];
    if(anims.length) await Promise.race([Promise.all(anims.map(function(a){ return a.finished.catch(function(){}); })), new Promise(function(r){ setTimeout(r, 1200); })]); }
  function bilan(){
    if(effets || champs() !== avant) return 'change';
    if(!M.length) return 'rien';
    // Un état que la personne ou un lecteur d'écran lit (texte, aria-*, checked) compte ; une classe
    // ou un style posé sur le seul contrôle actionné ne change que son apparence.
    var ailleurs = M.some(function(m){ return m.type !== 'attributes' || /^(aria-|checked|open|value|hidden)/.test(m.attributeName)
      || !(cible && (m.target === cible || cible.contains(m.target))); });
    return ailleurs ? 'change' : 'soi';
  }
  var tapes = new WeakSet();
  // Un nombre se cherche entier : « Lot 2 » n'est ni « Lot 25 » ni « lot 2,20 € ».
  function contient(t, b){
    for(var i = t.indexOf(b); i >= 0; i = t.indexOf(b, i + 1)){
      var av = t.slice(0, i), ap = t.slice(i + b.length);
      if(!(/^\\d/.test(b) && /\\d[.,]?$/.test(av)) && !(/\\d$/.test(b) && /^[.,]?\\d/.test(ap))) return true;
    }
    return false;
  }
  function chercher(txt){
    if(/^[#.\\[]/.test(txt)){ try { return [].filter.call(document.querySelectorAll(txt), visible); } catch(e){ return []; } }
    var b = bas(txt), H = [];
    [].forEach.call(document.body.querySelectorAll('*'), function(e){
      if(/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(e.tagName)) return;
      var t = /^(INPUT|TEXTAREA)$/.test(e.tagName) ? e.value : e.tagName === 'SELECT' ? (e.selectedOptions[0] || {}).text : e.textContent;
      if(!contient(bas(t), b) || tapes.has(e)) return;
      if([].some.call(e.children, function(c){ return contient(bas(c.textContent), b); })) return;   // le plus profond seulement
      H.push(e); });
    // Un bouton à icône n'a pas de texte : son nom accessible compte autant.
    controles().forEach(function(e){ if(H.indexOf(e) < 0 && !H.some(function(h){ return e.contains(h); }) && !tapes.has(e) && noms(e).some(function(n){ return contient(n, b); })) H.push(e); });
    return H.filter(visible);
  }
  function rectDe(e, txt){                                       // le texte lui-même, pas la boîte qui le porte
    var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), n;
    while((n = w.nextNode())) if(bas(n.data).indexOf(bas(txt)) >= 0){
      var r = document.createRange(); r.selectNodeContents(n); var b = r.getBoundingClientRect(); if(b.width) return b; }
    return e.getBoundingClientRect(); }
  function vu(txt){                                              // sous les yeux, sans défiler ?
    var H = chercher(txt); if(!H.length) return { ou: 'absent' };
    var pire = null;
    for(var i = 0; i < H.length; i++){
      var r = rectDe(H[i], txt), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if(y < 0 || y > innerHeight || x < 0 || x > innerWidth){ pire = pire || { ou: 'hors', de: Math.round(y > innerHeight ? y - innerHeight : y < 0 ? y : x < 0 ? x : x - innerWidth), sens: y > innerHeight ? 'plus bas' : y < 0 ? 'plus haut' : 'sur le côté' }; continue; }
      var t = document.elementFromPoint(x, y);
      if(t && (t === H[i] || H[i].contains(t) || t.contains(H[i]))) return { ou: 'vu' };
      pire = { ou: 'recouvert', par: t ? nom(t) : '?' };
    }
    return pire;
  }
  var depart = null;
  function memoriser(){ depart = { els: new WeakSet(), n: {} }; controles().forEach(function(e){ depart.els.add(e); var s = e.tagName + '|' + nom(e); depart.n[s] = (depart.n[s] || 0) + 1; }); }
  function apparus(){ var L = controles(), n = {}; L.forEach(function(e){ var s = e.tagName + '|' + nom(e); n[s] = (n[s] || 0) + 1; });
    return L.filter(function(e){ var s = e.tagName + '|' + nom(e); return !depart.els.has(e) && n[s] > (depart.n[s] || 0); }); }
  // Lignes de texte à l'écran (innerText ignore ce qui est caché), sans les simples valeurs chiffrées.
  function lignes(){ return document.body.innerText.split('\\n').map(net).filter(function(l){ return /[a-zà-ÿ]{3}/i.test(l); }); }
  // Un représentant par famille : une rangée de cases identiques se juge sur une seule.
  function familles(L){ var vus = new Set(); return L.filter(function(e){ if(inactif(e)) return false;
    var c = String(e.getAttribute('class') || '').split(/\\s+/)[0], p = e.parentElement, voisins = [].filter.call(p.children, function(x){ return x.tagName === e.tagName; }).length;
    var k = voisins > 6 ? e.tagName + '.' + c + '@' + [].indexOf.call(document.querySelectorAll('*'), p) : e; if(vus.has(k)) return false; vus.add(k); return true; }); }
  return { visible: visible, trouver: trouver, nom: nom, inactif: inactif, auPoint: auPoint, armer: armer, calme: calme, bilan: bilan,
    vu: vu, chercher: chercher, memoriser: memoriser, apparus: apparus, familles: familles, controles: controles, lignes: lignes, tape: function(e){ tapes.add(e); }, L: [] };
})();0`;

// —— Un onglet par proto ————————————————————————————————————————————————————————
async function onglet(envoyer, evenements){
  const c = await envoyer('Target.createTarget', { url: 'about:blank' });
  const a = await envoyer('Target.attachToTarget', { targetId: c.result.targetId, flatten: true });
  const sid = a.result.sessionId;
  await envoyer('Page.enable', {}, sid); await envoyer('Runtime.enable', {}, sid);
  // Un onglet en arrière-plan ne reçoit pas le focus : la frappe s'y perdrait.
  await envoyer('Emulation.setFocusEmulationEnabled', { enabled: true }, sid);
  const evaluer = async (expression) => {
    const r = await envoyer('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sid);
    if(r.error) throw new Error(r.error.message);
    if(r.result.exceptionDetails) throw new Error(String((r.result.exceptionDetails.exception || {}).description || r.result.exceptionDetails.text).split('\n')[0]);
    return r.result.result.value;
  };
  return { sid, evaluer, fermer: () => envoyer('Target.closeTarget', { targetId: c.result.targetId }).catch(() => {}),
    envoyer: (m, p) => envoyer(m, p, sid), evenements };
}
// Le proto s'ouvre comme dans la galerie : ses chemins relatifs partent d'explorations/. La page
// chargée est une copie écrite à côté, sous un nom caché, retirée à la fin.
async function ouvrir(o, url, v){
  await o.envoyer('Emulation.setDeviceMetricsOverride', { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: false });
  const n = o.evenements.length;
  await o.envoyer('Page.navigate', { url });
  for(let i = 0; i < 160 && !o.evenements.slice(n).some(e => e.method === 'Page.loadEventFired' && e.sessionId === o.sid); i++) await dormir(50);
  await o.evaluer('Promise.race([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, 1500))]).then(() => new Promise(r => setTimeout(r, 120)))');
  await o.evaluer(DANS_LA_PAGE);
  await o.evaluer('window.__hg.memoriser()');
}

const J = JSON.stringify;
// Vise un contrôle : l'amène à l'écran comme le ferait la personne, puis vérifie qu'on peut le toucher.
async function viser(o, expr){
  return o.evaluer('(async function(){ var g = window.__hg, el = ' + expr + '; if(!el) return { non: "introuvable" };'
    + ' if(g.inactif(el)) return { non: "désactivé" };'
    + ' var r = el.getBoundingClientRect(); if(r.top < 0 || r.bottom > innerHeight){ el.scrollIntoView({ block: "center", behavior: "instant" }); await new Promise(function(r){ setTimeout(r, 80); }); r = el.getBoundingClientRect(); }'
    + ' var x = r.left + r.width / 2, y = r.top + r.height / 2, t = g.auPoint(el, x, y);'
    + ' if(t !== true) return { non: t ? "recouvert par « " + g.nom(t) + " »" : "hors de l\'écran, même en défilant" };'
    + ' g.armer(el); return { x: x, y: y, nom: g.nom(el) }; })()');
}
async function cliquer(o, p){
  const base = { x: p.x, y: p.y, button: 'left', clickCount: 1 };
  await o.envoyer('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y });
  await o.envoyer('Input.dispatchMouseEvent', { type: 'mousePressed', ...base });
  await o.envoyer('Input.dispatchMouseEvent', { type: 'mouseReleased', ...base });
  await o.evaluer('window.__hg.calme()');
}
const TOUCHES = { Enter: [13, '\r'], Tab: [9, ''], Escape: [27, ''], Backspace: [8, ''], ' ': [32, ' '],
  ArrowLeft: [37, ''], ArrowUp: [38, ''], ArrowRight: [39, ''], ArrowDown: [40, ''] };
async function frapper(o, key){
  const [code, text] = TOUCHES[key] || [key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0, key.length === 1 ? key : ''];
  await o.envoyer('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, windowsVirtualKeyCode: code, text });
  await o.envoyer('Input.dispatchKeyEvent', { type: 'keyUp', key, windowsVirtualKeyCode: code });
}

// Une étape ; rend null si elle a eu un effet, sinon ce qui cloche.
async function etape(o, e){
  if(typeof e.clic === 'string'){
    const p = await viser(o, 'g.trouver(' + J(e.clic) + ')');
    if(p.non) return '« ' + e.clic + ' » ' + p.non;
    await cliquer(o, p);
    return await o.evaluer('window.__hg.bilan()') === 'rien' ? '« ' + e.clic + ' » ne change rien' : null;
  }
  if(typeof e.taper === 'string'){
    const ou = e.dans ? '« ' + e.dans + ' »' : 'le champ actif';
    if(e.dans){ const p = await viser(o, 'g.trouver(' + J(e.dans) + ')'); if(p.non) return ou + ' ' + p.non; await cliquer(o, p); }
    const LIRE = '(function(){ var a = document.activeElement; return a && a !== document.body ? String(a.value !== undefined ? a.value : a.textContent) : null; })()';
    const avant = await o.evaluer(LIRE);
    if(avant === null) return ou + ' ne prend pas la saisie';
    await o.evaluer('window.__hg.armer(document.activeElement), window.__hg.tape(document.activeElement)');
    for(const c of e.taper) await frapper(o, c);
    await o.evaluer('window.__hg.calme()');
    const apres = await o.evaluer(LIRE);
    if(apres === avant && await o.evaluer('window.__hg.bilan()') === 'rien') return '« ' + e.taper + ' » n\'entre pas dans ' + ou;
    const coupe = await o.evaluer('(function(){ var a = document.activeElement; return !!a && a !== document.body && a.tagName !== "TEXTAREA" && a.scrollWidth > a.clientWidth + 1; })()');
    return coupe ? 'la saisie « ' + e.taper + ' » est coupée dans ' + ou : null;
  }
  if(typeof e.choisir === 'string'){
    const p = await viser(o, 'g.trouver(' + J(e.dans || 'select') + ')'); if(p.non) return '« ' + e.dans + ' » ' + p.non;
    const r = await o.evaluer('(function(){ var s = window.__hg.trouver(' + J(e.dans || '') + '); if(!s || s.tagName !== "SELECT") return "n\'est pas une liste déroulante";'
      + ' var i = [].findIndex.call(s.options, function(x){ return x.text.trim() === ' + J(e.choisir) + ' || x.value === ' + J(e.choisir) + '; }); if(i < 0) return "ne propose pas « " + ' + J(e.choisir) + ' + " »";'
      + ' s.selectedIndex = i; window.__hg.tape(s); ["input", "change"].forEach(function(t){ s.dispatchEvent(new Event(t, { bubbles: true })); }); return null; })()');
    await o.evaluer('window.__hg.calme()'); return r ? '« ' + e.dans + ' » ' + r : null;
  }
  if(typeof e.glisser === 'string'){
    const p = await viser(o, 'g.trouver(' + J(e.glisser) + ')'); if(p.non) return '« ' + e.glisser + ' » ' + p.non;
    const [dx, dy] = Array.isArray(e.de) ? e.de : [0, 0], bouger = (type, x, y) => o.envoyer('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
    await bouger('mousePressed', p.x, p.y);
    for(let i = 1; i <= 8; i++) await bouger('mouseMoved', p.x + dx * i / 8, p.y + dy * i / 8);
    await bouger('mouseReleased', p.x + dx, p.y + dy); await o.evaluer('window.__hg.calme()');
    return await o.evaluer('window.__hg.bilan()') === 'rien' ? 'glisser « ' + e.glisser + ' » ne change rien' : null;
  }
  await o.evaluer('window.__hg.armer(document.activeElement)');
  await frapper(o, e.touche); await o.evaluer('window.__hg.calme()');
  return await o.evaluer('window.__hg.bilan()') === 'rien' ? 'la touche ' + e.touche + ' ne change rien' : null;
}

async function jouer(o, url, v, g){                              // du chargement à la dernière étape
  await ouvrir(o, url, v);
  const voir = [].concat(g.voir), deja = [];
  for(const t of voir) if((await o.evaluer('window.__hg.vu(' + J(t) + ')')).ou === 'vu') deja.push(t);
  for(let i = 0; i < g.etapes.length; i++){
    const non = await etape(o, g.etapes[i]);
    if(non) return { echecs: ['étape ' + (i + 1) + ' : ' + non] };
  }
  const echecs = [];
  for(const t of voir){
    if(deja.includes(t)){ echecs.push('« ' + t + ' » était déjà à l\'écran avant le geste : il ne prouve rien'); continue; }
    const r = await o.evaluer('window.__hg.vu(' + J(t) + ')');
    if(r.ou === 'absent') echecs.push('« ' + t + ' » n\'apparaît nulle part à la fin');
    else if(r.ou === 'hors') echecs.push('« ' + t + ' » est hors de l\'écran, ' + Math.abs(r.de) + ' px ' + r.sens + ' : la personne ne le voit pas');
    else if(r.ou === 'recouvert') echecs.push('« ' + t + ' » est recouvert par « ' + r.par + ' »');
  }
  return { echecs };
}

// Les contrôles apparus pendant le geste : mènent-ils quelque part ? Rejoue le geste dès qu'un
// clic a changé l'état, pour que chacun se juge depuis l'écran final.
async function suites(o, url, v, g){
  const dits = [];
  const n = await o.evaluer('(function(){ var g = window.__hg; return g.familles(g.apparus()).length; })()');
  for(let i = 0; i < Math.min(n, SUITES_MAX); i++){
    if(i){ const r = await jouer(o, url, v, { ...g, voir: [] }); if(r.echecs.length) break; }
    const p = await viser(o, 'g.familles(g.apparus())[' + i + ']');
    if(p.non) continue;                                          // non atteignable tel quel : la capture le montre
    await cliquer(o, p);
    const b = await o.evaluer('window.__hg.bilan()'), champ = await o.evaluer('(function(){ var a = document.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); })()');
    if(b === 'rien' && !champ) dits.push('« ' + p.nom + ' » ne change rien');
    else if(b === 'soi') dits.push('« ' + p.nom + ' » ne change que sa propre apparence');
  }
  if(n > SUITES_MAX) dits.push((n - SUITES_MAX) + ' autre(s) contrôle(s) apparu(s), non essayé(s)');
  return dits;
}

// Les portes : depuis le chargement, un contrôle qui en fait apparaître d'autres et qu'aucun geste
// n'emprunte en premier. Clic dans la page (pas de souris) : on cherche où ça mène, pas si ça se touche.
async function portes(o, url, v, gestes){
  await ouvrir(o, url, v);
  const n = await o.evaluer('(function(){ var g = window.__hg; g.L = g.familles(g.controles()); return g.L.length; })()');
  // Un choix emprunté vaut pour ses voisins : même balise, même classe, même parent.
  const empruntes = new Set(await o.evaluer('(function(){ var g = window.__hg, pris = ' + J(gestes.flatMap(g => g.etapes.map(e => e.clic).filter(Boolean)))
    + '.map(g.trouver).filter(Boolean); return g.L.map(function(e, i){ return pris.some(function(p){ return p === e || p.parentElement === e.parentElement'
    + ' && p.tagName === e.tagName && p.classList[0] && p.classList[0] === e.classList[0]; }) ? i : -1; }); })()'));
  const dits = []; let sale = false;
  for(let i = 0; i < Math.min(n, PORTES_MAX); i++){
    if(empruntes.has(i)) continue;
    if(sale){ await ouvrir(o, url, v); await o.evaluer('(function(){ var g = window.__hg; g.L = g.familles(g.controles()); })()'); sale = false; }
    const r = await o.evaluer('(async function(){ var g = window.__hg, el = g.L[' + i + ']; if(!el) return null; var nom = g.nom(el), avant = new Set(g.lignes()); g.armer(el); el.click(); await g.calme();'
      + ' return { nom: nom, change: g.bilan() !== "rien", ouvre: g.apparus().filter(function(e){ return e !== el; }).map(g.nom).slice(0, 3), texte: g.lignes().filter(function(l){ return !avant.has(l); }) }; })()').catch(() => null);
    if(!r){ sale = true; continue; }
    sale = r.change;
    // Une seule ligne neuve est un libellé qui suit un état ; à partir de deux, quelque chose s'est ouvert.
    if(!r.ouvre.length && r.texte.length > 1) r.ouvre = r.texte.slice(0, 2).map(x => x.length > 48 ? x.slice(0, 48) + '…' : x);
    if(r.ouvre.length) dits.push('« ' + r.nom + ' » fait apparaître ' + r.ouvre.map(x => '« ' + x + ' »').join(', '));
  }
  return { dits: [...new Set(dits)], nonVus: Math.max(0, n - PORTES_MAX), controles: n };
}

async function capturer(o, f){
  const c = await o.envoyer('Page.captureScreenshot', { format: 'png' });
  if(c.result && c.result.data) fs.writeFileSync(f, Buffer.from(c.result.data, 'base64'));
}

async function jouerProto(envoyer, evenements, sujet, proto, rendus){
  const exp = path.join(sujet, 'explorations'), shots = path.join(exp, '.shots');
  const html = fs.readFileSync(path.join(exp, '.src', proto + '.html'), 'utf8');
  const { gestes, erreur, sansGeste } = lireGestes(html);
  const res = { empreinte: empreinte(html), sansGeste, gestes: [], echecs: erreur ? [erreur] : [], portes: [], suites: [], captures: [] };
  const copie = path.join(exp, '.geste-' + process.pid + '-' + proto + '.html');
  fs.writeFileSync(copie, html);
  const url = pathToFileURL(copie).href, o = await onglet(envoyer, evenements);
  const vues = ['m', 'd'].filter(k => rendus[k]);
  try {
    for(const [i, g] of gestes.entries()){
      res.gestes.push(g.geste);
      for(const k of vues){
        const r = await jouer(o, url, VUES[k], g);
        const f = path.join(shots, proto + '-geste' + (i + 1) + '-' + k + '.png');
        await capturer(o, f); res.captures.push(path.basename(f));
        r.echecs.forEach(x => res.echecs.push('« ' + g.geste + ' » (' + VUES[k].nom + ') — ' + x));
        // Même document, même script dans les deux rendus : les suites se jugent une fois.
        if(k === vues[0] && !r.echecs.some(x => /^étape/.test(x)))
          (await suites(o, url, VUES[k], g)).forEach(x => res.suites.push('après « ' + g.geste + ' », ' + x));
      }
    }
    const p = await portes(o, url, VUES[vues[0]], gestes);
    res.portes = p.dits; res.controles = p.controles;
    if(p.nonVus) res.portes.push(p.nonVus + ' contrôle(s) au-delà du plafond, non essayé(s)');
    if(!gestes.length && !erreur && !sansGeste && p.controles) res.echecs.push('aucun geste déclaré, alors que l\'écran porte ' + p.controles + ' contrôle(s)');
  } finally { try { fs.unlinkSync(copie); } catch(e){} await o.fermer(); }
  return res;
}

// —— La capture de chaque piste, pour le rapport et le brief ————————————————————————
// L'écran AVANT le geste, cadré sur ce que la piste change : c'est là qu'on la reconnaît. Le
// proto retenu est celui qui dit quoi montrer, sinon la première étape de la piste qui se joue.
const CADRE = { m: { w: 390, h: 526 }, d: { w: 1280, h: 720 } };
const attribut = (html, nom) => { const m = new RegExp('<html\\b[^>]*\\b' + nom + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i').exec(html); return m ? (m[1] || m[2] || '').trim() : ''; };
function pistesDe(sujet){
  const P = new Map();
  for(const proto of protosDe(sujet)){
    const html = fs.readFileSync(path.join(sujet, 'explorations', '.src', proto + '.html'), 'utf8');
    const id = (/^[PV]\d+/.exec(attribut(html, 'data-hydra-variante') || attribut(html, 'data-hydra-piste') || attribut(html, 'data-hydra-label')) || [])[0];
    if(!id) continue;
    const { gestes, montrer } = lireGestes(html), dit = montrer || (gestes.find(g => g.montrer) || {}).montrer;
    const e = (gestes[0] || { etapes: [] }).etapes[0] || {}, cible = dit || e.clic || e.dans || e.glisser;
    if(!P.has(id)) P.set(id, []);
    P.get(id).push({ proto, html, cible, dit: !!dit, rang: [+attribut(html, 'data-hydra-step') || 1, +attribut(html, 'data-hydra-rank') || 1e6] });
  }
  return P;
}
async function capturerPistes(envoyer, evenements, sujet, joues, rendus){
  const exp = path.join(sujet, 'explorations'), k = rendus.m ? 'm' : 'd', dits = [];
  let faites = 0; const o = await onglet(envoyer, evenements);
  try {
    for(const [id, L] of pistesDe(sujet)){
      if(!L.some(p => joues.includes(p.proto))) continue;
      const f = path.join(exp, '.shots', nomCapture(id, k));
      const p = L.filter(x => x.cible).sort((a, b) => b.dit - a.dit || a.rang[0] - b.rang[0] || a.rang[1] - b.rang[1])[0];
      try { fs.unlinkSync(f); } catch(e){}                       // une capture d'avant ne passe pas pour l'actuelle
      if(!p){ dits.push(id + ' sans capture : aucun geste, et « montrer » absent'); continue; }
      const copie = path.join(exp, '.geste-' + process.pid + '-piste-' + id + '.html'); fs.writeFileSync(copie, p.html);
      try {
        await ouvrir(o, pathToFileURL(copie).href, VUES[k]);
        const c = CADRE[k], y = await o.evaluer('(async function(){ var g = window.__hg, q = ' + J(p.cible) + ', el = g.trouver(q) || g.chercher(q)[0]; if(!el) return null;'
          + ' el.scrollIntoView({ block: el.getBoundingClientRect().height > ' + c.h + ' ? "start" : "center", behavior: "instant" }); await g.calme();'
          + ' var r = el.getBoundingClientRect(), h = ' + c.h + ', t = r.height > h ? r.top : r.top + r.height / 2 - h / 2;'
          + ' return scrollY + Math.max(0, Math.min(innerHeight - h, t)); })()');
        if(y === null){ dits.push(id + ' sans capture : « ' + p.cible + ' » introuvable dans ' + p.proto); continue; }
        const r = await o.envoyer('Page.captureScreenshot', { format: 'png', clip: { x: 0, y, width: c.w, height: c.h, scale: 1 } });
        if(r.result && r.result.data){ fs.writeFileSync(f, Buffer.from(r.result.data, 'base64')); faites++; }
        else dits.push(id + ' sans capture : le navigateur n\'a rien rendu');
      } catch(e){ dits.push(id + ' sans capture : ' + e.message); }
      finally { try { fs.unlinkSync(copie); } catch(e){} }
    }
  } finally { await o.fermer(); }
  return { faites, dits };
}

const protosDe = sujet => { try { return fs.readdirSync(path.join(sujet, 'explorations', '.src')).filter(f => /\.html?$/i.test(f)).map(f => f.replace(/\.html?$/i, '')).sort(); } catch(e){ return []; } };

// Ce que le garde de fin de tour lit : le constat d'un proto TEL QU'IL EST sur le disque, ou null.
function constat(sujet, proto){
  try {
    const c = JSON.parse(fs.readFileSync(cheminConstat(sujet, proto), 'utf8'));
    return c.empreinte === empreinte(fs.readFileSync(path.join(sujet, 'explorations', '.src', proto + '.html'), 'utf8')) ? c : null;
  } catch(e){ return null; }
}

function dire(proto, r){
  const L = [proto + (r.nonJoue ? ' — non joué : ' + r.nonJoue : r.echecs.length ? ' — à corriger' : r.gestes.length ? ' — ' + r.gestes.length + ' geste(s), tous aboutissent' : ' — aucun geste' + (r.sansGeste ? ', d\'après le proto : ' + r.sansGeste : ', aucun contrôle'))];
  r.echecs.forEach(x => L.push('  ✗ ' + x));
  r.portes.forEach(x => L.push('  ? porte sans geste : ' + x));
  r.suites.forEach(x => L.push('  ? suite : ' + x));
  if(r.captures.length) L.push('  écrans finaux : ' + r.captures.join(' · '));
  return L.join('\n');
}

async function principal(argv){
  const [sujetArg, ...demandes] = argv;
  const mal = m => { process.stderr.write('proto-gestes : ' + m + '\n'); process.exit(2); };
  if(!sujetArg) mal('usage : node .tools/proto-gestes.js <sujet> [proto…]');
  const sujet = /[\\/]/.test(sujetArg) ? path.resolve(sujetArg) : path.join(process.cwd(), 'topics', sujetArg);
  const tous = protosDe(sujet);
  if(!tous.length) mal('aucun proto dans ' + path.relative(process.cwd(), path.join(sujet, 'explorations', '.src')));
  const protos = demandes.length ? demandes.map(d => d.replace(/\.html?$/i, '')) : tous;
  const inconnus = protos.filter(p => !tous.includes(p));
  if(inconnus.length) mal('proto introuvable : ' + inconnus.join(', '));
  fs.mkdirSync(path.join(sujet, 'explorations', '.shots'), { recursive: true });
  const R = new Map(), ecrire = (p, r) => { R.set(p, r); ecrireAtomique(cheminConstat(sujet, p), JSON.stringify(r, null, 2)); };
  const nonJoue = (p, raison) => ecrire(p, { empreinte: empreinte(fs.readFileSync(path.join(sujet, 'explorations', '.src', p + '.html'), 'utf8')),
    nonJoue: raison, gestes: [], echecs: [], portes: [], suites: [], captures: [] });
  const nav = trouverNavigateur(); let pistes = null;
  if(!nav) protos.forEach(p => nonJoue(p, 'navigateur absent'));
  else {
    const rendus = rendusDuSujet(sujet);
    try {
      await session(nav, async ({ envoyer, evenements }) => {
        const file = [...protos];
        await Promise.all(Array.from({ length: EN_PARALLELE }, async () => {
          for(let p; (p = file.shift());){
            try { ecrire(p, await jouerProto(envoyer, evenements, sujet, p, rendus)); }
            catch(e){ nonJoue(p, 'panne de l\'outil (' + e.message + ')'); }
          }
        }));
        try { pistes = await capturerPistes(envoyer, evenements, sujet, protos, rendus); }
        catch(e){ pistes = { faites: 0, dits: ['non faites (' + e.message + ')'] }; }
      });
    } catch(e){ protos.filter(p => !R.has(p)).forEach(p => nonJoue(p, 'navigateur en échec (' + e.message + ')')); }
  }
  protos.forEach(p => process.stdout.write(dire(p, R.get(p)) + '\n'));
  if(pistes){
    let rendus = []; try { rendus = require(path.join(__dirname, 'md-to-html.js')).rendreAvecCaptures(sujet); }
    catch(e){ pistes.dits.push('livrables non rendus à nouveau (' + e.message + ')'); }
    if(pistes.faites) process.stdout.write('captures des pistes : ' + pistes.faites + (rendus.length ? ', posées dans ' + rendus.join(' et ') : '') + '\n');
    pistes.dits.forEach(x => process.stdout.write('  ? ' + x + '\n'));
  }
  process.exitCode = protos.some(p => R.get(p).echecs.length) ? 1 : 0;
}

if(require.main === module){
  // Plugin : hors d'un dossier de mission, rien — jugé sur le sujet visé, à défaut le dossier courant.
  const argv = process.argv.slice(2), garde = require(path.join(__dirname, 'hydra-dossier.js'));
  const vise = argv[0] && /[\\/]/.test(argv[0]) ? path.resolve(argv[0]) : process.cwd();
  if(!garde.actifPour(vise)){ garde.horsDossier('proto-gestes', vise); process.exit(0); }
}
if(require.main === module) principal(process.argv.slice(2)).catch(e => { process.stderr.write('proto-gestes : échec : ' + e.message + '\n'); process.exit(1); });

module.exports = { constat, empreinte, lireGestes, protosDe };
