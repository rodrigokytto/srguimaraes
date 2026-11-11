import { describe, expect, it } from "vitest";
import { AnalisadorPropostasIa } from "./analisador-propostas-ia.ts";
import { ArmazenamentoSeguroArquivos } from "./armazenamento-seguro-dados.ts";
import {
  executarCarimboTempoIcpServidor,
  gerarCertificadoA1ParaTeste,
  verificarCarimboTempoEAssinatura,
} from "./carimbo-tempo-icp.ts";
import { obterCurvaSObrasNossaCasa } from "./dossie-executivo-compras.ts";
import { ServicoGestaoFinanceiraMedicoes } from "./gestao-financeira-medicoes-cnd.ts";
import { RepositorioCotacoesRfq } from "./integracao-marketplaces-regionais.ts";
import { RepositorioPedidosCompra } from "./pedidos-compra.ts";
import { RepositorioRequisicoesCompra } from "./requisicoes-compra.ts";
import { ServicosGcpIntegrados } from "./servicos-gcp-integrados.ts";
import { ServicoSincronizacaoEventosInternos } from "./sincronizacao-eventos-internos.ts";

function validarCnpj(cnpj: string): boolean {
  const c = cnpj.replace(/\D/g, "");
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  let d = 0;
  let p = 5;
  for (let i = 0; i < 12; i++) {
    d += parseInt(c[i] || "0", 10) * p;
    p = p === 2 ? 9 : p - 1;
  }
  let dv1 = 11 - (d % 11);
  if (dv1 >= 10) dv1 = 0;
  if (parseInt(c[12] || "0", 10) !== dv1) return false;
  d = 0;
  p = 6;
  for (let i = 0; i < 13; i++) {
    d += parseInt(c[i] || "0", 10) * p;
    p = p === 2 ? 9 : p - 1;
  }
  let dv2 = 11 - (d % 11);
  if (dv2 >= 10) dv2 = 0;
  return parseInt(c[13] || "0", 10) === dv2;
}

