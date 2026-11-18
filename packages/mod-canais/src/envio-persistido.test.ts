import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { ServicoCanais } from "./servico.ts";
import type { Canal } from "./tipos.ts";

const TENANT = "00000000-0000-4000-8000-000000000001";
const EMPRESA = "00000000-0000-4000-8000-000000000011";
const TELEFONE = "5565000000001";
const agora = () => new Date("2026-11-18T16:00:00.000Z");

type Despacho = (entrada: {
  telefone: string;
  texto: string;
}) => Promise<{ ok: true; wamid: string } | { ok: false; erro: string; incerto?: boolean }>;

async function montar() {
  const servico = new ServicoCanais(new RegistrosMemoria(), agora);
  const canal: Canal = await servico.salvarCanal(TENANT, "teste", {
    empresaId: EMPRESA,
    empresaTipo: "construtora",
    empresaNome: "Resolve Casa Nova",
    nome: "WhatsApp Resolve",
    phoneNumberId: "650000000001",
    numeroExibicao: "+55 65 0000-0001",
    tokenRef: "WHATSAPP_TOKEN_TESTE",
    botAtivo: false,
    ativo: true,
    siteChave: "resolve",
  });
  const recebido = await servico.receber(
    TENANT,
    canal,
    {
      phoneNumberId: canal.phoneNumberId,
      wamid: "wamid-entrada-teste-001",
      waId: TELEFONE,
      nomePerfil: "Cliente de Teste",
      em: "2026-10-01T12:00:00.000Z",
      tipo: "texto",
      texto: "Olá, preciso de atendimento.",
      midiaId: null,
    },
    { estadoInicial: "na_fila", pessoaId: null, sensivel: null },
  );
  return { servico, conversa: recebido.conversa };
}

describe("envio de texto persistido do atendimento", () => {
  it("recusa a mesma chave para outro conteúdo em vez de confirmar uma mensagem diferente", async () => {
    const { servico, conversa } = await montar();
    const despachar = vi.fn<Despacho>(async () => ({ ok: true, wamid: "recibo-ficticio-idempotente" }));
    const entrada = {
      conversaId: conversa.id,
      chave: "rascunho-ficticio",
      texto: "Primeiro texto",
      autor: "teste",
      permitirForaJanela: true,
    };
    await servico.enviarTextoPersistido(TENANT, entrada, despachar);
    await expect(
      servico.enviarTextoPersistido(TENANT, { ...entrada, texto: "Outro texto" }, despachar),
    ).rejects.toThrow(/chave.*conteúdo/i);
    expect(despachar).toHaveBeenCalledTimes(1);
  });

  it("permite texto fora da janela quando autorizado e é idempotente pela chave", async () => {
    const { servico, conversa } = await montar();
    const despachar = vi.fn<Despacho>(async ({ telefone, texto }) => {
      expect(telefone).toBe(`+${TELEFONE}`);
      expect(texto).toBe("Lembrete de teste");
      return { ok: true, wamid: "wamid-persistido-real-001" };
    });
    const entrada = {
      conversaId: conversa.id,
      chave: "resolve:lembrete_matinal:OS-TESTE-001:2026-12-01:RES-TESTE-001",
      texto: "Lembrete de teste",
      autor: "usuario-atendimento",
      permitirForaJanela: true,
    };

    const primeiro = await servico.enviarTextoPersistido(TENANT, entrada, despachar);
    const segundo = await servico.enviarTextoPersistido(TENANT, entrada, despachar);

    expect(primeiro).toMatchObject({ estado: "enviado", wamid: "wamid-persistido-real-001", resultadoIncerto: false });
    expect(segundo).toMatchObject({ id: primeiro.id, estado: "enviado", wamid: "wamid-persistido-real-001" });
    expect(despachar).toHaveBeenCalledTimes(1);
    expect(await servico.listarEnvios(TENANT)).toHaveLength(1);
    expect(await servico.mensagens(TENANT, conversa.id)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ direcao: "saida", envioId: primeiro.id, wamid: "wamid-persistido-real-001" }),
      ]),
    );
  });

  it("não permite texto fora da janela sem a autorização explícita do fluxo Resolve", async () => {
    const { servico, conversa } = await montar();
    const despachar = vi.fn<Despacho>();

    await expect(
      servico.enviarTextoPersistido(
        TENANT,
        {
          conversaId: conversa.id,
          chave: "resolve:sem-permissao-de-janela",
          texto: "Texto fora da janela",
          autor: "usuario-atendimento",
        },
        despachar,
      ),
    ).rejects.toThrow(/janela de 24 h/);
    expect(despachar).not.toHaveBeenCalled();
    expect(await servico.listarEnvios(TENANT)).toHaveLength(0);
  });

  it("grava falha confirmada e timeout como falha de resultado incerto", async () => {
    const falha = await montar();
    const respostaFalha = await falha.servico.enviarTextoPersistido(
      TENANT,
      {
        conversaId: falha.conversa.id,
        chave: "resolve:fase-falha",
        texto: "Mensagem com recusa",
        autor: "usuario-atendimento",
        permitirForaJanela: true,
      },
      async () => ({ ok: false, erro: "Provider recusou o envio" }),
    );
    expect(respostaFalha).toMatchObject({ estado: "falhou", wamid: null, resultadoIncerto: false });
    expect(respostaFalha.ultimoErro).toContain("Provider recusou");

    const timeout = await montar();
    const respostaTimeout = await timeout.servico.enviarTextoPersistido(
      TENANT,
      {
        conversaId: timeout.conversa.id,
        chave: "resolve:fase-timeout",
        texto: "Mensagem com timeout",
        autor: "usuario-atendimento",
        permitirForaJanela: true,
      },
      async () => {
        throw new Error("timeout de teste");
      },
    );
    expect(respostaTimeout).toMatchObject({ estado: "falhou", wamid: null, resultadoIncerto: true });
    expect(respostaTimeout.ultimoErro).toMatch(/envio incerto/i);
  });
});
