/* ---------- Parcours : profil, accueil de première visite, écran « Aujourd'hui », conseils de première séance ---------- */
var KONB="qfcc2.onb",KTIPS="qfcc2.tips",KPROF="qfcc2.profil",TIPS=load(KTIPS,{}),ONB={i:0,back:"hub",ins:[],val:{},mode:"guide",steps:[]};
if(!TIPS||typeof TIPS!=="object")TIPS={};

/* Profil : créé une seule fois, avec l'accueil de première visite. Gardé sur le compte (document privé
   data/users/<id>/profil, capacité db) et en copie dans ce navigateur. Un navigateur qui oublie sa mémoire locale
   (téléphone, navigation privée) retrouve le profil sur le compte : l'accueil ne revient pas.
   {v, prenom, cree, maj, guide:1, conseils:{q,fb}, examens:[…] (voir 12-examens.js)} */
var PROF=load(KPROF,null),PROF_COMPTE=false;
if(!PROF||typeof PROF!=="object"||!PROF.guide)PROF=null;
if(!PROF&&load(KONB,0))PROF={v:1,prenom:"",cree:0,maj:0,guide:1,conseils:{q:TIPS.q?1:0,fb:TIPS.fb?1:0,nav:TIPS.nav?1:0}};  /* v1 : accueil déjà vu ici */
if(PROF&&PROF.conseils)["q","fb","nav"].forEach(function(k){if(PROF.conseils[k])TIPS[k]=1;});  /* conseils vus : le profil fait foi, même si la mémoire locale les a perdus */
function profilDoc(){return DB.doc("data/users/"+UID+"/profil");}
function profilPush(){if(!DB||!UID||!PROF)return;profilDoc().set(clone(PROF)).then(null,function(){});}
function profilSave(prenom){
  var p=PROF||{v:1,prenom:"",cree:Date.now(),guide:1,conseils:{}};
  if(typeof prenom==="string")p.prenom=trim(prenom).slice(0,40);
  p.guide=1;p.conseils={q:TIPS.q?1:0,fb:TIPS.fb?1:0,nav:TIPS.nav?1:0};p.maj=Date.now();
  PROF=p;examMigrer();save(KPROF,PROF);save(KONB,1);profilPush();
}
/* Profil du compte et profil local : le prénom et les examens les plus récents gagnent, un conseil vu quelque part est vu partout */
function profilFusion(r){
  var l=PROF,m={v:1,guide:1,cree:r.cree||(l&&l.cree)||0,prenom:typeof r.prenom==="string"?r.prenom:"",maj:r.maj||0,conseils:{}};
  if(r.examens instanceof Array)m.examens=r.examens;
  if(l&&(l.maj||0)>m.maj){m.prenom=l.prenom||"";m.maj=l.maj;if(l.examens instanceof Array)m.examens=l.examens;}
  if(!(m.examens instanceof Array)&&l&&l.examens instanceof Array)m.examens=l.examens;
  var ra=(r.agenda&&typeof r.agenda==="object")?r.agenda:null,la=(l&&l.agenda&&typeof l.agenda==="object")?l.agenda:null;
  if(ra||la)m.agenda=(la&&(!ra||(la.maj||0)>(ra.maj||0)))?la:ra;  /* agendas reliés : le choix le plus récent */
  var rr=(r.reglages&&typeof r.reglages==="object")?r.reglages:null,lr=(l&&l.reglages&&typeof l.reglages==="object")?l.reglages:null;
  if(rr||lr)m.reglages=(lr&&(!rr||(lr.maj||0)>(rr.maj||0)))?lr:rr;  /* réglages (apparence) : le plus récent */
  var rc=(r.couleurs&&typeof r.couleurs==="object")?r.couleurs:null,lc=(l&&l.couleurs&&typeof l.couleurs==="object")?l.couleurs:null;
  if((r.mondes&&typeof r.mondes==="object")||(l&&l.mondes&&typeof l.mondes==="object"))m.mondes=mondesUnion(l&&l.mondes,r.mondes);  /* v13 : univers et systèmes créés (02) */
  if(rc||lc){m.couleurs={};[rc,lc].forEach(function(src){if(!src)return;Object.keys(src).forEach(function(k){var v=src[k];if(v&&typeof v.t==="number"&&(!m.couleurs[k]||(v.at||0)>(m.couleurs[k].at||0)))m.couleurs[k]={t:v.t,at:v.at||0};});});}  /* couleurs des matières : fusion par matière */
  var al=alFusion(l&&l.lire,r.lire);if(al)m.lire=al;  /* v16 : cases de « À lire avant », par examen (12o) */
  ["q","fb","nav"].forEach(function(k){m.conseils[k]=((r.conseils&&r.conseils[k])||(l&&l.conseils&&l.conseils[k])||TIPS[k])?1:0;if(m.conseils[k])TIPS[k]=1;});
  return m;
}
/* Appelé par initSync (07) quand on sait si le compte est joignable */
function profilCompte(ok){
  if(!ok){if(!PROF)onbAuto();return;}
  PROF_COMPTE=true;
  profilDoc().get().then(function(snap){
    var r=snap.exists?clone(snap.data()):null;  /* data() est gelé par la plateforme (db.d.ts) : copier avant de s'en servir comme profil */
    if(r&&r.guide){
      var m=profilFusion(r);
      PROF=m;examMigrer();save(KPROF,PROF);save(KONB,1);save(KTIPS,TIPS);
      if(JSON.stringify(PROF)!==JSON.stringify(r))profilPush();
    }else if(PROF){examMigrer();save(KPROF,PROF);profilPush();}
    else{onbAuto();return;}
    mondesSuivreCompte();  /* v13 : univers et systèmes créés sur un autre appareil (12l) */
    if(!MAT)return;  /* Maitrise avant sa première configuration */
    examSync();agProfil();reglProfil();
    if(!$("hub").hidden)renderHub();
    else if(!$("home").hidden)renderHome();
  },function(){if(!$("hub").hidden)renderHub();});
}
/* Pas de profil, ni ici ni sur le compte : c'est une première visite, l'accueil crée le profil */
function onbAuto(){if(!PROF&&!$("hub").hidden)openOnb("hub","creation");}
function saveTips(){save(KTIPS,TIPS);if(PROF){PROF.conseils={q:TIPS.q?1:0,fb:TIPS.fb?1:0,nav:TIPS.nav?1:0};save(KPROF,PROF);profilPush();}}

