import { useEffect } from "react";

/** Título, descrição, imagem de compartilhamento e dados estruturados por página. */
export function useSeo(opcoes: { titulo: string; descricao?: string; imagem?: string; jsonLd?: object | null }) {
  const { titulo, descricao, imagem, jsonLd } = opcoes;
  const ld = jsonLd ? JSON.stringify(jsonLd) : "";
  useEffect(() => {
    document.title = titulo;
    definirMeta("name", "description", descricao);
    definirMeta("property", "og:title", titulo);
    definirMeta("property", "og:description", descricao);
    definirMeta("property", "og:image", imagem);
    definirMeta("property", "og:type", "website");
    let script = document.getElementById("dados-estruturados") as HTMLScriptElement | null;
    if (ld) {
      if (!script) {
        script = document.createElement("script");
        script.id = "dados-estruturados";
        script.type = "application/ld+json";
        document.head.appendChild(script);
      }
      script.textContent = ld;
    } else script?.remove();
  }, [titulo, descricao, imagem, ld]);
}

function definirMeta(attr: "name" | "property", chave: string, valor?: string) {
  let el = document.head.querySelector(`meta[${attr}="${chave}"]`) as HTMLMetaElement | null;
  if (!valor) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, chave);
    document.head.appendChild(el);
  }
  el.content = valor;
}
