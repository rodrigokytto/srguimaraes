import { useEffect } from "react";
import htmlPrincipal from "../../index.html?raw";
import LojaResolvePublica from "./LojaResolvePublica";

const TITULO = "Resolve Casa Nova · Serviços para sua casa em Tangará";
const ENDERECO = "https://guimaraes.kytto.com.br/loja-resolve1";
const METADADOS = [
  {
    atributo: "name",
    chave: "description",
    conteudo:
      "Reparos, manutenção e serviços para sua casa em Tangará da Serra. Encontre o que precisa e monte seu orçamento na versão simplificada da Resolve.",
  },
  { atributo: "name", chave: "robots", conteudo: "noindex, follow" },
  { atributo: "name", chave: "theme-color", conteudo: "#245749" },
  { atributo: "property", chave: "og:type", conteudo: "website" },
  { atributo: "property", chave: "og:site_name", conteudo: "Resolve Casa Nova" },
  { atributo: "property", chave: "og:title", conteudo: "Resolve Casa Nova · Sua casa em boas mãos" },
  {
    atributo: "property",
    chave: "og:description",
    conteudo:
      "Uma forma simples de encontrar serviços de reparo e manutenção em Tangará da Serra e montar seu orçamento.",
  },
  { atributo: "property", chave: "og:url", conteudo: ENDERECO },
  { atributo: "property", chave: "og:image", conteudo: "https://guimaraes.kytto.com.br/assets/logo-resolve.png" },
  { atributo: "name", chave: "twitter:card", conteudo: "summary" },
  { atributo: "name", chave: "twitter:title", conteudo: "Resolve Casa Nova · Sua casa em boas mãos" },
  {
    atributo: "name",
    chave: "twitter:description",
    conteudo: "Encontre serviços de reparo e manutenção em Tangará da Serra e monte seu orçamento.",
  },
  { atributo: "name", chave: "twitter:image", conteudo: "https://guimaraes.kytto.com.br/assets/logo-resolve.png" },
] as const;

/** Alternativa para avaliação do cliente, sem substituir nem indexar uma cópia da loja principal. */
export default function LojaResolveAlternativa() {
  useEffect(() => {
    const marcador = document.head.querySelector<HTMLMetaElement>('meta[name="resolve-visualizacao"]');
    // No acesso direto, o HTML inicial já é da alternativa. Ao sair, restauramos o head principal,
    // não esse mesmo head alternativo. Na navegação interna, preservamos o head que estava vigente.
    const documentoAnterior =
      marcador?.content === "minimalista" ? new DOMParser().parseFromString(htmlPrincipal, "text/html") : document;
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
  return <LojaResolvePublica minimalista />;
}
