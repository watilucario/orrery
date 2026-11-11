/* ---------- Utilitaires ---------- */
function $(id){return document.getElementById(id);}
function nb(s){return String(s).replace(/(\d) (?=\d{3}(?!\d))/g,"$1 ").replace(/ (?=[€%:;?!»])/g," ").replace(/« /g,"« ");}
function shuffle(a){var b=a.slice(),n,m,t;for(n=b.length-1;n>0;n--){m=Math.floor(Math.random()*(n+1));t=b[n];b[n]=b[m];b[m]=t;}return b;}
function pickN(list,n){return shuffle(list).slice(0,n);}
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function clear(n){while(n.firstChild)n.removeChild(n.firstChild);}
function trim(s){return String(s==null?"":s).replace(/^\s+|\s+$/g,"");}
var SCREENS=["onb","creer","carte","prof","packs","sauve","evol","agenda","lire","plan","cours","fiche","docs","conslist","cons","qcm","caslist","hub","bach","home","chap","quiz","result","exlist","ex","simstart","sim","simres","drillstart","drill","drillres","recherche"];
/* Barre du haut et onglets : navMaj (12f) */
function show(id){
  var n;
  for(n=0;n<SCREENS.length;n++){$(SCREENS[n]).hidden=(SCREENS[n]!==id);}
  navMaj(id);
  selFermer();  /* v10.2 : la bulle de question sur une sélection (12i) se ferme quand on change d'écran */
  try{window.scrollTo(0,0);}catch(e){}
}
function mmss(t){var m=Math.floor(t/60),s=t%60;return (m<10?"0":"")+m+":"+(s<10?"0":"")+s;}

/* ---------- Mémoire du navigateur ; erreurs, marques, exercices, série et simulation suivent aussi le compte (07b) ---------- */
var KMISS,KMARK,KEX,KSESS,KLAST;
function load(k,def){try{var v=localStorage.getItem(k);return v===null?def:JSON.parse(v);}catch(e){return def;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}suiviChange(k);}
function drop(k){try{localStorage.removeItem(k);}catch(e){}suiviChange(k);}
function asArray(v){return (v instanceof Array)?v:[];}
var MISS=[],MARK=[],EX={},SESS=null,LASTEX=null;  /* chargés par activate() dans part_mats */

function setMiss(id,wrong){
  var p=MISS.indexOf(id);
  if(wrong&&p<0)MISS.push(id);
  if(!wrong&&p>=0)MISS.splice(p,1);
  save(KMISS,MISS);
}
function isMarked(id){return MARK.indexOf(id)>=0;}
function toggleMark(id){
  var p=MARK.indexOf(id);
  if(p>=0){MARK.splice(p,1);}else{MARK.push(id);}
  save(KMARK,MARK);
  return p<0;
}
function markedQ(){return MARK.filter(function(id){return !!BYID[id];}).map(function(id){return BYID[id];});}
function markedEx(){return EXO.filter(function(e){return isMarked("ex:"+e.id);});}
function saveSess(){
  if(!S)return;
  SESS={label:S.label,ids:S.list.map(function(x){return x.id;}),right:S.right,done:S.done,ans:S.ans,srs:!!S.srs};
  if(S.exige)SESS.exige=1;  /* v16 : série du carnet d'erreurs (confiance demandée, 03h) */
  save(KSESS,SESS);
}
function clearSess(){SESS=null;drop(KSESS);}

/* ---------- Accueil ---------- */
function bigBtn(title,sub,primary,fn,disabled,status){
  var b=el("button","btn"+(primary?" primary":""));b.type="button";
  b.appendChild(el("span","t",nb(title)));
  if(sub)b.appendChild(el("span","s",nb(sub)));
  if(status)b.appendChild(el("span","st",nb(status)));
  if(disabled){b.disabled=true;}else{b.addEventListener("click",fn);}
  return b;
}
function plural(n,w){return n+" "+w+(n>1&&!/[sxz]$/.test(w)?"s":"");}  /* « 3 cas », pas « 3 cass » */
function pluralRed(n){return n+" réponse"+(n>1?"s":"")+" rédigée"+(n>1?"s":"");}
/* Accueil d'une matière (v6.2). Chaque zone n'existe que si son bloc est actif dans la recette (buildHome, 08).
   En tête : le prochain examen (jamais un examen passé) et l'état de la matière en une phrase (renderEtat). */
