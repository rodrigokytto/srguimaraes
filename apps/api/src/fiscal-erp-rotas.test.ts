import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarFiscalErp } from "./fiscal-erp-rotas.ts";

faker.seed(2911);
const TENANT = "00000000-0000-4000-8000-00000000f011";
const EMP_A = "00000000-0000-4000-8000-0000000000a1";
const EMP_B = "00000000-0000-4000-8000-0000000000b1";
const SITES: Record<string, string> = { a: EMP_A, b: EMP_B };

/** CNPJ e CPF sintéticos com dígitos válidos. */
function cnpjSintetico() {
  const base = `${faker.string.numeric(8)}0001`;
  const dv = (b: string) => {
    const pesos = b.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const s = [...b].reduce((acc, c, i) => acc + Number(c) * pesos[i]!, 0) % 11;
    return s < 2 ? 0 : 11 - s;
  };
  const d1 = dv(base);
  return `${base}${d1}${dv(base + d1)}`;
}

function empresaFiscalSintetica(extra: Record<string, unknown> = {}) {
  return {
    razaoSocial: faker.company.name(),
    cnpj: cnpjSintetico(),
    inscricaoEstadual: faker.string.numeric(9),
    inscricaoMunicipal: faker.string.numeric(6),
    uf: "MT",
    municipio: "Tangará da Serra",
    codigoMunicipioIbge: "5107958",
    regimeTributario: "simples_nacional",
    ambiente: "homologacao",
    ...extra,
  };
}

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });

const fiscalItem = (extra: Record<string, unknown> = {}) => ({
  descricaoFiscal: "",
  origem: "0",
  ncm: "82054000",
  cest: "",
  cfopInterno: "5102",
  cstIcms: "",
  csosn: "102",
  aliquotaIcms: null,
  cstPis: "49",
  cstCofins: "49",
  ...extra,
});
const CATALOGO: Record<string, import("./fiscal-erp-rotas.ts").ItemCatalogoFiscal> = {
  "item-ok": {
    id: "item-ok",
    sku: "CHV-1",
    nome: "Chave de fenda",
    unidade: "UN",
    preco: 24.5,
    codigoBarras: "",
    pendenciasFiscais: [],
    fiscal: fiscalItem(),
  },
  "item-pendente": {
    id: "item-pendente",
    sku: "X",
    nome: "Item sem NCM",
    unidade: "UN",
    preco: 10,
    codigoBarras: "",
    pendenciasFiscais: ["Informe o NCM completo de 8 dígitos."],
    fiscal: fiscalItem({ ncm: "" }),
  },
};

async function montar(op: { token?: string; webhook?: string; resposta?: () => Response; kms?: boolean } = {}) {
  const app = Fastify();
  const sessoes: Record<string, Sessao> = {
    "Bearer a": {
      tenantId: TENANT,
      usuarioId: "u-a",
      permissoes: ["fiscal.ler", "fiscal.configurar", "fiscal.nfse.homologacao"],
      site: "a",
      expiraEm: 0,
    },
    "Bearer b": {
      tenantId: TENANT,
      usuarioId: "u-b",
      permissoes: ["fiscal.ler", "fiscal.configurar", "fiscal.nfse.homologacao"],
      site: "b",
      expiraEm: 0,
    },
    "Bearer admin": {
      tenantId: TENANT,
      usuarioId: "u-adm",
      permissoes: ["fiscal.ler", "acesso.gerenciar"],
      site: "a",
      expiraEm: 0,
    },
    "Bearer leitor": { tenantId: TENANT, usuarioId: "u-l", permissoes: ["crm.ler"], site: "a", expiraEm: 0 },
  };
  const requisitar = vi.fn(async () =>
    (
      op.resposta ??
      (() =>
        json({
          status: "autorizado",
          numero: "9",
          serie: "1",
          chave_nfe: `51${faker.string.numeric(42)}`,
          protocolo: "1",
        }))
    )(),
  );
  const rotas = await registrarFiscalErp(app, {
    sessao: async (c) => (c ? (sessoes[c] ?? null) : null),
    resolverSite: async (chave) => (SITES[chave] ? { tenantId: TENANT, empresaId: SITES[chave]! } : null),
    repositorio: new RegistrosMemoria(),
    tokenFocus: () => (op.token === undefined ? "tok" : op.token || undefined),
    tokenWebhookFocus: op.webhook,
    cifraCertificados: op.kms
      ? {
          cifrar: async () => {
            throw new Error("não deveria cifrar arquivo inválido");
          },
          decifrar: async () => Buffer.alloc(0),
        }
      : undefined,
    lancamentosRazao: async (_t, empresa) =>
      empresa === EMP_A
        ? [
            {
              id: "lan-1",
              tipo: "receita" as const,
              categoria: "Serviços prestados",
              descricao: "Ordem RES-1",
              valor: 1500,
              competencia: "2026-11-10",
              status: "pago" as const,
              dataPagamento: "2026-11-10",
              documentoRef: "RES-1",
            },
          ]
        : [],
    itemCatalogo: async (_t, empresa, id) => (empresa === EMP_A ? (CATALOGO[id] ?? null) : null),
    requisitar: requisitar as unknown as typeof fetch,
  });
  await app.ready();
  return { app, rotas, requisitar };
}

