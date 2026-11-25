import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ServicoCanais } from "./servico.ts";
import type { Canal } from "./tipos.ts";

const T = "00000000-0000-4000-8000-0000000000a1";
const EMPRESA = "00000000-0000-4000-8000-0000000000e1";
const agora = () => new Date("2026-10-21T15:00:00Z");

async function montar() {
  const s = new ServicoCanais(new RegistrosMemoria(), agora);
  const canal: Canal = await s.salvarCanal(T, "teste", {
    empresaId: EMPRESA,
    empresaTipo: "otica",
    empresaNome: "Óticas",
    nome: "Ótica Centro",
    phoneNumberId: "1234567890",
    numeroExibicao: "+55 65 0000-0000",
    tokenRef: "WHATSAPP_TOKEN_TESTE",
    botAtivo: false,
    ativo: true,
    siteChave: null,
  } as never);
  return { s, canal };
}
const aviso = (pessoaId: string) => ({
  pessoaId,
  empresaId: EMPRESA,
  modelo: "otica_oculos_prontos",
  variaveis: ["OS-2026-000001", "Loja Centro"],
  referencia: "otica:os:1",
});

describe("avisos de serviço para outros módulos", () => {
  it("só envia template de utilidade aprovado, a quem já conversou e não saiu; uma vez só", async () => {
    const { s, canal } = await montar();
    const pessoaId = faker.string.uuid();
    expect(await s.avisar(T, aviso(pessoaId))).toMatchObject({
      enviado: false,
      motivo: expect.stringContaining("não está aprovado"),
    });
    await s.salvarTemplate(T, "teste", {
      canalId: null,
      nome: "otica_oculos_prontos",
      idioma: "pt_BR",
      categoria: "utilidade",
      situacao: "aprovado",
      corpo: "Seus óculos da OS {{1}} estão prontos para retirada na {{2}}.",
    });
    expect(await s.avisar(T, aviso(pessoaId))).toMatchObject({
      enviado: false,
      motivo: expect.stringContaining("ainda não conversou"),
    });
    await s.receber(
      T,
      canal,
      {
        phoneNumberId: canal.phoneNumberId,
        wamid: "wamid.1",
        waId: "5565999990000",
        nomePerfil: null,
        em: "2026-09-01T12:00:00Z",
        tipo: "texto",
        texto: "Oi",
        midiaId: null,
      },
      { estadoInicial: "na_fila", pessoaId, sensivel: null },
    );
    expect(await s.avisar(T, { ...aviso(pessoaId), empresaId: faker.string.uuid() })).toMatchObject({
      enviado: false,
      motivo: expect.stringContaining("ainda não conversou"),
    });
    const primeiro = await s.avisar(T, aviso(pessoaId));
    expect(primeiro).toEqual({ enviado: false, enfileirado: true, motivo: "Aviso na fila do WhatsApp." });
    expect(await s.avisar(T, aviso(pessoaId))).toEqual({
      enviado: false,
      enfileirado: true,
      motivo: "Aviso já está na fila do WhatsApp.",
    });
    const envios = await s.listarEnvios(T);
    expect(envios).toHaveLength(1);
    expect(envios[0]).toMatchObject({
      tipo: "template",
      ativo: false,
      template: { nome: "otica_oculos_prontos", categoria: "utilidade" },
    });
    // Aviso de serviço não conta como contato ativo de marketing.
    expect(await s.contatosAtivos(T, pessoaId)).toEqual([]);
    await s.concluir(T, envios[0]!.id, { ok: true, wamid: "wamid-aviso-confirmado" });
    expect(await s.avisar(T, aviso(pessoaId))).toEqual({
      enviado: true,
      enfileirado: false,
      motivo: "Envio do aviso confirmado pelo WhatsApp.",
    });
    await s.registrarOptOut(T, "+5565900000001", pessoaId, canal.id);
    expect(await s.avisar(T, { ...aviso(pessoaId), referencia: "otica:os:2" })).toMatchObject({
      enviado: false,
      motivo: expect.stringContaining("não receber mensagens"),
    });
  });
});