function renderHome(){
  univSuivreMat();  /* la matière ouverte est retenue pour son univers (08b) */
  var nx=MAT.ready?prochainExam(MAT.k):null,td=today();
  if(nx){var j=examJour(nx);$("h-eyebrow").textContent=nb(nx.nom+" · "+fmtDay(j)+" · "+(j===td?"aujourd'hui":j===td+1?"demain":"dans "+plural(j-td,"jour")));}
  $("h-eyebrow").hidden=!nx;$("h-alire").hidden=!nx;  /* v16 : « À lire avant » cet examen (12o) */
  if(nx)$("b-h-alire").onclick=function(){openLire(nx.id,"home");};
  $("h-plan").hidden=!(MAT.ready&&MAT.blocs.seance_du_jour);$("b-h-plan").onclick=function(){NAV_PRE.plan="home";openPlan(MAT.k);};
  $("h-title").textContent=MAT.titre;$("h-src").textContent=MAT.src;$("h-src-d").hidden=!MAT.src||!MAT.ready;
  $("home-body").hidden=!MAT.ready;$("home-empty").hidden=MAT.ready;
  renderEtat();
  clear($("home-remplir"));
  if(!MAT.ready){clear($("home-empty"));$("home-empty").appendChild(el("p",null,MAT.vide));crRemplir($("home-remplir"));return;}  /* v13 : un système de Maitrise à remplir (12l) */
  var rs=$("resume"),kp=$("keep"),p=pool();
  [rs,kp].forEach(function(z){if(z)clear(z);});
  if(rs&&blocOn("qcm")&&SESS&&SESS.ans.length<SESS.ids.length){
    rs.appendChild(bigBtn("Reprendre : "+SESS.label,"Question "+(SESS.ans.length+1)+" sur "+SESS.ids.length+", score "+SESS.right+" / "+SESS.done+". Lancer une autre série remplace celle-ci.",true,function(){BACK="home";resumeSess();}));
  }
  if(rs&&blocOn("exercices")&&LASTEX&&EXBY[LASTEX]&&EX[LASTEX]&&!EX[LASTEX].done&&exAnswered(EXBY[LASTEX],EX[LASTEX])>0){
    rs.appendChild(bigBtn("Reprendre l'exercice : "+EXBY[LASTEX].t,exAnswered(EXBY[LASTEX],EX[LASTEX])+" réponses sur "+EXBY[LASTEX].subs.length+", chrono "+mmss(EX[LASTEX].t),!SESS,function(){openEx(LASTEX);}));
  }
  if(blocOn("seance_du_jour"))renderToday();
  renderConseil();
  /* Une tuile par façon de réviser */
  if($("cours-home")){var Lc=coursListe();clear($("cours-home"));$("cours-home").appendChild(carteMode("cours",(synDe()?"Synthèse + ":"")+plural(Lc.length,"fiche")+" · "+Lc.reduce(function(n,t){return n+coursMin(COURS[t.k]);},synDe()?coursMin(SYN):0)+" min"+(revueToutes()?" · certifiées":""),openCours));}
  if($("docs-home")){clear($("docs-home"));$("docs-home").appendChild(carteMode("documents",plural(DOCS.length,"document")+" · "+DOCS.reduce(function(n,d){return n+docLignes(d);},0)+" lignes",openDocs));}
  if($("cons-home")){clear($("cons-home"));$("cons-home").appendChild(carteMode("construction",CONS.length+" tableau"+(CONS.length>1?"x":"")+" · "+CONS.reduce(function(n,c){return n+c.l.length;},0)+" lignes",openConsList));}
  if($("qcm-home")){clear($("qcm-home"));$("qcm-home").appendChild(carteMode("qcm",plural(p.length,"question"),openQcm));}
  if($("cas-home")){clear($("cas-home"));$("cas-home").appendChild(carteMode("cas",plural(CAS.length,"cas"),openCasList));}
  if($("ex-home")){clear($("ex-home"));$("ex-home").appendChild(carteMode("exercices",plural(EXO.length,"exercice")+" · "+exDurees(),function(){openExList(false);}));}
  if(blocOn("simulation"))renderSimHome();
  if(blocOn("calcul"))renderDrillHome();
  if(blocOn("maitrise"))renderMaitrise();
  if(!kp)return;
  var mq=markedQ(),me=markedEx();
  carnetHome(kp);  /* v16 : le carnet d'erreurs de la matière (12o) remplace « Mes erreurs » */
  if(blocOn("qcm")){var bm=bigBtn("Questions marquées",mq.length?plural(mq.length,"question")+" à retrouver":"Aucune : marque une question avec ☆ pendant le quiz",false,function(){BACK="home";start(shuffle(markedQ()),"Questions marquées");},mq.length===0);bm.id="b-keep-marq";kp.appendChild(bm);}
  if(blocOn("exercices"))kp.appendChild(bigBtn("Exercices marqués",me.length?plural(me.length,"exercice")+" à retrouver":"Aucun : marque un exercice avec ☆ dans sa page",false,function(){openExList(true);},me.length===0));
}
/* État de la matière en une phrase : la part du cours que tu retrouverais aujourd'hui = vu × retenu (v6.2) */
function renderEtat(){
  var box=$("h-etat");clear(box);
  if(!MAT.ready||!blocOn("qcm"))return;
  var all=pool().map(function(it){return it.id;}),vus=srsSeen(),c=el("div","etat");
  var t=el("div","etat-l"),ph=el("p","etat-t");
  if(vus.length){ph.appendChild(document.createTextNode("Tu retiens environ "));ph.appendChild(el("b",null,pct(srsRecallAvg(all))));ph.appendChild(document.createTextNode(" du cours"));}
  else ph.textContent="Pas encore commencé";
  t.appendChild(ph);
  var lk=el("button","link","Progrès");lk.type="button";lk.id="b-evol-home";lk.addEventListener("click",function(){openEvol("home");});t.appendChild(lk);
  c.appendChild(t);
  var bar=el("div","bar etat-bar"),f=el("i");f.style.width=Math.round(srsRecallAvg(all)*100)+"%";bar.appendChild(f);c.appendChild(bar);
  c.appendChild(el("p","src",nb(vus.length?"Vu "+vus.length+" / "+all.length+" questions · tu retiens "+pct(srsRecallAvg(vus))+" de ce que tu as vu"
    :all.length+" questions : la séance du jour te fait découvrir les premières.")));
  /* Programme du prochain examen (v10) : la même mesure sur ses seuls thèmes */
  var P=examPerim();
  if(P){
    var de=pool().filter(function(it){return P.th[it.th];}).map(function(it){return it.id;}),dv=de.filter(function(id){return !!SRS.items[id];});
    var pe=el("p","src etat-perim",nb(P.x.nom+" ("+plural(P.n,"thème")+" sur "+P.de+") : vu "+dv.length+" / "+de.length+" questions · tu en retiens "+pct(srsRecallAvg(de))));
    pe.id="h-perim";c.appendChild(pe);
  }
  box.appendChild(c);
}
/* « Ensuite, on te conseille » : une seule carte, choisie par l'app, avec sa raison */
function renderConseil(){
  var box=$("conseil");if(!box)return;clear(box);
  var td=today(),ex=examDay(),c=null,m,fi,P=examPerim(),Lc=coursListe().filter(function(t){return perimDans(P,t.k);});
  /* Programme choisi (v10) : les erreurs et la simulation qui comptent sont celles de ses thèmes */
  var MS=P?MISS.filter(function(id){return BYID[id]&&P.th[BYID[id].th];}):MISS;
  var simTard=blocOn("simulation")&&perimDans(P,(EXBY[SIM_CAS]||{}).th)&&ex!==null&&ex>=td&&ex-td<=7&&!SIMH.some(function(h){return dayOf(h.at)>=td-7;})&&!(SIM&&!SIM.sub);
  /* Cours (v7.2) : tant qu'aucune fiche n'est ouverte, on commence par là */
  if(Lc.length&&!Lc.some(function(t){return COURS_LU.hasOwnProperty(t.k);})){
    c=["Commence par le cours",plural(Lc.length,"fiche")+" : l'essentiel de chaque thème, puis le cours pas à pas, avant les questions",openCours];
  }else if(blocOn("qcm")&&MS.length>=3){
    m=Math.max(1,Math.round(MS.length*secPerQ()/60));
    c=["Refais tes "+plural(MS.length,"erreur"),"Environ "+m+" min · des questions ratées et pas encore réussies",function(){BACK="home";start(shuffle(MS.map(function(id){return BYID[id];})),"Mes erreurs");}];
  }else if(simTard){
    c=["Fais une simulation","Ton examen est dans "+plural(ex-td,"jour")+" : un sujet complet en temps limité, pour savoir où tu en es",openSimStart];
  }else if(blocOn("maitrise")&&(m=maiProchaine(P))&&m.lv===maiB().niveaux[0].id&&(fi=coursDe(m.th))&&!COURS_LU.hasOwnProperty(m.th)){
    c=["Lis la fiche : "+themeName(m.th),coursMin(fi)+" min · avant ta prochaine marche, "+maiNom(m.lv)+" : l'essentiel, puis le cours pas à pas",function(){openFiche(m.th,"home");}];
  }else if(m){
    c=["Prochaine marche : "+themeName(m.th)+" · "+maiNom(m.lv),maiNiv(m.lv).quoi,maiTravail(m.th,m.lv,m.c)];
  }else if(blocOn("qcm")&&MS.length){
    c=["Refais "+(MS.length>1?"tes "+MS.length+" erreurs":"ton erreur"),"Une question ratée et pas encore réussie",function(){BACK="home";start(shuffle(MS.map(function(id){return BYID[id];})),"Mes erreurs");}];
  }
  if(!c)return;
  box.appendChild(el("h2",null,"Ensuite, on te conseille"));
  var b=bigBtn(c[0],c[1],false,c[2]);b.id="b-conseil";box.appendChild(b);
}
function exDurees(){var m=EXO.map(function(e){return e.min||0;}).filter(function(x){return x>0;});if(!m.length)return "quelques minutes";var a=Math.min.apply(null,m),b=Math.max.apply(null,m);return a===b?a+" min":a+" à "+b+" min";}
/* Écran QCM d'une matière : séries et thèmes */
function openQcm(){renderQcm();show("qcm");}
function renderQcm(){
  var main=$("main-btns"),th=$("themes"),p=pool(),pl=quickPlan(),P=examPerim();
  clear(main);clear(th);
  /* Programme du prochain examen (v10) : toutes ses questions d'abord, ses thèmes en tête */
  if(P){
    var de=p.filter(function(x){return P.th[x.th];}),bp=bigBtn("Tout le programme du "+P.x.nom,de.length+" questions sur "+plural(P.n,"thème")+", ordre aléatoire",false,function(){BACK="qcm";start(interleave(shuffle(de)),P.x.nom);});
    bp.id="b-qcm-perim";main.appendChild(bp);
  }
  if(pl.n)main.appendChild(bigBtn("Série rapide",pl.n+" questions mélangées sur "+(pl.t>1?"les "+pl.t+" thèmes":"1 thème")+(P?" du "+P.x.nom:""),false,function(){BACK="qcm";startQuick();}));
  main.appendChild(bigBtn("Toutes les questions",p.length+" questions"+(P?" de la matière":"")+", ordre aléatoire",false,function(){BACK="qcm";start(shuffle(p),"Toutes les questions");}));
  var T=perimTri(P,THEMES,function(t){return t.k;});
  function bouton(t){
    var list=p.filter(function(x){return x.th===t.k;});
    th.appendChild(bigBtn(t.n,list.length+" questions · rappel "+pct(themeRecall(t.k)),false,function(){BACK="qcm";start(shuffle(list),t.n);},false,P&&P.th[t.k]?"Au "+P.x.nom:null));
  }
  T.de.forEach(bouton);
  if(T.hors.length){th.appendChild(perimHors(P));T.hors.forEach(bouton);}
}
/* Écran des cas guidés d'une matière */
function openCasList(){renderCasList();show("caslist");}
function renderCasList(){
  var cs=$("cas"),P=examPerim(),T=perimTri(P,CAS,function(c){return c.th;});
  clear(cs);
  function bouton(c){cs.appendChild(bigBtn(c.n,c.steps.length+" étapes, énoncé complet",false,function(){BACK="caslist";start(CASQ[c.k].slice(),c.n);},false,P&&P.th[c.th]?"Au "+P.x.nom:null));}
  T.de.forEach(bouton);
  if(T.hors.length){cs.appendChild(perimHors(P));T.hors.forEach(bouton);}
}
/* Série rapide : le nombre de questions par thème vient de la recette (bloc qcm, serie_rapide) */
/* Avec un programme d'examen choisi (v10) : seulement ses thèmes */
function quickPlan(){var n=0,t=0,k,P=examPerim();for(k in MAT.plan){if(MAT.plan.hasOwnProperty(k)&&MAT.plan[k]>0&&perimDans(P,k)){n+=MAT.plan[k];t++;}}return {n:n,t:t};}
function startQuick(){
  var p=pool(),plan=MAT.plan,sel=[],k,P=examPerim();
  for(k in plan){if(plan.hasOwnProperty(k)&&perimDans(P,k)){sel=sel.concat(pickN(p.filter(function(x){return x.th===k;}),plan[k]));}}
  start(shuffle(sel),"Série rapide");
}

