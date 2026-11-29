import { fakerPT_BR } from "@faker-js/faker";
import { describe, expect, it } from "vitest";
import {
  calcularRepassesPixPrestadores,
  despacharTecnicoGeointeligente,
  emitirNfseTangaraDaSerra,
  triarMensagemClienteIa,
} from "./resolve-ia-onda32.ts";

describe("Resolve IA Avançada - Onda v32", () => {
  it("deve despachar técnico geointeligente combinando especialidade, viatura e SLA de urgência", () => {
    const despacho = despacharTecnicoGeointeligente({
      chamadoId: "CH-100",
      bairroDestino: "Jardim Tarumã",
      categoriaServico: "hidraulica",
      urgencia: "emergencia",
    });

    expect(despacho.sucesso).toBe(true);
    expect(despacho.tecnicoAtribuido.especialidades).toContain("hidraulica");
    expect(despacho.slaMaximoHoras).toBe(2); // Emergência = 2 horas
    expect(despacho.distanciaEstimadaKm).toBeGreaterThan(0);
    expect(despacho.tecnicoAtribuido.viaturaPlaca).toBeDefined();
  });

  it("deve triar mensagem de emergência no WhatsApp instruindo corte de energia imediato", () => {
    const triagem = triarMensagemClienteIa(
      "Socorro, começou a sair faísca e cheiro de queimado no quadro de luz da sala!",
      "Dona Rosa",
    );

    expect(triagem.alertaRiscoCritico).toBe(true);
    expect(triagem.urgenciaClassificada).toBe("emergencia");
    expect(triagem.instrucaoSegurancaImediata).toContain("DESLIGUE A CHAVE GERAL");
    expect(triagem.categoriaSugerida).toBe("eletrica");
    expect(triagem.respostaBotWhatsApp).toContain("DISJUNTOR GERAL");
  });

  it("deve calcular repasses Pix com retenção da taxa da plataforma (18%) e ISSQN Tangará (3%)", () => {
    const repasses = calcularRepassesPixPrestadores([
      {
        ordemProtocolo: "RES-01",
        prestadorId: "prest-01",
        prestadorNome: "Marcos Eletricista",
        chavePix: "marcos@pix.com",
        valorMaoObraCentavos: 100000,
      },
      {
        ordemProtocolo: "RES-02",
        prestadorId: "prest-01",
        prestadorNome: "Marcos Eletricista",
        chavePix: "marcos@pix.com",
        valorMaoObraCentavos: 50000,
      },
    ]);

    expect(repasses.length).toBe(1);
    const r = repasses[0]!;
    expect(r.totalServicosCentavos).toBe(150000); // R$ 1.500,00
    expect(r.taxaPlataformaResolvePct).toBe(18.0);
    expect(r.valorTaxaPlataformaCentavos).toBe(27000); // 18% = R$ 270,00
    expect(r.issqnRetidoCentavos).toBe(4500); // 3% = R$ 45,00
    expect(r.valorLiquidoRepasseCentavos).toBe(118500); // R$ 1.185,00
    expect(r.hashOperacaoSha256.length).toBe(64);
  });

  it("monta só o rascunho do RPS da NFS-e, sem número nem link inventado", () => {
    const nfse = emitirNfseTangaraDaSerra({
      ordemProtocolo: "RES-2026-99",
      tomadorNome: fakerPT_BR.person.fullName(),
      tomadorCpfCnpj: fakerPT_BR.string.numeric(11),
      tomadorEmail: fakerPT_BR.internet.email(),
      descricaoServico: "Manutenção de instalações elétricas e substituição de disjuntores",
      valorServicoCentavos: 45000,
    });

    expect(nfse.situacao).toBe("rps_rascunho");
    expect(nfse.transmitida).toBe(false);
    expect(nfse.numeroNfse).toBeNull();
    expect(nfse.numeroRps).toMatch(/^RPS-/);
    expect(nfse.servico.aliquotaIssqnPct).toBe(3.0);
    expect(nfse.servico.valorIssqnCentavos).toBe(1350);
    expect(nfse.xmlRpsSemAssinatura).toContain("5107958"); // código IBGE de Tangará da Serra
    expect(nfse.tomador.documentoMascarado).toMatch(/^\*\*\*\d{4}$/);
    expect(nfse.comoEmitir).toContain("/plataforma/fiscal");
  });
});
