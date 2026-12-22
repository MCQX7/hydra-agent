'use strict';
/* La mise en page du rapport et du brief : ce que le designer lit d'abord passe devant, la
   matière de l'IA et les repères passent derrière. Appelé par md-to-html.js au rendu.

   La SOURCE ne change pas : les têtes écrivent leur gabarit, les contrôles le lisent, et le
   bouton « Copier le markdown » le rend tel quel. Ici, des blocs déjà rendus sont déplacés ;
   aucun texte n'est réécrit.
   - Rapport : l'essentiel, les pistes (une fiche chacune, ses risques avec elle), la direction,
     les questions, les constats en liste, puis le reste dans son ordre ; l'en-tête en annexe.
   - Brief : les pistes, la latitude, les états, les écarts, les manques du design system ; puis
     « Pour composer », tout ce qui s'adresse à l'IA.
   Une section inconnue garde sa place dans le reste. Un livrable sans pistes, ou sans protos,
   se rend de la même façon : ce qui manque ne laisse ni cadre ni titre vide.

   GARDE : les mots d'avant doivent tous se retrouver après, sauf ceux qu'on retire exprès
   (titres renommés, nom de piste répété devant son risque). Un mot perdu ⇒ on rend la page
   sans mise en page, et ça se dit. */
const path = require('path');
const LX = require(path.join(__dirname, 'lexique.js'));

