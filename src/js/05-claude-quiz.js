function resetAsk(){
  if(S&&S.ai&&S.ai.ctl){try{S.ai.ctl.abort();}catch(e){}}
  if(S){S.ai={turns:[],busy:false,ctl:null};}
  showAsk(false);$("aibox").hidden=true;clear($("aitext"));
  $("ainote").textContent="";$("b-stop").hidden=true;$("ainput").value="";
  $("b-explain").hidden=false;setAskBusy(false);
}
function setAskBusy(b){
  $("b-send").disabled=b;$("c-ex").disabled=b;$("c-why").disabled=b;$("b-explain").disabled=b;$("b-stop").hidden=!b;
}
function ctxText(it){
  var a=S.ans[S.ans.length-1],L=function(k){var pos;for(pos=0;pos<S.perm.length;pos++){if(S.perm[pos]===k)return String.fromCharCode(65+pos);}return "?";};
  var props=S.perm.map(function(k,pos){return String.fromCharCode(65+pos)+". "+it.o[k];}).join(" ; ");
  if(it.t==="associer"||it.t==="ordonner")return ["Thème : "+themeName(it.th),it.ctx?"Énoncé : "+it.ctx:"","Question ("+(it.t==="associer"?"relier deux colonnes":"remettre dans l'ordre")+") : "+it.q,
    "Réponse de l'élève : "+(a.txt||"")+" ("+(a.ok?"juste":"fausse")+")","Bonne réponse : "+bonneTexte(it),"Correction du cours : "+it.e,"Source : "+it.s].filter(function(x){return x;}).join("\n");
  return ["Thème : "+themeName(it.th),
    it.ctx?((it.cas?"Énoncé du cas : ":"Énoncé : ")+it.ctx):"",
    "Question : "+it.q,
    a.rl?"Question posée SANS les propositions (rappel de mémoire) : ne parle ni des autres choix ni d'une lettre"
      :"Propositions : "+props,
    a.rl?"Réponse de "+quiEleve()+", de mémoire et sans les choix : "+(a.txt?"« "+a.txt+" »":"il ne savait plus")+" ("+(a.ok?"juste, selon lui":"fausse")+")"
      :"Réponse de "+quiEleve()+" : "+L(a.pick)+". "+it.o[a.pick]+" ("+(a.ok?"juste":"fausse")+")",
    a.rl?"Bonne réponse : "+it.o[it.c]:"Bonne réponse : "+L(it.c)+". "+it.o[it.c],
    "Correction du cours : "+it.e,
    "Source : "+it.s].filter(function(x){return x;}).join("\n");
}
var ASK_ERR={
  rate_limited:"Trop de demandes d'affilée, ou limite d'usage atteinte. Réessaie dans un moment.",
  session_expired:"Ta session a expiré : reconnecte-toi à Claude puis recharge la page.",
  prompt_too_large:"La conversation est devenue trop longue. Passe à la question suivante.",
  refused:"Claude n'a pas pu répondre à cette demande. Reformule-la.",
  empty_completion:"Claude n'a rien répondu. Reformule ta demande.",
  upstream_error:"La réponse a été interrompue. Réessaie avec un bouton ci-dessus."
};
var ASK_GONE={not_granted:1,sampling_disabled:1,not_declared:1,capability_disabled:1,capability_removed:1,tools_unavailable:1};
function addBlock(cls,txt){var d=el("div",cls,txt);$("aitext").appendChild(d);return d;}
function ask(text,first){
  var ai=S.ai,it=S.list[S.i];
  if(!SAMPLE||!ai||ai.busy||!S.locked)return;
  var msg=first?askMessage(it,text):text;
  var turns=trimTurns(ai.turns).concat([{role:"user",content:msg}]);
  ai.busy=true;ai.ctl=(typeof AbortController!=="undefined")?new AbortController():null;
  setAskBusy(true);$("ainote").textContent="";$("aibox").hidden=false;$("b-explain").hidden=true;
  if(!first){addBlock("q","Toi : "+text);}
  var out=addBlock("wait","Je réfléchis…");
  var opts={modelTier:AI.niveau,effort:AI.effort,onText:function(u){out.className="";out.textContent=u.text;}};
  if(ai.ctl)opts.signal=ai.ctl.signal;
  if(!first)opts.cache=false;
  var mine=ai;
  SAMPLE(turns,opts).then(function(res){
    if(S.ai!==mine)return;
    out.className="";out.textContent=res.text;
    mine.turns=turns.concat([{role:"assistant",content:res.text}]);
    mine.busy=false;mine.ctl=null;setAskBusy(false);
    if(res.truncated)$("ainote").textContent="Réponse coupée : demande-moi la suite.";
  },function(e){
    if(S.ai!==mine)return;
    mine.busy=false;mine.ctl=null;setAskBusy(false);
    var code=e&&e.code;
    if(e&&e.text){out.className="";out.textContent=e.text;}else{out.parentNode&&out.parentNode.removeChild(out);}
    if(first&&!(e&&e.text))$("b-explain").hidden=false;
    if(code==="cancelled")return;
    if(ASK_GONE[code]){SAMPLE=null;showAsk(false);return;}
    $("ainote").textContent=ASK_ERR[code]||ASK_ERR.upstream_error;
  });
}
/* Premier message d'une explication : consignes, règles du thème, contexte, demande. Le même texte part vers Claude ou,
   sans l'aide de Claude, est copié pour une autre IA (12h, copieIa). */
function askMessage(it,demande){return INSTR+"\n\nRÈGLES DU COURS\n"+rulesFor(it.th,it.b)+"\n\nCONTEXTE DE LA QUESTION\n"+ctxText(it)+"\n\nDEMANDE\n"+demande;}
function askDemande(){
  var a=S.ans[S.ans.length-1];
  return "Explique-moi cette question simplement : pourquoi la bonne réponse est la bonne"+(a.ok?"":", et pourquoi la mienne était fausse")+". Termine par une astuce pour retenir.";
}
function askFirst(){ask(askDemande(),true);}