/* Accueil (v6) : création du profil en 3 écrans, une seule fois (toi, la séance du jour, tes examens) ; guide en 2 écrans,
   rouvrable depuis Profil › Aide ; ou profil seul. Plus d'écran sur la navigation : les onglets suffisent. */
var ONB_PROFIL={t:"Crée ton profil",
   p:[IPH.ok?"Ton prénom, pour que l'app te parle. Ta progression et tes examens restent sur cet iPhone, avec une copie de secours."  /* app iPhone (12k) */
     :"Ton prénom, pour que l'app te parle. Ta progression et tes examens te suivent sur ton téléphone comme sur ton ordinateur."],
   demo:onbProfil};
var ONB_STEPS=[
  {t:"Chaque jour, la séance du jour",
   p:["Une vingtaine de questions choisies pour toi : celles que tu es sur le point d'oublier, plus quelques nouvelles. Fais-la tous les jours, même courte : c'est l'écart entre deux révisions qui fait retenir.",
      "Après une réponse juste, dis si tu étais sûr : c'est ce qui fixe la date de la prochaine révision."],
   demo:function(box){
     var row=el("div","conf-row onb-conf");row.setAttribute("aria-hidden","true");
     ["Au hasard","J'hésite","Sûr"].forEach(function(x){row.appendChild(el("span","cbtn",x));});
     box.appendChild(row);
     var ul=el("ul","onb-rules");
     ["Au hasard ou faux : elle revient dans la même séance, quelques questions plus loin, puis très vite les jours suivants.",
      "J'hésite : elle revient un peu plus tôt.",
      "Sûr : elle revient plus tard."
     ].forEach(function(x){ul.appendChild(el("li",null,x));});
     box.appendChild(ul);
   }},
  {t:"Quand sont tes examens ?",
   p:["Avec une date, l'app accélère les nouvelles questions pour que tu aies tout vu la veille, et ne prévoit rien après l'examen. Tes CC et tes partiels, avec un objectif de note, se gèrent ensuite dans Agenda › Examens."],
   demo:onbExams}
];
function openOnb(back,mode){
  ONB.i=0;ONB.back=back||"hub";ONB.val={};ONB.mode=mode||"guide";
  ONB.steps=ONB.mode==="creation"?[ONB_PROFIL].concat(ONB_STEPS):ONB.mode==="profil"?[ONB_PROFIL]:ONB_STEPS;
  renderOnb();show("onb");
}
function renderOnb(){
  var st=ONB.steps[ONB.i],n=ONB.steps.length,last=(ONB.i===n-1),dots=$("onb-dots"),body=$("onb-body"),k;
  $("onb-step").textContent=(ONB.mode==="profil"?"Profil":"Bienvenue · "+(ONB.i+1)+" sur "+n);
  clear(dots);if(n>1)for(k=0;k<n;k++)dots.appendChild(el("i",k<=ONB.i?"on":""));
  $("onb-title").textContent=ONB.mode==="profil"?"Ton profil":st.t;
  clear(body);ONB.ins=[];
  st.p.forEach(function(x){body.appendChild(el("p","lead",nb(x)));});
  if(st.demo)st.demo(body);
  $("b-onb-prev").style.visibility=ONB.i?"visible":"hidden";
  $("b-onb-next").textContent=ONB.mode==="profil"?"Enregistrer":last?"C'est parti":"Suivant";
  $("b-onb-skip").hidden=last;
  $("b-onb-skip").textContent="Passer";
}
function onbProfil(box){
  var row=el("div","onb-ex"),lab=el("label","plab","Ton prénom"),inp=el("input","field");
  lab.setAttribute("for","onb-prenom");inp.type="text";inp.id="onb-prenom";inp.maxLength=40;
  inp.setAttribute("autocomplete","given-name");inp.placeholder="Facultatif";
  inp.value=ONB.val.hasOwnProperty("prenom")?ONB.val.prenom:((PROF&&PROF.prenom)||"");
  inp.addEventListener("input",function(){ONB.val.prenom=inp.value;});
  row.appendChild(lab);row.appendChild(inp);box.appendChild(row);
  box.appendChild(el("p","src",PROF_COMPTE?"Enregistré sur ton compte Claude, dans un espace privé.":IPH.ok?"Enregistré sur cet iPhone.":"Enregistré dans ce navigateur : ton compte Claude n'est pas joignable ici."));
}
function onbExams(box){
  MATS_ORDER.forEach(function(k){
    var M=MATS[k];if(!M.ready)return;
    var nx=prochainExam(k),old=nx?nx.date:"",id="onb-ex-"+k;
    var row=el("div","onb-ex"),lab=el("label","plab",M.titre),inp=el("input","field");
    lab.setAttribute("for",id);inp.type="date";inp.id=id;
    inp.value=ONB.val.hasOwnProperty(k)?ONB.val[k]:old;
    inp.addEventListener("input",function(){ONB.val[k]=inp.value;});
    row.appendChild(lab);row.appendChild(inp);box.appendChild(row);
    ONB.ins.push({k:k,inp:inp,old:old});
  });
}
/* Une date par matière : elle met à jour son prochain examen, ou en crée un (« Examen », à renommer dans le profil) */
function onbSaveExams(){
  var ch=false;
  ONB.ins.forEach(function(x){
    var v=x.inp.value||"";
    if(v===x.old||(v&&dayFromISO(v)===null))return;
    var nx=prochainExam(x.k);
    if(nx){if(v){nx.date=v;}else{PROF.examens=examens().filter(function(y){return y.id!==nx.id;});}}
    else if(v){PROF.examens=examens().concat([{id:"x"+Date.now().toString(36)+x.k,type:"autre",nom:"Examen",programme:MATS[x.k].programme,matiere:x.k,date:v,objectif:null}]);}
    ch=true;
  });
  return ch;
}
function closeOnb(withExams){
  if(ONB.mode!=="guide"||!PROF)profilSave(ONB.val.prenom);
  if(withExams&&onbSaveExams()){profilSave();examSync();}
  save(KONB,1);
  if(ONB.back==="home"){renderHome();show("home");}else if(ONB.back==="prof"){openProf();}else{renderHub();show("hub");}
}