const texte = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&(?:amp|quot|lt|gt|#39);/g, ' ').replace(/\s+/g, ' ').trim();
const mots = h => { const c = new Map(); for(const m of texte(h).toLowerCase().match(/[\p{L}\d]+/gu) || []) c.set(m, (c.get(m) || 0) + 1); return c; };
const maj = s => s.trim().replace(/^((?:<[^>]+>|[«"“(\s])*)(\p{Ll})/u, (m, a, l) => a + l.toUpperCase());
const min = s => s.trim().replace(/^\p{Lu}(?=\p{Ll})/u, l => l.toLowerCase());

// Les blocs de premier niveau du HTML rendu : [{ tag, html, dans }].
const VIDES = /^(?:br|hr|img|input|col|wbr)$/i;
function blocs(html){
  const out = []; let prof = 0, deb = 0, tag = null;
  for(const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)\b[^>]*?(\/?)>/g)){
    const vide = VIDES.test(m[2]) || m[3];
    if(!m[1] && prof === 0){
      if(texte(html.slice(deb, m.index))) out.push({ tag: '', html: html.slice(deb, m.index) });
      deb = m.index; tag = m[2].toLowerCase();
    }
    if(!vide) prof += m[1] ? -1 : 1;
    if(prof === 0){ const f = m.index + m[0].length; out.push({ tag, html: html.slice(deb, f) }); deb = f; }
    if(prof < 0) throw new Error('balises mal fermées');
  }
  if(prof) throw new Error('balises mal fermées');
  if(texte(html.slice(deb))) out.push({ tag: '', html: html.slice(deb) });
  return out;
}
const dedans = h => h.replace(/^\s*<[^>]+>/, '').replace(/<\/[^>]+>\s*$/, '');
const coller = L => L.map(b => b.html).join('\n');
// Découpe une suite de blocs à chaque titre `tag` : { avant, parties: [{ titre, blocs }] }.
function decouper(L, tag){
  const avant = [], parties = [];
  for(const b of L){
    if(b.tag === tag) parties.push({ titre: texte(b.html), tete: b, blocs: [] });
    else (parties.length ? parties[parties.length - 1].blocs : avant).push(b);
  }
  return { avant, parties };
}
const idPiste = t => (/^([PV]\d+)\b/.exec(t) || [])[1];
const h2 = t => '<h2>' + t + '</h2>', h3 = t => '<h3>' + t + '</h3>';
const ligne = (nom, val) => '<dt>' + nom + '</dt><dd>' + maj(val) + '</dd>';
const fiche = (id, corps) => '<section class="piste"><!--CAPTURE:' + id + '--><div>' + corps + '</div></section>';

// Une étiquette de piste : « <em>Pari :</em> … », jusqu'à l'étiquette suivante.
const ETIQUETTE = /<em>([^<]{1,40}?)\s*:\s*<\/em>\s*(?::\s*)?/;

function rapport(H, ctx){
  const { avant, parties } = decouper(H, 'h2');
  const prendre = cle => { const i = parties.findIndex(p => LX.re(cle, '^', '(?![\\wÀ-ÿ])', 'i').test(p.titre)); return i < 0 ? null : parties.splice(i, 1)[0]; };
  const S = {}; for(const c of ['resume', 'pistes', 'risques', 'direction', 'questions', 'constats', 'hypotheses']) S[c] = prendre(c);
  if(!S.resume && !S.constats && !S.pistes) return null;
  const P = ctx.P, out = [], titre1 = avant.filter(b => b.tag === 'h1'), entete = avant.filter(b => b.tag !== 'h1');
  const garder = (s, t) => { if(!s) return; if(t) ctx.retire.push(s.tete.html); out.push(t ? h2(t) : s.tete.html, coller(s.blocs)); };
  out.push(coller(titre1));
  garder(S.resume, P.essentiel);

  const D = S.pistes ? decouper(S.pistes.blocs, 'h3') : null;
  const pistes = D ? D.parties.filter(p => idPiste(p.titre)) : [];
  if(!pistes.length){ garder(S.pistes); garder(S.risques); }
  else {
    // La recommandée : celle que nomme le premier passage en gras de la direction qui en nomme
    // une ; s'il en nomme plusieurs, celles de la première parenthèse de « Recommandation : … (P…) ».
    // Ambigu ou absent ⇒ aucune étiquette.
    const reco = S.direction ? recommandee(coller(S.direction.blocs), pistes.map(p => idPiste(p.titre))) : [];
    // Les risques : chacun rejoint la piste, et la seule, que nomme sa tête.
    const deLa = {}, communs = [], horsListe = [];
    for(const b of S.risques ? S.risques.blocs : []){
      if(b.tag !== 'ul'){ horsListe.push(b); continue; }
      for(const li of blocs(dedans(b.html))){
        const c = dedans(li.html), m = /^([\s\S]*?\((P\d+)\)\s*(?:<\/strong>)?)\s*[—–:-]\s*/.exec(c);
        const seul = m && (texte(m[1]).match(/\bP\d+\b/g) || []).length === 1 && pistes.some(p => idPiste(p.titre) === m[2]);
        if(seul){ (deLa[m[2]] = deLa[m[2]] || []).push(c.slice(m[0].length)); ctx.retire.push(m[0]); }
        else communs.push(li.html);
      }
    }
    if(S.risques) ctx.retire.push(S.risques.tete.html);
    const intention = D.avant.filter(b => LX.re('intention', '^\\s*<p>\\s*<em>', '', 'i').test(b.html));
    out.push(S.pistes.tete.html, coller(D.avant.filter(b => !intention.includes(b))));
    for(const p of pistes){
      const id = idPiste(p.titre), un = p.blocs[0];
      let corps = '<h3>' + dedans(p.tete.html) + (reco.includes(id) ? ' <span class="reco">' + P.recommandee + '</span>' : '') + '</h3>';
      let dl = '', suite = p.blocs;
      if(un && un.tag === 'p'){
        suite = p.blocs.slice(1);
        const parts = dedans(un.html).split(new RegExp(ETIQUETTE.source, 'g'));
        const t = /^((?:(?!\s—\s)[\s\S])*)\s—\s([\s\S]*)$/.exec(parts[0]);
        const tags = t && LX.re('levier', '', '\\s*:', 'i').test(t[1]) && texte(t[1]).length < 200;
        corps += (tags ? '<p class="tags">' + t[1].trim() + '</p>' : '') + '<p>' + maj(tags ? t[2] : parts[0]) + '</p>';
        for(let i = 1; i < parts.length; i += 2) dl += ligne(parts[i], parts[i + 1]);
      }
      for(const r of deLa[id] || []) dl += ligne(P.risque, r);
      out.push(fiche(id, corps + (dl ? '<dl>' + dl + '</dl>' : '') + coller(suite)));
    }
    if(communs.length || horsListe.length) out.push(h3(P.risquesCommuns), coller(horsListe), communs.length ? '<ul>' + communs.join('\n') + '</ul>' : '');
    if(intention.length) out.push(h3(P.origine), coller(intention));
    for(const p of D.parties.filter(p => !pistes.includes(p))) out.push(p.tete.html, coller(p.blocs));
  }
  garder(S.direction); garder(S.questions, P.questions);
  if(S.constats){ S.constats.blocs = S.constats.blocs.map(b => enListe(b, ctx)); garder(S.constats); }
  garder(S.hypotheses);
  let range = false;
  const meta = entete.length ? '<div class="meta">' + coller(entete) + '</div>' : '';
  for(const s of parties){
    const annexe = !range && LX.re('annexes', '^', '(?![\\wÀ-ÿ])', 'i').test(s.titre);
    out.push(s.tete.html, annexe ? meta : '', coller(s.blocs)); range = range || annexe;
  }
  if(!range) out.push(meta);
  return out.join('\n');
}
function recommandee(html, ids){
  for(const m of html.matchAll(/<strong>([\s\S]*?)<\/strong>([^<]*)/g)){
    if(LX.re('fondeSur', '^\\s*').test(m[1])) continue;
    const dite = LX.re('recommandation', '^\\s*', '', 'i').test(m[1]);
    const t = texte(dite && !/\bP\d+\b/.test(m[1]) ? m[1] + m[2].split(/\.\s/)[0] : m[1]);
    const de = x => [...new Set(x.match(/\bP\d+\b/g) || [])].filter(i => ids.includes(i));
    const vus = de(t); if(!vus.length) continue;
    if(vus.length === 1) return vus;
    return dite ? de((t.match(/\([^()]*\bP\d+\b[^()]*\)/) || [''])[0]) : [];
  }
  return [];
}
// Le tableau des constats, en liste : le constat, puis ses notes sur une ligne grise.
function enListe(b, ctx){
  if(!/<table\b/.test(b.html)) return b;
  const cellules = l => [...l.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/g)].map(m => m[1]);
  const L = [...b.html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map(m => cellules(m[1]));
  const tete = L.shift() || [];
  if(tete.length < 3 || !LX.re('constat', '^', '$', 'i').test(texte(tete[1])) || !L.length || L.some(l => l.length !== tete.length)) return b;
  ctx.retire.push(tete[0], tete[1]);
  const notes = tete.map((t, i) => i).slice(2).sort((x, y) => LX.re('colSources', '^', '$', 'i').test(tete[x]) - LX.re('colSources', '^', '$', 'i').test(tete[y]));
  return { tag: 'div', html: '<div class="constats">' + L.map(l => '<div class="constat"><b>' + l[0] + '</b><div>' + l[1] + '<small>'
    + notes.map(i => (i === notes[0] ? tete[i] : min(tete[i])) + ' ' + min(l[i])).join(' · ') + '</small></div></div>').join('\n') + '</div>' };
}

function brief(H, ctx){
  const { avant, parties } = decouper(H, 'h2'), P = ctx.P;
  const prendre = cle => { const i = parties.findIndex(p => LX.re(cle, '^', '(?![\\wÀ-ÿ])', 'i').test(p.titre)); return i < 0 ? null : parties.splice(i, 1)[0]; };
  const S = {}; for(const c of ['pistesBrief', 'latitude', 'etats', 'ecartsBrief']) S[c] = prendre(c);
  if(!S.pistesBrief) return null;
  const prompts = [], contexte = [], out = [];
  // En tête : ce que le designer a demandé. La ligne de service et les repères vont à la fin.
  const service = avant.filter(b => /^\s*<p>\s*<strong>\s*Date\b/.test(b.html) || LX.re('reperes', '^\\s*<p>\\s*<em>', '').test(b.html) || LX.re('ecritPar', '^\\s*<p>\\s*<strong>\\s*').test(b.html));
  out.push(coller(avant.filter(b => !service.includes(b))));
  const PROMPT = LX.re('prompt', '<em>\\s*'), ASSEMBLAGE = LX.re('assemblage', '(?:<strong>|<em>)?\\s*', '\\s*:');
  const section = (s, ouvre) => {
    if(!s) return;
    const D = decouper(s.blocs, 'h3'), fiches = D.parties.filter(p => idPiste(p.titre));
    out.push(s.tete.html); (ouvre && fiches.length ? contexte : out).push(coller(D.avant));
    for(const p of D.parties){
      const id = idPiste(p.titre); if(!id){ out.push(p.tete.html, coller(p.blocs)); continue; }
      let corps = p.tete.html, bas = '', dansPrompt = false;
      for(const b of p.blocs){
        const i = b.tag === 'p' ? b.html.search(PROMPT) : -1;
        if(i < 0){ if(dansPrompt) bas += b.html; else corps += structure(b, ASSEMBLAGE); continue; }
        const av = b.html.slice(0, i).replace(/^\s*<p>/, '');
        if(texte(av)) corps += structure({ tag: 'p', html: '<p>' + av + '</p>' }, ASSEMBLAGE);
        bas += '<p>' + b.html.slice(i); dansPrompt = true;
      }
      out.push(fiche(id, corps)); if(bas) prompts.push(p.tete.html, bas);
    }
  };
  section(S.pistesBrief, true); section(S.latitude, false);
  for(const s of [S.etats, S.ecartsBrief]) if(s) out.push(s.tete.html, coller(s.blocs));
  // Les manques du design system, où que le gabarit les ait posés : paragraphe, ou fin de puce.
  const MANQUES = LX.re('manquesDS', '<strong>\\s*');
  for(const s of parties){
    const i = s.blocs.findIndex(b => MANQUES.test(b.html)); if(i < 0) continue;
    const b = s.blocs[i], k = b.html.search(MANQUES), nom = b.html.slice(k).match(/<strong>\s*([^<:]*)/)[1].trim();
    let pris;
    if(b.tag === 'p'){ pris = [{ html: '<p>' + b.html.slice(k) }].concat(s.blocs.slice(i + 1)); s.blocs = s.blocs.slice(0, i);
      const av = b.html.slice(0, k); if(texte(av)) s.blocs.push({ tag: 'p', html: av + '</p>' }); }
    else {
      const f = b.html.indexOf('</li>', k); if(f < 0) break;
      pris = [{ html: '<p>' + b.html.slice(k, f).replace(/<\/?p>/g, ' ') + '</p>' }];
      s.blocs[i] = { tag: b.tag, html: (b.html.slice(0, k) + b.html.slice(f)).replace(/<li>\s*<\/li>/, '') };
    }
    out.push(h2(nom), coller(pris)); break;
  }
  out.push(h2(P.composer), '<p>' + P.composerAide + '</p>', contexte.join('\n'), prompts.join('\n'));
  for(const s of parties) if(s.blocs.length) out.push(s.tete.html, coller(s.blocs)); else ctx.retire.push(s.tete.html);
  if(service.length) out.push('<div class="meta">' + coller(service) + '</div>');
  return out.join('\n');
}
// « Structure : … / Assemblage : … » dans un même paragraphe : la structure passe en étiquette.
function structure(b, ASSEMBLAGE){
  const c = dedans(b.html), i = b.tag === 'p' ? c.search(ASSEMBLAGE) : -1;
  return i > 0 && texte(c.slice(0, i)).length < 160 ? '<p class="tags">' + c.slice(0, i).trim() + '</p><p>' + c.slice(i) + '</p>' : b.html;
}

// Rend { html, dit } : la page mise en page, ou celle d'entrée avec la raison.
function mettreEnPage(html, mdPath, lg){
  const faire = LX.estLivrable('rapport', mdPath) ? rapport : LX.estLivrable('brief', mdPath) ? brief : null;
  if(!faire) return { html };
  const ctx = { P: (LX.PAGE[lg] || LX.PAGE.fr).page, retire: [] };
  let neuf; try { neuf = faire(blocs(html), ctx); } catch(e){ return { html, dit: 'mise en page non faite (' + e.message + ')' }; }
  if(neuf === null) return { html };                              // aucun titre reconnu : page simple
  const apres = mots(neuf), otes = mots(ctx.retire.join(' ')), perdus = [];
  for(const [m, n] of mots(html)) if((apres.get(m) || 0) + (otes.get(m) || 0) < n) perdus.push(m);
  return perdus.length ? { html, dit: 'mise en page non faite : elle perdait du texte (' + perdus.slice(0, 5).join(', ') + ')' } : { html: neuf };
}

// Les captures des pistes, écrites par proto-gestes.js : liées, jamais embarquées. Pas de
// capture (protos pas encore composés, ou jamais) ⇒ rien, la fiche prend toute la largeur.
function poserCaptures(html, rootDir, lg){
  const fs = require('fs'), P = (LX.PAGE[lg] || LX.PAGE.fr).page;
  return html.replace(/<!--CAPTURE:([PV]\d+)-->/g, (m, id) => {
    const v = ['m', 'd'].find(k => fs.existsSync(path.join(rootDir, 'explorations', '.shots', nomCapture(id, k))));
    return v ? '<figure' + (v === 'd' ? ' class="large"' : '') + '><img src="explorations/.shots/' + nomCapture(id, v) + '" alt="' + P.capture(id)
      + '" onerror="this.parentNode.remove()"></figure>' : '';
  });
}
const nomCapture = (id, vue) => 'piste-' + id.toLowerCase() + '-' + vue + '.png';

module.exports = { mettreEnPage, poserCaptures, nomCapture };
