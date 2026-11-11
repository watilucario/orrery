/* ---------- Autonomie (v7) : l'app sans Claude Pro ----------
   Trois outils pour continuer sans l'aide de Claude ni le compte claude.ai, ou ailleurs que sur claude.ai :
   - Importer un cours (écran packs) : un pack fait par une IA avec le modèle de réponse (MODELE_PACK,
     docs/modele-de-pack.md), vérifié par packLire (02) puis ajouté aux matières, sans assemblage ni Claude Code ;
   - Sauvegarde (écran sauve) : toute la mémoire locale de l'app (clés qfcc2.*, tm.* et préfixes des matières) dans un
     fichier ou un texte, et sa restauration ;
   - « Copier pour ton IA » : sans l'aide de Claude (capacité sample absente ou refusée), la même demande (consignes,
     règles du thème, contexte) est copiée pour être collée dans n'importe quelle IA. Quiz : #copie-ia (showAsk, 03) ;
     exercice corrigé : lien sous le résultat (renderExFoot, 11).
   Les deux écrans s'ouvrent depuis le Profil. */

/* Copier un texte : presse-papiers, sinon l'ancienne commande, sinon le texte affiché à sélectionner soi-même */
function copierTexte(txt,note,zone,ok){
  function fini(){note.textContent=ok;if(zone)clear(zone);}
  function manuel(){
    note.textContent="La copie automatique n'est pas permise ici : sélectionne le texte ci-dessous et copie-le.";
    if(!zone)return;
    clear(zone);var t=el("textarea","field mono");t.readOnly=true;t.rows=6;t.value=txt;zone.appendChild(t);
    try{t.focus();t.select();}catch(e){}
  }
  function ancien(){
    var t=document.createElement("textarea"),r=false;
    t.value=txt;t.setAttribute("readonly","");t.style.position="fixed";t.style.top="0";t.style.opacity="0";
    document.body.appendChild(t);
    try{t.select();r=document.execCommand("copy");}catch(e){r=false;}
    document.body.removeChild(t);return r;
  }
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(fini,function(){if(ancien())fini();else manuel();});
      return;
    }
  }catch(e){}
  if(ancien())fini();else manuel();
}
function lireFichier(input,fn){
  var f=input.files&&input.files[0];if(!f)return;
  var rd=new FileReader();
  rd.onload=function(){fn(String(rd.result||""));input.value="";};
  rd.readAsText(f);
}
function dateCourte(t){var d=new Date(t||0);return d.getDate()+" "+MOIS[d.getMonth()]+" "+d.getFullYear();}

/* ---------- « Copier pour ton IA » ---------- */
function copieIaMaj(){
  var b=$("copie-ia");if(!b)return;
  b.hidden=!(S&&S.locked&&!aiOn()&&MAT&&MAT.blocs.aide_claude);
  $("copie-ia-note").textContent="";clear($("copie-ia-zone"));
}
$("b-copie-ia").addEventListener("click",function(){
  if(!S||!S.locked)return;
  copierTexte(askMessage(S.list[S.i],askDemande()),$("copie-ia-note"),$("copie-ia-zone"),
    "Copié. Colle-le dans l'IA de ton choix (Claude, ChatGPT, Le Chat…) : elle t'expliquera la question avec les règles de ton cours.");
});
function copieIaEx(sum){
  var p=el("p","pk-ex-copie"),b=el("button","link","Copier ta copie pour ton IA"),note=el("p","src pk-note"),zone=el("div");
  b.type="button";b.id="b-ex-copie";note.setAttribute("role","status");
  b.addEventListener("click",function(){
    copierTexte(corrMessage(),note,zone,"Copié. Colle-le dans l'IA de ton choix : elle corrigera ta copie à partir de la correction du cours.");
  });
  p.appendChild(b);sum.appendChild(p);sum.appendChild(note);sum.appendChild(zone);
}

