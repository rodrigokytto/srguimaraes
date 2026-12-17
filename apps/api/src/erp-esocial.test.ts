import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { gerarCertificadoTeste } from "@plataforma/mod-documentos";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarEsocialErp } from "./erp-esocial.ts";
import { ErroComunicacaoEsocial, type PedidoEsocial, URLS_ESOCIAL } from "./erp-esocial-ws.ts";
import { validarXsd, XSD_RETORNO_ENVIO, XSD_RETORNO_PROCESSAMENTO } from "./erp-esocial-xml.ts";
import { registrarFolhaErp } from "./erp-folha.ts";
import { cnpjSintetico, cpfSintetico, resolverSiteErp, sessoesErp, TENANT_ERP } from "./erp-operacao-teste.ts";
import { ServicoTrilhaErp } from "./erp-trilha.ts";

const AGORA = new Date("2026-11-30T12:00:00Z");
const SENHA = faker.internet.password({ length: 12 });
const PFX = Buffer.from(gerarCertificadoTeste("EMPRESA SINTETICA DE TESTE", SENHA, AGORA), "base64");

const TABELAS = [
  {
    tipo: "inss",
    vigenciaInicio: "2026-01-01",
    fonte: "Tabela sintética de teste (portaria fictícia)",
    faixasInss: [
      { ateCentavos: 100000, aliquota: 0.075 },
      { ateCentavos: null, aliquota: 0.09 },
    ],
  },
  {
    tipo: "irrf",
    vigenciaInicio: "2026-01-01",
    fonte: "Tabela sintética de teste (lei fictícia)",
    faixasIrrf: [
      { ateCentavos: 200000, aliquota: 0, deducaoCentavos: 0 },
      { ateCentavos: null, aliquota: 0.1, deducaoCentavos: 20000 },
    ],
  },
];
const CONFIG = {
  codLotacao: "LOT-SEDE",
  ideTabRubr: "TABFOLHA",
  rubricas: { salario: "SAL001", comissao: "COM001", inss: "INSS01", irrf: "IRRF01" },
};

/** Sessões dos testes do ERP mais uma de RH (folha sem produção) e uma de RH com produção. */
const sessoes = (cab?: string): Promise<Sessao | null> => {
  const rh = (p: string[]): Sessao => ({
    tenantId: TENANT_ERP,
    usuarioId: "u-rh",
    permissoes: p,
    site: "guimaraes",
    expiraEm: 0,
  });
  if (cab === "Bearer rh") return Promise.resolve(rh(["rh.folha"]));
  if (cab === "Bearer rh-prod") return Promise.resolve(rh(["rh.folha", "rh.esocial.producao"]));
  return sessoesErp(cab);
};

