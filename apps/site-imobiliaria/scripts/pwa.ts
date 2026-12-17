import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { podeGuardarEstatico } from "../src/pwa/politica-cache";
export function pwaCaptacao(): Plugin {
  let ativo = false;
  return {
    name: "guimaraes-pwa",
    configResolved(config) {
      ativo = config.command === "build" && config.mode !== "estatico";
    },
    generateBundle: {
      // O Vite remove chunks de CSS vazios antes desta etapa; o cache deve conter só arquivos finais.
      order: "post",
      handler(_options, bundle) {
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
        // A preparação de OCR é explícita para evitar baixar o motor no primeiro acesso.
        const kitLeitura = new Set(
          ocr.filter((n) => /(?:lstm\.wasm(?:\.js)?|worker\.min\.js|por\.traineddata)$/.test(n)),
        );
        function incluirLeitura(nome: string) {
          if (kitLeitura.has(`/${nome}`)) return;
          kitLeitura.add(`/${nome}`);
          const chunk = bundle[nome];
          if (chunk?.type === "chunk")
            for (const ref of [...chunk.imports, ...chunk.dynamicImports, ...chunk.referencedFiles])
              incluirLeitura(ref);
        }
        incluirLeitura(offline);
        for (const nome of nomes.filter((n) => /^assets\/pdf\.worker\.min-.*\.mjs$/.test(n))) incluirLeitura(nome);
        const recursosLeitura = [...kitLeitura].filter((n) => !iniciais.has(n));
        const arquivos = [
          ...new Set([...nomes.filter((n) => n.startsWith("assets/")).map((n) => `/${n}`), ...iniciais, ...ocr]),
        ];
        const versao = createHash("sha256")
          .update(JSON.stringify({ nomes, recursosLeitura }))
          .update(readFileSync(import.meta.filename))
          .update(readFileSync(resolve(import.meta.dirname, "../src/pwa/politica-cache.ts")))
          .digest("hex")
          .slice(0, 16);
        const codigo = `const CACHE='guimaraes-estatico-${versao}',ARQUIVOS=${JSON.stringify(arquivos)},INICIAIS=${JSON.stringify([...iniciais])},KIT_LEITURA=${JSON.stringify(recursosLeitura)};
const podeGuardarEstatico=${podeGuardarEstatico.toString()};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(INICIAIS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('guimaraes-estatico-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('message',e=>{const porta=e.ports[0];if(!porta||!['consultar-kit-leitura','preparar-kit-leitura'].includes(e.data))return;
e.waitUntil((async()=>{try{const cache=await caches.open(CACHE);
if(e.data==='preparar-kit-leitura'){const faltantes=[];for(const caminho of KIT_LEITURA)if(!await cache.match(caminho))faltantes.push(caminho);
if(faltantes.length){const requisicoes=faltantes.map(c=>new Request(c,{cache:'reload',credentials:'same-origin'}));
const respostas=await Promise.all(requisicoes.map(r=>fetch(r,{signal:AbortSignal.timeout(30000)})));
if(respostas.some(r=>!r.ok||r.redirected||!r.headers.get('content-type')||r.headers.get('content-type').includes('text/html')))throw Error('Arquivo de leitura inválido');
await Promise.all(requisicoes.map((r,i)=>cache.put(r,respostas[i])));}}
const pronto=(await Promise.all(KIT_LEITURA.map(c=>cache.match(c)))).every(Boolean);porta.postMessage({pronto});}
catch{porta.postMessage({pronto:false,erro:true});}})());});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;
if(r.mode==='navigate'&&(u.pathname.startsWith('/plataforma')||u.pathname==='/campo-offline.html')){e.respondWith((async()=>{if(u.pathname==='/campo-offline.html'){const c=await caches.open(CACHE),v=await c.match('/campo-offline.html');if(v)return v;}const controle=new AbortController(),timer=setTimeout(()=>controle.abort(),8000);try{return await fetch(r,{signal:controle.signal});}catch{const c=await caches.open(CACHE);return(await c.match('/campo-offline.html'))||new Response('Abra conectado para preparar a área offline.',{status:503,headers:{'content-type':'text/plain;charset=utf-8'}});}finally{clearTimeout(timer);}})());return;}
if(!podeGuardarEstatico(u,self.location.origin,r.headers.has('authorization'),ARQUIVOS))return;
e.respondWith((async()=>{const c=await caches.open(CACHE),v=await c.match(r);if(v)return v;const n=await fetch(r);if(n.ok&&n.type==='basic'&&!n.headers.get('content-type')?.includes('text/html'))await c.put(r,n.clone());return n;})());});
self.addEventListener("push",e=>{let d={titulo:"Guimarães Imóveis • Alerta do Corretor",corpo:"Novo lead distribuído na roleta! Responda dentro do SLA de 5 min.",urlDestino:"/plataforma/roleta-leads"};try{if(e.data){const j=e.data.json();d={titulo:j.titulo||d.titulo,corpo:j.corpo||d.corpo,urlDestino:j.urlDestino||d.urlDestino};}}catch{}e.waitUntil(self.registration.showNotification(d.titulo,{body:d.corpo,icon:"/pwa-192.png",badge:"/pwa-192.png",vibrate:[200,100,200],data:{urlDestino:d.urlDestino}}));});
self.addEventListener("notificationclick",e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.urlDestino)||"/plataforma/roleta-leads";e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{for(const c of cs)if("focus"in c){c.navigate(u);return c.focus();}return self.clients.openWindow?self.clients.openWindow(u):null;}));});`;
        this.emitFile({ type: "asset", fileName: "sw.js", source: codigo });
      },
    },
  };
}
