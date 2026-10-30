/** Só segue páginas públicas numeradas, de caminhos já declarados e na mesma origem. */
export function paginasConcorrente(html: string, origem: string, caminhos: string[]) {
  const saida = new Set<string>();
  // Só os atributos de abertura são necessários; '<' impede atravessar tags malformadas.
  for (const m of html.matchAll(/<a\b([^<>]*)>/gi)) {
    const href = /href=["']([^"']+)["']/i.exec(m[1]!)?.[1];
    if (!href) continue;
    try {
      const u = new URL(href.replaceAll("&amp;", "&"), origem);
      if (u.origin !== origem || u.username || u.password || u.hash) continue;
      const numerada = /(?:[?&](?:page|pagina|pag|paged)=\d+)|(?:\/page\/\d+\/?$)/i.test(u.pathname + u.search);
      if (!numerada) continue;
      if (
        !caminhos.some((c) => {
          const p = new URL(c, origem);
          return u.pathname.replace(/\/page\/\d+\/?$/, "/").replace(/\/$/, "") === p.pathname.replace(/\/$/, "");
        })
      )
        continue;
      if (
        [...u.searchParams.keys()].some(
          (k) => !["page", "pagina", "pag", "paged", "negocio", "finalidade", "valorminimo", "valormaximo"].includes(k),
        )
      )
        continue;
      saida.add(u.pathname + u.search);
    } catch {
      /* Link externo ou malformado não amplia a coleta. */
    }
  }
  return [...saida];
}
