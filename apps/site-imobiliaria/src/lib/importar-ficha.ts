/** Importação assistida: somente campos da procura, nunca identidade, consentimento ou comandos do arquivo. */
export type CamposImportados = {
  objetivo?: "comprar" | "alugar" | "vender" | "locar";
  cidade?: string;
  bairros?: string[];
  orcamentoMax?: number;
  quartosMin?: number;
  vagasMin?: number;
  areaMin?: number;
  captacao?: {
    proprietarioNome?: string;
    proprietarioTelefone?: string;
    enderecoPrivado?: string;
    energiaUc?: string;
    samaeUc?: string;
  };
};
const limpar = (v: string) => v.replace(/[_☐]+/g, "").trim();
const valor = (s: string) => {
  const n = Number(
    s
      .replace(/R\$|\s/g, "")
      .replace(/\./g, "")
      .replace(",", "."),
  );
  return Number.isFinite(n) && n > 0 ? n : undefined;
};
export function extrairPreviaFicha(texto: string) {
  if (texto.length > 100000) throw new Error("Texto acima do limite de 100 mil caracteres.");
  const campos: CamposImportados = {},
    evidencias: { campo: string; trecho: string }[] = [];
  const registrar = (campo: keyof CamposImportados, v: unknown, trecho: string) => {
    Object.assign(campos, { [campo]: v });
    evidencias.push({ campo, trecho: trecho.slice(0, 200) });
  };
  if (texto.trim().startsWith("{")) {
    let d: Record<string, unknown>;
    try {
      d = JSON.parse(texto);
    } catch {
      throw new Error("JSON inválido. Confira o documento.");
    }
    for (const [k, v] of Object.entries(d)) {
      if (k === "captacao" && v && typeof v === "object" && !Array.isArray(v)) {
        for (const campo of [
          "proprietarioNome",
          "proprietarioTelefone",
          "enderecoPrivado",
          "energiaUc",
          "samaeUc",
        ] as const) {
          const valor = (v as Record<string, unknown>)[campo];
          if (typeof valor === "string" && limpar(valor) && valor.length <= (campo === "enderecoPrivado" ? 500 : 200)) {
            campos.captacao ??= {};
            campos.captacao[campo] = limpar(valor);
            evidencias.push({ campo: `captacao.${campo}`, trecho: `${campo}: ${valor}`.slice(0, 200) });
          }
        }
      }
      if (k === "objetivo" && ["comprar", "alugar", "vender", "locar"].includes(String(v)))
        registrar(k, v, `${k}: ${v}`);
      if (k === "cidade" && typeof v === "string" && limpar(v) && v.length <= 200)
        registrar(k, limpar(v), `${k}: ${v}`);
      if (
        k === "bairros" &&
        Array.isArray(v) &&
        v.length <= 20 &&
        v.every((x) => typeof x === "string" && x.length <= 200)
      )
        registrar(k, v, `${k}: ${v.join(", ")}`);
      if (
        ["orcamentoMax", "quartosMin", "vagasMin", "areaMin"].includes(k) &&
        typeof v === "number" &&
        Number.isFinite(v) &&
        v >= 0 &&
        v <= 1e9 &&
        (!["quartosMin", "vagasMin"].includes(k) || (Number.isInteger(v) && v <= 50))
      )
        registrar(k as keyof CamposImportados, v, `${k}: ${v}`);
    }
  } else {
    const normal = texto.normalize("NFD").replace(/\p{Diacritic}/gu, "");
    if (/CHECKLIST IMOVEL PARA LOCACAO/i.test(normal))
      registrar("objetivo", "locar", "Modelo de captação para locação");
    if (/CHECKLIST IMOVEL PARA VENDA/i.test(normal)) registrar("objetivo", "vender", "Modelo de captação para venda");
    for (const linha of texto.split(/\r?\n/)) {
      const n = linha.normalize("NFD").replace(/\p{Diacritic}/gu, "");
      const privado = n.match(
        /^\s*(nome do proprietario|proprietario|telefone do proprietario|endereco do imovel|uc energisa|energia uc|uc samae|samae uc|nome|contato)\s*:\s*(.+)$/i,
      );
      if (privado) {
        const label = privado[1]!.toLowerCase();
        const modeloCaptacao = /CHECKLIST IMOVEL PARA (?:LOCACAO|VENDA)/i.test(normal);
        const chave =
          label === "nome do proprietario" || label === "proprietario" || (label === "nome" && modeloCaptacao)
            ? "proprietarioNome"
            : label === "telefone do proprietario" || (label === "contato" && modeloCaptacao)
              ? "proprietarioTelefone"
              : label === "endereco do imovel"
                ? "enderecoPrivado"
                : label.includes("energ")
                  ? "energiaUc"
                  : label.includes("samae")
                    ? "samaeUc"
                    : null;
        const v = limpar(linha.slice(linha.indexOf(":") + 1));
        if (chave && v && v.length <= (chave === "enderecoPrivado" ? 500 : 200) && !campos.captacao?.[chave]) {
          campos.captacao ??= {};
          campos.captacao[chave] = v;
          evidencias.push({ campo: `captacao.${chave}`, trecho: linha.slice(0, 200) });
        }
      }
      const m = n.match(
        /^\s*(cidade|bairros?|orcamento maximo|limite mensal|quartos(?: minimos)?|vagas(?: minimas)?|area minima|finalidade|objetivo)\s*:\s*(.+)$/i,
      );
      if (!m) continue;
      const original = limpar(linha.slice(linha.indexOf(":") + 1));
      if (!original) continue;
      const chave = m[1]!.toLowerCase();
      if (chave === "cidade" && original.length <= 200) registrar("cidade", original, linha);
      else if (chave.startsWith("bairro"))
        registrar(
          "bairros",
          original
            .split(/[,;]/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 20),
          linha,
        );
      else if (chave === "objetivo" || chave === "finalidade") {
        const v = m[2]!.trim().toLowerCase();
        if (["comprar", "alugar", "vender", "locar"].includes(v)) registrar("objetivo", v, linha);
      } else {
        const bruto = original.replace(/m²|m2/g, "").trim();
        if (!/^(?:R\$\s*)?[\d.]+(?:,\d{1,2})?$/.test(bruto)) continue;
        const v = valor(bruto);
        if (v === undefined) continue;
        if (chave.startsWith("orcamento") || chave === "limite mensal") registrar("orcamentoMax", v, linha);
        else if (chave.startsWith("area")) registrar("areaMin", v, linha);
        else if (Number.isInteger(v) && v <= 50)
          registrar(chave.startsWith("quartos") ? "quartosMin" : "vagasMin", v, linha);
      }
    }
  }
  return { campos, evidencias };
}
export async function lerArquivoFicha(arquivo: File): Promise<string> {
  if (arquivo.size > 10 * 1024 * 1024) throw new Error("Arquivo acima de 10 MB.");
  if (/\.pdf$/i.test(arquivo.name)) {
    const pdfjs = await import("pdfjs-dist");
    const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    const tarefa = pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()), isEvalSupported: false });
    try {
      const doc = await tarefa.promise;
      if (doc.numPages > 20) throw new Error("PDF com mais de 20 páginas. Selecione apenas a ficha.");
      let texto = "";
      for (let i = 1; i <= doc.numPages; i++) {
        const pagina = await doc.getPage(i);
        const conteudo = await pagina.getTextContent();
        texto +=
          conteudo.items.map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "")).join("") + "\n";
        if (texto.length > 100000) throw new Error("PDF acima do limite de texto.");
      }
      if (!texto.trim())
        throw new Error(
          "PDF sem texto selecionável. Use a revisão manual ou o fluxo documental de OCR quando configurado.",
        );
      return texto;
    } finally {
      await tarefa.destroy();
    }
  }
  if (!/\.(txt|json)$/i.test(arquivo.name)) throw new Error("Selecione PDF textual, TXT ou JSON.");
  return arquivo.text();
}
