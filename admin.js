const {esc,http,image,normalize,normalizeList,dateLabel,dataFile,parseFile,types,platforms}=window.R36SCatalog;
const $=id=>document.getElementById(id);
const published=normalizeList(window.R36S_POSTS);
const storageKey="r36shome-admin-draft-v11";
const signature=dataFile(published);
let posts=published.slice(), editing=null, uploaded="", imageRequest=0, dirty=false;
let stored=null;
function status(text,error=false){$("status").textContent=text;$("status").classList.toggle("error",error)}
try { stored=JSON.parse(localStorage.getItem(storageKey)||"null"); } catch {}
if(stored && stored.base===signature && Array.isArray(stored.posts)){posts=normalizeList(stored.posts);dirty=dataFile(posts)!==signature;}
else if(stored && Array.isArray(stored.posts)&&dataFile(normalizeList(stored.posts))!==signature){status("Há um rascunho antigo. A versão publicada mudou; o painel carregou o catálogo mais recente. Importe o seu backup caso queira recuperar o rascunho anterior.");}
function stash(){
  dirty=dataFile(posts)!==signature;
  try{localStorage.setItem(storageKey,JSON.stringify({base:signature,posts}));return true}
  catch{status("Rascunho salvo apenas nesta sessão: o armazenamento local está indisponível ou cheio. Exporte o catálogo antes de fechar.",true);return false}
}
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
for(const v of types)$("type").add(new Option(v,v));for(const v of platforms)$("platform").add(new Option(v,v));
const keys=["name","type","platform","genre","origin","version","size","date","tag","desc","url","notes"];
function collect(){const obj={id:editing||"preview",cover:$("coverUrl").value.trim()||uploaded};for(const key of keys)obj[key]=$(key).value;return obj}
function preview(){const p=collect(),cov=image(p.cover);$("preview").innerHTML=`<div class="cover ${cov?"":"cover-fallback"}">${cov?`<img class="cover-image" src="${esc(cov)}" alt="Prévia da capa">`:`<span class="tile-letter">${esc((p.name||"R36S").slice(0,2))}</span>`}<span class="card-tag">${esc(p.tag||p.type)}</span></div><div class="card-body"><div class="card-meta">${[p.platform,p.genre,p.version,p.size].filter(Boolean).map(v=>`<span>${esc(v)}</span>`).join("")}</div><h3>${esc(p.name||"Título da postagem")}</h3><small class="post-date">${esc(dateLabel(p.date))}</small><p class="post-description">${esc(p.desc||"A descrição será exibida aqui.")}</p><span class="btn primary">↓ Download</span></div>`}
function renderList(){
  $("postCount").textContent=posts.length;
  $("postList").innerHTML=posts.length?posts.map(p=>`<div class="post-row">${p.cover?`<img class="post-thumb" src="${esc(image(p.cover))}" alt="">`:`<span class="post-thumb">${esc(p.name.slice(0,2))}</span>`}<div class="post-info"><strong>${esc(p.name)}</strong><small>${esc(p.platform)} · ${esc(p.type)}${p.version?" · "+esc(p.version):""}</small></div><div class="post-actions"><button data-edit="${esc(p.id)}" type="button">Editar</button><button class="delete" data-delete="${esc(p.id)}" type="button">Excluir</button></div></div>`).join(""):`<div class="empty-list">Nenhuma postagem cadastrada. Preencha o formulário para criar a primeira.</div>`;
  $("draftHint").textContent=dirty?"Há alterações locais. Exporte o catálogo para publicá-las.":"Catálogo publicado carregado. Nenhuma alteração local.";
}
function resetForm(){imageRequest++;editing=null;uploaded="";$("postForm").reset();$("type").value="Jogos";$("platform").value="Arch R";$("date").value=today();$("fileInfo").textContent="PNG, JPG ou WebP";$("formTitle").textContent="Nova postagem";$("submit").textContent="Salvar postagem";$("cancelEdit").hidden=true;preview()}
function edit(p){resetForm();editing=p.id;for(const k of keys)$(k).value=p[k]||"";if(p.cover.startsWith("data:")){uploaded=p.cover;$("fileInfo").textContent="Capa atual carregada"}else $("coverUrl").value=p.cover;$("formTitle").textContent="Editar postagem";$("submit").textContent="Salvar alterações";$("cancelEdit").hidden=false;preview();$("formTitle").scrollIntoView({behavior:"smooth",block:"center"})}
function changeList(){const ok=stash();renderList();return ok}
$("postForm").addEventListener("input",preview);
$("coverUrl").addEventListener("input",()=>{if($("coverUrl").value.trim()){imageRequest++;uploaded="";$("fileInfo").textContent="Usando o link da capa";$("coverFile").value="";}preview()});
$("coverFile").addEventListener("change",async()=>{
  const file=$("coverFile").files[0];if(!file)return;
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>20*1024*1024){status("Selecione uma imagem PNG, JPG ou WebP com até 20 MB.",true);$("coverFile").value="";return}
  const request=++imageRequest, url=URL.createObjectURL(file);
  try{const img=new Image();img.src=url;await img.decode();if(request!==imageRequest)return;const canvas=document.createElement("canvas");const scale=Math.min(1,850/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));const ctx=canvas.getContext("2d");ctx.fillStyle="#08111f";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);let quality=.84;let encoded=canvas.toDataURL("image/jpeg",quality);while(encoded.length>300000&&quality>.25){quality-=.1;encoded=canvas.toDataURL("image/jpeg",quality)}
    if(!image(encoded))throw new Error("Imagem muito grande. Tente outra imagem.");
    uploaded=encoded;$("coverUrl").value="";$("fileInfo").textContent=file.name+" · capa otimizada";preview();status("Imagem preparada.")
  }catch(e){if(request===imageRequest)status("Não foi possível carregar a imagem. "+e.message,true)}
  finally{URL.revokeObjectURL(url)}
});
$("removeCover").addEventListener("click",()=>{imageRequest++;uploaded="";$("coverUrl").value="";$("coverFile").value="";$("fileInfo").textContent="PNG, JPG ou WebP";preview()});
$("postForm").addEventListener("submit",e=>{
  e.preventDefault();const raw=collect();if(!http(raw.url)){status("Informe um link de download HTTP ou HTTPS válido.",true);return}if(raw.cover&&!image(raw.cover)){status("Informe um endereço de imagem válido ou envie uma imagem.",true);return}
  raw.id=editing||("post-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8));
  const p=normalize(raw);if(!p||!p.desc){status("Preencha o título e a descrição.",true);return}
  const i=posts.findIndex(x=>x.id===p.id);if(i>=0)posts[i]=p;else posts.unshift(p);
  const saved=changeList();resetForm();if(saved)status(i>=0?"Postagem atualizada no rascunho.":"Postagem criada no rascunho. Exporte para publicar.");
});
$("postList").addEventListener("click",e=>{const editBtn=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(editBtn){const p=posts.find(x=>x.id===editBtn.dataset.edit);if(p)edit(p)}else if(del){const p=posts.find(x=>x.id===del.dataset.delete);if(p&&confirm("Excluir \""+p.name+"\" do catálogo?")){posts=posts.filter(x=>x.id!==p.id);if(editing===p.id)resetForm();if(changeList())status("Postagem excluída do rascunho. Exporte para atualizar o site.")}}});
$("newPost").addEventListener("click",()=>{resetForm();$("name").focus()});$("cancelEdit").addEventListener("click",resetForm);
$("restore").addEventListener("click",()=>{if(!confirm("Descartar alterações locais e recarregar o catálogo que acompanha esta página?"))return;posts=published.slice();resetForm();if(changeList())status("Catálogo publicado recarregado.")});
$("export").addEventListener("click",()=>{const data=dataFile(posts);let blob=new Blob([data],{type:"text/javascript;charset=utf-8"});let url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="posts.js";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);status("Catálogo exportado. Envie o arquivo posts.js para a raiz do repositório do GitHub e faça o commit.")});
$("import").addEventListener("change",async()=>{const f=$("import").files[0];if(!f)return;try{const result=parseFile(await f.text());if(confirm("Substituir o rascunho por "+result.length+" postagem(ns) do arquivo?")){posts=result;resetForm();if(changeList())status("Catálogo importado.")}}catch(e){status("Arquivo inválido: "+e.message,true)}finally{$("import").value=""}});
resetForm();renderList();
