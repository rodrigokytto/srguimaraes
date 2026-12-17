import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria } from "@plataforma/modulo-sdk";
import { beforeEach, describe, expect, it } from "vitest";
import { ServicoVistoriasLocacao } from "./vistoria-locacao.ts";

describe("Vistorias de Locação com Laudo e Comparativo Entrada/Saída - Onda 1 Imobiliária", () => {
  const tenantId = "a0000000-0000-0000-0000-000000000001";
  let repo: RegistrosMemoria;
  let barramento: BarramentoMemoria;

  beforeEach(() => {
    repo = new RegistrosMemoria();
    barramento = new BarramentoMemoria();
    ServicoVistoriasLocacao.configurar(repo, barramento);
  });

  it("deve criar um laudo de vistoria de entrada com hash SHA-256 inviolável", async () => {
    const vistoria = await ServicoVistoriasLocacao.criar(tenantId, {
      contratoId: "CTR-2026-0042",
      imovelId: "IMO-TARUMA-102",
      tipo: "entrada",
      dataVistoria: "2026-01-15",
      vistoriador: {
        nome: "Carlos Vistoriador",
        cargo: "Vistoriador Oficial Guimarães",
        creci: "CRECI-MT 8899",
      },
      locadorNome: "Proprietário Exemplo",
      locatarioNome: "Inquilino Exemplo",
      comodos: [
        {
          nome: "Sala de Estar",
          estadoGeral: "novo",
          pintura: "Pintura nova fosca Suvinil branco neve",
          piso: "Porcelanato 84x84 polido sem trincas",
          portasJanelas: "Janela blindex perfeita com fecho",
          eletricaHidraulica: "3 tomadas e 1 interruptor funcionando",
          fotos: [
            {
              id: "f1",
              descricao: "Visão panorâmica da sala",
              url: "https://guimaraes.kytto.com.br/fotos/vistoria-sala.jpg",
            },
          ],
        },
        {
          nome: "Quarto Principal",
          estadoGeral: "bom",
          pintura: "Sem manchas",
          piso: "Perfeito",
          portasJanelas: "Porta de madeira com chave",
          eletricaHidraulica: "Ok",
          fotos: [],
        },
      ],
      medidores: {
        aguaLeitura: 120.5,
        energiaLeitura: 4500,
      },
      chaves: [
        { tipo: "porta_principal", quantidade: 2 },
        { tipo: "portao", quantidade: 1 },
      ],
    });

    expect(vistoria.id).toBeDefined();
    expect(vistoria.status).toBe("aguardando_assinatura");
    expect(vistoria.sha256Laudo).toBeDefined();
    expect(vistoria.sha256Laudo?.length).toBe(64);
  });

  it("deve assinar o laudo com assinatura individual por link/papel", async () => {
    const vistoria = await ServicoVistoriasLocacao.criar(tenantId, {
      contratoId: "CTR-2026-0042",
      imovelId: "IMO-TARUMA-102",
      tipo: "entrada",
      dataVistoria: "2026-01-15",
      vistoriador: {
        nome: "Carlos Vistoriador",
        creci: "CRECI-MT 8899",
      },
      locadorNome: "Proprietário Exemplo",
      locatarioNome: "Inquilino Exemplo",
      comodos: [
        {
          nome: "Sala",
          estadoGeral: "bom",
          pintura: "Boa",
          piso: "Bom",
          portasJanelas: "Boa",
          eletricaHidraulica: "Boa",
          fotos: [],
        },
      ],
    });

    // 1ª assinatura: vistoriador
    const assVistoriador = await ServicoVistoriasLocacao.assinarParte(tenantId, vistoria.id, {
      papel: "vistoriador",
      nome: "Carlos Vistoriador",
      cpfMascarado: "***.456.789-**",
      ipOrigem: "177.100.20.1",
    });
    expect(assVistoriador.status).toBe("aguardando_assinatura");
    expect(assVistoriador.assinaturas.length).toBe(1);

    // 2ª assinatura: inquilino/locatário
    const assCompleta = await ServicoVistoriasLocacao.assinarParte(tenantId, vistoria.id, {
      papel: "locatario",
      nome: "Inquilino Exemplo",
      cpfMascarado: "***.321.654-**",
      ipOrigem: "177.100.20.2",
    });
    expect(assCompleta.status).toBe("assinado");
    expect(assCompleta.assinaturas.length).toBe(2);
    expect(assCompleta.assinaturas[0]?.hashSha256.length).toBe(64);
    expect(assCompleta.assinaturas[1]?.hashSha256.length).toBe(64);
  });

  it("deve comparar vistoria de entrada e vistoria de saída acusando divergências com precisão", async () => {
    const vEntrada = await ServicoVistoriasLocacao.criar(tenantId, {
      contratoId: "CTR-2026-0042",
      imovelId: "IMO-TARUMA-102",
      tipo: "entrada",
      dataVistoria: "2025-01-15",
      vistoriador: { nome: "Carlos Vistoriador" },
      locadorNome: "Proprietário",
      locatarioNome: "Inquilino",
      comodos: [
        {
          nome: "Sala",
          estadoGeral: "novo",
          pintura: "Nova",
          piso: "Novo",
          portasJanelas: "Nova",
          eletricaHidraulica: "Nova",
          fotos: [],
        },
        {
          nome: "Cozinha",
          estadoGeral: "bom",
          pintura: "Boa",
          piso: "Bom",
          portasJanelas: "Boa",
          eletricaHidraulica: "Boa",
          fotos: [],
        },
      ],
      medidores: { aguaLeitura: 100, energiaLeitura: 2000 },
      chaves: [{ tipo: "porta_principal", quantidade: 2 }],
    });

    const vSaida = await ServicoVistoriasLocacao.criar(tenantId, {
      contratoId: "CTR-2026-0042",
      imovelId: "IMO-TARUMA-102",
      tipo: "saida",
      dataVistoria: "2026-01-15",
      vistoriador: { nome: "Carlos Vistoriador" },
      locadorNome: "Proprietário",
      locatarioNome: "Inquilino",
      comodos: [
        {
          nome: "Sala",
          estadoGeral: "regular",
          pintura: "Pintura com manchas e furos de bucha",
          piso: "Novo",
          portasJanelas: "Nova",
          eletricaHidraulica: "Nova",
          observacoes: "Necessita repintura completa",
          fotos: [],
        },
        {
          nome: "Cozinha",
          estadoGeral: "bom",
          pintura: "Boa",
          piso: "Bom",
          portasJanelas: "Boa",
          eletricaHidraulica: "Boa",
          fotos: [],
        },
      ],
      medidores: { aguaLeitura: 250, energiaLeitura: 3800 },
      chaves: [{ tipo: "porta_principal", quantidade: 2 }],
    });

    const comparativo = ServicoVistoriasLocacao.compararEntradaSaida(vEntrada, vSaida);
    expect(comparativo.conformidadeGeral).toBe("avarias_significativas");
    expect(comparativo.divergenciasComodos.length).toBe(1);
    expect(comparativo.divergenciasComodos[0]?.comodo).toBe("Sala");
    expect(comparativo.divergenciasComodos[0]?.estadoEntrada).toBe("novo");
    expect(comparativo.divergenciasComodos[0]?.estadoSaida).toBe("regular");
    expect(comparativo.diferencaConsumo.aguaM3).toBe(150);
    expect(comparativo.diferencaConsumo.energiaKwh).toBe(1800);
    expect(comparativo.chavesDevolvidasCorretamente).toBe(true);
    expect(comparativo.hashComparativo.length).toBe(64);
  });
});
