import { cronogramaCenas } from "@plataforma/api/estudio-tempos";
import { arquivoEstudio, type Projeto } from "./estudio";
import { type AvisoQualidade, avaliarFonte, type FonteFilme } from "./estudio-padrao";
export type RevisaoFonte = { id: string; nome: string; fonte: FonteFilme; avisos: AvisoQualidade[] };
function lerVideo(blob: Blob): Promise<FonteFilme> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./estudio-inspecao.worker.ts", import.meta.url), { type: "module" });
    const fim = () => {
      clearTimeout(timer);
      worker.terminate();
    };
    const timer = setTimeout(() => {
      fim();
      reject(Error("A análise de vídeo excedeu o tempo disponível."));
    }, 15000);
    worker.onmessage = (e) => {
      fim();
      if (e.data.erro) reject(Error(e.data.erro));
      else resolve(e.data);
    };
    worker.onerror = () => {
      fim();
      reject(Error("A ferramenta de análise não pôde ser aberta."));
    };
    blob
      .arrayBuffer()
      .then((b) => worker.postMessage(b, [b]))
      .catch((e) => {
        fim();
        reject(e);
      });
  });
}
export async function revisarQualidade(p: Projeto): Promise<RevisaoFonte[]> {
  const fontes = new Map<string, FonteFilme>(),
    linhas: RevisaoFonte[] = [];
  const tempos = cronogramaCenas(p);
  for (const [i, cena] of p.cenas.entries()) {
    const a = p.ativos.find((a) => a.id === cena.ativoId);
    if (!a) throw Error("Uma das cenas não possui mídia.");
    let fonte = fontes.get(a.id);
    if (!fonte) {
      const b = await arquivoEstudio(p.id, `arquivos/${a.id}`);
      if (a.tipo === "imagem") {
        const img = await createImageBitmap(b);
        fonte = { largura: img.width, altura: img.height };
        img.close();
      } else fonte = await lerVideo(b);
      fontes.set(a.id, fonte);
    }
    linhas.push({
      id: cena.id,
      nome: a.nome,
      fonte,
      avisos: avaliarFonte(fonte, p.formato, cena.enquadramento, tempos[i]!.duracao),
    });
  }
  return linhas;
}