/* Écran « Aujourd'hui » (v6.1) : un tableau de bord. La séance du jour mise en avant est celle de la matière dont
   l'examen est le plus proche ; les autres séances et ce qui est en cours (série, exercice, simulation) suivent en une
   ligne chacun. Puis « Pour bien démarrer » (compte neuf), les échéances (12), les cours (12c) et tes matières. */
function renderHub(){
  var td=today(),cur=MAT.k,U=univ(),pr=univPrets(),box=$("hub-today"),items=[],rep=[],sk=0;
  $("hub-titre").textContent=PROF&&PROF.prenom?"Bonjour "+PROF.prenom:"Aujourd'hui";
  clear(box);renderHubUnivers();
  univMats().forEach(function(k){
    if(!MATS[k].ready||!MATS[k].blocs.seance_du_jour)return;
    if(MAT.k!==k)activate(k);
    items.push(hubSeance(k));
    hubReprises(k).forEach(function(r){rep.push(r);});
    sk=Math.max(sk,streak());
  });
  if(MAT.k!==cur)activate(cur);
  $("hub-date").textContent=fmtDay(td)+(sk?" · "+plural(sk,"jour")+" d'affilée":"");
  if(!pr.length){box.appendChild(el("p","lead",U.vide||"Rien n'est encore prêt dans cet univers."));}
  else{
    /* À faire d'abord : examen le plus proche, puis l'ordre des matières */
    items.sort(function(a,b){if(!!a.n!==!!b.n)return a.n?-1:1;return (a.ex===null?1e9:a.ex)-(b.ex===null?1e9:b.ex);});
    var tot=0;items.forEach(function(x){tot+=x.mins;});
    var afaire=items.filter(function(x){return x.n;});
    box.appendChild(el("p","eyebrow hub-afaire",afaire.length?"À faire aujourd'hui · environ "+tot+" min":"Aujourd'hui"));
    if(!afaire.length)box.appendChild(el("p","lead","Rien à revoir aujourd'hui. Reviens demain : c'est l'écart entre les séances qui fait retenir."));
    var g=el("div","group hub-autres");
    items.forEach(function(x,i){var b=x.btn(i===0&&!!x.n);if(i===0&&x.n){box.appendChild(b);box.appendChild(planLien(x.k));}else{g.appendChild(b);}});
    rep.forEach(function(b){g.appendChild(b);});
    if(g.childNodes.length)box.appendChild(g);
  }
  /* Tes matières : celles qui sont prêtes, avec leur mémoire ; toutes en boutons si aucune n'est prête */
  var hm=$("hub-mats"),lib=univLib(),at=univMats().filter(function(k){return !MATS[k].ready;});clear(hm);
  $("hub-mats-t").textContent="Tes "+lib;
  function ouvrir(k){return function(){activate(k);BACK="home";NAV_PRE.home="hub";renderHome();show("home");};}
  (pr.length?pr:at).forEach(function(k){
    var M=MATS[k],b;
    if(M.ready){
      var D=evDonnees(k),m=evRappel(D,td);
      b=bigBtn(M.titre,matResume(k),false,ouvrir(k));b.className+=" is-ready";
      var bar=el("span","mbar");bar.appendChild(el("i"));bar.firstChild.style.width=Math.round(m*100)+"%";bar.setAttribute("aria-hidden","true");b.appendChild(bar);
    }else{b=bigBtn(M.titre,M.resume,false,ouvrir(k),false,MONDES_BY[k]?"À remplir":"En attente de documents");b.className+=" is-wait";}
    hm.appendChild(b);
  });
  renderHubDepart();renderHubExams();renderHubAgenda();
}
/* Une ligne par matière prête : sa mémoire du cours, ses questions vues */
function matResume(k){
  var D=evDonnees(k),td=today(),ids=D.M.Q.filter(function(q){return !q.cas;}),vues=ids.filter(function(q){return !!D.items[q.id];}).length;
  return "Tu retiens "+pct(evRappel(D,td))+" du cours · "+vues+" / "+ids.length+" questions vues";
}
/* Séance du jour d'une matière (activée) : {n questions, mins, ex jour d'examen, btn(primaire)} */
function hubSeance(k){
  var M=MATS[k],ex=examDay(),td=today(),nx=prochainExam(k),stt=null;
  if(ex!==null&&ex>=td)stt=(nx?nx.nom+" ":"Examen ")+(ex===td?"aujourd'hui":ex===td+1?"demain":"dans "+plural(ex-td,"jour"));
  var exj=(ex!==null&&ex>=td)?ex:null;
  if(SESS&&SESS.srs&&SESS.ans.length<SESS.ids.length){
    var left=SESS.ids.length-SESS.ans.length,s0="Reprendre ta séance · question "+(SESS.ans.length+1)+" sur "+SESS.ids.length;
    return {k:k,n:left,ex:exj,mins:Math.max(1,Math.round(left*secPerQ()/60)),btn:function(pri){return bigBtn(M.titre,s0,pri,function(){activate(k);BACK="hub";resumeSess();},false,stt);}};
  }
  var p=srsPlan(),nd=p.due.length,nn=p.fresh.length,n=Math.min(DAILY_MAX,nd+nn),mins=Math.max(1,Math.round(n*secPerQ()/60));
  if(n){
    var rv=Math.min(nd,n),nv=n-rv,P=examPerim(),bits=[P?"Séance du jour sur le programme du "+P.x.nom:"Séance du jour"];
    if(rv)bits.push(rv+" à revoir");if(nv)bits.push(plural(nv,"nouvelle"));bits.push("environ "+mins+" min");
    return {k:k,n:n,ex:exj,mins:mins,btn:function(pri){return bigBtn(M.titre,bits.join(" · "),pri,function(){
      activate(k);BACK="hub";if(!startDaily()){NAV_PRE.home="hub";renderHome();show("home");}
    },false,stt);}};
  }
  var nxd=srsNextDue();
  return {k:k,n:0,ex:exj,mins:0,btn:function(){return bigBtn(M.titre,"Séance du jour faite"+(nxd?" · prochaine révision "+inDays(nxd.day):""),false,function(){
    activate(k);BACK="home";NAV_PRE.home="hub";renderHome();show("home");
  },false,stt);}};
}
/* Ce qui est en cours dans une matière (activée) : un exercice commencé, une simulation qui tourne */
function hubReprises(k){
  var M=MATS[k],out=[];
  if(M.blocs.exercices&&LASTEX&&EXBY[LASTEX]&&EX[LASTEX]&&!EX[LASTEX].done&&exAnswered(EXBY[LASTEX],EX[LASTEX])>0){
    var e=EXBY[LASTEX],id=LASTEX;
    out.push(bigBtn("Reprendre l'exercice : "+e.t,M.titre+" · "+exAnswered(e,EX[id])+" réponses sur "+e.subs.length,false,function(){activate(k);BACK="home";NAV_PRE.home="hub";openEx(id);}));
  }
  if(M.blocs.simulation&&SIM&&!SIM.sub){
    out.push(bigBtn("Reprendre la simulation",M.titre+" · il reste "+mmss(simLeft())+" au chrono",false,function(){activate(k);NAV_PRE.home="hub";resumeSim();}));
  }
  return out;
}
/* Compte neuf : les premiers pas, tant qu'ils ne sont pas faits (examen ajouté, agenda relié ou délié exprès) */
function renderHubDepart(){
  var box=$("hub-depart");clear(box);
  if(!PROF||!univPrets().length)return;
  var l=[];
  if(!examsAVenir().some(function(x){return univDe(x.matiere)===UNIV;}))
    l.push(["b-hub-exam","Ajoute tes examens","La séance du jour préparera le plus proche.",function(){examAjouter("hub",{type:"cc"});}]);
  if(AG.mcp&&!PROF.agenda&&univAgenda())
    l.push(["b-hub-agenda","Relie l'agenda de ton école","Tes cours du jour et les examens annoncés s'afficheront ici.",function(){agRelier("hub");}]);
  iphDepart(l);  /* app iPhone : les rappels (12k) */
  if(!l.length)return;
  box.appendChild(el("h2",null,"Pour bien démarrer"));
  var g=el("div","group");
  l.forEach(function(x){var b=bigBtn(x[1],x[2],false,x[3]);b.id=x[0];g.appendChild(b);});
  box.appendChild(g);
}
function goBack(){if(BACK==="plan"&&PL.k&&MATS[PL.k]){openPlan(PL.k);}else if(BACK==="carnet"){renderCarnet();show("carnet");}else if(BACK==="lire"&&alExam()){openLire(AL.id);}else if(BACK==="chap"&&chapTh()){openChap(chapTh());}else if(BACK==="hub"){renderHub();show("hub");}else if(BACK==="qcm"){openQcm();}else if(BACK==="caslist"){openCasList();}else{renderHome();show("home");}}

