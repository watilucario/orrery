/* ---------- Navigation (v6) : cinq onglets en bas, barre du haut seulement quand elle sert ----------
   Onglets (#tabbar), toujours les mêmes : Aujourd'hui · Réviser · Agenda · Progrès · Profil. C'est le seul moyen de
   changer de rubrique : depuis la v6, plus de menu ☰ ni de ⌂ (un seul chemin par fonction).
   Barre du haut (#appbar), trois formes :
   - écran d'onglet ouvert par son onglet (hub, bach, agenda, evol, prof) : pas de barre, le titre est dans la page ;
   - écran dans une rubrique (matière, listes, résultats) : « ‹ » qui dit où il ramène ;
   - entraînement (quiz, exercice, simulation, série de calcul : focus) : ✕ pour quitter en gardant tout, et le titre ;
     pas d'onglets.
   Le titre n'est écrit dans la barre que si l'écran n'a pas de grand titre (h1) à lui.
   NAV : pour chaque écran, son titre, son onglet et retour() → [libellé, action] ou null (écran racine) ; sans() vrai :
   ni barre ni onglets (v13 : la première configuration de Maitrise, 12l).
   Quitter un écran en cours (✕) passe par navQuitter() : chrono arrêté, brouillon enregistré. Une série, un exercice ou
   une simulation en cours restent à reprendre depuis la matière ou « Aujourd'hui ».
   #menu ne sert plus qu'au choix de l'univers (pastille de « Aujourd'hui », 12g). */