/** Webservice falso do eSocial: recebe o lote, devolve protocolo e, na consulta, o recibo de cada evento. */
function eSocialFalso() {
  const lotes = new Map<string, string[]>();
  const pedidos: PedidoEsocial[] = [];
  let n = 0;
  const comportamento = { recusar: false, cair: 0, rejeitarEvento: null as string | null };
  const soap = (corpo: string) =>
    `<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body>${corpo}</s:Body></s:Envelope>`;
  const ide = (x: string) => /<ideEmpregador>.*?<\/ideEmpregador>/.exec(x)?.[0] ?? "";
  const transporte = vi.fn(async (p: PedidoEsocial) => {
    pedidos.push(p);
    if (comportamento.cair > 0) {
      comportamento.cair -= 1;
      throw new ErroComunicacaoEsocial("Tempo esgotado falando com o eSocial.");
    }
    if (p.url.includes("enviarloteeventos")) {
      const ids = [...p.corpo.matchAll(/<evento Id="(ID\d+)">/g)].map((m) => m[1]!);
      const protocolo = `1.2.${String(++n).padStart(19, "0")}`;
      lotes.set(protocolo, ids);
      const status = comportamento.recusar
        ? "<status><cdResposta>402</cdResposta><descResposta>Lote recusado.</descResposta><ocorrencias><ocorrencia><codigo>402</codigo><descricao>Certificado do transmissor sem procuração.</descricao><tipo>1</tipo></ocorrencia></ocorrencias></status>"
        : "<status><cdResposta>201</cdResposta><descResposta>Lote Recebido com Sucesso.</descResposta></status>";
      const recepcao = comportamento.recusar
        ? ""
        : `<dadosRecepcaoLote><dhRecepcao>2026-11-30T09:00:00</dhRecepcao><versaoAplicativoRecepcao>1.0</versaoAplicativoRecepcao><protocoloEnvio>${protocolo}</protocoloEnvio></dadosRecepcaoLote>`;
      const retorno = `<eSocial xmlns="http://www.esocial.gov.br/schema/lote/eventos/envio/retornoEnvio/v1_1_0"><retornoEnvioLoteEventos>${ide(p.corpo)}<ideTransmissor><tpInsc>1</tpInsc><nrInsc>${/<ideTransmissor><tpInsc>1<\/tpInsc><nrInsc>(\d+)/.exec(p.corpo)?.[1]}</nrInsc></ideTransmissor>${status}${recepcao}</retornoEnvioLoteEventos></eSocial>`;
      ultimos.envio = retorno;
      return {
        status: 200,
        corpo: soap(
          `<EnviarLoteEventosResponse xmlns="http://www.esocial.gov.br/servicos/empregador/lote/eventos/envio/v1_1_0"><EnviarLoteEventosResult>${retorno}</EnviarLoteEventosResult></EnviarLoteEventosResponse>`,
        ),
      };
    }
    const protocolo = /<protocoloEnvio>([^<]+)</.exec(p.corpo)?.[1] ?? "";
    const ids = lotes.get(protocolo) ?? [];
    const eventos = ids
      .map((id, i) => {
        const rejeitar = comportamento.rejeitarEvento === id;
        const proc = rejeitar
          ? "<processamento><cdResposta>401</cdResposta><descResposta>Evento com erro.</descResposta><versaoAppProcessamento>1</versaoAppProcessamento><dhProcessamento>2026-11-30T09:05:00</dhProcessamento><ocorrencias><ocorrencia><tipo>1</tipo><codigo>1234</codigo><descricao>Rubrica não cadastrada no S-1010.</descricao><localizacao>/eSocial/evtRemun</localizacao></ocorrencia></ocorrencias></processamento>"
          : "<processamento><cdResposta>201</cdResposta><descResposta>Sucesso.</descResposta><versaoAppProcessamento>1</versaoAppProcessamento><dhProcessamento>2026-11-30T09:05:00</dhProcessamento></processamento>";
        const recibo = rejeitar
          ? ""
          : `<recibo><nrRecibo>1.2.${String(i + 1).padStart(19, "0")}</nrRecibo><hash>aGFzaA==</hash></recibo>`;
        return `<evento Id="${id}"><retornoEvento><eSocial xmlns="http://www.esocial.gov.br/schema/evt/retornoEvento/v1_3_0"><retornoEvento Id="${id}"><recepcao><tpAmb>2</tpAmb><dhRecepcao>2026-11-30T09:00:00</dhRecepcao><versaoAppRecepcao>1</versaoAppRecepcao><protocoloEnvioLote>${protocolo}</protocoloEnvioLote></recepcao>${proc}${recibo}</retornoEvento></eSocial></retornoEvento></evento>`;
      })
      .join("");
    const retorno = `<eSocial xmlns="http://www.esocial.gov.br/schema/lote/eventos/envio/retornoProcessamento/v1_3_0"><retornoProcessamentoLoteEventos><status><cdResposta>201</cdResposta><descResposta>Lote processado com sucesso.</descResposta></status><dadosRecepcaoLote><dhRecepcao>2026-11-30T09:00:00</dhRecepcao><versaoAplicativoRecepcao>1</versaoAplicativoRecepcao><protocoloEnvio>${protocolo}</protocoloEnvio></dadosRecepcaoLote><dadosProcessamentoLote><versaoAplicativoProcessamentoLote>1</versaoAplicativoProcessamentoLote></dadosProcessamentoLote><retornoEventos>${eventos}</retornoEventos></retornoProcessamentoLoteEventos></eSocial>`;
    ultimos.processamento = retorno;
    return {
      status: 200,
      corpo: soap(
        `<ConsultarLoteEventosResponse xmlns="http://www.esocial.gov.br/servicos/empregador/lote/eventos/envio/consulta/retornoProcessamento/v1_1_0"><ConsultarLoteEventosResult>${retorno}</ConsultarLoteEventosResult></ConsultarLoteEventosResponse>`,
      ),
    };
  });
  const ultimos = { envio: "", processamento: "" };
  return { transporte, pedidos, comportamento, ultimos };
}

