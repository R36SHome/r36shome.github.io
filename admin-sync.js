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
  window.R36SAdminSync={samePost,byId,reconcile,postStatus};
})();
