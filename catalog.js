// Utilitários compartilhados entre a vitrine e o painel.
(() => {
  const esc = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const http = v => {
    try { const u = new URL(String(v || "").trim()); return ["https:", "http:"].includes(u.protocol) && !u.username && !u.password ? u.href : ""; }
    catch { return ""; }
  };
  const image = v => {
    const value = String(v || "").trim();
    return /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value) && value.length <= 550000 ? value : http(value);
  };
  const types = ["Jogos","Ferramentas","Temas","Pocket Native 3DS","Outros"];
  const platforms = ["ArcherOS","PortMaster","ArkOS","AmberELEC","DarkOS","ROCKNIX","R36S","Outros"];
  const limited = (v,n) => String(v ?? "").trim().slice(0,n);
  const normalize = p => {
    if (!p || typeof p !== "object") return null;
    const name = limited(p.name, 120);
    if (!name) return null;
    // Compatibilidade com catálogos e rascunhos salvos antes da mudança de nome.
    const system = /^arch[\s-]*r$/i.test(String(p.platform ?? "").trim()) ? "ArcherOS" : p.platform;
    return {id: limited(p.id,100) || name, name,
      type:types.includes(p.type)?p.type:"Outros", platform:platforms.includes(system)?system:"R36S",
      genre:limited(p.genre,70), origin:limited(p.origin,80), version:limited(p.version,40), size:limited(p.size,40),
      desc:limited(p.desc,1500), url:http(p.url), cover:image(p.cover), notes:limited(p.notes,6000),
      date:/^\d{4}-\d{2}-\d{2}$/.test(p.date||"")?p.date:"", tag:limited(p.tag,30)};
  };
  const normalizeList = list => {
    if (!Array.isArray(list)) return [];
    const used = new Set();
    return list.map(normalize).filter(p => p && !used.has(p.id) && used.add(p.id));
  };
  const dateLabel = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v.split("-").reverse().join("/") : "";
  const dataFile = list => "window.R36S_POSTS = " + JSON.stringify(normalizeList(list),null,2) + ";\n";
  const parseFile = raw => {
    const s = String(raw).trim().replace(/^window\.R36S_POSTS\s*=\s*/,"").replace(/;\s*$/,"");
    const data = JSON.parse(s);
    if(!Array.isArray(data)) throw new Error("O arquivo não contém um catálogo válido.");
    return normalizeList(data);
  };
  window.R36SCatalog={esc,http,image,normalize,normalizeList,dateLabel,dataFile,parseFile,types,platforms};
})();