async function montar(opcoes: { ambiente?: string; semCertificado?: boolean; salarioCentavos?: number } = {}) {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  const base = { repositorio, resolverSite: resolverSiteErp, sessao: sessoes, agora: () => AGORA };
  const trilha = new ServicoTrilhaErp(base);
  const folha = await registrarFolhaErp(app, { ...base, lancarRazao: async () => ({}) }, trilha, null);
  const ws = eSocialFalso();
  await registrarEsocialErp(
    app,
    {
      ...base,
      folha,
      ambiente: "ambiente" in opcoes ? opcoes.ambiente : "restrita",
      certificado: async () => (opcoes.semCertificado ? null : { pfx: PFX, senha: SENHA }),
      transporte: ws.transporte,
    },
    trilha,
  );
  const cnpj = cnpjSintetico();
  const cpf = cpfSintetico();
  const adm = { authorization: "Bearer adm" };
  const F = "/api/admin/erp/folha";
  for (const t of TABELAS) await app.inject({ method: "POST", url: `${F}/tabelas`, headers: adm, payload: t });
  const col = await app.inject({
    method: "POST",
    url: `${F}/colaboradores`,
    headers: adm,
    payload: {
      nome: faker.person.fullName(),
      cpf,
      matricula: "0001",
      cargo: "Vendedor",
      admissao: "2025-03-01",
      salarioBaseCentavos: opcoes.salarioCentavos ?? 300000,
    },
  });
  expect(col.statusCode).toBe(201);
  const calc = await app.inject({
    method: "POST",
    url: `${F}/competencias`,
    headers: adm,
    payload: { competencia: "2026-11", cnpjEmpregador: cnpj, dataPagamento: "2026-11-30" },
  });
  expect(calc.statusCode).toBe(201);
  expect((await app.inject({ method: "POST", url: `${F}/competencias/2026-11/fechar`, headers: adm })).statusCode).toBe(
    200,
  );
  return { app, ws, cnpj, cpf, repositorio, trilha };
}

const adm = { authorization: "Bearer adm" };
const E = "/api/admin/erp/esocial";
const configurar = (app: Awaited<ReturnType<typeof montar>>["app"], headers = adm) =>
  app.inject({ method: "PUT", url: `${E}/config`, headers, payload: CONFIG });

