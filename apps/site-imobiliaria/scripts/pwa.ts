import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { podeGuardarEstatico } from "../src/pwa/politica-cache";
export function pwaCaptacao(): Plugin {
  let ativo = false;
  return {
    name: "casanova-pwa",
    configResolved(config) {
      ativo = config.command === "build" && config.mode !== "estatico";
    },
    generateBundle(_options, bundle) {
      if (!ativo) return;
      const nomes = Object.keys(bundle),
        offline = nomes.find((n) => bundle[n]?.type === "chunk" && bundle[n]?.isEntry && n.includes("offline"));
      if (!offline) throw Error("Entrada offline ausente na construção.");
      const iniciais = new Set<string>([
        "/campo-offline.html",
        "/pwa-192.png",
        "/pwa-512.png",
        "/apple-touch-icon.png",
      ]);
      function incluir(nome: string) {
        if (iniciais.has(`/${nome}`)) return;
        iniciais.add(`/${nome}`);
        const chunk = bundle[nome];
        if (chunk?.type === "chunk") {
          for (const ref of chunk.imports) incluir(ref);
          const meta = chunk as typeof chunk & { viteMetadata?: { importedCss: Set<string> } };
          for (const css of meta.viteMetadata?.importedCss ?? []) iniciais.add(`/${css}`);
        }
      }
      incluir(offline);
      const ocr = readdirSync(resolve(import.meta.dirname, "../public/ocr"))
        .filter((n) => /\.(js|wasm|traineddata)$/.test(n))
        .map((n) => `/ocr/${n}`);
      const arquivos = [
        ...new Set([...nomes.filter((n) => n.startsWith("assets/")).map((n) => `/${n}`), ...iniciais, ...ocr]),
      ];
      const versao = createHash("sha256")
        .update(JSON.stringify(nomes))
        .update(readFileSync(resolve(import.meta.dirname, "../src/pwa/politica-cache.ts")))
        .digest("hex")
        .slice(0, 16);
      const codigo = `const CACHE='casanova-estatico-${versao}',ARQUIVOS=${JSON.stringify(arquivos)},INICIAIS=${JSON.stringify([...iniciais])};
const podeGuardarEstatico=${podeGuardarEstatico.toString()};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(INICIAIS))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('casanova-estatico-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;
if(r.mode==='navigate'&&(u.pathname.startsWith('/plataforma')||u.pathname==='/campo-offline.html')){e.respondWith((async()=>{if(u.pathname==='/campo-offline.html'){const c=await caches.open(CACHE),v=await c.match('/campo-offline.html');if(v)return v;}const controle=new AbortController(),timer=setTimeout(()=>controle.abort(),8000);try{return await fetch(r,{signal:controle.signal});}catch{const c=await caches.open(CACHE);return(await c.match('/campo-offline.html'))||new Response('Abra conectado para preparar a área offline.',{status:503,headers:{'content-type':'text/plain;charset=utf-8'}});}finally{clearTimeout(timer);}})());return;}
if(!podeGuardarEstatico(u,self.location.origin,r.headers.has('authorization'),ARQUIVOS))return;
e.respondWith((async()=>{const c=await caches.open(CACHE),v=await c.match(r);if(v)return v;const n=await fetch(r);if(n.ok&&n.type==='basic'&&!n.headers.get('content-type')?.includes('text/html'))await c.put(r,n.clone());return n;})());});`;
      this.emitFile({ type: "asset", fileName: "sw.js", source: codigo });
    },
  };
}
