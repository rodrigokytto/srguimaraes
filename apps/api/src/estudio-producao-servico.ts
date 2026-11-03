import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import type { RepositorioRegistros } from "@plataforma/db";
import type { SiteImobiliaria } from "@plataforma/mod-imobiliaria";
import { type ArquivosEstudio, chaveArquivo } from "./estudio-arquivos.ts";
import type { Projeto } from "./estudio-modelo.ts";
import { legendasSrt } from "./estudio-modelo.ts";
import type { EstadoProducaoGpu, ProducaoGpu } from "./estudio-producao-gpu.ts";
import type { ServicoRedesEstudio } from "./estudio-redes.ts";
import { cronogramaCenas } from "./estudio-tempos.ts";

const tipo = "imobiliaria.estudio.producao-gpu",
  projetoTipo = "imobiliaria.estudio.projeto";
type Trabalho = {
  id: string;
  projetoId: string;
  revisao: number;
  arquivoId: string;
  manifesto: Record<string, unknown>;
  estado: EstadoProducaoGpu;
  publicar: boolean;
  enviado: boolean;
  finalizado?: boolean;
  inicio: number;
};
export function criarServicoProducaoGpu(c: {
  gpu: ProducaoGpu;
  registros: RepositorioRegistros;
  arquivos: ArquivosEstudio;
  arquivosGpu?: ArquivosEstudio;
  raizSite: string;
  redes?: ServicoRedesEstudio;
}) {
  async function gravar(tenant: string, empresa: string, t: Trabalho) {
    await c.registros.transacao(tenant, (tx) => tx.salvar(tipo, t.id, empresa, t));
  }
  async function atualizar(tenant: string, empresa: string, t: Trabalho) {
    const estado = await c.gpu.consultar(t.id);
    t.estado = estado;
    await gravar(tenant, empresa, t);
    if (estado.estado === "pronto") {
      const p = await c.registros.transacao(tenant, (tx) => tx.obter<Projeto>(projetoTipo, t.projetoId, empresa));
      if (!p || p.revisao !== t.revisao || p.producaoGpu?.id !== t.id) {
        if (p?.producaoGpu?.id === t.id) {
          p.producaoGpu = {
            id: t.id,
            estado: "falhou",
            etapa: "Edição alterada",
            erro: "A edição mudou durante a produção. Gere novamente com as referências atuais.",
          };
          await c.registros.transacao(tenant, (tx) => tx.salvar(projetoTipo, p.id, empresa, p));
        }
        t.finalizado = true;
        await gravar(tenant, empresa, t);
        return;
      }
      if (p.render?.id !== t.id) {
        const video = await c.gpu.filme(t.id);
        const chave = chaveArquivo(tenant, empresa, p.id, t.arquivoId);
        try {
          await c.arquivos.salvar(chave, video, "video/mp4");
        } catch (erro) {
          const anterior = await c.arquivos.ler(chave).catch(() => undefined);
          if (
            !anterior ||
            createHash("sha256").update(anterior).digest("hex") !== createHash("sha256").update(video).digest("hex")
          )
            throw erro;
        }
        await c.registros.transacao(tenant, async (tx) => {
          const atual = await tx.obter<Projeto>(projetoTipo, p.id, empresa);
          if (!atual || atual.revisao !== t.revisao || atual.producaoGpu?.id !== t.id) return;
          atual.render = {
            id: t.id,
            estado: "pronto",
            arquivo: t.arquivoId,
            tamanho: video.length,
            legendas: estado.legendas ?? legendasSrt(atual),
            iniciadoEm: new Date(t.inicio).toISOString(),
            revisao: t.revisao,
            formato: atual.formato,
          };
          atual.producaoGpu = { ...estado, estado: "pronto" };
          await tx.salvar(projetoTipo, atual.id, empresa, atual);
        });
      }
      const pronto = await c.registros.transacao(tenant, (tx) => tx.obter<Projeto>(projetoTipo, p.id, empresa));
      if (pronto?.render?.id === t.id && estado.legendas && pronto.render.legendas !== estado.legendas) {
        pronto.render.legendas = estado.legendas;
        await c.registros.transacao(tenant, (tx) => tx.salvar(projetoTipo, pronto.id, empresa, pronto));
      }
      if (pronto?.render?.id === t.id && !t.finalizado && t.publicar && c.redes)
        await c.redes.enfileirar(tenant, empresa, pronto);
      t.finalizado = true;
      await gravar(tenant, empresa, t);
    } else
      await c.registros.transacao(tenant, async (tx) => {
        const p = await tx.obter<Projeto>(projetoTipo, t.projetoId, empresa);
        if (p?.producaoGpu?.id === t.id) {
          p.producaoGpu = estado;
          await tx.salvar(projetoTipo, p.id, empresa, p);
        }
      });
    return estado;
  }
  return {
    async iniciar(tenant: string, site: SiteImobiliaria, p: Projeto, simular: boolean, publicar: boolean) {
      if (p.trilha === "arquivo" && !p.musicaId) throw Error("Selecione a trilha de áudio antes de produzir.");
      const cinema = p.edicao?.acabamento === "cinema";
      if (cinema) await c.gpu.conferirCinema();
      const tempos = cronogramaCenas(p);
      if (cinema && (p.cenas.length === 0 || tempos.some((t) => t.duracao < 1 || t.duracao > 8)))
        throw Error("Para cinema, organize cenas de 1 a 8 segundos. Inclua mais referências ou ajuste o ritmo.");
      if (cinema && p.cenas.some((c) => !p.ativos.some((a) => a.id === c.ativoId && a.tipo === "imagem")))
        throw Error("A produção GPU de cinema usa imagens. Monte os clipes importados no modo Nossa Casa.");
      const cenas = cinema
        ? p.cenas
        : p.cenas
            .filter(
              (c, i, todas) =>
                p.ativos.some((a) => a.id === c.ativoId && a.tipo === "imagem") &&
                todas.findIndex((v) => v.ativoId === c.ativoId) === i,
            )
            .slice(0, 9);
      const fontes = cenas.map((c) => p.ativos.find((a) => a.id === c.ativoId)!);
      if (!fontes.length) throw Error("Importe fotos ou prepare as perspectivas do modelo antes de produzir.");
      if (cinema) {
        const [w, h] =
          p.formato === "vertical" ? [1080, 1920] : p.formato === "horizontal" ? [1920, 1080] : [1080, 1080];
        for (const [i, a] of fontes.entries()) {
          const imagem = await loadImage(await c.arquivos.ler(chaveArquivo(tenant, site.empresaId, p.id, a.id)));
          const escala =
            cenas[i]!.enquadramento === "preencher"
              ? Math.max(w / imagem.width, h / imagem.height)
              : Math.min(w / imagem.width, h / imagem.height);
          if (escala > 1.5)
            throw Error(
              `A referência “${a.nome}” precisa de mais resolução. Envie uma imagem maior ou escolha imagem inteira.`,
            );
        }
      }
      if (p.producaoGpu && !["pronto", "falhou"].includes(p.producaoGpu.estado)) return p;
      const id = randomUUID(),
        arquivoId = randomUUID();
      const key = (id: string) => chaveArquivo(tenant, site.empresaId, p.id, id);
      const manifesto: Record<string, unknown> = {
        id,
        duracao: p.duracao,
        formato: p.formato,
        acabamento: p.edicao?.acabamento ?? "referencia",
        fontes: fontes.map((a, i) => ({
          chave: key(a!.id),
          ...(cinema ? { segundos: tempos[i]!.duracao, tratamento: cenas[i]!.tratamento ?? "preservar" } : {}),
          legenda: cenas[i]?.legenda ?? "",
          prompt: cenas[i]?.prompt ?? "",
          movimento: cenas[i]?.movimento ?? "aproximar",
          enquadramento: cenas[i]?.enquadramento ?? "inteiro",
        })),
        marca: {
          nome: site.marca.nomeCurto,
          cor: site.marca.cores.primaria,
          chamada: p.chamada,
          contato: site.contatos.whatsappVendas ?? site.contatos.telefoneFixo ?? "",
          creci: site.marca.creci,
          destaque: site.marca.cores.destaque,
          site: new URL(site.urlPublica).hostname,
        },
        simularConstrucao: simular,
        ilustrativo: p.ilustrativo,
        volumeMusica: p.volumeMusica,
        trilha: p.trilha,
        legendas: p.edicao?.legendas !== false,
        padrao: p.edicao?.padrao ?? "livre",
      };
      for (const [nome, ativoId] of [
        ["musica", p.musicaId],
        ["voz", p.vozId],
      ] as const)
        if (ativoId && p.ativos.some((a) => a.id === ativoId && a.tipo === "audio")) manifesto[nome] = key(ativoId);
      const logo = site.marca.logoClaroUrl ?? site.marca.logoUrl;
      if (logo) {
        if (!logo.startsWith("/") || logo.startsWith("//"))
          throw Error("Cadastre a marca como arquivo local do site para produzir com GPU.");
        const raiz = resolve(c.raizSite),
          caminho = resolve(raiz, `.${logo}`);
        if (!caminho.startsWith(raiz + sep)) throw Error("Caminho da marca inválido.");
        const imagem = await loadImage(await readFile(caminho)),
          canvas = createCanvas(1200, Math.max(1, Math.round((1200 * imagem.height) / imagem.width)));
        canvas.getContext("2d").drawImage(imagem, 0, 0, canvas.width, canvas.height);
        const logoId = randomUUID();
        await c.arquivos.salvar(key(logoId), canvas.toBuffer("image/png"), "image/png");
        manifesto.logo = key(logoId);
      }
      if (c.arquivosGpu) {
        const referencias = [
          ...fontes.map((a) => ({ chave: key(a!.id), mime: a!.mime })),
          ...["musica", "voz", "logo"].flatMap((nome) =>
            typeof manifesto[nome] === "string"
              ? [{ chave: manifesto[nome] as string, mime: nome === "logo" ? "image/png" : "application/octet-stream" }]
              : [],
          ),
        ];
        for (const referencia of referencias) {
          const bytes = await c.arquivos.ler(referencia.chave);
          try {
            await c.arquivosGpu.salvar(referencia.chave, bytes, referencia.mime);
          } catch (erro) {
            const anterior = await c.arquivosGpu.ler(referencia.chave).catch(() => undefined);
            if (
              !anterior ||
              createHash("sha256").update(anterior).digest("hex") !== createHash("sha256").update(bytes).digest("hex")
            )
              throw erro;
          }
        }
      }
      const t: Trabalho = {
        id,
        projetoId: p.id,
        revisao: p.revisao,
        arquivoId,
        manifesto,
        estado: { id, estado: "aguardando", etapa: "Preparando servidor", progresso: 0 },
        publicar,
        enviado: false,
        inicio: Date.now(),
      };
      await c.registros.transacao(tenant, async (tx) => {
        const atual = await tx.obter<Projeto>(projetoTipo, p.id, site.empresaId);
        if (!atual || atual.revisao !== p.revisao) throw Error("Salve e reabra a edição atual antes de produzir.");
        const existentes = await tx.listar<Trabalho>(tipo, site.empresaId);
        if (existentes.some((j) => !["pronto", "falhou"].includes(j.estado.estado)))
          throw Error("Há uma produção GPU em andamento. Aguarde a conclusão.");
        if (existentes.filter((j) => j.inicio > Date.now() - 86400000).length >= 10)
          throw Error("Limite de dez produções GPU por dia atingido.");
        atual.producaoGpu = t.estado;
        await tx.salvar(tipo, id, site.empresaId, t);
        await tx.salvar(projetoTipo, p.id, site.empresaId, atual);
      });
      // O identificador é idempotente no motor; cron confirma antes de reenviar o mesmo manifesto.
      try {
        t.estado = await c.gpu.iniciar(manifesto);
        t.enviado = true;
        await gravar(tenant, site.empresaId, t);
      } catch {
        /* A reserva permanece consultável, sem novo identificador. */
      }
      return { ...p, producaoGpu: t.estado };
    },
    async consultar(tenant: string, empresa: string, p: Projeto) {
      if (!p.producaoGpu) return p;
      const t = await c.registros.transacao(tenant, (tx) => tx.obter<Trabalho>(tipo, p.producaoGpu!.id, empresa));
      if (t) await atualizar(tenant, empresa, t);
      return (await c.registros.transacao(tenant, (tx) => tx.obter<Projeto>(projetoTipo, p.id, empresa))) ?? p;
    },
    async processar(site: SiteImobiliaria) {
      const trabalhos = await c.registros.transacao(site.tenantId, (tx) => tx.listar<Trabalho>(tipo, site.empresaId));
      const t = trabalhos.find((t) => !t.finalizado && t.estado.estado !== "falhou");
      if (!t) return false;
      try {
        if (!t.enviado) {
          t.estado = await c.gpu.iniciar(t.manifesto);
          t.enviado = true;
          await gravar(site.tenantId, site.empresaId, t);
        }
        await atualizar(site.tenantId, site.empresaId, t);
      } catch {
        /* Nova consulta pelo mesmo identificador na próxima execução. */
      }
      return false;
    },
  };
}
export type ServicoProducaoGpu = ReturnType<typeof criarServicoProducaoGpu>;
