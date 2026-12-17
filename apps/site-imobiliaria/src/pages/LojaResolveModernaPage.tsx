import { useEffect } from "react";
import htmlPrincipal from "../../index.html?raw";
import LojaResolvePublica from "./LojaResolvePublica";

const TITULO = "Resolve Guimarães · Serviços e Reformas em Tangará";
const ENDERECO = "https://guimaraes.kytto.com.br/loja-resolve2";
const METADADOS = [
  {
    atributo: "name",
    chave: "description",
    conteudo:
      "Catálogo moderno de serviços, manutenção e reformas para sua casa em Tangará da Serra. Orçamento transparente, fotos e técnicos verificados.",
  },
  { atributo: "name", chave: "robots", conteudo: "noindex, follow" },
  { atributo: "name", chave: "theme-color", conteudo: "#1b4d3e" },
  { atributo: "property", chave: "og:type", conteudo: "website" },
  { atributo: "property", chave: "og:site_name", conteudo: "Resolve Guimarães" },
  { atributo: "property", chave: "og:title", conteudo: "Resolve Guimarães · Sua casa em boas mãos" },
  {
    atributo: "property",
    chave: "og:description",
    conteudo: "Visual moderno com fotos e orçamento instantâneo para serviços de reparo e reforma em Tangará da Serra.",
  },
  { atributo: "property", chave: "og:url", conteudo: ENDERECO },
  { atributo: "property", chave: "og:image", conteudo: "https://guimaraes.kytto.com.br/assets/logo-resolve.png" },
  { atributo: "name", chave: "twitter:card", conteudo: "summary_large_image" },
  { atributo: "name", chave: "twitter:title", conteudo: "Resolve Guimarães · Sua casa em boas mãos" },
  {
    atributo: "name",
    chave: "twitter:description",
    conteudo: "Encontre serviços com fotos e monte seu orçamento na versão moderna da Resolve.",
  },
  { atributo: "name", chave: "twitter:image", conteudo: "https://guimaraes.kytto.com.br/assets/logo-resolve.png" },
] as const;

/** Versão moderna com fotos e visual estilo QuintoAndar / Airbnb para /loja-resolve2 */
export default function LojaResolveModernaPage() {
  useEffect(() => {
    const marcador = document.head.querySelector<HTMLMetaElement>('meta[name="resolve-visualizacao"]');
    const documentoAnterior =
      marcador?.content === "moderna" ? new DOMParser().parseFromString(htmlPrincipal, "text/html") : document;
    const tituloAnterior = documentoAnterior.title;
    const alteracoes = METADADOS.map(({ atributo, chave, conteudo }) => {
      const seletor = `meta[${atributo}="${chave}"]`;
      const elementoAnterior = documentoAnterior.head.querySelector<HTMLMetaElement>(seletor);
      const anterior = elementoAnterior?.getAttribute("content") ?? null;
      const novo = !elementoAnterior;
      let elemento = document.head.querySelector<HTMLMetaElement>(seletor);
      if (!elemento) {
        elemento = document.createElement("meta");
        elemento.setAttribute(atributo, chave);
        document.head.appendChild(elemento);
      }
      elemento.content = conteudo;
      return { elemento, anterior, novo, aplicado: conteudo };
    });
    const canonicoAnterior =
      documentoAnterior.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.getAttribute("href") ?? null;
    let canonico = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonico) {
      canonico = document.createElement("link");
      canonico.rel = "canonical";
      document.head.appendChild(canonico);
    }
    canonico.href = ENDERECO;
    document.title = TITULO;
    return () => {
      if (document.title === TITULO) document.title = tituloAnterior;
      for (const { elemento, anterior, novo, aplicado } of alteracoes) {
        if (elemento.content !== aplicado) continue;
        if (novo) elemento.remove();
        else if (anterior === null) elemento.removeAttribute("content");
        else elemento.setAttribute("content", anterior);
      }
      if (canonico?.getAttribute("href") === ENDERECO) {
        if (canonicoAnterior === null) canonico.remove();
        else canonico.setAttribute("href", canonicoAnterior);
      }
      marcador?.remove();
    };
  }, []);

  return <LojaResolvePublica moderna />;
}
