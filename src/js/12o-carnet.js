/* ---------- Carnet d'erreurs (v16) ----------
   Demande de l'auteur (1er nov.) : toutes ses erreurs, de toutes les matières de l'univers, filtrées par matière et par
   thème, avec pour chaque question ses bonnes et mauvaises réponses. Une question y entre dès qu'elle a été ratée une
   fois (compteurs, 03h) et sort de la liste active quand elle est maîtrisée (maitrisee, même règle que la grille) ; on
   peut revoir les erreurs sorties. On ouvre le carnet depuis Réviser, Progrès, la page d'une matière (qui en montre un
   aperçu à la place de « À retravailler ») et la page d'un chapitre (ses erreurs). Une série se lance sur les erreurs
   filtrées d'une matière : confiance demandée, rappel libre possible (S.exige), retour au carnet (BACK = "carnet").
   Rien n'est gardé : les filtres se remettent à zéro à chaque ouverture. */
var CN={mat:null,th:null,sorties:false};
SCREENS.push("carnet");
NAV.carnet={titre:"Carnet d'erreurs",onglet:"tab-rev",retour:function(){
  var r=NAV_PRE.carnet;
  if(r==="evol")return ["Progrès",function(){openEvol(NAV_PRE.evol);}];
  if(r==="home"&&MAT)return navRetourMat();
  if(r==="chap"&&chapTh())return navRetourChap();
  return ["Réviser",function(){renderBach();show("bach");}];
}};
/* ret : écran d'où l'on vient (bach, evol, home, chap) ; mat, th : filtres de départ */
function openCarnet(ret,mat,th){
  NAV_PRE.carnet=ret||"bach";NAV.carnet.onglet=ret==="evol"?"tab-evol":"tab-rev";
  CN.mat=mat||null;CN.th=th||null;CN.sorties=false;
  renderCarnet();show("carnet");
}
/* Les erreurs d'une matière : {k, it, t (totaux), ok (maîtrisée)}, dans l'ordre du contenu */
function carnetMat(k){
  var D=MATS[k]&&MATS[k].ready?cptMat(k):null,out=[];
  if(!D)return out;
  D.M.Q.forEach(function(it){var x=cptDe(D,it);if(x.t.m>0){x.k=k;x.E=D.E;out.push(x);}});
  return out;
}
function carnetTout(){var r=[];univPrets().forEach(function(k){r=r.concat(carnetMat(k));});return r;}
function cnTheme(k,th){var M=MATS[k],n;for(n=0;n<M.THEMES.length;n++){if(M.THEMES[n].k===th)return M.THEMES[n].n;}return th;}
function cnCas(k,c){var M=MATS[k],n;for(n=0;n<M.CAS.length;n++){if(M.CAS[n].k===c)return M.CAS[n].n;}return c;}
/* Une série sur des erreurs d'une matière : la matière s'ouvre si besoin */
function carnetLancer(k,its,ret){
  if(!its.length)return;
  if(!MAT||MAT.k!==k)activate(k);
  BACK=ret||"carnet";
  start(shuffle(its.map(function(x){return MAT.BYID[x.it.id];}).filter(function(x){return !!x;})),"Carnet d'erreurs",{exige:true});
}
function cnCompte(t){return "✓ "+t.b+" · ✗ "+t.m+(t.h?" · au hasard "+t.h:"");}
/* Une ligne : la question, son thème, son compteur et son état ; dépliée, ce qui manque et la correction */
function carnetLigne(x,avecMat){
  var it=x.it,d=el("details","cn-l"+(x.ok?" cn-ok":"")),sm=el("summary");
  d.setAttribute("data-id",it.id);
  sm.appendChild(el("span","cn-q",nb(it.q)));
  var mt=el("span","cn-m");
  mt.appendChild(el("span","cn-th",nb((avecMat?MATS[x.k].titre+" · ":"")+cnTheme(x.k,it.th)+(it.cas?" · cas "+cnCas(x.k,it.cas):""))));
  mt.appendChild(el("span","cn-c",cnCompte(x.t)));
  mt.appendChild(el("span","cn-e "+(x.ok?"ok":"ko"),x.ok?"Maîtrisée":"À retravailler"));
  sm.appendChild(mt);d.appendChild(sm);
  var c=el("div","cn-d");
  if(!x.ok){var mq=cptManque(it,x.t,x.E);if(mq.length)c.appendChild(el("p","cn-manque",nb("Pour la maîtriser : "+mq.join(", ")+".")));}
  else c.appendChild(el("p","cn-manque",nb("Sortie du carnet : réussie "+x.t.b+" fois sur "+plural(x.t.j,"jour")+", la dernière fois juste.")));
  var bo=el("p");bo.appendChild(el("span","mb","Bonne réponse : "));bo.appendChild(document.createTextNode(nb(bonneTexte(it))));c.appendChild(bo);
  if(it.e)c.appendChild(el("p",null,nb(it.e)));
  if(it.s)c.appendChild(el("p","src","Source : "+it.s));
  d.appendChild(c);
  return d;
}
function renderCarnet(){
  var ms=univPrets(),tout=carnetTout(),sel=$("cn-mat"),ts=$("cn-th"),seg=$("cn-seg"),liste=$("cn-liste"),go=$("cn-go");
  if(CN.mat&&ms.indexOf(CN.mat)<0)CN.mat=null;
  if(!CN.mat)CN.th=null;
  var E=exigence(CN.mat?MATS[CN.mat]:MAT);
  $("cn-regle").textContent=nb("Une question ratée reste ici tant que tu ne la maîtrises pas : au moins "+E.bonnes+" bonnes réponses sur "+E.jours+" jours, dont une sans les choix quand elle s'y prête, "+E.ratio+" bonnes pour une erreur, et la dernière juste. « Au hasard » ne compte pas.");
  /* Filtres : matière, puis thème */
  clear(sel);
  function opt(v,t,on){var o=el("option",null,nb(t));o.value=v;if(on)o.selected=true;sel.appendChild(o);}
  opt("","Toutes les "+univLib()+" ("+tout.filter(function(x){return !x.ok;}).length+")",!CN.mat);
  ms.forEach(function(k){opt(k,MATS[k].titre+" ("+tout.filter(function(x){return x.k===k&&!x.ok;}).length+")",CN.mat===k);});
  $("cn-mat-l").hidden=ms.length<2;
  clear(ts);$("cn-th-l").hidden=!CN.mat;
  if(CN.mat){
    var o0=el("option",null,"Tous les thèmes");o0.value="";ts.appendChild(o0);
    MATS[CN.mat].THEMES.forEach(function(t){
      var n=tout.filter(function(x){return x.k===CN.mat&&x.it.th===t.k&&!x.ok;}).length,o=el("option",null,nb(t.n+" ("+n+")"));
      o.value=t.k;if(CN.th===t.k)o.selected=true;ts.appendChild(o);
    });
  }
  var L=tout.filter(function(x){return (!CN.mat||x.k===CN.mat)&&(!CN.th||x.it.th===CN.th);});
  var act=L.filter(function(x){return !x.ok;}),sor=L.filter(function(x){return x.ok;}),vue=CN.sorties?sor:act;
  clear(seg);
  [[false,"À retravailler ("+act.length+")","cn-actives"],[true,"Sorties ("+sor.length+")","cn-sorties"]].forEach(function(s){
    var b=el("button","chip"+(CN.sorties===s[0]?" sel":""),s[1]);b.type="button";b.id=s[2];b.setAttribute("aria-pressed",CN.sorties===s[0]?"true":"false");
    b.addEventListener("click",function(){CN.sorties=s[0];renderCarnet();});seg.appendChild(b);
  });
  /* Séries : une par matière (une série vit dans sa matière) */
  clear(go);
  var parMat={};act.forEach(function(x){(parMat[x.k]=parMat[x.k]||[]).push(x);});
  var mk=ms.filter(function(k){return parMat[k];});
  if(!CN.sorties)mk.forEach(function(k){
    var n=parMat[k].length,b=bigBtn(mk.length>1?"Refaire : "+MATS[k].titre:"Refaire ces erreurs",plural(n,"question")+(CN.th?" · "+cnTheme(k,CN.th):"")+" · avec ta confiance, sans les choix quand c'est possible",false,function(){carnetLancer(k,parMat[k]);});
    b.setAttribute("data-mat",k);if(mk.length===1)b.id="b-cn-go";go.appendChild(b);
  });
  clear(liste);
  if(!vue.length){
    liste.appendChild(el("p","lead",CN.sorties?"Aucune erreur sortie pour l'instant : une question sort quand tu la maîtrises."
      :L.length?"Plus rien à retravailler ici : toutes tes erreurs sont maîtrisées.":"Aucune erreur ici pour l'instant."));
    return;
  }
  var g=el("div","cn-liste");vue.forEach(function(x){g.appendChild(carnetLigne(x,!CN.mat&&ms.length>1));});liste.appendChild(g);
}
$("cn-mat").addEventListener("change",function(){CN.mat=$("cn-mat").value||null;CN.th=null;renderCarnet();});
$("cn-th").addEventListener("change",function(){CN.th=$("cn-th").value||null;renderCarnet();});