const nfce = (chave = "venda-0001") => ({
  chave,
  itens: [{ codigo: "A1", descricao: "Armação", ncm: "90031100", quantidade: 1, valorUnitarioCentavos: 30000 }],
  pagamentos: [{ forma: "pix", valorCentavos: 30000 }],
});

describe("Rotas do fiscal do ERP (Focus NFe)", () => {
  it("sem sessão, 401; sem permissão, 403", async () => {
    const { app } = await montar();
    for (const [method, url] of [
      ["GET", "/api/erp/fiscal/empresa"],
      ["PUT", "/api/erp/fiscal/empresa"],
      ["GET", "/api/erp/fiscal/notas"],
      ["POST", "/api/erp/fiscal/nfse/emitir"],
      ["POST", "/api/erp/fiscal/nfe/emitir"],
      ["POST", "/api/erp/fiscal/nfce/emitir"],
      ["POST", "/api/erp/fiscal/notas/x/cancelar"],
      ["POST", "/api/erp/fiscal/pdv/nfce"],
    ] as const) {
      expect((await app.inject({ method, url, payload: {} })).statusCode, url).toBe(401);
      expect(
        (await app.inject({ method, url, payload: {}, headers: { authorization: "Bearer leitor" } })).statusCode,
        url,
      ).toBe(403);
    }
  });

  it("caminho feliz: cadastra a empresa, emite NFC-e e lista a nota", async () => {
    const { app } = await montar();
    const h = { authorization: "Bearer a" };
    expect(
      (
        await app.inject({
          method: "PUT",
          url: "/api/erp/fiscal/empresa",
          headers: h,
          payload: empresaFiscalSintetica(),
        })
      ).statusCode,
    ).toBe(200);
    const r = await app.inject({ method: "POST", url: "/api/erp/fiscal/nfce/emitir", headers: h, payload: nfce() });
    expect(r.statusCode).toBe(200);
    expect(r.json().nota.chaveAcesso).toHaveLength(44);
    expect(r.json().nota.origem).toEqual({ modulo: "erp" });
    const lista = (await app.inject({ method: "GET", url: "/api/erp/fiscal/notas", headers: h })).json();
    expect(lista.notas).toHaveLength(1);
  });

  it("sem token da Focus, 503 honesto", async () => {
    const { app, requisitar } = await montar({ token: "" });
    const h = { authorization: "Bearer a" };
    await app.inject({ method: "PUT", url: "/api/erp/fiscal/empresa", headers: h, payload: empresaFiscalSintetica() });
    const r = await app.inject({ method: "POST", url: "/api/erp/fiscal/nfce/emitir", headers: h, payload: nfce() });
    expect(r.statusCode).toBe(503);
    expect(r.json().erro).toContain("Focus NFe não configurada");
    expect(requisitar).not.toHaveBeenCalled();
    const p = (await app.inject({ method: "GET", url: "/api/erp/fiscal/empresa", headers: h })).json();
    expect(p.pendencias.join(" ")).toContain("FOCUS_NFE_TOKEN");
  });

  it("isolamento: a empresa B não vê nem cancela a nota da empresa A", async () => {
    const { app } = await montar();
    const a = { authorization: "Bearer a" };
    const b = { authorization: "Bearer b" };
    await app.inject({ method: "PUT", url: "/api/erp/fiscal/empresa", headers: a, payload: empresaFiscalSintetica() });
    const nota = (
      await app.inject({ method: "POST", url: "/api/erp/fiscal/nfce/emitir", headers: a, payload: nfce() })
    ).json().nota;
    expect((await app.inject({ method: "GET", url: "/api/erp/fiscal/notas", headers: b })).json().notas).toEqual([]);
    expect((await app.inject({ method: "GET", url: `/api/erp/fiscal/notas/${nota.id}`, headers: b })).statusCode).toBe(
      404,
    );
    expect(
      (
        await app.inject({
          method: "POST",
          url: `/api/erp/fiscal/notas/${nota.id}/cancelar`,
          headers: b,
          payload: { justificativa: "Teste de cancelamento indevido" },
        })
      ).statusCode,
    ).toBe(404);
    expect((await app.inject({ method: "GET", url: "/api/erp/fiscal/empresa", headers: b })).json().empresa).toBeNull();
  });

  it("produção exige permissão própria", async () => {
    const { app } = await montar();
    const r = await app.inject({
      method: "PUT",
      url: "/api/erp/fiscal/empresa",
      headers: { authorization: "Bearer a" },
      payload: empresaFiscalSintetica({ ambiente: "producao" }),
    });
    expect(r.statusCode).toBe(403);
  });

  it("rejeição do provedor responde 422 com a mensagem dele", async () => {
    const { app } = await montar({ resposta: () => json({ mensagem: "NCM inexistente" }, 422) });
    const h = { authorization: "Bearer a" };
    await app.inject({ method: "PUT", url: "/api/erp/fiscal/empresa", headers: h, payload: empresaFiscalSintetica() });
    const r = await app.inject({ method: "POST", url: "/api/erp/fiscal/nfce/emitir", headers: h, payload: nfce() });
    expect(r.statusCode).toBe(422);
    expect(r.json().nota.estado).toBe("rejeitada");
    expect(r.json().nota.mensagem).toBe("NCM inexistente");
  });

  it("webhook: sem token configurado 503, token errado 401, certo consulta a Focus pela referência", async () => {
    let n = 0;
    const chave = `51${faker.string.numeric(42)}`;
    const { app, requisitar } = await montar({
      webhook: "segredo-webhook-teste",
      resposta: () =>
        ++n === 1
          ? json({ status: "processando_autorizacao" })
          : json({ status: "autorizado", numero: "3", serie: "1", chave_nfe: chave, protocolo: "5" }),
    });
    const h = { authorization: "Bearer a" };
    await app.inject({ method: "PUT", url: "/api/erp/fiscal/empresa", headers: h, payload: empresaFiscalSintetica() });
    const nota = (
      await app.inject({ method: "POST", url: "/api/erp/fiscal/nfce/emitir", headers: h, payload: nfce() })
    ).json().nota;
    expect(nota.estado).toBe("processando");
    const url = `/api/fiscal/focus/retorno/${TENANT}`;
    expect(
      (await app.inject({ method: "POST", url, payload: { ref: nota.ref }, headers: { authorization: "errado" } }))
        .statusCode,
    ).toBe(401);
    // O corpo do webhook não é confiado: mesmo dizendo "cancelado", vale a consulta ao provedor.
    const ok = await app.inject({
      method: "POST",
      url,
      payload: { ref: nota.ref, status: "cancelado" },
      headers: { authorization: "segredo-webhook-teste" },
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().estado).toBe("autorizada");
    expect(requisitar).toHaveBeenCalledTimes(2);
    const { app: semToken } = await montar();
    expect((await semToken.inject({ method: "POST", url, payload: { ref: nota.ref } })).statusCode).toBe(503);
  });

  it("serviço emitirNfse exportado para a Resolve grava a nota da empresa com origem resolve", async () => {
    const { app, rotas } = await montar({
      resposta: () => json({ status: "autorizado", numero: "44", codigo_verificacao: "AB12" }),
    });
    await app.inject({
      method: "PUT",
      url: "/api/erp/fiscal/empresa",
      headers: { authorization: "Bearer a" },
      payload: empresaFiscalSintetica(),
    });
    const nota = await rotas.emitirNfse(TENANT, EMP_A, "resolve", {
      chave: "resolve:RES-2026-000001",
      tomador: { nome: faker.person.fullName(), documento: cnpjSintetico() },
      discriminacao: "Reparo hidráulico",
      valorCentavos: 20000,
      itemListaServico: "7.02",
      codigoTributarioMunicipio: "070201",
      aliquotaIss: 3,
      origem: { modulo: "resolve", referencia: "RES-2026-000001" },
    });
    expect(nota.estado).toBe("autorizada");
    expect(nota.numero).toBe("44");
    expect(nota.destinatario.documentoMascarado).toMatch(/^\*\*\*\d{4}$/);
  });
  it("PDV do ERP: preço e NCM do catálogo da empresa; item com pendência fiscal é barrado", async () => {
    const { app, requisitar } = await montar();
    const a = { authorization: "Bearer a" };
    await app.inject({ method: "PUT", url: "/api/erp/fiscal/empresa", headers: a, payload: empresaFiscalSintetica() });
    const r = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/pdv/nfce",
      headers: a,
      payload: {
        chave: "pdv-0001",
        itens: [{ itemId: "item-ok", quantidade: 2 }],
        pagamentos: [{ forma: "dinheiro", valorCentavos: 5000 }],
      },
    });
    expect(r.statusCode).toBe(200);
    const corpo = JSON.parse(String((requisitar.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(corpo.items[0]).toMatchObject({ codigo_ncm: "82054000", valor_unitario_comercial: 24.5, valor_bruto: 49 });
    const pend = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/pdv/nfce",
      headers: a,
      payload: {
        chave: "pdv-0002",
        itens: [{ itemId: "item-pendente", quantidade: 1 }],
        pagamentos: [{ forma: "pix", valorCentavos: 1000 }],
      },
    });
    expect(pend.statusCode).toBe(409);
    // Outra empresa não enxerga o item do catálogo da empresa A.
    await app.inject({
      method: "PUT",
      url: "/api/erp/fiscal/empresa",
      headers: { authorization: "Bearer b" },
      payload: empresaFiscalSintetica(),
    });
    const outra = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/pdv/nfce",
      headers: { authorization: "Bearer b" },
      payload: {
        chave: "pdv-0003",
        itens: [{ itemId: "item-ok", quantidade: 1 }],
        pagamentos: [{ forma: "pix", valorCentavos: 2450 }],
      },
    });
    expect(outra.statusCode).toBe(404);
  });
  it("emissor do PDV do ERP: venda vira NFC-e com o fiscal do catálogo; item sem cadastro fiscal não emite", async () => {
    const { app, rotas, requisitar } = await montar();
    await app.inject({
      method: "PUT",
      url: "/api/erp/fiscal/empresa",
      headers: { authorization: "Bearer a" },
      payload: empresaFiscalSintetica(),
    });
    const venda = {
      tenantId: TENANT,
      empresaId: EMP_A,
      vendaId: "venda-pdv-1",
      numeroVenda: 1,
      itens: [{ produtoId: "item-ok", descricao: "Chave de fenda", quantidade: 2, valorUnitarioCentavos: 2300 }],
      pagamentos: [{ meio: "pix" as const, valorCentavos: 4600 }],
      totalCentavos: 4600,
    };
    const r = await rotas.emissorNfcePdv.emitirNfce(venda);
    expect(r.status).toBe("autorizada");
    expect(r.numero).toBe(9);
    expect(r.chave).toMatch(/^51\d{42}$/);
    const corpo = JSON.parse(String((requisitar.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    // NCM do catálogo; preço o que o caixa cobrou.
    expect(corpo.items[0]).toMatchObject({ codigo_ncm: "82054000", valor_unitario_comercial: 23, valor_bruto: 46 });
    expect(corpo.formas_pagamento[0]).toMatchObject({ forma_pagamento: "17" });
    // Item avulso (sem produto) ou de outra empresa: erro claro, nada vai à Focus.
    requisitar.mockClear();
    await expect(
      rotas.emissorNfcePdv.emitirNfce({
        ...venda,
        vendaId: "venda-pdv-2",
        itens: [{ ...venda.itens[0]!, produtoId: null }],
      }),
    ).rejects.toThrow(/cadastro fiscal/);
    await expect(
      rotas.emissorNfcePdv.emitirNfce({ ...venda, empresaId: EMP_B, vendaId: "venda-pdv-3" }),
    ).rejects.toThrow(/não encontrado/);
    expect(requisitar).not.toHaveBeenCalled();
  });
  it("cofre A1: 401 sem sessão, 403 sem administrador, 503 sem KMS, 422 com arquivo inválido", async () => {
    const corpo = { arquivoBase64: Buffer.from("isto não é um pfx válido").toString("base64"), senha: "x" };
    const { app } = await montar();
    const url = "/api/erp/fiscal/certificados/upload";
    expect((await app.inject({ method: "POST", url, payload: corpo })).statusCode).toBe(401);
    expect((await app.inject({ method: "GET", url: "/api/erp/fiscal/certificados" })).statusCode).toBe(401);
    expect(
      (await app.inject({ method: "POST", url, payload: corpo, headers: { authorization: "Bearer a" } })).statusCode,
    ).toBe(403);
    const sem = await app.inject({ method: "POST", url, payload: corpo, headers: { authorization: "Bearer admin" } });
    expect(sem.statusCode).toBe(503);
    expect(sem.json().erro).toContain("KMS");
    const { app: comKms } = await montar({ kms: true });
    const inv = await comKms.inject({
      method: "POST",
      url,
      payload: corpo,
      headers: { authorization: "Bearer admin" },
    });
    expect(inv.statusCode).toBe(422);
    const sit = (
      await comKms.inject({ url: "/api/erp/fiscal/certificados", headers: { authorization: "Bearer b" } })
    ).json();
    expect(sit.situacao).toBe("ausente");
    expect(sit.kmsConfigurado).toBe(true);
    expect(JSON.stringify(sit)).not.toContain("ATIVO_E_HOMOLOGADO");
  });
  it("NCM: 401/403, carga da tabela oficial, sugestão por regra sem IA e isolamento por empresa", async () => {
    const { app } = await montar();
    const carga = {
      Data_Ultima_Atualizacao_NCM: "Vigente a partir de 01/04/2026",
      Ato: "Resolução Gecex",
      Nomenclaturas: [
        { Codigo: "90.03", Descricao: "Armações para óculos e artigos semelhantes" },
        { Codigo: "9003.11.00", Descricao: "-- De plásticos" },
        { Codigo: "2523.29.10", Descricao: "--- Cimento Portland comum" },
      ],
    };
    const url = "/api/erp/fiscal/ncm/tabela";
    expect((await app.inject({ method: "POST", url, payload: carga })).statusCode).toBe(401);
    expect(
      (await app.inject({ method: "POST", url, payload: carga, headers: { authorization: "Bearer leitor" } }))
        .statusCode,
    ).toBe(403);
    const a = { authorization: "Bearer a" };
    expect((await app.inject({ method: "POST", url, payload: carga, headers: a })).json().tabela.total).toBe(2);
    const r = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/ncm/classificar",
      headers: a,
      payload: { descricao: "Armação de óculos em plástico" },
    });
    expect(r.statusCode).toBe(200);
    expect(r.json().classificacao).toMatchObject({ ncm: "90031100", origem: "regra", revisaoHumanaObrigatoria: true });
    const b = { authorization: "Bearer b" };
    expect((await app.inject({ method: "GET", url, headers: b })).json().tabela).toBeNull();
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/erp/fiscal/ncm/classificar",
          headers: b,
          payload: { descricao: "Armação" },
        })
      ).statusCode,
    ).toBe(409);
    expect(
      (await app.inject({ method: "GET", url: "/api/erp/fiscal/ncm/classificacoes", headers: b })).json()
        .classificacoes,
    ).toEqual([]);
  });
  it("SPED: 401/403, arquivo do razão com CNPJ e IBGE do cadastro, isolado por empresa", async () => {
    const { app } = await montar();
    const url = "/api/erp/fiscal/sped/efd-contribuicoes?inicio=2026-11-01&fim=2026-11-30";
    expect((await app.inject({ url })).statusCode).toBe(401);
    expect((await app.inject({ url, headers: { authorization: "Bearer leitor" } })).statusCode).toBe(403);
    const a = { authorization: "Bearer a" };
    const emp = empresaFiscalSintetica({
      regimeTributario: "normal",
      apuracaoPisCofins: "cumulativo",
      contador: { nome: faker.person.fullName(), cpf: "00000000191", crc: "MT-000000/O" },
    });
    await app.inject({ method: "PUT", url: "/api/erp/fiscal/empresa", headers: a, payload: emp });
    const r = await app.inject({ url, headers: a });
    expect(r.statusCode).toBe(200);
    expect(r.headers["content-disposition"]).toContain(`EFD-Contribuicoes_${emp.cnpj}_202611.txt`);
    expect(r.body).toContain(`|${emp.cnpj}|MT|5107958|`);
    expect(r.body).toContain("|F100|1|");
    const ecd = await app.inject({
      url: "/api/erp/fiscal/sped/ecd?inicio=2026-01-01&fim=2026-12-31&formato=json",
      headers: a,
    });
    expect(ecd.json().conteudo).toContain("|I250|");
    // Empresa B sem cadastro fiscal: 409 (nunca CNPJ fictício).
    expect((await app.inject({ url, headers: { authorization: "Bearer b" } })).statusCode).toBe(409);
  });
  it("pacote do contador: ZIP com SPED do razão e a relação de notas; sem cadastro fiscal, 409", async () => {
    const { app } = await montar();
    const url = "/api/admin/erp/fiscal/pacote-contador?competencia=2026-11";
    expect((await app.inject({ url })).statusCode).toBe(401);
    expect((await app.inject({ url, headers: { authorization: "Bearer b" } })).statusCode).toBe(409);
    const a = { authorization: "Bearer a" };
    await app.inject({
      method: "PUT",
      url: "/api/erp/fiscal/empresa",
      headers: a,
      payload: empresaFiscalSintetica({
        contador: { nome: faker.person.fullName(), cpf: "00000000191", crc: "MT-1/O" },
      }),
    });
    const r = (await app.inject({ url, headers: a })).json();
    // Simples Nacional: sem EFD-Contribuições (com aviso), com ECD e CSV das notas.
    expect(r.arquivos.map((x: { nome: string }) => x.nome)).toEqual([
      expect.stringMatching(/^ECD_\d{14}_2026\.txt$/),
      "documentos-fiscais-2026-11.csv",
    ]);
    expect(r.avisos.join(" ")).toContain("Simples Nacional");
    const zip = await app.inject({ url: `${url}&download=true`, headers: a });
    expect(zip.headers["content-type"]).toBe("application/zip");
    expect(zip.rawPayload.readUInt32LE(0)).toBe(0x04034b50);
  });
});