/* ---------- Importer un cours ---------- */
var PK={res:null,texte:"",retirer:null};
function packCompte(r){
  var c=r.contenu||{},l=[plural((r.themes||[]).length,"thème"),plural((c.qcm||[]).length,"QCM")];
  if((c.cours||[]).length)l.push(plural(c.cours.length,"fiche")+" de cours");
  if((c.cas||[]).length)l.push(plural(c.cas.length,"cas guidé"));
  if((c.exercices||[]).length)l.push(plural(c.exercices.length,"exercice"));
  if((c.reserve||[]).length)l.push(plural(c.reserve.length,"question")+" de simulation");
  return l.join(" · ");
}
function openPacks(){PK.res=null;PK.maj=null;PK.retirer=null;$("pk-modele-note").textContent="";clear($("pk-modele-zone"));renderPacks();show("packs");}
function renderPacks(){renderPkRes();renderPkListe();}
function pkVerifier(){
  PK.texte=$("pk-texte").value;PK.maj=null;
  if(trim(PK.texte)&&packEstMaj(PK.texte)){  /* v13 : pack de mise à jour, fusionné avec le cours importé du même identifiant (02, packFusion) */
    var id=packIdDe(PK.texte),base=id&&PACKS[id]&&PACKS[id].p&&PACKS[id].p.texte;
    if(!base){
      PK.res={r:null,err:[id&&PACK_INT[id]?"« "+id+" » est une matière de l'app, pas un cours importé : sa mise à jour se fait dans le dépôt.":"Aucun cours importé ne porte l'identifiant « "+(id||"?")+" » : importe d'abord le cours complet, ou enlève « Mise à jour : oui »."],ids:[]};
      renderPkRes();return;
    }
    var fu=packFusion(base,PK.texte);
    PK.texte=fu.texte;PK.maj=fu.stats;
    PK.res=packLire(fu.texte);
    PK.res.err=PK.res.err.map(fu.situer);
  }
  else PK.res=trim(PK.texte)?packLire(PK.texte):{r:null,err:["Colle d'abord le pack, ou ouvre son fichier."],ids:[]};
  renderPkRes();
  try{$("pk-res").scrollIntoView({block:"start"});}catch(e){}
}
function renderPkRes(){
  var box=$("pk-res"),R=PK.res;clear(box);
  if(!R)return;
  var c=el("div","pcard pk-carte"),row=el("div","prow"),bt=el("div","ag-btns");
  c.appendChild(row);box.appendChild(c);
  if(!R.r){
    row.appendChild(el("p","plab",R.err.length===1?"1 point à corriger":R.err.length+" points à corriger"));
    var ul=el("ul","pk-erreurs");
    R.err.slice(0,40).forEach(function(m){ul.appendChild(el("li",null,m));});
    if(R.err.length>40)ul.appendChild(el("li",null,"… et "+(R.err.length-40)+" autres."));
    row.appendChild(ul);
    row.appendChild(el("p","src","Les numéros de ligne sont ceux du texte collé. Renvoie ces messages à l'IA qui a fait le pack : elle corrigera ces lignes."));
    var note=el("p","src pk-note"),zone=el("div"),b=el("button","sbtn","Copier les erreurs pour l'IA");
    b.type="button";b.id="b-pk-erreurs";note.setAttribute("role","status");
    b.addEventListener("click",function(){
      copierTexte("L'app refuse ton pack. Corrige ces points et renvoie le pack complet, de « # Pack » à « # Fin du pack », en respectant le format du modèle de réponse :\n- "+R.err.join("\n- "),
        note,zone,"Copié : colle-le dans la conversation avec l'IA.");
    });
    bt.appendChild(b);row.appendChild(bt);row.appendChild(note);row.appendChild(zone);
    return;
  }
  var r=R.r,id=r.id,integ=PACK_INT[id],deja=PACKS[id]&&PACKS[id].r?PACKS[id]:null,avant,parti,pris=packStockagePris(r);
  row.appendChild(el("p","plab",r.titre));
  row.appendChild(el("p","src",packCompte(r)+(r.statut==="prête"?"":" · en préparation")));
  if(PK.maj)row.appendChild(el("p","src pk-maj",nb("Mise à jour : "+packMajTexte(PK.maj)+". Ta progression est gardée.")));
  else if(deja)row.appendChild(el("p","src","Met à jour ce cours, importé le "+dateCourte(deja.p.maj)+". Ta progression est gardée."));
  else if(integ)row.appendChild(el("p","src","Remplace « "+integ.titre+" », la matière de l'app qui porte le même identifiant ("+id+"). Ta progression est gardée."));
  avant=deja?asArray(deja.p.ids):(integ?packIdsDe(integ):[]);
  parti=avant.filter(function(x){return R.ids.indexOf(x)<0;});
  if(parti.length)row.appendChild(el("p","pk-avert",plural(parti.length,"question")+" ou exercice"+(parti.length>1?"s":"")+" de la version précédente n'"+(parti.length>1?"y sont":"y est")+" plus ("+parti.slice(0,5).join(", ")+(parti.length>5?"…":"")+") : leur progression ne servira plus."));
  var bi=packBiais(r);
  if(bi.trop)row.appendChild(el("p","pk-avert","La bonne réponse est la plus longue dans "+Math.round(100*bi.n/bi.tot)+" % des questions ("+bi.n+" sur "+bi.tot+") : tu la devinerais sans connaître le cours. Demande à l'IA des choix de longueur comparable, les nuances allant dans l'explication."));
  if(r.blocs&&r.blocs.calcul&&!CALCULS[id])row.appendChild(el("p","src","Le calcul mental ne voyage pas dans un pack : il ne sera pas proposé pour ce cours."));
  if(pris){row.appendChild(el("p","pk-avert","Le stockage « "+r.stockage+" » est déjà celui de « "+pris+" » : enlève la ligne \"stockage\" du bloc JSON, puis vérifie à nouveau."));return;}
  if(integ){row.appendChild(el("p","src","Univers : "+((UNIV_BY[integ.programme]||{}).nom||integ.programme)+"."));}
  else{
    var lab=el("label","pk-univ"),sel=el("select","field"),pref=deja?deja.p.programme:(r.programme&&UNIV_BY[r.programme]?r.programme:UNIV);
    sel.id="pk-univ";lab.appendChild(el("span",null,"Dans l'univers "));
    UNIVERS.forEach(function(u){var o=el("option",null,u.nom);o.value=u.id;if(u.id===pref)o.selected=true;sel.appendChild(o);});
    lab.appendChild(sel);row.appendChild(lab);
  }
  var add=el("button","sbtn",deja||integ?"Mettre à jour le cours":"Ajouter à mes matières");add.type="button";add.id="b-pk-ajout";
  add.addEventListener("click",function(){
    var res=packEnregistrer(PK.texte,$("pk-univ")?$("pk-univ").value:null);
    if(res.err){PK.res={r:null,err:res.err,ids:[]};renderPkRes();return;}
    PK.res=null;PK.maj=null;$("pk-texte").value="";
    activate(res.r.id);BACK="home";NAV_PRE.home="bach";renderHome();show("home");
  });
  bt.appendChild(add);row.appendChild(bt);
}
/* Garde un pack lu et l'ajoute aux matières sans recharger l'app (même préparation qu'au démarrage, 02) */
function packEnregistrer(texte,prog){
  var res=packLire(texte),r,id,rec,l,pris;
  if(!res.r)return {err:res.err};
  r=res.r;id=r.id;pris=packStockagePris(r);
  if(pris)return {err:["Le stockage « "+r.stockage+" » est déjà celui de « "+pris+" »."]};
  rec={id:id,programme:prog||(PACKS[id]&&PACKS[id].p.programme)||r.programme||UNIV,maj:Date.now(),texte:texte,ids:res.ids};
  if(!packLsSet(KPACK+id,rec))return {err:["La mémoire de ce navigateur est pleine : retire un cours importé, ou fais une sauvegarde puis fais de la place."]};
  l=packListe();if(l.indexOf(id)<0){l.push(id);packLsSet(KPACKS,l);}
  r=packPreparer(r,rec.programme);PACKS[id]={p:rec,r:r};packPlacer(r);
  MATS[id]=matiereDe(r);if(MATS_ORDER.indexOf(id)<0)MATS_ORDER.push(id);
  return {r:r};
}
/* Retire un cours importé. Sa progression reste dans ce navigateur : réimporté, il la retrouve. Une matière de l'app
   qu'il remplaçait revient telle qu'assemblée. */
