const {esc,http,image,normalizeList,dateLabel,parseFile,types}=window.R36SCatalog;
let ports=[];
let catalogState="loading",catalogRefresh=null,lastCatalogRefresh=0;
const $=id=>document.getElementById(id);
const categories=["Todos",...types.filter(t=>t!=="Outros"),"PortMaster","ArcherOS","Outros"];
let category="Todos",savedOnly=false,favs=new Set();
try{favs=new Set(JSON.parse(localStorage.getItem("r36shome-favs-v2")||"[]"))}catch{}
const cover=(p,modal=false)=>`<div class="cover ${!p.cover?"cover-fallback":""} ${modal?"modal-cover":""}">${p.cover?`<img class="cover-image" src="${esc(image(p.cover))}" alt="Capa de ${esc(p.name)}" loading="lazy">`:`<span class="tile-letter">${esc(p.name.slice(0,2))}</span>`}<span class="card-tag">${esc(p.tag||p.type)}</span>${modal?"":`<button class="fav ${favs.has(p.id)?"active":""}" data-fav="${esc(p.id)}" aria-label="${favs.has(p.id)?"Remover dos":"Adicionar aos"} favoritos" aria-pressed="${favs.has(p.id)}">${favs.has(p.id)?"♥":"♡"}</button>`}</div>`;
const urlButton=p=>http(p.url)?`<a class="btn primary" target="_blank" rel="noopener noreferrer" href="${esc(http(p.url))}"><span class="download-icon">↓</span> Download</a>`:`<button class="btn subtle" disabled>Em breve</button>`;
const meta=p=>`<div class="card-meta">${[p.platform,p.genre,p.version,p.size].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join("")}</div>`;
function render(){
  $("savedCount").textContent=ports.filter(p=>favs.has(p.id)).length;
  $("filters").innerHTML=categories.map(c=>`<button class="tab ${c===category?"selected":""}" aria-pressed="${c===category}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
  const query=$("search").value.toLowerCase().trim(), sort=$("sort").value;
  let list=ports.filter(p=>(category==="Todos"||p.type===category||p.platform===category)&&(!savedOnly||favs.has(p.id))&&(!query||[p.name,p.type,p.genre,p.origin,p.platform,p.desc,p.version].join(" ").toLowerCase().includes(query)));
  if(sort==="newest")list.sort((a,b)=>b.date.localeCompare(a.date));
  if(sort==="az"||sort==="za")list.sort((a,b)=>a.name.localeCompare(b.name,"pt-BR")*(sort==="az"?1:-1));
  $("resultCount").textContent=catalogState==="loading"?"Carregando catálogo…":catalogState==="error"?"Catálogo indisponível":(savedOnly?"Favoritos · ":"")+list.length+(list.length===1?" item":" itens");
  $("clearFavorites").hidden=!savedOnly;
  $("empty").hidden=!!list.length;
  $("emptyTitle").textContent=catalogState==="loading"?"Carregando ports":catalogState==="error"?"Não foi possível carregar o catálogo":ports.length===0?"Em breve, novos ports":savedOnly?"Nenhum favorito encontrado":"Nenhum port encontrado";
  $("emptyText").textContent=catalogState==="loading"?"Buscando as publicações mais recentes.":catalogState==="error"?"Verifique a conexão e tente novamente.":ports.length===0?"O catálogo está sendo preparado. Volte em breve para conferir as novas postagens.":savedOnly?"Adicione seus ports favoritos para encontrá-los aqui.":"Tente pesquisar outro nome ou mudar os filtros.";
  $("reset").hidden=catalogState==="loading"||(catalogState==="ready"&&ports.length===0);
  $("reset").textContent=catalogState==="error"?"Tentar novamente":"Limpar filtros";
  $("cards").innerHTML=list.map(p=>`<article class="port-card">${cover(p)}<div class="card-body">${meta(p)}<h3>${esc(p.name)}</h3>${p.date?`<small class="post-date">Publicado em ${dateLabel(p.date)}</small>`:""}<p>${esc(p.desc)}</p><div class="card-bottom">${urlButton(p)}<button class="details" data-detail="${esc(p.id)}">Detalhes</button></div></div></article>`).join("");
}
function choose(cat){category=cat;savedOnly=false;render()}
function detail(id){const p=ports.find(x=>x.id===id);if(!p)return;$("detailContent").innerHTML=cover(p,true)+`<div class="detail-body">${meta(p)}<h2>${esc(p.name)}</h2>${p.origin?`<p class="post-date">Publicado por ${esc(p.origin)}${p.date?" · "+dateLabel(p.date):""}</p>`:""}<p class="post-description">${esc(p.desc)}</p>${p.notes?`<div class="detail-notice"><strong>Instalação e informações</strong><p class="post-description">${esc(p.notes)}</p></div>`:""}${urlButton(p)}</div>`;$("detail").showModal()}
document.addEventListener("click",e=>{
let el=e.target.closest("[data-cat]");if(el){choose(el.dataset.cat);return}
el=e.target.closest("[data-nav]");if(el){choose(el.dataset.nav);$("nav").classList.remove("open");$("menuButton").setAttribute("aria-expanded","false");return}
el=e.target.closest("[data-fav]");if(el){const n=el.dataset.fav;if(favs.has(n))favs.delete(n);else favs.add(n);try{localStorage.setItem("r36shome-favs-v2",JSON.stringify([...favs]))}catch{}render();return}
el=e.target.closest("[data-detail]");if(el)detail(el.dataset.detail);
});
$("search").addEventListener("input",render);$("sort").addEventListener("change",render);
$("savedButton").addEventListener("click",()=>{savedOnly=true;category="Todos";$("search").value="";render();$("catalogo").scrollIntoView()});
$("clearFavorites").addEventListener("click",()=>{savedOnly=false;render()});
$("reset").addEventListener("click",()=>{if(catalogState==="error"){loadCatalog();return}$("search").value="";choose("Todos")});
$("menuButton").addEventListener("click",()=>{const open=$("nav").classList.toggle("open");$("menuButton").setAttribute("aria-expanded",String(open))});
$("nav").querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{$("nav").querySelectorAll("a").forEach(a=>a.classList.toggle("active",a===link));$("nav").classList.remove("open");$("menuButton").setAttribute("aria-expanded","false")}));
$("closeDetail").addEventListener("click",()=>$("detail").close());$("detail").addEventListener("click",e=>{if(e.target===$("detail"))$("detail").close()});
render();
loadCatalog();

// Busca o arquivo mais recente sem reutilizar a cópia do navegador ou CDN.
// O carregamento dinâmico por script é usado apenas no modo offline (file://).
function loadOffline(){
  return new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src="posts.js";
    script.onload=()=>{script.remove();if(!Array.isArray(window.R36S_POSTS)){reject(new Error("Catálogo inválido"));return}resolve(normalizeList(window.R36S_POSTS))};
    script.onerror=()=>{script.remove();reject(new Error("Catálogo indisponível"))};
    document.head.appendChild(script);
  });
}
async function fetchPublished(){
  if(location.protocol==="file:")return await loadOffline();
  const url=new URL("posts.js",location.href);url.searchParams.set("fresh",String(Date.now()));
  const response=await fetch(url.href,{cache:"no-store",credentials:"same-origin"});
  if(!response.ok)throw new Error("Falha HTTP "+response.status);
  return parseFile(await response.text());
}
function loadCatalog(){
  if(catalogRefresh)return catalogRefresh;
  const alreadyReady=catalogState==="ready";
  if(!alreadyReady){catalogState="loading";render();}
  catalogRefresh=(async()=>{
    try{ports=await fetchPublished();catalogState="ready";lastCatalogRefresh=Date.now();render();}
    catch{catalogState=alreadyReady?"ready":"error";lastCatalogRefresh=Date.now();render();}
    finally{catalogRefresh=null;}
  })();
  return catalogRefresh;
}
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState==="visible"&&location.protocol!=="file:"&&Date.now()-lastCatalogRefresh>20000)loadCatalog();
});
window.addEventListener("pageshow",event=>{if(event.persisted&&location.protocol!=="file:")loadCatalog();});