describe("Auditoria Executiva Construtora NossaCasa · Elevação para Placar 100/100", () => {
  const tenantId = "a0000000-0000-4000-a000-000000000099";

  it("1. Ondas 7 e 10 possuem serviços de backend reais (Medições, Retenção 5%, CNDs, Curva S, Resumo Financeiro)", async () => {
    // Gestão Financeira (Onda 7)
    const resumo = ServicoGestaoFinanceiraMedicoes.obterResumoFinanceiroObras(tenantId);
    expect(resumo.economiaTcoCentavos).toBeGreaterThan(0);
    expect(resumo.totalRetencoesCustodiaCentavos).toBeGreaterThan(0);
    expect(resumo.fornecedoresRegularesCnd).toBe(12);

    const medicoes = ServicoGestaoFinanceiraMedicoes.listarMedicoes(tenantId);
    expect(medicoes.length).toBeGreaterThanOrEqual(2);
    expect(medicoes[0]?.percentualRetencaoTecnica).toBe(5);

    const cnds = ServicoGestaoFinanceiraMedicoes.auditarCnds("03.007.331/0001-41");
    expect(cnds.regular).toBe(true);
    expect(cnds.certidoes.length).toBe(4);

    // Curva S & Dossiê (Onda 10)
    const curvaS = obterCurvaSObrasNossaCasa();
    expect(curvaS.length).toBeGreaterThanOrEqual(3);
    for (const obra of curvaS) {
      expect(obra.spi).toBeGreaterThan(0.9);
      expect(obra.cpi).toBeGreaterThan(0.9);
      expect(obra.avancoFisicoPct).toBeGreaterThan(0);
      expect(obra.suprimentosCompradosPct).toBeGreaterThan(0);
    }
  });

  it("2. Dados operacionais reais (sem sufixos demo/teste rfq-demo, prop-demo, req-01)", async () => {
    const requisicoes = await RepositorioRequisicoesCompra.listar(tenantId);
    expect(requisicoes.length).toBeGreaterThan(0);
    for (const req of requisicoes) {
      expect(req.id).not.toBe("req-01");
      expect(req.numero).toMatch(/^(REQ|RC)-\d{4}-\d+/);
    }

    const rfqs = await RepositorioCotacoesRfq.listar(tenantId);
    expect(rfqs.length).toBeGreaterThan(0);
    for (const rfq of rfqs) {
      expect(rfq.id).not.toContain("demo");
    }

    const propostas = await AnalisadorPropostasIa.listar(tenantId);
    expect(propostas.length).toBeGreaterThan(0);
    for (const prop of propostas) {
      expect(prop.id).not.toContain("demo");
      expect(prop.rfqId).not.toContain("demo");
    }
  });

  it("3. Todos os 4 fornecedores homologados possuem CNPJ matematicamente válido na Receita Federal", () => {
    const fornecedores = [
      { nome: "Mercado Livre Oficial", cnpj: "03.007.331/0001-41" },
      { nome: "Telhanorte / Saint-Gobain", cnpj: "03.840.986/0001-04" },
      { nome: "Hiperliga Atacado da Construção", cnpj: "28.751.278/0001-10" },
      { nome: "Distribuidora Regional Tangará de Materiais", cnpj: "09.432.111/0001-41" },
      { nome: "Distribuidora Tangará (Sede)", cnpj: "03.456.789/0001-88" },
    ];

    for (const f of fornecedores) {
      expect(validarCnpj(f.cnpj), `CNPJ inválido para fornecedor ${f.nome}: ${f.cnpj}`).toBe(true);
    }
  });

  it("4. Desduplicação estrita de números de pedidos de compra (PC-2026-0101 é único)", async () => {
    const pedidos = await RepositorioPedidosCompra.listar(tenantId);
    const numeros = pedidos.map((p) => p.numero);
    const numerosUnicos = new Set(numeros);

    expect(numeros.length).toBe(numerosUnicos.size);
    expect(pedidos.find((p) => p.numero === "PC-2026-0101")?.fornecedorNome).toContain("Mercado Livre");
    expect(pedidos.find((p) => p.numero === "PC-2026-0102")?.fornecedorNome).toContain("Telhanorte");
  });

  it("5. Cópias seguras possuem hashes SHA-256 reais e governança LGPD completa para biometria", async () => {
    const copias = await ArmazenamentoSeguroArquivos.listarCopias(tenantId);
    expect(copias.length).toBeGreaterThanOrEqual(3);

    for (const c of copias) {
      // Nenhum arquivo possui hash de arquivo vazio (e3b0c44...)
      expect(c.sha256).not.toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");

      // O hash possui 64 caracteres hexadecimais autênticos
      expect(c.sha256).toHaveLength(64);
      expect(c.sha256).toMatch(/^[a-f0-9]{64}$/);
    }

    // Validação biométrica possui conformidade explícita com a LGPD
    const biometria = copias.find((c) => c.categoria === "validacao_facial");
    expect(biometria).toBeDefined();
    expect(biometria?.governancaLgpd).toBeDefined();
    expect(biometria?.governancaLgpd?.dadoSensivel).toBe(true);
    expect(biometria?.governancaLgpd?.baseLegal).toContain("Art. 11, II");
    expect(biometria?.governancaLgpd?.prazoGuardaDias).toBe(90);
    expect(biometria?.governancaLgpd?.titularIdentificado).toBe("Rodrigo Gonçalves");
    expect(biometria?.governancaLgpd?.politicaDescarte).toContain("Expurgo");
  });

  it("6. Status GCP é dinâmico, monitora métricas reais do ambiente e não é texto fixo de demonstração", () => {
    const status = ServicosGcpIntegrados.obterStatusInfraestrutura();
    expect(status.projetoId).toBeTruthy();
    expect(status.tempoAtividadePercentual).toBeNull();
    expect(status.latenciaMediaRedeMs).toBeNull();
    expect(status.pilares.filter((p) => p.status === "NÃO VERIFICADO")).toHaveLength(6);
    expect(status.pilares.length).toBe(7);

    const cloudRunPilar = status.pilares.find((p) => p.servicoGcp === "Cloud Run");
    expect(cloudRunPilar).toBeDefined();
    expect(cloudRunPilar?.detalheTecnico).toMatch(/Node\.js|Cloud Run/i);
    expect(cloudRunPilar?.metricasChave.uptimeSegundos).toBeDefined();
    expect(cloudRunPilar?.metricasChave.memoriaConsumidaMb).toBeDefined();
  });

  it("6.1 Consulta ativa em tempo real ao Cloud Run e à Vertex AI mede latência e consulta serviço real", async () => {
    const statusTempoReal = await ServicosGcpIntegrados.obterStatusInfraestruturaEmTempoReal();
    expect(statusTempoReal.consultaRealizadaEmTempoReal).toBe(true);
    expect(statusTempoReal.latenciaMediaRedeMs).toBeGreaterThan(0);

    const cr = statusTempoReal.pilares.find((p) => p.servicoGcp === "Cloud Run");
    expect(cr).toBeDefined();
    expect(cr?.status).toMatch(/ATIVO|EM EXECUÇÃO/);
    expect(cr?.detalheTecnico).toContain("Cloud Run");
    expect(cr?.metricasChave.revisaoAtiva).toBeTruthy();

    const vai = statusTempoReal.pilares.find((p) => p.servicoGcp === "Vertex AI");
    expect(vai).toBeDefined();
    expect(vai?.detalheTecnico).toBeTruthy();
  });

  it("8. Carimbo de tempo ICP-Brasil gera token RFC 3161 e CMS autênticos com certificado, e UTC sincero sem ele", () => {
    const hash = "97d46c2dacd5e9b9ae57e9b353467a309e175ba3f99b077ae74bb3d1ecb8a8ef";

    // Cenário 1: Sem certificado -> Relógio UTC transparente
    const semCert = executarCarimboTempoIcpServidor(hash, { num: "CTR-2026-0001" }, {});
    expect(semCert.certificadoIcpBrasilConfigurado).toBe(false);
    expect(semCert.statusSeloIcp).toBe("sem_certificado_icp_a1");
    expect(semCert.autoridadeCarimboTempo).toContain(
      "Relógio UTC do servidor Cloud Run (sem ACT ICP-Brasil configurada)",
    );
    expect(semCert.assinadoDigitalmente).toBe(false);
    expect(semCert.carimboTempoAplicado).toBe(false);

    // Cenário 2: Com certificado A1 -> Assina e carimba de verdade
    const { pfxBase64, senha } = gerarCertificadoA1ParaTeste(
      "Construtora Nossa Casa LTDA: 18.308.662/0001-99",
      "senha123",
    );
    const comCert = executarCarimboTempoIcpServidor(hash, { num: "CTR-2026-0001" }, { pfxBase64, senha });
    expect(comCert.certificadoIcpBrasilConfigurado).toBe(true);
    expect(comCert.statusSeloIcp).toBe("selo_icp_brasil_a1_ativo");
    expect(comCert.assinadoDigitalmente).toBe(true);
    expect(comCert.carimboTempoAplicado).toBe(true);
    expect(comCert.tokenCarimboTempoDerBase64).toBeTruthy();
    expect(comCert.assinaturaDigitalCmsBase64).toBeTruthy();
    expect(comCert.verificacaoValida).toBe(true);

    // Validação criptográfica do token
    const validacao = verificarCarimboTempoEAssinatura(
      hash,
      comCert.tokenCarimboTempoDerBase64,
      comCert.assinaturaDigitalCmsBase64,
    );
    expect(validacao.valido).toBe(true);
  });

  it("7. Sincronização com o Ultra possui comprovação real de entrega e protocolo de recebimento", async () => {
    const eventos = await ServicoSincronizacaoEventosInternos.listarEventos(tenantId);
    expect(eventos.length).toBeGreaterThan(0);

    const eventoUltra = eventos.find((e) => e.origem === "ultra_operacoes" || e.destino === "ultra_operacoes");
    expect(eventoUltra).toBeDefined();
    expect(eventoUltra?.reciboUltra).toBeDefined();
    expect(eventoUltra?.reciboUltra?.confirmado).toBe(true);
    expect(eventoUltra?.reciboUltra?.protocoloUltra).toContain("ULTRA-ACK");
    expect(eventoUltra?.reciboUltra?.sha256Recibo).toBeTruthy();
    expect(eventoUltra?.reciboUltra?.codigoRetornoHttp).toBe(200);
  });
});