var ECRAN="hub",NAV_PRE={home:"bach",evol:"tab",agenda:"tab",prof:"tab",lire:"hub",plan:"hub"};
function navMat(){return MAT?MAT.titre:"Matière";}
function navHome(){renderHome();show("home");}
function navHub(){renderHub();show("hub");}
function navRetourMat(){return [navMat(),navHome];}
function navRetourChap(){var th=chapTh();return [themeName(th),function(){openChap(th);}];}
var NAV={
  hub:{titre:"Aujourd'hui",onglet:"tab-hub"},
  bach:{titre:"Réviser",onglet:"tab-rev"},
  home:{titre:navMat,onglet:"tab-rev",retour:function(){
    return NAV_PRE.home==="recherche"?rchLien():NAV_PRE.home==="hub"?["Aujourd'hui",navHub]:NAV_PRE.home==="agenda"?["Agenda",function(){openAgenda("tab");}]:["Réviser",function(){renderBach();show("bach");}];}},
  /* v13.3 : la page d'un chapitre (08c, openChap) ; ses activités y ramènent (BACK, EXS.ret, CQ.ret, NAV_PRE.fiche) */
  chap:{titre:function(){return chapTh()?themeName(chapTh()):"Chapitre";},onglet:"tab-rev",retour:function(){return rchVia("chap")?rchLien():navRetourMat();}},
  cours:{titre:"Cours",onglet:"tab-rev",retour:navRetourMat},
  docs:{titre:"Modèles",onglet:"tab-rev",retour:function(){return rchVia("docs")?rchLien():navRetourMat();}},
  conslist:{titre:"Construire",onglet:"tab-rev",retour:navRetourMat},
  cons:{titre:function(){return CQ?CQ.c.t:"Construire";},focus:true,retour:function(){return CQ&&CQ.ret==="chap"&&chapTh()?navRetourChap():["Construire",openConsList];}},
  fiche:{titre:function(){return FI===SYN_K?"Fiche de synthèse":FI?themeName(FI):"Fiche";},onglet:"tab-rev",retour:function(){return NAV_PRE.fiche==="notes"?["Notes",openNotes]:NAV_PRE.fiche==="recherche"?rchLien():NAV_PRE.fiche==="plan"?["Plan du jour",function(){openPlan(PL.k);}]:NAV_PRE.fiche==="lire"?["À lire avant",function(){openLire(AL.id);}]:NAV_PRE.fiche==="cours"?["Cours",openCours]:NAV_PRE.fiche==="chap"&&chapTh()?navRetourChap():navRetourMat();}},
  qcm:{titre:"QCM",onglet:"tab-rev",retour:navRetourMat},
  caslist:{titre:"Cas guidés",onglet:"tab-rev",retour:function(){return rchVia("caslist")?rchLien():navRetourMat();}},
  quiz:{titre:function(){return S?S.label:"Quiz";},focus:true,retour:function(){return [navBackLab(),goBack];}},
  result:{titre:"Bilan",onglet:"tab-rev",retour:function(){return [navBackLab(),goBack];}},
  exlist:{titre:"Exercices rédigés",onglet:"tab-rev",retour:function(){return rchVia("exlist")?rchLien():navRetourMat();}},
  ex:{titre:function(){return EXS?EXS.e.t:"Exercice";},focus:true,retour:function(){var s=EXS&&EXS.e.id.indexOf("sim-")===0;return [s?"Résultat":EXS&&EXS.ret==="chap"&&chapTh()?themeName(chapTh()):"Exercices",leaveEx];}},
  simstart:{titre:"Simulation",onglet:"tab-rev",retour:navRetourMat},
  sim:{titre:"Simulation",focus:true,retour:function(){return [navMat(),function(){navQuitter("sim");navHome();}];}},
  simres:{titre:"Résultat",onglet:"tab-rev",retour:navRetourMat},
  drillstart:{titre:"Calcul mental",onglet:"tab-rev",retour:navRetourMat},
  drill:{titre:"Calcul mental",focus:true,retour:function(){return ["Calcul mental",function(){drStopT();openDrillStart();}];}},
  drillres:{titre:"Bilan",onglet:"tab-rev",retour:function(){return ["Calcul mental",openDrillStart];}},
  evol:{titre:"Progrès",onglet:"tab-evol",retour:function(){return NAV_PRE.evol==="home"?navRetourMat():NAV_PRE.evol==="hub"?["Aujourd'hui",navHub]:null;}},
  agenda:{titre:"Agenda",onglet:"b-agenda",retour:function(){return NAV_PRE.agenda==="hub"?["Aujourd'hui",navHub]:NAV_PRE.agenda==="home"?navRetourMat():null;}},
  prof:{titre:"Profil",onglet:"tab-prof"},
  packs:{titre:"Importer un cours",onglet:"tab-prof",retour:function(){return ["Profil",openProf];}},
  sauve:{titre:"Sauvegarde",onglet:"tab-prof",retour:function(){return ["Profil",openProf];}},
  creer:{titre:"Créer",focus:true,sans:function(){return CR.premier;},retour:function(){return [CR.depuis==="bach"?"Réviser":"Aujourd'hui",crQuitter];}},
  /* v16 : « À lire avant » un examen (12o) ; ce qui en part (fiche, série) y revient */
  plan:{titre:"Plan du jour",onglet:"tab-hub",retour:function(){return NAV_PRE.plan==="home"?navRetourMat():["Aujourd'hui",navHub];}},
  lire:{titre:"À lire avant",onglet:"tab-hub",retour:function(){return NAV_PRE.lire==="agenda"?["Agenda",function(){openAgenda("tab","ex");}]:NAV_PRE.lire==="home"?navRetourMat():["Aujourd'hui",navHub];}},
  carte:{titre:"Carte",onglet:"tab-hub",retour:function(){return ["Aujourd'hui",navHub];}},
  /* v17.1 : Recherche partout (12s), ouverte par le champ de Réviser ou la touche / ; y ramènent les écrans ouverts d'un résultat */
  recherche:{titre:"Recherche",onglet:"tab-rev",retour:function(){return ["Réviser",ouvrirReviser];}}
};
/* Libellé du retour après une série : là où elle a été lancée (BACK) */
function navBackLab(){return BACK==="plan"?"Plan du jour":BACK==="carnet"?"Carnet d'erreurs":BACK==="lire"?"À lire avant":BACK==="chap"&&chapTh()?themeName(chapTh()):BACK==="hub"?"Aujourd'hui":BACK==="qcm"?"QCM":BACK==="caslist"?"Cas guidés":navMat();}

