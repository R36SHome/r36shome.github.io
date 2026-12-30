// Combinação por ID: nunca perde uma alteração local ao consultar o GitHub.
(() => {
  const samePost=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
  const byId=list=>new Map(list.map(p=>[p.id,p]));
  function reconcile(base,local,remote,unresolved=[]){
    const b=byId(base),l=byId(local),r=byId(remote),old=new Set(unresolved);
    const conflicts=[],result=[];
    const ids=new Set([...local.map(p=>p.id),...remote.map(p=>p.id),...base.map(p=>p.id)]);
    for(const id of ids){
      const before=b.get(id),draft=l.get(id),live=r.get(id);
      const localChanged=!samePost(draft,before),remoteChanged=!samePost(live,before);
      if(samePost(draft,live)){if(live)result.push(live);continue}
      if(old.has(id)||(localChanged&&remoteChanged)){
        conflicts.push(id);if(draft)result.push(draft);continue;
      }
      const chosen=localChanged?draft:live;if(chosen)result.push(chosen);
    }
    const resultMap=byId(result);
    if(!conflicts.length&&result.length===remote.length&&remote.every(p=>samePost(p,resultMap.get(p.id))))return {posts:remote.slice(),conflicts:[]};
    return {posts:result,conflicts};
  }
  function postStatus(p,remote,conflicts){
    const id=(p||remote).id;
    if(conflicts.includes(id))return "conflict";
    if(!p)return "deleted";
    if(!remote)return "draft";
    return samePost(p,remote)?"published":"changed";
  }
  // O repositório e o site são fontes distintas. Compare o conteúdo, não a data.
  function deliveryStatus(state,githubConfirmed,siteMap,remote){
    if(state!=="published")return state;
    if(!githubConfirmed)return "known";
    if(!siteMap)return "unverified";
    return samePost(remote,siteMap.get(remote.id))?"published":"awaiting";
  }
  function deliveryDiff(repository,site){
    const repo=byId(repository),online=byId(site);
    const pending=repository.filter(p=>!samePost(p,online.get(p.id))).length;
    const removed=site.filter(p=>!repo.has(p.id)).length;
    const orderChanged=!pending&&!removed&&repository.some((p,i)=>p.id!==site[i]?.id);
    return {pending,removed,orderChanged,match:!pending&&!removed&&!orderChanged};
  }
  window.R36SAdminSync={samePost,byId,reconcile,postStatus,deliveryStatus,deliveryDiff};
})();
