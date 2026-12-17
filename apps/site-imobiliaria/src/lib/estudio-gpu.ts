import type { Projeto } from "@plataforma/api/estudio";
import { direcaoVisualGuimaraes } from "./estudio-padrao";
/** Encadeamento retomável. A composição final continua usando o compositor do Guimarães Construtora. */
export async function produzirComGpu(
  projeto: Projeto,
  c: {
    chamar: (path: string, method?: string, corpo?: unknown) => Promise<Projeto>;
    atualizar?: (p: Projeto) => void;
    progresso?: (s: string) => void;
    signal?: AbortSignal;
    esperar?: () => Promise<void>;
  },
) {
  let p = projeto;
  const base = `/projetos/${p.id}`;
  const receber = (q: Projeto) => {
    p = q;
    c.atualizar?.(q);
    return q;
  };
  const verificar = () => {
    if (c.signal?.aborted)
      throw new DOMException(
        "Processamento interrompido neste navegador; o pedido já enviado permanece no motor.",
        "AbortError",
      );
  };
  async function salvarCena(id: string, anterior: string, ativoId: string, prompt: string) {
    verificar();
    const cena = p.cenas.find((x) => x.id === id);
    if (!cena || cena.ativoId !== anterior)
      throw Error("A cena foi alterada. Reabra o projeto para continuar sem sobrescrever a equipe.");
    receber(
      await c.chamar(base, "PUT", {
        ...p,
        cenas: p.cenas.map((x) => (x.id === id ? { ...x, ativoId, prompt, movimento: "fixo" } : x)),
      }),
    );
  }
  async function etapa(cenaId: string, provedor: string) {
    verificar();
    const cena = p.cenas.find((x) => x.id === cenaId)!;
    let g = [...p.geracoes]
      .reverse()
      .find(
        (x) =>
          (x.cenaId === cenaId || provedor === "comfyui_archviz") &&
          x.provedor === provedor &&
          x.ativoOrigemId === cena.ativoId,
      );
    if (g && ["incerto", "enviando", "failed", "canceled", "nsfw", "cancelamento_solicitado"].includes(g.estado))
      throw Error("O pedido anterior está incerto ou requer conferência no motor. Não será repetido automaticamente.");
    if (!g) {
      receber(
        await c.chamar(`${base}/geracoes`, "POST", { cenaId, provedor, revisao: p.revisao, confirmoEnvio: true }),
      );
      g = p.geracoes.at(-1)!;
    }
    const id = g.id,
      ate = Date.now() + 30 * 60000;
    while (g.estado !== "completed") {
      verificar();
      if (Date.now() > ate)
        throw Error(
          "O motor continua processando. Reabra o projeto e use Gerar com GPU para retomar sem repetir o pedido.",
        );
      receber(await c.chamar(`${base}/geracoes/${id}/consultar`, "POST", {}));
      g = p.geracoes.find((x) => x.id === id)!;
      if (["failed", "canceled", "nsfw", "incerto"].includes(g.estado))
        throw Error("O motor não concluiu a cena. Confira o histórico antes de repetir.");
      if (g.estado !== "completed") {
        if (c.esperar) await c.esperar();
        else await new Promise((r) => setTimeout(r, 5000));
      }
    }
    const ativo = p.ativos.find((x) => x.id === g!.ativoResultadoId);
    if (!ativo) throw Error("O resultado não foi localizado na biblioteca. Confira a geração antes de repetir.");
    return ativo;
  }
  for (const [i, id] of projeto.cenas.map((x) => x.id).entries()) {
    verificar();
    let cena = p.cenas.find((x) => x.id === id);
    if (!cena) throw Error("Cena removida pela equipe. Reabra o projeto.");
    let ativo = p.ativos.find((x) => x.id === cena!.ativoId);
    if (ativo?.tipo !== "imagem" || /\.pdf.*página/i.test(ativo.nome)) continue;
    c.progresso?.(`GPU · cena ${i + 1}/${projeto.cenas.length} · tratamento arquitetônico`);
    const tratada = p.geracoes.some(
      (g) => g.provedor === "comfyui_archviz" && g.estado === "completed" && g.ativoResultadoId === ativo!.id,
    );
    if (!tratada && (p.edicao?.acabamento !== "cinema" || cena.tratamento === "fotoreal")) {
      const prompt =
        direcaoVisualGuimaraes(true) +
        (p.objetivo === "obra"
          ? " Preserve rigorosamente o estado atual da obra; não apresente etapas como concluídas."
          : "");
      await salvarCena(id, ativo.id, ativo.id, prompt);
      const imagem = await etapa(id, "comfyui_archviz");
      if (imagem.tipo !== "imagem") throw Error("O tratamento não retornou uma imagem.");
      await salvarCena(id, ativo.id, imagem.id, direcaoVisualGuimaraes(false));
      ativo = imagem;
    }
    cena = p.cenas.find((x) => x.id === id)!;
    if (p.edicao?.acabamento !== "cinema" && cena.prompt !== direcaoVisualGuimaraes(false))
      await salvarCena(id, ativo.id, ativo.id, direcaoVisualGuimaraes(false));
    c.progresso?.(`GPU · cena ${i + 1}/${projeto.cenas.length} · animação`);
    const video = await etapa(id, "comfyui_wan");
    if (video.tipo !== "video") throw Error("A animação não retornou um vídeo.");
    await salvarCena(id, ativo.id, video.id, cena.prompt);
  }
  return p;
}