/* Appelé par show() (03) à chaque changement d'écran */
function navMaj(id){
  var n=NAV[id]||null,bar=$("appbar"),tb=$("tabbar");
  if(n&&n.sans&&n.sans())n=null;
  ECRAN=id;menuFermer();rchRacine(id);
  if(!bar||!tb)return;
  if(!n){bar.hidden=true;document.body.classList.remove("barre");tb.hidden=true;document.body.classList.remove("onglets");return;}
  var r=n.retour?n.retour():null,f=!!n.focus,h1=$(id).querySelector("h1"),avec=!!(r||f);
  bar.hidden=!avec;document.body.classList.toggle("barre",avec);
  $("nav-titre").textContent=!h1?(typeof n.titre==="function"?n.titre():n.titre):"";
  var rb=$("nav-retour");rb.hidden=!r;rb.classList.toggle("quitter",f);
  if(r){$("nav-retour-lab").textContent=f?"":r[0];rb.setAttribute("aria-label",(f?"Quitter, retour : ":"Retour : ")+r[0]);}
  /* Onglets : pas pendant un entraînement en cours */
  tb.hidden=f;document.body.classList.toggle("onglets",!f);
  [].forEach.call(tb.querySelectorAll(".ong"),function(b){
    var a=b.id===n.onglet;b.classList.toggle("sel",a);
    if(a){b.setAttribute("aria-current","page");}else{b.removeAttribute("aria-current");}
  });
}
/* Quitter l'écran en cours sans rien perdre */
function navQuitter(id){
  if(id==="ex"&&EXS){
    if(EXS.aiCtl){try{EXS.aiCtl.abort();}catch(e){}}
    if(EXS.qa&&EXS.qa.ctl){try{EXS.qa.ctl.abort();}catch(e){}}
    stopTimer();if(!EXS.st.done)EXS.st.bro=$("ex-bro").value;saveEx();
  }
  if(id==="sim"&&SIM&&!SIM.sub){stopSimTimer();SIM.bro=$("sc-bro").value;saveSim();simQuitArm=false;}
  if(id==="drill")drStopT();
}
function navAller(fn){navQuitter(ECRAN);fn();}
$("nav-retour").addEventListener("click",function(){var n=NAV[ECRAN],r=n&&n.retour?n.retour():null;if(r)r[1]();});

/* ---------- Onglets ---------- */
function ouvrirReviser(){renderBach();show("bach");}
$("tab-hub").addEventListener("click",navHub);
$("tab-rev").addEventListener("click",ouvrirReviser);
$("tab-evol").addEventListener("click",function(){openEvol("tab");});
$("tab-prof").addEventListener("click",function(){openProf("tab");});

/* ---------- Choix de l'univers : un panneau, ouvert par la pastille de « Aujourd'hui » (12g) ---------- */
function menuOuvrir(){
  var m=$("menu");
  univPanneau();
  m.hidden=false;$("menu-voile").hidden=false;$("b-hub-univers").setAttribute("aria-expanded","true");
  try{$("menu-fermer").focus();}catch(e){}
}
function menuFermer(){
  var m=$("menu");if(!m||m.hidden)return;
  m.hidden=true;$("menu-voile").hidden=true;$("b-hub-univers").setAttribute("aria-expanded","false");
}
$("menu-fermer").addEventListener("click",function(){menuFermer();try{$("b-hub-univers").focus();}catch(e){}});
$("menu-voile").addEventListener("click",menuFermer);
document.addEventListener("keydown",function(e){
  var m=$("menu");if(m.hidden)return;
  if(e.key==="Escape"){menuFermer();try{$("b-hub-univers").focus();}catch(x){}return;}
  /* Tab reste dans le panneau tant qu'il est ouvert */
  if(e.key==="Tab"){
    var f=[].filter.call(m.querySelectorAll("button"),function(b){return !b.hidden&&b.offsetParent!==null;});
    if(!f.length)return;
    var i=f.indexOf(document.activeElement);
    if(e.shiftKey&&(i<=0)){e.preventDefault();f[f.length-1].focus();}
    else if(!e.shiftKey&&(i===-1||i===f.length-1)){e.preventDefault();f[0].focus();}
  }
});