function packRetirer(id){
  var b=PACK_INT[id],i;
  try{localStorage.removeItem(KPACK+id);}catch(e){}
  packLsSet(KPACKS,packListe().filter(function(x){return x!==id;}));
  delete PACKS[id];
  for(i=0;i<RECETTES.length;i++){if(RECETTES[i].id===id){if(b)RECETTES[i]=b;else RECETTES.splice(i,1);break;}}
  if(b){MATS[id]=matiereDe(b);}
  else if(MONDES_BY[id]&&UNIV_BY[MONDES_BY[id].univers]){b=systemeRecette(MONDES_BY[id]);RECETTES.push(b);MATS[id]=matiereDe(b);}  /* v13 : le système reste, sans cours (12l) */
  else{delete MATS[id];i=MATS_ORDER.indexOf(id);if(i>=0)MATS_ORDER.splice(i,1);}
  if(MAT&&MAT.k===id)activate(MATS[id]?id:univMat(UNIV));
}
function renderPkListe(){
  var ids=packListe(),box=$("pk-liste");clear(box);
  $("pk-liste-t").hidden=!ids.length;
  ids.forEach(function(id){
    var P=PACKS[id]||{},p=P.p||packLsGet(KPACK+id)||{},r=P.r,it=el("div","pk-item"),bt=el("div","ag-btns"),note=el("p","src pk-note"),zone=el("div");
    it.id="pk-item-"+id;
    it.appendChild(el("p","pk-titre",r?r.titre:"« "+id+" » : pack illisible"));
    it.appendChild(el("p","src",r?packCompte(r)+" · importé le "+dateCourte(p.maj):((P.err||[])[0]||"")));
    if(r&&MATS[id]){
      var o=el("button","link","Ouvrir");o.type="button";
      o.addEventListener("click",function(){activate(id);BACK="home";NAV_PRE.home="bach";renderHome();show("home");});
      bt.appendChild(o);
    }
    if(p.texte){  /* v13 : la consigne et le cours actuel, à donner à l'IA avec les nouveaux documents */
      var mj=el("button","link","Compléter ou mettre à jour");mj.type="button";mj.id="b-pk-maj-"+id;
      mj.addEventListener("click",function(){copierTexte(MODELE_PACK+"\n\n---\n\nVoici mon cours déjà importé, à compléter ou à mettre à jour (rends un pack de mise à jour) :\n\n"+p.texte,note,zone,"Consigne et cours copiés. Colle-les dans l'IA avec tes nouveaux documents, ou dis-lui ce qu'il faut corriger. Ouvre ici le pack de mise à jour qu'elle te rend : l'app le fusionne avec ce cours.");});
      bt.appendChild(mj);
    }
    var cp=el("button","link","Copier le pack");cp.type="button";
    cp.addEventListener("click",function(){copierTexte(p.texte||"",note,zone,"Pack copié : colle-le dans une autre copie de l'app, ou garde-le dans un fichier.");});
    bt.appendChild(cp);
    var rm=el("button","link pk-retirer",PK.retirer===id?"Retirer vraiment ?":"Retirer");rm.type="button";rm.id="b-pk-retirer-"+id;
    rm.addEventListener("click",function(){
      if(PK.retirer!==id){PK.retirer=id;renderPkListe();return;}
      PK.retirer=null;packRetirer(id);renderPacks();
    });
    bt.appendChild(rm);
    it.appendChild(bt);it.appendChild(note);it.appendChild(zone);
    box.appendChild(it);
  });
}
$("b-pk-modele").addEventListener("click",function(){
  copierTexte(MODELE_PACK,$("pk-modele-note"),$("pk-modele-zone"),"Consigne copiée. Colle-la dans l'IA de ton choix avec tes documents (PDF, slides, texte) : elle commence par te poser ses questions.");
});
$("b-pk-verif").addEventListener("click",pkVerifier);
$("pk-fichier").addEventListener("change",function(){lireFichier($("pk-fichier"),function(t){$("pk-texte").value=t;pkVerifier();});});