/* Entrées : un bouton dans Réviser et dans Progrès */
function carnetBouton(box,ret){
  if(!box)return;clear(box);
  var t=carnetTout(),a=t.filter(function(x){return !x.ok;}).length,s=t.length-a;
  var b=bigBtn("Carnet d'erreurs",a?plural(a,"question")+" à retravailler"+(s?" · "+s+" sortie"+(s>1?"s":""):""):t.length?"Tout est maîtrisé : "+s+" erreur"+(s>1?"s":"")+" sortie"+(s>1?"s":""):"Aucune erreur pour l'instant",false,function(){openCarnet(ret);});
  b.id=ret==="evol"?"b-ev-carnet":"b-bach-carnet";box.appendChild(b);
}
/* Page d'une matière : le carnet de la matière à la place de « À retravailler » (avant les questions marquées) */
function carnetHome(kp){
  var old=$("keep-carnet");if(old&&old.parentNode)old.parentNode.removeChild(old);
  if(!blocOn("qcm"))return;
  var t=carnetMat(MAT.k),a=t.filter(function(x){return !x.ok;}),box=el("div","cn-home");box.id="keep-carnet";
  box.appendChild(el("p","statline cn-res",a.length?plural(a.length,"question")+" à retravailler · "+(t.length-a.length)+" sortie"+(t.length-a.length>1?"s":""):t.length?"Toutes tes erreurs sont maîtrisées.":"Aucune erreur pour l'instant : chaque question ratée viendra ici."));
  if(a.length){
    var g=el("div","cn-liste");a.slice(0,3).forEach(function(x){g.appendChild(carnetLigne(x,false));});box.appendChild(g);
    var gb=el("div","group"),b=bigBtn("Refaire mes erreurs",plural(a.length,"question")+" · avec ta confiance",false,function(){carnetLancer(MAT.k,a,"home");});b.id="b-keep-carnet";gb.appendChild(b);box.appendChild(gb);
  }
  if(t.length){var lk=el("button","link cn-voir","Voir tout le carnet");lk.type="button";lk.id="b-keep-cn-voir";lk.addEventListener("click",function(){openCarnet("home",MAT.k);});box.appendChild(lk);}
  kp.parentNode.insertBefore(box,kp);
}
/* Page d'un chapitre : ses erreurs */
function carnetChap(box,th){
  if(!box)return;clear(box);
  var t=carnetMat(MAT.k).filter(function(x){return x.it.th===th;}),a=t.filter(function(x){return !x.ok;});
  if(!t.length)return;
  box.appendChild(el("h2",null,"Tes erreurs sur ce chapitre"));
  box.appendChild(el("p","statline cn-res",a.length?plural(a.length,"question")+" à retravailler · "+(t.length-a.length)+" sortie"+(t.length-a.length>1?"s":""):"Toutes maîtrisées."));
  if(a.length){
    var g=el("div","cn-liste");a.slice(0,5).forEach(function(x){g.appendChild(carnetLigne(x,false));});box.appendChild(g);
    var gb=el("div","group"),b=bigBtn("Refaire ces erreurs",plural(a.length,"question")+" · avec ta confiance",false,function(){carnetLancer(MAT.k,a,"chap");});b.id="b-ch-carnet";gb.appendChild(b);box.appendChild(gb);
  }
  var lk=el("button","link cn-voir","Voir dans le carnet");lk.type="button";lk.id="b-ch-cn-voir";lk.addEventListener("click",function(){openCarnet("chap",MAT.k,th);});box.appendChild(lk);
}
