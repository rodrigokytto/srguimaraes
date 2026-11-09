import type { api } from "./api";
import { extrairCaptacaoComplementar, separarChecklistCaptacao } from "./importar-captacao";

/** Importação assistida: campos permitidos e revisáveis, sem executar comandos nem conceder consentimento. */
export type CamposImportados = {
  nome?: string;
  telefone?: string;
  email?: string;
  objetivo?: "comprar" | "alugar" | "vender" | "locar";
  cidade?: string;
  tipos?: NonNullable<Parameters<typeof api.crm.fichas.salvar.mutate>[0]["dados"]["tipos"]>;
  bairros?: string[];
  orcamentoMax?: number;
  quartosMin?: number;
  vagasMin?: number;
  areaMin?: number;
  captacao?: Partial<NonNullable<Parameters<typeof api.crm.fichas.salvar.mutate>[0]["dados"]["captacao"]>>;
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
  if (!texto.trim().startsWith("{")) texto = separarChecklistCaptacao(texto);
  const campos: CamposImportados = {},
    evidencias: { campo: string; trecho: string }[] = [];
  let captacaoJson: Record<string, unknown> | undefined;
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
    if (d.captacao && typeof d.captacao === "object" && !Array.isArray(d.captacao))
      captacaoJson = d.captacao as Record<string, unknown>;
    for (const [k, v] of Object.entries(d)) {
      if (k === "captacao" && v && typeof v === "object" && !Array.isArray(v)) {
        for (const campo of [
          "proprietarioNome",
          "proprietarioTelefone",
          "enderecoPrivado",
          "energiaUc",
          "samaeUc",
          "cpf",
          "rg",
          "estadoCivil",
          "profissao",
          "enderecoProprietario",
          "conjugeNome",
          "conjugeCpf",
          "conjugeRg",
          "conjugeProfissao",
          "conjugeTelefone",
          "descricaoImovel",
          "propostaTexto",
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
    const modeloCaptacao = /CHECKLIST IMOVEL PARA (?:LOCACAO|VENDA)/i.test(normal);
    for (const linha of texto.split(/\r?\n/)) {
      const n = linha.normalize("NFD").replace(/\p{Diacritic}/gu, "");
      const tipo = n
        .match(/^\s*tipo(?: de imovel)?\s*:\s*(.+)$/i)?.[1]
        ?.trim()
        .toLowerCase()
        .replace(/\s+/g, "_");
      if (
        modeloCaptacao &&
        tipo &&
        /^(?:casa|apartamento|terreno|sitio|chacara|fazenda|sala_comercial|casa_condominio|predio_comercial|outro|barracao|sobrado|kitnet)$/.test(
          tipo,
        )
      )
        registrar("tipos", [tipo], linha);
      const identificacao = n.match(
        /^\s*(cpf(?: do conjuge)?|rg(?: do conjuge)?|estado civil|profissao(?: do conjuge)?|nome (?:do )?conjuge|contato do conjuge|endereco do proprietario)\s*:\s*(.+)$/i,
      );
      if (identificacao) {
        const mapa: Record<string, keyof NonNullable<CamposImportados["captacao"]>> = {
          cpf: "cpf",
          rg: "rg",
          "cpf do conjuge": "conjugeCpf",
          "rg do conjuge": "conjugeRg",
          "estado civil": "estadoCivil",
          profissao: "profissao",
          "profissao do conjuge": "conjugeProfissao",
          "nome conjuge": "conjugeNome",
          "nome do conjuge": "conjugeNome",
          "contato do conjuge": "conjugeTelefone",
          "endereco do proprietario": "enderecoProprietario",
        };
        const chave = mapa[identificacao[1]!.toLowerCase()]!,
          v = limpar(linha.slice(linha.indexOf(":") + 1))
            .split(/\s+e\s+/)[0]!
            .trim();
        const valido =
          v &&
          !v.includes(":") &&
          v.length <= (/rg$/i.test(chave) ? 30 : /cpf$/i.test(chave) ? 20 : 200) &&
          (!chave.toLowerCase().includes("cpf") || /^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/.test(v));
        if (valido) {
          campos.captacao ??= {};
          if (!campos.captacao[chave]) {
            Object.assign(campos.captacao, { [chave]: v });
            evidencias.push({ campo: `captacao.${chave}`, trecho: linha.slice(0, 200) });
          }
        }
      }
      const privado = n.match(
        /^\s*(nome do proprietario|proprietario|telefone do proprietario|endereco do imovel|uc energisa|energia uc|uc samae|samae uc|nome|contato)\s*:\s*(.+)$/i,
      );
      if (privado) {
        const label = privado[1]!.toLowerCase();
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
  const complementar = extrairCaptacaoComplementar(texto, captacaoJson);
  if (Object.keys(complementar.campos).length) {
    campos.captacao = { ...campos.captacao, ...complementar.campos };
    const anteriores = new Set(evidencias.map((e) => e.campo));
    evidencias.push(...complementar.evidencias.filter((e) => !anteriores.has(e.campo)));
  }
  return { campos, evidencias };
}
export function sugestoesFicha(previa: ReturnType<typeof extrairPreviaFicha>, atual: CamposImportados) {
  const informados = new Map<string, unknown>([
    ...Object.entries(atual),
    ...Object.entries(atual.captacao ?? {}).map(([campo, valor]): [string, unknown] => [`captacao.${campo}`, valor]),
  ]);
  const evidencias = new Map(previa.evidencias.map((e) => [e.campo, e]));
  return Array.from(evidencias.values(), (evidencia) => {
    const existente = informados.get(evidencia.campo);
    const preenchido = Array.isArray(existente)
      ? existente.length > 0
      : existente != null && String(existente).trim() !== "";
    return { ...evidencia, existente, preenchido };
  });
}

export function selecionarCamposFicha(campos: CamposImportados, selecionados: ReadonlySet<string>): CamposImportados {
  const { captacao, ...principais } = campos;
  const result: CamposImportados = Object.fromEntries(
    Object.entries(principais).filter(([campo]) => selecionados.has(campo)),
  );
  const privados = Object.entries(captacao ?? {}).filter(([campo]) => selecionados.has(`captacao.${campo}`));
  if (privados.length) result.captacao = Object.fromEntries(privados);
  return result;
}

export async function lerArquivoFicha(
  arquivo: File,
  progresso?: (mensagem: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  if (signal?.aborted) throw new Error("Leitura cancelada.");
  if (!arquivo.size || arquivo.size > 10 * 1024 * 1024) throw new Error("Selecione um arquivo de até 10 MB.");
  if (arquivo.type.startsWith("image/")) {
    const { prepararImagemOcr, reconhecerImagemLocal } = await import("./ocr-local");
    progresso?.("Preparando foto para leitura…");
    const canvas = await prepararImagemOcr(arquivo);
    try {
      const r = await reconhecerImagemLocal(canvas, (p) => progresso?.(`Lendo documento: ${p}%`), signal);
      if (!r.texto.trim())
        throw new Error("Não foi possível ler a foto. Melhore iluminação, foco e enquadramento ou digite os campos.");
      progresso?.(`Leitura concluída. Confiança média ${Math.round(r.confianca)}%; confira todos os campos.`);
      return r.texto;
    } finally {
      canvas.width = 1;
      canvas.height = 1;
    }
  }

  if (arquivo.type === "application/pdf" || /\.pdf$/i.test(arquivo.name)) {
    const pdfjs = await import("pdfjs-dist");
    const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    if (signal?.aborted) throw new Error("Leitura cancelada.");
    const tarefa = pdfjs.getDocument({ data: bytes, isEvalSupported: false });
    const cancelar = () => void tarefa.destroy().catch(() => {});
    signal?.addEventListener("abort", cancelar, { once: true });
    try {
      const doc = await tarefa.promise;
      if (doc.numPages > 20) throw new Error("PDF com mais de 20 páginas. Selecione apenas a ficha.");
      let texto = "";
      const confiancas: number[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        if (signal?.aborted) throw new Error("Leitura cancelada.");
        const pagina = await doc.getPage(i);
        const conteudo = await pagina.getTextContent();
        const textoPagina = conteudo.items.map((item) => ("str" in item ? item.str : "")).join(" ");
        texto += `${conteudo.items.map((item) => ("str" in item ? `${item.str}${item.hasEOL ? "\n" : " "}` : "")).join("")}\n`;
        if (textoPagina.trim().length < 20) {
          if (doc.numPages > 5)
            throw new Error(
              "PDF escaneado com mais de cinco páginas. Importe até cinco páginas por vez para leitura no dispositivo.",
            );
          progresso?.(`Digitalizando página ${i} de ${doc.numPages}…`);
          const viewport = pagina.getViewport({
            scale: Math.min(
              2,
              2200 / Math.max(pagina.getViewport({ scale: 1 }).width, pagina.getViewport({ scale: 1 }).height),
            ),
          });
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Leitura de imagem indisponível.");
          try {
            await pagina.render({ canvasContext: ctx, canvas, viewport }).promise;
            const { reconhecerImagemLocal } = await import("./ocr-local");
            const leitura = await reconhecerImagemLocal(
              canvas,
              (p) => progresso?.(`Página ${i}/${doc.numPages}: ${p}%`),
              signal,
            );
            texto += `${leitura.texto}\n`;
            confiancas.push(leitura.confianca);
          } finally {
            canvas.width = 1;
            canvas.height = 1;
          }
        }
        if (texto.length > 100000) throw new Error("PDF acima do limite de texto.");
      }
      if (!texto.trim())
        throw new Error(
          "Não foi possível extrair texto. Confira a qualidade do arquivo ou preencha os campos manualmente.",
        );
      const menor = confiancas.length ? Math.round(Math.min(...confiancas)) : null;
      progresso?.(
        menor === null
          ? `${doc.numPages} página(s) lida(s). Confira os campos sugeridos.`
          : `${doc.numPages} página(s) lida(s). Menor confiança média entre páginas escaneadas: ${menor}%. Confira todos os campos.`,
      );
      return texto;
    } finally {
      signal?.removeEventListener("abort", cancelar);
      if (!signal?.aborted) await tarefa.destroy();
    }
  }
  if (!/\.(txt|json)$/i.test(arquivo.name)) throw new Error("Selecione PDF, foto JPEG/PNG, TXT ou JSON.");
  const texto = await arquivo.text();
  if (signal?.aborted) throw new Error("Leitura cancelada.");
  progresso?.("Texto lido. Confira os campos sugeridos.");
  return texto;
}

/** Sugestão de cadastro por rótulos explícitos; aplicação e identidade dependem de revisão da equipe. */
export function extrairCadastroDocumento(texto: string) {
  if (texto.length > 100000) throw new Error("Texto acima do limite.");
  const linhas = texto.split(/\r?\n/),
    dados: { nome?: string; telefone?: string; email?: string } = {};
  for (let i = 0; i < linhas.length; i++) {
    const original = linhas[i]!,
      normal = original.normalize("NFD").replace(/\p{Diacritic}/gu, "");
    const m = normal.match(
      /^\s*(nome(?: completo| do proprietario)?|proprietario|telefone(?: do proprietario)?|contato|e-?mail)\s*(?::\s*(.+)|$)/i,
    );
    if (!m) continue;
    const valor = limpar(m[2] ? original.slice(original.indexOf(":") + 1) : (linhas[i + 1] ?? ""));
    if (!valor || valor.includes(":")) continue;
    const chave = m[1]!.toLowerCase();
    if (
      (chave.startsWith("nome") || chave === "proprietario") &&
      !dados.nome &&
      valor.length >= 2 &&
      valor.length <= 200
    )
      dados.nome = valor;
    if (
      (chave.startsWith("telefone") || chave === "contato") &&
      !dados.telefone &&
      valor.length <= 30 &&
      /\d{4}/.test(valor)
    )
      dados.telefone = valor;
    if (chave.includes("mail") && !dados.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor) && valor.length <= 254)
      dados.email = valor;
  }
  return dados;
}

export function extrairPreviaCadastro(texto: string): ReturnType<typeof extrairPreviaFicha> {
  const campos = extrairCadastroDocumento(texto);
  const rotulos = { nome: "Nome", telefone: "Telefone", email: "E-mail" };
  const evidencias = (Object.keys(campos) as (keyof typeof campos)[]).map((campo) => ({
    campo,
    trecho: `${rotulos[campo]}: ${campos[campo]}`,
  }));
  return { campos, evidencias };
}