/* ---------- Quiz ---------- */
var S=null;
function start(list,label,opts){
  if(!list.length)return;
  S={list:list,label:label,i:0,right:0,done:0,ans:[],locked:false,perm:null,ai:null,srs:!!(opts&&opts.srs),reins:{},sel:null,cache:choixActif()};
  if(opts&&opts.exige)S.exige=true;
  saveSess();show("quiz");renderQ();
}
function resumeSess(){
  if(!SESS)return;
  var list=[],n;
  for(n=0;n<SESS.ids.length;n++){if(BYID[SESS.ids[n]])list.push(BYID[SESS.ids[n]]);}
  if(!list.length||SESS.ans.length>=list.length){clearSess();renderHome();return;}
  S={list:list,label:SESS.label,i:SESS.ans.length,right:SESS.right,done:SESS.done,ans:SESS.ans.slice(),locked:false,perm:null,ai:null,srs:!!SESS.srs,reins:{},sel:null,cache:choixActif()};
  if(SESS.exige)S.exige=true;
  show("quiz");renderQ();
}
/* La confiance s'ouvre sous la réponse choisie ; hors de la liste, elle attend dans #conf-home */
function parkConf(){var c=$("conf"),h=$("conf-home");c.hidden=true;if(c.parentNode!==h)h.appendChild(c);}
/* « Question suivante » vit dans une barre collée au bas de l'écran (.nextbar), sous le pouce */
function showNext(on){$("b-next").hidden=!on;$("nextbar").hidden=!on;}
function showAsk(on){$("ask").hidden=!on;$("ai-cost").hidden=!on||!!(S&&S.i>0);copieIaMaj();}  /* le forfait : dit une fois par série ; sans l'aide de Claude, la copie pour une autre IA (12h) */
function updateMark(){
  var it=S.list[S.i],on=isMarked(it.id),b=$("b-mark");
  b.textContent=on?"★ Marquée":"☆ Marquer";
  b.setAttribute("aria-pressed",on?"true":"false");
}
function renderQ(){
  var it=S.list[S.i],n,perm=[];
  for(n=0;n<it.o.length;n++)perm.push(n);
  S.perm=it.fixed?perm:shuffle(perm);
  S.locked=false;S.sel=null;
  resetAsk();
  parkConf();
  $("score").textContent=S.right+" / "+S.done;$("score").hidden=!S.done;
  $("pbar").style.width=Math.round(S.i/S.list.length*100)+"%";
  var meta=S.label+" · "+(S.i+1)+" / "+S.list.length+(S.label===themeName(it.th)||S.label.indexOf(themeName(it.th)+" · ")===0?"":" · "+themeName(it.th));
  if(blocOn("maitrise")){if(it.n&&S.label.indexOf(" · "+maiNom(it.n))<0)meta+=" · "+maiNom(it.n);if(it.r&&maiRegard(it.r)&&S.label!==maiRegard(it.r).nom)meta+=" · "+maiRegard(it.r).nom;}
  $("qmeta").textContent=meta;
  updateMark();
  var cx=$("ctx");
  if(it.ctx){ctxRendre(cx,it.ctx);cx.hidden=false;}else{cx.hidden=true;}  /* tableaux et figures : 03c (v7.3) */
  $("qtext").textContent=nb(it.q);
  annexeReset("b-bareme","bareme",it.b);
  repInit("b-rep","rep",repDe(it));  /* lignes des documents types (v7.3, 03e) */
  var box=$("opts");clear(box);S.btns=[];
  var rl=rappelRendre(it);
  if(it.t==="associer"||it.t==="ordonner"){actRendre(it,box);$("q-kbd").textContent="Clavier : Tab pour passer d'un choix à l'autre, Entrée pour continuer.";}  /* v13.4 (03g) */
  else if(!rl)S.perm.forEach(function(orig,pos){  /* question déjà sue : sans les choix (03b) */
    var b=el("button","opt");b.type="button";S.btns.push(b);
    b.appendChild(el("span","k",String.fromCharCode(65+pos)));
    b.appendChild(el("span","x",nb(it.o[orig])));
    b.setAttribute("data-k",orig);
    b.addEventListener("click",function(){if(confDemandee()){selectOpt(orig);}else{choose(orig);}});  /* confiance : 03h */
    box.appendChild(b);
  });
  choixRendre(it,rl);  /* choix cachés d'abord (v16, 03b) */
  $("fb").hidden=true;showNext(false);
  tipsQ();
}
function selectOpt(orig){
  if(S.locked)return;
  S.sel=orig;
  var c=$("conf"),at=null;
  S.btns.forEach(function(b){var on=parseInt(b.getAttribute("data-k"),10)===orig;b.className="opt"+(on?" sel open":"");if(on)at=b;});
  if(at)at.parentNode.insertBefore(c,at.nextSibling);
  c.hidden=false;
  try{c.scrollIntoView({block:"nearest"});}catch(e){}
}
/* spec (v13.4, 03g) : réponse d'un « associer » ou d'un « ordonner », déjà corrigée à l'écran : {ok, txt} */
function choose(orig,conf,spec){
  if(S.locked)return;
  S.locked=true;parkConf();choixInter();
  var it=S.list[S.i],ok=spec?spec.ok:(orig===it.c),btns=S.btns,n,k,pos,right="";
  for(n=0;n<btns.length;n++){
    var b=btns[n];k=parseInt(b.getAttribute("data-k"),10);
    b.className="opt locked";
    var kb=b.firstChild;
    if(k===it.c){b.className+=" correct";kb.textContent="✓";}
    else if(k===orig){b.className+=" wrong";kb.textContent="✗";}
    else{b.className+=" dim";}
  }
  for(pos=0;pos<S.perm.length;pos++){if(S.perm[pos]===it.c)right=String.fromCharCode(65+pos);}
  S.done++;if(ok)S.right++;
  var rep={id:it.id,th:it.th,ok:ok,pick:orig,conf:conf||null};
  if(spec)rep.txt=spec.txt;
  if(S.rl){rep.rl=1;rep.txt=S.rl.txt;}  /* rappel libre (03b) : la réponse tapée, jugée par l'élève */
  S.ans.push(rep);
  cptNoter(it.id,ok,conf,!!S.rl);  /* v16 (03h) : avant setMiss et srsReview, pour reconstruire l'avant v16 */
  setMiss(it.id,!ok);
  var mem=srsReview(it.id,ok,conf),note=[];
  if(!ok&&conf==="sure")note.push("Erreur commise en étant sûr : c'est le type d'erreur qui se corrige le mieux. Lis bien l'explication.");
  if(S.srs&&srsGrade(ok,conf)===1){
    var rc=S.reins[it.id]||0;
    if(rc<REPRISE_MAX){S.reins[it.id]=rc+1;S.list.splice(Math.min(S.i+REPRISE_ECART,S.list.length),0,it);note.push("Elle revient dans quelques questions, jusqu'à ce que tu la réussisses.");}
  }
  if(mem)note.push("Prochaine révision "+inDays(mem.due)+".");
  saveSess();
  $("score").textContent=S.right+" / "+S.done;$("score").hidden=!S.done;
  var fb=$("fb");fb.className="fb "+(ok?"ok":"ko");
  $("fbh").textContent=ok?"Juste.":spec?"Raté : la bonne réponse est marquée ci-dessus.":S.rl?"Raté : relis la réponse attendue ci-dessus.":"Raté. Bonne réponse : "+right+" · "+nb(it.o[it.c]);
  $("fbe").textContent=nb(it.e);
  $("fbs").textContent="Source : "+it.s;
  coursFb(it);repFb(it);
  $("fbn").textContent=note.join(" ");$("fbn").hidden=!note.length;
  fb.hidden=false;
  if(pauseDue()){CHAIN.shown=true;$("pause").hidden=false;}
  var last=(S.i===S.list.length-1);
  $("b-next-t").textContent=last?"Voir le résultat":"Question suivante";
  showNext(true);
  showAsk(aiOn());
  tipsFb();
  $("pbar").style.width=Math.round((S.i+1)/S.list.length*100)+"%";
  try{fb.scrollIntoView({block:"nearest"});}catch(e){}
}
function nextQ(){
  tipsNext();
  if(S.i>=S.list.length-1){finish();return;}
  S.i++;renderQ();try{window.scrollTo(0,0);}catch(e){}
}