/* Conseils de première séance : affichés une fois, jusqu'à « Compris » ou la question suivante */
function tipsQ(){$("tip-q").hidden=!(S&&S.srs&&!TIPS.q);}
function tipsFb(){
  if(!$("tip-q").hidden){TIPS.q=1;saveTips();}
  $("tip-q").hidden=true;
  if(TIPS.fb){$("tip-fb").hidden=true;return;}
  $("tip-fb-t").textContent=nb("Lis l'explication et sa source : c'est là que tu apprends. La ligne « Prochaine révision » te dit quand la question reviendra."+(aiOn()?" Pas clair ? « Explique-moi simplement » demande à Claude.":""));
  $("tip-fb").hidden=false;
}
function tipsNext(){if(!$("tip-fb").hidden){TIPS.fb=1;saveTips();}$("tip-fb").hidden=true;}

/* Bilan d'une séance du jour : le thème le plus raté du premier coup, avec une série pour le reprendre */
function weakTheme(){
  var first={},by={},best=null;
  S.ans.forEach(function(a){
    if(first.hasOwnProperty(a.id))return;
    first[a.id]=a.ok;
    var x=by[a.th]||(by[a.th]={n:0,ko:0});x.n++;if(!a.ok)x.ko++;
  });
  THEMES.forEach(function(t){
    var x=by[t.k];if(!x||!x.ko)return;
    if(!best||x.ko>best.ko||(x.ko===best.ko&&x.ko/x.n>best.ko/best.n))best={t:t,ko:x.ko,n:x.n};
  });
  return best;
}
function renderWeak(){
  var box=$("r-weak");clear(box);box.hidden=true;
  if(!S||!S.srs||!MAT.ready)return;
  var w=weakTheme();if(!w)return;
  var list=pool().filter(function(x){return x.th===w.t.k;});
  box.appendChild(el("h2",null,"Point faible du jour"));
  box.appendChild(bigBtn("Reprendre : "+w.t.n,w.ko+" sur "+w.n+" ratée"+(w.ko>1?"s":"")+" du premier coup dans cette séance. Série de "+list.length+" questions sur ce thème pour consolider.",false,function(){start(shuffle(list),w.t.n);}));
  box.hidden=false;
}

