const {esc,http,image,normalize,normalizeList,dateLabel,dataFile,parseFile,types,platforms}=window.R36SCatalog;
const $=id=>document.getElementById(id);
const {samePost,byId,reconcile,postStatus,deliveryStatus,deliveryDiff}=window.R36SAdminSync;
let published=normalizeList(window.R36S_POSTS);
const storageKey="r36shome-admin-draft-v11";
let signature=dataFile(published);
let posts=published.slice(), editing=null, uploaded="", imageRequest=0, dirty=false, formTouched=false;
let conflicts=[],syncing=false,syncConfirmed=false,lastSync=0,publishing=false;
const offline=location.protocol==="file:";
const officialSite=location.protocol==="https:"&&["r36shome.github.io","r36shome.pages.dev"].includes(location.hostname);
const cloudflareSite=officialSite&&location.hostname==="r36shome.pages.dev";
if(cloudflareSite){$("deploymentLink").href="https://dash.cloudflare.com/?to=/:account/pages/view/r36shome";$("deploymentLink").textContent="Ver implantação na Cloudflare";}
let siteCatalog=null,siteBusy=false,siteChecked=0,siteFailed=false;
function status(text,error=false){$("status").textContent=text;$("status").classList.toggle("error",error)}
try{
  const stored=JSON.parse(localStorage.getItem(storageKey)||"null");
  if(stored&&typeof stored.base==="string"&&Array.isArray(stored.posts)){
    const base=parseFile(stored.base),draft=normalizeList(stored.posts);
    // A versão anterior do painel já guardava a base do rascunho. Preserve-a na migração.
    if(!offline){
      published=base;signature=dataFile(base);posts=draft;
      conflicts=Array.isArray(stored.conflicts)?stored.conflicts.filter(id=>typeof id==="string"):[];
    }else{
      const m=reconcile(base,draft,published,Array.isArray(stored.conflicts)?stored.conflicts:[]);
      posts=m.posts;conflicts=m.conflicts;
    }
  }
}catch{status("Não foi possível recuperar um rascunho anterior. O catálogo disponível foi carregado.",true)}
function refreshDirty(){
  const remote=byId(published);
  const local=byId(posts);
  conflicts=conflicts.filter(id=>!samePost(local.get(id),remote.get(id)));
  dirty=posts.length!==published.length||posts.some(p=>!samePost(p,remote.get(p.id)));
}
refreshDirty();
function stash(){
  refreshDirty();
  try{localStorage.setItem(storageKey,JSON.stringify({base:signature,pageBase:signature,posts,conflicts}));return true}
  catch{status("Rascunho salvo apenas nesta sessão: o armazenamento local está indisponível ou cheio. Exporte o catálogo antes de fechar.",true);return false}
}
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
for(const v of types)$("type").add(new Option(v,v));for(const v of platforms)$("platform").add(new Option(v,v));
const keys=["name","type","platform","genre","origin","version","size","date","tag","desc","url","notes"];
function collect(){const obj={id:editing||"preview",cover:$("coverUrl").value.trim()||uploaded};for(const key of keys)obj[key]=$(key).value;return obj}
function preview(){const p=collect(),cov=image(p.cover);$("preview").innerHTML=`<div class="cover ${cov?"":"cover-fallback"}">${cov?`<img class="cover-image" src="${esc(cov)}" alt="Prévia da capa">`:`<span class="tile-letter">${esc((p.name||"R36S").slice(0,2))}</span>`}<span class="card-tag">${esc(p.tag||p.type)}</span></div><div class="card-body"><div class="card-meta">${[p.platform,p.genre,p.version,p.size].filter(Boolean).map(v=>`<span>${esc(v)}</span>`).join("")}</div><h3>${esc(p.name||"Título da postagem")}</h3><small class="post-date">${esc(dateLabel(p.date))}</small><p class="post-description">${esc(p.desc||"A descrição será exibida aqui.")}</p><span class="btn primary">↓ Download</span></div>`}
const labels={published:"Disponível no site",awaiting:"No GitHub · aguardando site",unverified:"No GitHub · site não verificado",known:"Versão conhecida",draft:"Novo rascunho",changed:"Alterações pendentes",deleted:"Exclusão pendente",conflict:"Conflito"};
function renderList(){
  const live=byId(published),local=byId(posts);
  const rows=[...posts.map(p=>({p,remote:live.get(p.id)})),...published.filter(p=>!local.has(p.id)).map(remote=>({p:null,remote}))];
  const counts=Object.fromEntries(Object.keys(labels).map(key=>[key,0]));
  const siteMap=siteCatalog===null?null:byId(siteCatalog);
  $("postCount").textContent=posts.length;
  $("postList").innerHTML=rows.length?rows.map(({p,remote})=>{
    const item=p||remote,state=deliveryStatus(postStatus(p,remote,conflicts),syncConfirmed,siteMap,remote);counts[state]++;
    const badge=labels[state];
    const actions=p?`<button data-edit="${esc(item.id)}" type="button">Editar</button><button class="delete" data-delete="${esc(item.id)}" type="button">Excluir</button>`:`<button data-undo="${esc(item.id)}" type="button">Desfazer</button>`;
    const remoteSummary=remote?`${remote.name} · ${remote.platform} · ${remote.type}${remote.version?" · "+remote.version:""}`:"Postagem removida no GitHub";
    return `<div class="post-row ${!p?"pending-delete":""} ${state==="conflict"?"has-conflict":""}">${item.cover?`<img class="post-thumb" src="${esc(image(item.cover))}" alt="">`:`<span class="post-thumb">${esc(item.name.slice(0,2))}</span>`}<div class="post-info"><strong>${esc(item.name)}</strong><small>${esc(item.platform)} · ${esc(item.type)}${item.version?" · "+esc(item.version):""}</small><span class="post-state ${state}">${badge}</span></div><div class="post-actions">${actions}</div>${state==="conflict"?`<div class="conflict-detail">O GitHub e seu rascunho foram alterados. GitHub: ${esc(remoteSummary)}. <a href="https://github.com/R36SHome/r36shome.github.io/blob/main/posts.js" target="_blank" rel="noopener noreferrer">Consultar arquivo</a></div><div class="conflict-actions"><button data-keep="${esc(item.id)}" type="button">Manter rascunho</button><button data-remote="${esc(item.id)}" type="button">Usar GitHub</button></div>`:""}</div>`;
  }).join(""):`<div class="empty-list">Nenhuma postagem cadastrada. Preencha o formulário para criar a primeira.</div>`;
  $("postStats").innerHTML=Object.entries(counts).filter(([,n])=>n>0).map(([state,n])=>`<span class="post-state ${state}">${n} · ${labels[state]}</span>`).join("");
  $("draftHint").textContent=conflicts.length?"Resolva os conflitos antes de publicar. Seus rascunhos foram preservados.":dirty?"Há alterações locais. Publique no GitHub ou exporte um backup.":syncConfirmed?"Catálogo sincronizado com o GitHub. Nenhuma alteração local.":"Catálogo local carregado. A versão remota ainda não foi confirmada.";
  $("publishDirect").disabled=publishing||syncing||conflicts.length>0||!dirty||offline;
  $("restore").disabled=publishing||syncing||(!dirty&&!formTouched&&!editing);
  $("syncNow").disabled=offline||syncing||publishing;
  renderSiteStatus();
}
function renderSiteStatus(){
  const el=$("siteState"),detail=$("siteDetail");
  $("checkSite").disabled=!officialSite||siteBusy;
  let message,state,description="";
  if(!officialSite){message="Verificação disponível no site oficial";state="error";description="Abra https://r36shome.pages.dev/admin.html ou https://r36shome.github.io/admin.html.";}
  else if(siteBusy){message="Verificando catálogo público…";state="loading";}
  else if(siteFailed){message="Não foi possível verificar o site";state="error";description="O catálogo do GitHub permanece intacto. Tente novamente.";}
  else if(siteCatalog===null){message="Aguardando verificação do site…";state="loading";}
  else if(!syncConfirmed){message="Site consultado · GitHub não confirmado";state="error";description="Sincronize o GitHub para comparar as duas versões.";}
  else {
    const diff=deliveryDiff(published,siteCatalog);
    if(diff.match){message="Catálogo atualizado no site";state="success";description=siteCatalog.length+" postagem(ns) confirmada(s) no catálogo público.";}
    else {message="Aguardando atualização do site";state="error";description=[diff.pending?diff.pending+" postagem(ns) nova(s) ou alterada(s) ainda não confirmada(s) no site.":"",diff.removed?diff.removed+" exclusão(ões) ainda não refletida(s).":"",diff.orderChanged?"A ordem do catálogo ainda está diferente.":""].filter(Boolean).join(" ")+" Não publique novamente só por causa deste atraso.";}
  }
  if(siteChecked&&!siteBusy)description+=(description?" ":"")+"Última verificação: "+new Date(siteChecked).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})+".";
  el.textContent=message;el.dataset.state=state;detail.textContent=description;
}
async function checkPublicSite(){
  if(!officialSite||siteBusy)return;
  siteBusy=true;renderSiteStatus();
  try{
    const url=new URL("posts.js",location.href);url.searchParams.set("fresh",String(Date.now()));
    const response=await fetch(url.href,{cache:"no-store",credentials:"same-origin",redirect:"error",signal:typeof AbortSignal!=="undefined"&&AbortSignal.timeout?AbortSignal.timeout(15000):undefined});
    if(!response.ok)throw new Error("HTTP "+response.status);
    const raw=await response.text();
    if(!/^\s*window\.R36S_POSTS\s*=/.test(raw))throw new Error("Catálogo público inválido");
    siteCatalog=parseFile(raw);siteFailed=false;
  }catch{siteCatalog=null;siteFailed=true;}
  finally{siteBusy=false;siteChecked=Date.now();renderList();}
}
function setSync(text,state){$("syncState").textContent=text;$("syncState").dataset.state=state}
function activeForm(){return !!editing||formTouched}
async function syncCatalog(manual=false){
  if(offline){setSync("Modo offline · catálogo local","error");return}
  if(syncing||publishing||$("publishDialog").open)return;
  if(activeForm()){
    if(manual)status("Salve ou cancele a edição em andamento antes de sincronizar.",true);
    return;
  }
  syncing=true;setSync("Sincronizando com o GitHub…","loading");renderList();
  try{
    const remote=await window.R36SGitHub.readCatalog();
    if(activeForm()||publishing||$("publishDialog").open){
      setSync("Sincronização adiada até finalizar a edição","error");return;
    }
    const m=reconcile(published,posts,remote.posts,conflicts);
    published=remote.posts;signature=remote.signature;posts=m.posts;conflicts=m.conflicts;syncConfirmed=true;
    stash();
    setSync("Sincronizado com o GitHub · "+new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}),"success");
    if(manual)status(conflicts.length?"Sincronização concluída. Resolva os conflitos indicados.":"Catálogo sincronizado. Seus rascunhos foram preservados.");
  }catch(e){
    setSync("Não foi possível sincronizar · catálogo local","error");
    if(manual)status(e.message||"Falha ao consultar o GitHub.",true);
    syncConfirmed=false;
  }finally{lastSync=Date.now();syncing=false;renderList();checkPublicSite()}
}
function resetForm(){imageRequest++;editing=null;uploaded="";formTouched=false;$("postForm").reset();$("type").value="Jogos";$("platform").value="ArcherOS";$("date").value=today();$("fileInfo").textContent="PNG, JPG ou WebP";$("formTitle").textContent="Nova postagem";$("submit").textContent="Salvar postagem";$("cancelEdit").hidden=true;preview()}
function edit(p){resetForm();editing=p.id;for(const k of keys)$(k).value=p[k]||"";if(p.cover.startsWith("data:")){uploaded=p.cover;$("fileInfo").textContent="Capa atual carregada"}else $("coverUrl").value=p.cover;$("formTitle").textContent="Editar postagem";$("submit").textContent="Salvar alterações";$("cancelEdit").hidden=false;preview();$("formTitle").scrollIntoView({behavior:"smooth",block:"center"})}
function changeList(){const ok=stash();renderList();return ok}
$("postForm").addEventListener("input",()=>{formTouched=true;preview();$("restore").disabled=false});
$("coverUrl").addEventListener("input",()=>{if($("coverUrl").value.trim()){imageRequest++;uploaded="";$("fileInfo").textContent="Usando o link da capa";$("coverFile").value="";}preview()});
$("coverFile").addEventListener("change",async()=>{
  const file=$("coverFile").files[0];if(!file)return;formTouched=true;
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>20*1024*1024){status("Selecione uma imagem PNG, JPG ou WebP com até 20 MB.",true);$("coverFile").value="";return}
  const request=++imageRequest, url=URL.createObjectURL(file);
  try{const img=new Image();img.src=url;await img.decode();if(request!==imageRequest)return;const canvas=document.createElement("canvas");const scale=Math.min(1,850/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));const ctx=canvas.getContext("2d");ctx.fillStyle="#08111f";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);let quality=.84;let encoded=canvas.toDataURL("image/jpeg",quality);while(encoded.length>300000&&quality>.25){quality-=.1;encoded=canvas.toDataURL("image/jpeg",quality)}
    if(!image(encoded))throw new Error("Imagem muito grande. Tente outra imagem.");
    uploaded=encoded;$("coverUrl").value="";$("fileInfo").textContent=file.name+" · capa otimizada";preview();status("Imagem preparada.")
  }catch(e){if(request===imageRequest)status("Não foi possível carregar a imagem. "+e.message,true)}
  finally{URL.revokeObjectURL(url)}
});
$("removeCover").addEventListener("click",()=>{formTouched=true;imageRequest++;uploaded="";$("coverUrl").value="";$("coverFile").value="";$("fileInfo").textContent="PNG, JPG ou WebP";preview()});
$("postForm").addEventListener("submit",e=>{
  e.preventDefault();if(publishing)return;const raw=collect();if(!http(raw.url)){status("Informe um link de download HTTP ou HTTPS válido.",true);return}if(raw.cover&&!image(raw.cover)){status("Informe um endereço de imagem válido ou envie uma imagem.",true);return}
  raw.id=editing||("post-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8));
  const p=normalize(raw);if(!p||!p.desc){status("Preencha o título e a descrição.",true);return}
  const i=posts.findIndex(x=>x.id===p.id);if(i>=0)posts[i]=p;else posts.unshift(p);
  resetForm();const saved=changeList();if(saved)status(i>=0?"Postagem atualizada no rascunho. Clique em Publicar no GitHub.":"Postagem criada no rascunho. Clique em Publicar no GitHub.");
});
$("postList").addEventListener("click",e=>{
  if(publishing)return;
  const btn=e.target.closest("button");if(!btn)return;
  const {edit:editId,delete:deleteId,undo,keep,remote}=btn.dataset;
  if(editId){const p=posts.find(x=>x.id===editId);if(p&&(!formTouched||confirm("Descartar a edição que ainda não foi salva?"))){edit(p);renderList()}return}
  const id=deleteId||undo||keep||remote;if(!id)return;
  const p=posts.find(x=>x.id===id),live=published.find(x=>x.id===id);
  if(deleteId&&p){
    if(!confirm("Excluir \""+p.name+"\" do catálogo?"))return;
    posts=posts.filter(x=>x.id!==id);if(editing===id)resetForm();
    if(changeList())status("Exclusão registrada no rascunho. Publique no GitHub para atualizar o site.");return;
  }
  if(keep){
    if(!confirm("Manter sua versão local desta postagem no próximo envio ao GitHub?"))return;
    conflicts=conflicts.filter(x=>x!==id);
  }else if(undo||remote){
    if(remote&&!confirm("Usar a versão do GitHub e descartar as alterações locais desta postagem?"))return;
    posts=posts.filter(x=>x.id!==id);if(live)posts.unshift(live);
    conflicts=conflicts.filter(x=>x!==id);
    if(editing===id)resetForm();
  }
  if(changeList())status("Rascunho atualizado.");
});
$("newPost").addEventListener("click",()=>{if(formTouched&&!confirm("Descartar a edição que ainda não foi salva?"))return;resetForm();renderList();$("name").focus()});
$("cancelEdit").addEventListener("click",()=>{resetForm();renderList()});
$("restore").addEventListener("click",()=>{
  if(!confirm("Descartar todos os rascunhos locais e voltar à última versão conhecida do GitHub?"))return;
  posts=published.slice();conflicts=[];resetForm();if(changeList())status("Rascunhos descartados.");syncCatalog();
});
$("syncNow").addEventListener("click",()=>syncCatalog(true));
$("checkSite").addEventListener("click",checkPublicSite);
$("export").addEventListener("click",()=>{const data=dataFile(posts);let blob=new Blob([data],{type:"text/javascript;charset=utf-8"});let url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="posts.js";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);status(conflicts.length?"Backup do rascunho exportado. Resolva os conflitos antes de enviar o arquivo ao GitHub.":"Catálogo exportado. Envie o arquivo posts.js para a raiz do repositório do GitHub e faça o commit.")});
$("import").addEventListener("change",async()=>{const f=$("import").files[0];if(!f)return;try{const result=parseFile(await f.text());if(confirm("Substituir o rascunho por "+result.length+" postagem(ns) do arquivo?")){posts=result;resetForm();if(changeList())status("Catálogo importado.")}}catch(e){status("Arquivo inválido: "+e.message,true)}finally{$("import").value=""}});
resetForm();renderList();