/* ---------- Bilan ---------- */
function finish(){
  if(blocOn("maitrise"))casNoter(S.list,S.ans);
  clearSess();
  var pct=S.done?Math.round(S.right/S.done*100):0,n;
  $("r-mode").textContent=S.label;
  $("r-score").textContent=S.right+" / "+S.list.length;
  var v;
  if(pct>=90)v="Solide : "+pct+" %. Relance une série sur un autre thème pour vérifier que ça tient.";
  else if(pct>=75)v=pct+" %. Correct, mais les erreurs ci-dessous sont des points à reprendre "+MAT.echeance+".";
  else if(pct>=50)v=pct+" %. Moyen : refais tes erreurs, puis relis la fiche sur les thèmes les plus faibles.";
  else v=pct+" %. À retravailler : reprends la fiche cours, puis refais cette série.";
  $("r-verdict").textContent=v;
  var rn=$("r-next");rn.hidden=true;
  if(S.srs){
    var firstOk={},seenIds=[],m2;
    for(m2=0;m2<S.ans.length;m2++){var a2=S.ans[m2];if(seenIds.indexOf(a2.id)<0){seenIds.push(a2.id);firstOk[a2.id]=a2.ok;}}
    var fo=seenIds.filter(function(id){return firstOk[id];}).length;
    $("r-score").textContent=fo+" / "+seenIds.length;
    $("r-verdict").textContent="Réussies du premier coup : "+fo+" sur "+seenIds.length+". Les autres ont été reprises jusqu'à la bonne réponse.";
    var pl=srsPlan(),left=pl.due.length+pl.fresh.length;
    var nx=srsNextDue();
    rn.textContent=left?("Il reste "+plural(left,"question")+" pour aujourd'hui. Tu peux lancer une autre séance, de préférence après une pause."):"Séance du jour terminée. "+(nx?"Prochaine révision "+inDays(nx.day)+" : "+plural(nx.n,"question")+". ":"")+"C'est l'écart entre les séances qui fait retenir.";
    rn.hidden=false;
  }
  var tb=$("r-themes");clear(tb);
  THEMES.forEach(function(t){
    var tot=0,ok=0,m;
    for(m=0;m<S.ans.length;m++){if(S.ans[m].th===t.k){tot++;if(S.ans[m].ok)ok++;}}
    if(!tot)return;
    var row=el("div","row"),rl=el("div","rl");
    rl.appendChild(el("span","",t.n));rl.appendChild(el("b","",ok+" / "+tot));
    var bar=el("div","bar"),fill=el("i");fill.style.width=Math.round(ok/tot*100)+"%";bar.appendChild(fill);
    bar.style.marginBottom="0";
    row.appendChild(rl);row.appendChild(bar);tb.appendChild(row);
  });
  var mw=$("r-missed");clear(mw);
  var missed=S.ans.filter(function(a){return !a.ok;});
  $("r-missed-wrap").hidden=(missed.length===0);$("r-missed-wrap").open=false;
  $("r-missed-t").textContent="Les "+plural(missed.length,"question")+" à revoir, avec leur correction";
  missed.forEach(function(a){
    var it=BYID[a.id],d=el("div","miss");
    if(it.ctx&&!it.cas){var cx=el("div","ctx");ctxRendre(cx,it.ctx);d.appendChild(cx);}  /* énoncé propre à la question (v7.3) */
    d.appendChild(el("div","mq",nb(it.q)));
    var good=el("p","");good.appendChild(el("span","mb","Bonne réponse : "));good.appendChild(document.createTextNode(nb(bonneTexte(it))));
    d.appendChild(good);
    d.appendChild(el("p","",nb(it.e)));
    d.appendChild(el("p","src","Source : "+it.s));
    mw.appendChild(d);
  });
  $("b-redo").hidden=(missed.length===0);
  $("b-home-t").textContent="Retour : "+navBackLab();
  renderWeak();
  show("result");
}

/* ---------- « Explique-moi » : demande à Claude depuis la page (capacité sample) ---------- */
var SAMPLE=null;
try{
  if(window.claude&&window.claude.use){
    window.claude.use("sample").then(function(f){
      SAMPLE=f||null;
      if(aiOn()&&S&&S.locked&&!$("quiz").hidden){showAsk(true);}
      if(SAMPLE&&EXS&&!$("ex").hidden){renderExFoot();renderExAsk();}
    },function(){SAMPLE=null;});
  }
}catch(e){SAMPLE=null;}