/* ---------- Sauvegarde ---------- */
var SAUVE_PREF=["qfcc2.","tm."];
function sauveCle(k){
  var p=SAUVE_PREF.slice(),m;
  for(m in MATS){if(MATS.hasOwnProperty(m)&&MATS[m].pre)p.push(MATS[m].pre);}
  return p.some(function(x){return k.indexOf(x)===0;});
}
function sauveCles(){
  var l=[],i,k;
  try{for(i=0;i<localStorage.length;i++){k=localStorage.key(i);if(k&&sauveCle(k))l.push(k);}}catch(e){}
  return l.sort();
}
function sauveTexte(){
  var c={};
  sauveCles().forEach(function(k){try{c[k]=localStorage.getItem(k);}catch(e){}});
  return JSON.stringify({app:"revisions",sauvegarde:1,cree:new Date().toISOString(),cles:c});
}
/* Lit une sauvegarde : {o, n} ou {err} */
function sauveLire(txt){
  var o,n=0,k;
  try{o=JSON.parse(txt);}catch(e){return {err:"Ce texte n'est pas une sauvegarde de l'app : il est illisible."};}
  if(!o||o.app!=="revisions"||o.sauvegarde!==1||!o.cles||typeof o.cles!=="object")return {err:"Ce texte n'est pas une sauvegarde de l'app."};
  for(k in o.cles){if(o.cles.hasOwnProperty(k)&&typeof o.cles[k]==="string"&&sauveCle(k))n++;}
  if(!n)return {err:"Cette sauvegarde est vide."};
  return {o:o,n:n};
}
var SV={o:null};
function openSauve(){SV.o=null;renderSauve();show("sauve");}
function renderSauve(){
  var c=sauveCles(),t=0;
  c.forEach(function(k){try{t+=(localStorage.getItem(k)||"").length+k.length;}catch(e){}});
  $("sv-info").textContent=c.length?"Ce navigateur garde "+plural(c.length,"élément")+" ("+Math.max(1,Math.round(t/1024))+" Ko).":"Rien n'est encore gardé dans ce navigateur.";
  $("sv-compte").textContent=PROF_COMPTE?"Sur claude.ai, ton compte Claude garde aussi ta progression et reste la référence : à la prochaine synchronisation, le plus récent gagne. La sauvegarde sert surtout à emporter tes données ailleurs.":"";
  $("sv-note").textContent="";$("sv-res").textContent="";clear($("sv-zone"));
  $("sv-conf").hidden=!SV.o;
}
$("b-sv-fichier").addEventListener("click",function(){
  var nom="revisions-sauvegarde-"+new Date().toISOString().slice(0,10)+".json";
  try{
    var u=URL.createObjectURL(new Blob([sauveTexte()],{type:"application/json"})),a=el("a");
    a.href=u;a.download=nom;document.body.appendChild(a);a.click();document.body.removeChild(a);
    setTimeout(function(){try{URL.revokeObjectURL(u);}catch(e){}},4000);
    $("sv-note").textContent="Fichier « "+nom+" » téléchargé : garde-le en lieu sûr (iCloud, Drive, clé USB). Si rien ne s'est téléchargé, utilise « Copier le texte ».";
  }catch(e){$("sv-note").textContent="Le téléchargement n'est pas permis ici : utilise « Copier le texte ».";}
});
$("b-sv-copier").addEventListener("click",function(){
  copierTexte(sauveTexte(),$("sv-note"),$("sv-zone"),"Sauvegarde copiée : colle-la dans une note ou un fichier, en lieu sûr.");
});
function svProposer(txt){
  var L=sauveLire(txt);SV.o=null;$("sv-conf").hidden=true;
  if(L.err){$("sv-res").textContent=L.err;return;}
  SV.o=L.o;$("sv-res").textContent="";
  var d=new Date(L.o.cree||0);
  $("sv-conf-t").textContent="Remplacer ce que ce navigateur garde par la sauvegarde"+(isNaN(d.getTime())?"":" du "+dateCourte(d.getTime()))+" ("+plural(L.n,"élément")+") ? Ce qui est gardé ici maintenant sera effacé.";
  $("sv-conf").hidden=false;
}
$("b-sv-restaurer").addEventListener("click",function(){svProposer($("sv-texte").value);});
$("sv-fichier").addEventListener("change",function(){lireFichier($("sv-fichier"),function(t){$("sv-texte").value=t;svProposer(t);});});
$("b-sv-non").addEventListener("click",function(){SV.o=null;$("sv-conf").hidden=true;});
$("b-sv-oui").addEventListener("click",function(){
  var o=SV.o,k;if(!o)return;
  try{
    sauveCles().forEach(function(x){localStorage.removeItem(x);});
    for(k in o.cles){if(o.cles.hasOwnProperty(k)&&typeof o.cles[k]==="string"&&sauveCle(k))localStorage.setItem(k,o.cles[k]);}
  }catch(e){$("sv-res").textContent="La restauration a échoué : la mémoire de ce navigateur est peut-être pleine.";return;}
  SV.o=null;$("sv-conf").hidden=true;
  $("sv-res").textContent="Sauvegarde restaurée. L'app redémarre…";
  setTimeout(function(){try{location.reload();}catch(e){$("sv-res").textContent="Sauvegarde restaurée : recharge la page.";}},400);
});

/* ---------- Profil ---------- */
function profAutonomieMaj(){
  var n=packListe().length;
  $("b-prof-packs-s").textContent=n?plural(n,"cours importé")+" · un pack fait par une IA à partir de ton cours":"Un pack fait par une IA à partir de ton cours";
}
$("b-prof-packs").addEventListener("click",openPacks);
$("b-prof-sauve").addEventListener("click",openSauve);
