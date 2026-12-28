// R36SHome — publicação direta do catálogo. Nenhum token é persistido.
(() => {
  "use strict";
  const repo="R36SHome/r36shome.github.io";
  const api="https://api.github.com/repos/"+repo;
  const endpoint=api+"/contents/posts.js";
  const bytesToBase64=bytes=>{
    let binary="";
    for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return btoa(binary);
  };
  const decodeBase64=value=>{
    const bytes=Uint8Array.from(atob(String(value).replace(/\s+/g,"")),c=>c.charCodeAt(0));
    return new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  };
  const encodeBase64=value=>bytesToBase64(new TextEncoder().encode(value));
  const errors={
    401:"Token inválido ou expirado. Gere um novo token fine-grained.",
    403:"Acesso negado. Confira a validade do token e a permissão Contents: Read and write para o R36SHome.",
    404:"Arquivo ou repositório não encontrado. Verifique se o token tem acesso a R36SHome/r36shome.github.io.",
    409:"O catálogo foi alterado durante a publicação. Exporte um backup do rascunho e recarregue o painel antes de tentar novamente.",
    422:"O GitHub não aceitou a alteração do arquivo. Confira o tamanho do catálogo e as regras da branch main.",
    429:"O limite temporário do GitHub foi atingido. Aguarde e tente novamente."
  };
  async function request(url,token,{method="GET",accept="application/vnd.github+json",body}={}){
    let response;
    try{
      response=await fetch(url,{
        method,headers:{Accept:accept,...(token?{Authorization:"Bearer "+token}:{}),"X-GitHub-Api-Version":"2022-11-28",...(body?{"Content-Type":"application/json"}:{})},
        body:body?JSON.stringify(body):undefined,signal:typeof AbortSignal!=="undefined"&&AbortSignal.timeout?AbortSignal.timeout(25000):undefined,cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",redirect:"error"
      });
    }catch{throw new Error("Não foi possível conectar à API do GitHub. Confira a internet. Se a falha ocorreu ao enviar, verifique o repositório antes de repetir.");}
    if(!response.ok&& !token && [403,429].includes(response.status))throw new Error("Consulta pública temporariamente limitada pelo GitHub. Tente sincronizar mais tarde.");
    if(!response.ok)throw new Error(errors[response.status]||"O GitHub retornou um erro HTTP "+response.status+". Nenhum sucesso foi confirmado.");
    try{return await response.json()}catch{throw new Error("O GitHub retornou uma resposta inesperada. Confira o repositório antes de tentar outra vez.")}
  }
  async function readCatalog(token=""){
    const c=window.R36SCatalog;
    const file=await request(endpoint+"?ref=main",token,{accept:"application/vnd.github.object+json"});
    if(file.type!=="file"||!(/^[a-f0-9]{40}$/i.test(file.sha||"")))throw new Error("O arquivo posts.js remoto não pôde ser validado.");
    let encoded=file.content;
    if(file.encoding!=="base64"||!encoded){
      const blob=await request(api+"/git/blobs/"+file.sha,token);
      if(blob.encoding!=="base64"||typeof blob.content!=="string")throw new Error("O GitHub não disponibilizou o catálogo remoto em um formato válido.");
      encoded=blob.content;
    }
    let posts;
    try{posts=c.parseFile(decodeBase64(encoded))}catch{throw new Error("O catálogo remoto está em um formato inválido. Nenhum arquivo foi sobrescrito.")}
    return {sha:file.sha,posts,signature:c.dataFile(posts)};
  }
  async function publish(token,baseline,posts){
    const c=window.R36SCatalog;
    if(typeof token!=="string"||!/^github_pat_[A-Za-z0-9_]+$/.test(token))throw new Error("Informe um token fine-grained do GitHub (começa com github_pat_).");
    const payload=c.dataFile(posts);
    if(new TextEncoder().encode(payload).length>15*1024*1024)throw new Error("Catálogo muito grande para publicação pelo painel. Use URLs públicas para as capas ou a exportação manual.");
    const remote=await readCatalog(token);
    const current=remote.signature;
    if(current===payload)return {already:true,url:"https://github.com/"+repo+"/blob/main/posts.js"};
    if(current!==baseline)throw new Error("O catálogo no GitHub mudou desde a última abertura do painel. Feche esta janela, clique em Sincronizar agora e revise eventuais conflitos antes de publicar novamente. Nenhum arquivo foi sobrescrito.");
    const result=await request(endpoint,token,{method:"PUT",body:{
      message:"Atualiza catálogo de ports do R36SHome",content:encodeBase64(payload),sha:remote.sha,branch:"main"
    }});
    if(!(/^[a-f0-9]{40}$/i.test(result.commit?.sha||"")))throw new Error("A gravação não foi confirmada. Confira o repositório antes de repetir.");
    return {already:false,sha:result.commit.sha,url:"https://github.com/"+repo+"/commit/"+result.commit.sha};
  }
  window.R36SGitHub={publish,readCatalog};
})();