$("b-onb-next").addEventListener("click",function(){if(ONB.i<ONB.steps.length-1){ONB.i++;renderOnb();try{window.scrollTo(0,0);}catch(e){}}else{closeOnb(true);}});
$("b-onb-prev").addEventListener("click",function(){if(ONB.i>0){ONB.i--;renderOnb();}});
$("b-onb-skip").addEventListener("click",function(){closeOnb(false);});
$("b-guide").addEventListener("click",function(){openOnb("prof","guide");});
$("b-tip-q").addEventListener("click",function(){TIPS.q=1;saveTips();$("tip-q").hidden=true;});
$("b-tip-fb").addEventListener("click",function(){TIPS.fb=1;saveTips();$("tip-fb").hidden=true;});

/* Démarrage : la dernière matière ouverte, puis « Aujourd'hui ». L'accueil (création du profil) ne s'ouvre que
   s'il n'y a de profil ni ici ni sur le compte : avec un compte, on attend sa réponse (profilCompte) avant de décider. */
if(APP.vierge&&!MATS_ORDER.length)crDemarrer();  /* v13 : Maitrise, première configuration (12l) */
else{
  univDemarrer();  /* univers et matière (08b) */
  if(PROF&&examMigrer())save(KPROF,PROF);
  examSync();
  if(PROF||(window.claude&&window.claude.use)){renderHub();show("hub");}
  else if(APP.vierge){profilSave("");renderHub();show("hub");}  /* Maitrise : son accueil est la création de l'univers */
  else{openOnb("hub","creation");}
}
agInit();
iphDemarrer();  /* app iPhone : widgets, rappels, copie de secours (12k) */