// Publicação direta — credenciais existem apenas durante a solicitação.
const publishDialog=$("publishDialog"),publishForm=$("publishForm"),publishError=$("publishError");
function showPublishError(msg){publishError.hidden=false;publishError.textContent=msg}
function hidePublishError(){publishError.hidden=true;publishError.textContent=""}
function closePublish(){if(!publishing){$("publishToken").value="";hidePublishError();publishDialog.close()}}
$("publishDirect").addEventListener("click",()=>{
  if(activeForm()){status("Salve ou cancele a edição em andamento antes de publicar.",true);return}
  if(conflicts.length||syncing||!dirty||offline)return;
  hidePublishError();$("publishToken").value="";
  $("publishSummary").textContent=posts.length+" postagem(ns) no catálogo final. A hospedagem pode demorar alguns minutos para exibir as alterações.";
  publishDialog.showModal()
});
$("cancelPublish").addEventListener("click",closePublish);
publishDialog.addEventListener("cancel",e=>{if(publishing)e.preventDefault();else $("publishToken").value=""});
publishDialog.addEventListener("close",()=>{$("publishToken").value="";hidePublishError()});
publishForm.addEventListener("submit",async e=>{
  e.preventDefault();if(publishing||syncing||conflicts.length||activeForm()||!dirty)return;
  let token=$("publishToken").value.trim();
  $("publishToken").value="";
  if(!token){showPublishError("Informe o token para publicar.");return}
  if(location.protocol!=="https:"&&location.hostname!=="localhost"&&location.hostname!=="127.0.0.1"){showPublishError("Abra o painel no endereço oficial HTTPS do R36SHome para publicar.");token="";return}
  publishing=true;renderList();hidePublishError();$("confirmPublish").disabled=true;$("cancelPublish").disabled=true;$("publishToken").disabled=true;
  $("confirmPublish").textContent="Enviando catálogo...";
  const snapshot=normalizeList(posts);
  try{
    const result=await window.R36SGitHub.publish(token,signature,snapshot);
    published=snapshot;signature=dataFile(published);conflicts=[];syncConfirmed=true;lastSync=Date.now();
    setSync("Catálogo salvo no GitHub · "+new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}),"success");
    const localSaved=stash();renderList();
    status((result.already?"O catálogo já está atualizado no GitHub.":"Catálogo gravado no GitHub. Aguarde a confirmação de disponibilidade no site abaixo.")+(localSaved?"":" Exporte uma cópia local se quiser manter um backup."));
    publishing=false;closePublish();checkPublicSite();
    $("status").scrollIntoView({behavior:"smooth",block:"center"});
  }catch(e){showPublishError(e instanceof Error?e.message:"Não foi possível concluir a publicação.")}
  finally{token="";publishing=false;$("confirmPublish").disabled=false;$("cancelPublish").disabled=false;$("publishToken").disabled=false;$("confirmPublish").textContent="Enviar e publicar";renderList()}
});

// Uma consulta inicial, ao retornar à aba e a cada dois minutos com a aba visível.
function autoSync(){if(document.visibilityState==="visible"&&Date.now()-lastSync>=60000)syncCatalog()}
document.addEventListener("visibilitychange",autoSync);
window.addEventListener("focus",autoSync);
if(!offline)setInterval(autoSync,120000);
function autoCheckSite(){
  const interval=siteCatalog!==null&&syncConfirmed&&deliveryDiff(published,siteCatalog).match?120000:30000;
  if(document.visibilityState==="visible"&&Date.now()-siteChecked>=interval)checkPublicSite();
}
if(officialSite){
  setInterval(autoCheckSite,15000);
  document.addEventListener("visibilitychange",autoCheckSite);
  window.addEventListener("focus",autoCheckSite);
  checkPublicSite();
}
syncCatalog();