describe("eSocial da folha: XSD, assinatura A1 e transmissão", () => {
  it("toda rota exige sessão (401) e permissão de folha (403)", async () => {
    const { app } = await montar();
    const rotas: Array<[string, string]> = [
      ["GET", `${E}/situacao`],
      ["PUT", `${E}/config`],
      ["GET", "/api/admin/erp/folha/competencias/2026-11/esocial"],
      ["GET", `${E}/competencias/2026-11`],
      ["POST", `${E}/competencias/2026-11/enviar`],
      ["POST", `${E}/envios/esoc-00000000-0000-4000-8000-000000000000/consultar`],
    ];
    for (const [method, url] of rotas) {
      expect((await app.inject({ method: method as "GET", url })).statusCode, url).toBe(401);
      const fin = await app.inject({ method: method as "GET", url, headers: { authorization: "Bearer fin" } });
      expect(fin.statusCode, url).toBe(403);
    }
  });

  it("prévia valida no XSD oficial; folha sem rubrica reprova e nada é transmitido", async () => {
    const ok = await montar();
    expect(
      (await ok.app.inject({ url: "/api/admin/erp/folha/competencias/2026-11/esocial", headers: adm })).statusCode,
    ).toBe(409);
    expect((await configurar(ok.app)).statusCode).toBe(200);
    const previa = (
      await ok.app.inject({ url: "/api/admin/erp/folha/competencias/2026-11/esocial", headers: adm })
    ).json();
    expect(previa.validacao).toMatchObject({ xsdOk: true, erros: [] });
    expect(previa.eventos.map((e: { evento: string }) => e.evento)).toEqual(["S-1200", "S-1210", "S-1299"]);
    expect(previa.leiaute).toContain("S-1.3");

    // Colaborador sem nenhum valor: S-1200 sem itensRemun, que o XSD oficial exige.
    const vazio = await montar({ salarioCentavos: 0 });
    await configurar(vazio.app);
    const p = (
      await vazio.app.inject({ url: "/api/admin/erp/folha/competencias/2026-11/esocial", headers: adm })
    ).json();
    expect(p.validacao.xsdOk).toBe(false);
    expect(p.validacao.erros.join(" ")).toContain("itensRemun");
    const envio = await vazio.app.inject({ method: "POST", url: `${E}/competencias/2026-11/enviar`, headers: adm });
    expect(envio.statusCode).toBe(422);
    expect(envio.json().erro).toContain("Nada foi enviado");
    expect(vazio.ws.transporte).not.toHaveBeenCalled();
    expect((await vazio.app.inject({ url: `${E}/competencias/2026-11`, headers: adm })).json().envios).toEqual([]);
  });

  it("sem ESOCIAL_AMBIENTE ou sem certificado A1: 503 honesto, nada assinado nem enviado", async () => {
    const semAmbiente = await montar({ ambiente: undefined });
    await configurar(semAmbiente.app);
    const r1 = await semAmbiente.app.inject({ method: "POST", url: `${E}/competencias/2026-11/enviar`, headers: adm });
    expect(r1.statusCode).toBe(503);
    expect(r1.json().erro).toContain("ESOCIAL_AMBIENTE");
    const sit = (await semAmbiente.app.inject({ url: `${E}/situacao`, headers: adm })).json();
    expect(sit).toMatchObject({ ambiente: null, transmissaoConfigurada: false, configurado: true });

    const semCert = await montar({ semCertificado: true });
    await configurar(semCert.app);
    const r2 = await semCert.app.inject({ method: "POST", url: `${E}/competencias/2026-11/enviar`, headers: adm });
    expect(r2.statusCode).toBe(503);
    expect(r2.json().erro).toContain("Sem certificado A1");
    for (const m of [semAmbiente, semCert]) {
      expect(m.ws.transporte).not.toHaveBeenCalled();
      expect((await m.app.inject({ url: `${E}/competencias/2026-11`, headers: adm })).json().envios).toEqual([]);
    }
  });

  it("caminho feliz: assina, transmite à produção restrita, guarda protocolo e recibos e depois fecha com o S-1299", async () => {
    const { app, ws, cpf, cnpj, trilha } = await montar();
    await configurar(app);
    const envio = await app.inject({ method: "POST", url: `${E}/competencias/2026-11/enviar`, headers: adm });
    expect(envio.statusCode).toBe(202);
    const [lote] = envio.json().envios;
    expect(lote).toMatchObject({
      estado: "enviado",
      ambiente: "restrita",
      etapa: "remuneracao",
      protocolo: "1.2.0000000000000000001",
    });
    expect(lote.eventos.map((e: { tipo: string; situacao: string }) => `${e.tipo}:${e.situacao}`)).toEqual([
      "S-1200:enviado",
      "S-1210:enviado",
    ]);
    // O que foi ao governo: SOAP do envio, A1 como certificado de cliente, eventos assinados com tpAmb 2.
    const [pedido] = ws.pedidos;
    expect(pedido!.url).toBe(URLS_ESOCIAL.restrita.envio);
    expect(pedido!.acaoSoap).toContain("ServicoEnviarLoteEventos/EnviarLoteEventos");
    expect(pedido!.certificadoPem).toContain("BEGIN CERTIFICATE");
    expect(pedido!.chavePem).toContain("PRIVATE KEY");
    expect(pedido!.corpo).toContain('<envioLoteEventos grupo="3">');
    expect(pedido!.corpo.match(/<Signature /g)).toHaveLength(2);
    expect(pedido!.corpo).toContain("<tpAmb>2</tpAmb>");
    expect(pedido!.corpo).toContain(`<ideTransmissor><tpInsc>1</tpInsc><nrInsc>${cnpj}</nrInsc>`);
    // A resposta falsa segue o XSD oficial de retorno.
    expect((await validarXsd(ws.ultimos.envio, XSD_RETORNO_ENVIO)).erros).toEqual([]);
    // A API não devolve o lote (com CPF) nem o CPF.
    const lista = await app.inject({ url: `${E}/competencias/2026-11`, headers: adm });
    expect(lista.body).not.toContain(cpf);
    expect(lista.body).not.toContain("loteXml");

    // Fechar o período antes do recibo do S-1200: bloqueado.
    const cedo = await app.inject({
      method: "POST",
      url: `${E}/competencias/2026-11/enviar`,
      headers: adm,
      payload: { etapa: "fechamento" },
    });
    expect(cedo.statusCode).toBe(409);
    // Reenviar a remuneração enquanto aguarda retorno: bloqueado.
    expect(
      (await app.inject({ method: "POST", url: `${E}/competencias/2026-11/enviar`, headers: adm })).statusCode,
    ).toBe(409);

    const consulta = await app.inject({ method: "POST", url: `${E}/envios/${lote.id}/consultar`, headers: adm });
    expect(consulta.statusCode).toBe(200);
    expect((await validarXsd(ws.ultimos.processamento, XSD_RETORNO_PROCESSAMENTO)).erros).toEqual([]);
    expect(ws.pedidos[1]!.url).toBe(URLS_ESOCIAL.restrita.consulta);
    const proc = consulta.json().envio;
    expect(proc.estado).toBe("processado");
    expect(proc.eventos.map((e: { situacao: string; recibo: string }) => [e.situacao, e.recibo])).toEqual([
      ["aceito", "1.2.0000000000000000001"],
      ["aceito", "1.2.0000000000000000002"],
    ]);

    const fecha = await app.inject({
      method: "POST",
      url: `${E}/competencias/2026-11/enviar`,
      headers: adm,
      payload: { etapa: "fechamento" },
    });
    expect(fecha.statusCode).toBe(202);
    expect(fecha.json().envios[0].eventos.map((e: { tipo: string }) => e.tipo)).toEqual(["S-1299"]);
    expect(ws.pedidos[2]!.corpo).toContain("<evtRemun>S</evtRemun><evtPgtos>S</evtPgtos>");
    const fechado = await app.inject({
      method: "POST",
      url: `${E}/envios/${fecha.json().envios[0].id}/consultar`,
      headers: adm,
    });
    expect(fechado.json().envio).toMatchObject({ estado: "processado", totais: { eventos: 1, aceitos: 1 } });
    // Trilha encadeada registra assinatura, envio e retorno, sem CPF.
    const registros = await trilha.listar(TENANT_ERP, "emp-a");
    expect(registros.map((r) => r.acao)).toEqual(
      expect.arrayContaining(["ESOCIAL_LOTE_ASSINADO", "ESOCIAL_LOTE_ENVIADO", "ESOCIAL_RETORNO_CONSULTADO"]),
    );
    expect(JSON.stringify(registros)).not.toContain(cpf);
  });

  it("evento rejeitado no processamento fica sem recibo e só ele é gerado de novo", async () => {
    const { app, ws } = await montar();
    await configurar(app);
    const [lote] = (await app.inject({ method: "POST", url: `${E}/competencias/2026-11/enviar`, headers: adm })).json()
      .envios;
    ws.comportamento.rejeitarEvento = lote.eventos[0].id;
    const proc = (await app.inject({ method: "POST", url: `${E}/envios/${lote.id}/consultar`, headers: adm })).json()
      .envio;
    expect(proc.estado).toBe("processado_com_erros");
    expect(proc.eventos[0]).toMatchObject({ situacao: "rejeitado", recibo: null, cdResposta: 401 });
    expect(proc.eventos[0].ocorrencias[0].descricao).toContain("S-1010");
    ws.comportamento.rejeitarEvento = null;
    const de_novo = await app.inject({ method: "POST", url: `${E}/competencias/2026-11/enviar`, headers: adm });
    expect(de_novo.statusCode).toBe(202);
    expect(de_novo.json().envios[0].eventos.map((e: { tipo: string }) => e.tipo)).toEqual(["S-1200"]);
    expect(de_novo.json().envios[0].eventos[0].id).not.toBe(lote.eventos[0].id);
  });

  it("lote recusado pelo eSocial: 422 com as ocorrências; queda de conexão: guarda e reenvia com os mesmos Ids", async () => {
    const recusa = await montar();
    await configurar(recusa.app);
    recusa.ws.comportamento.recusar = true;
    const r = await recusa.app.inject({ method: "POST", url: `${E}/competencias/2026-11/enviar`, headers: adm });
    expect(r.statusCode).toBe(422);
    expect(r.json().envios[0]).toMatchObject({ estado: "recusado", protocolo: null });
    expect(r.json().envios[0].retornoEnvio.ocorrencias[0].descricao).toContain("procuração");

    const queda = await montar();
    await configurar(queda.app);
    queda.ws.comportamento.cair = 1;
    const q1 = await queda.app.inject({ method: "POST", url: `${E}/competencias/2026-11/enviar`, headers: adm });
    expect(q1.statusCode).toBe(502);
    expect(q1.json().envios[0].estado).toBe("falha_envio");
    const q2 = await queda.app.inject({ method: "POST", url: `${E}/competencias/2026-11/enviar`, headers: adm });
    expect(q2.statusCode).toBe(202);
    expect(q2.json().envios[0]).toMatchObject({ id: q1.json().envios[0].id, estado: "enviado", tentativas: 2 });
    expect(queda.ws.pedidos[0]!.corpo).toBe(queda.ws.pedidos[1]!.corpo);
  });

  it("isola configuração e envios por empresa", async () => {
    const { app } = await montar();
    await configurar(app);
    const [lote] = (await app.inject({ method: "POST", url: `${E}/competencias/2026-11/enviar`, headers: adm })).json()
      .envios;
    const outra = { authorization: "Bearer outra" };
    expect((await app.inject({ url: `${E}/situacao`, headers: outra })).json()).toMatchObject({
      configurado: false,
      config: null,
    });
    expect((await app.inject({ url: `${E}/competencias/2026-11`, headers: outra })).json().envios).toEqual([]);
    expect(
      (await app.inject({ method: "POST", url: `${E}/envios/${lote.id}/consultar`, headers: outra })).statusCode,
    ).toBe(404);
    // A outra empresa não tem folha fechada: nada a enviar.
    await configurar(app, outra);
    expect(
      (await app.inject({ method: "POST", url: `${E}/competencias/2026-11/enviar`, headers: outra })).statusCode,
    ).toBe(404);
  });

  it("produção exige permissão própria e usa tpAmb 1 e o endereço de produção", async () => {
    const { app, ws } = await montar({ ambiente: "producao" });
    await configurar(app);
    const semPermissao = await app.inject({
      method: "POST",
      url: `${E}/competencias/2026-11/enviar`,
      headers: { authorization: "Bearer rh" },
    });
    expect(semPermissao.statusCode).toBe(403);
    const r = await app.inject({
      method: "POST",
      url: `${E}/competencias/2026-11/enviar`,
      headers: { authorization: "Bearer rh-prod" },
    });
    expect(r.statusCode).toBe(202);
    expect(ws.pedidos[0]!.url).toBe(URLS_ESOCIAL.producao.envio);
    expect(ws.pedidos[0]!.corpo).toContain("<tpAmb>1</tpAmb>");
  });
});
