import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria } from "@plataforma/modulo-sdk";
import { beforeEach, describe, expect, it } from "vitest";
import { ServicoTermoVisita } from "./termo-visita.ts";

describe("Termo de Visita Digital com Assinatura e Não-Burla - Onda 1/2 Imobiliária", () => {
  const tenantId = "a0000000-0000-0000-0000-000000000001";
  let repo: RegistrosMemoria;
  let barramento: BarramentoMemoria;

  beforeEach(() => {
    repo = new RegistrosMemoria();
    barramento = new BarramentoMemoria();
    ServicoTermoVisita.configurar(repo, barramento);
  });

  it("deve criar um termo de visita com múltiplos imóveis e cláusula de não-burla", async () => {
    const termo = await ServicoTermoVisita.criar(tenantId, {
      dataVisita: "2026-11-16",
      corretor: {
        id: "cor-01",
        nome: "Corretor Responsável",
        creci: "CRECI-MT 1234",
      },
      cliente: {
        nome: "Comprador Interessado",
        telefone: "(65) 99888-7766",
        email: "comprador@exemplo.com",
        cpfMascarado: "***.789.123-**",
      },
      imoveisVisitados: [
        {
          imovelId: "IMO-001",
          codigo: "AP-101",
          endereco: "Rua Tarumã, 120",
          horarioVisita: "15:00",
          interesseCliente: "alto",
          observacoes: "Gostou da vista e posição do sol",
        },
        {
          imovelId: "IMO-002",
          codigo: "CASA-202",
          endereco: "Av. Lions Internacional, 500",
          horarioVisita: "16:15",
          interesseCliente: "medio",
        },
      ],
    });

    expect(termo.id).toBeDefined();
    expect(termo.numeroTermo).toContain("VIS-20261116-");
    expect(termo.status).toBe("pendente");
    expect(termo.imoveisVisitados.length).toBe(2);
    expect(termo.declaracaoNaoBurla).toContain("Código Civil Brasileiro");
    expect(termo.sha256Termo).toBeDefined();
    expect(termo.sha256Termo?.length).toBe(64);
  });

  it("deve assinar digitalmente o termo de visita com hash SHA-256 e status assinado", async () => {
    const termo = await ServicoTermoVisita.criar(tenantId, {
      dataVisita: "2026-11-16",
      corretor: {
        id: "cor-01",
        nome: "Corretor Responsável",
      },
      cliente: {
        nome: "Comprador Interessado",
        telefone: "(65) 99888-7766",
      },
      imoveisVisitados: [
        {
          imovelId: "IMO-001",
          codigo: "AP-101",
          endereco: "Rua Tarumã, 120",
          horarioVisita: "15:00",
        },
      ],
    });

    const assinado = await ServicoTermoVisita.assinar(tenantId, {
      id: termo.id,
      nomeAssinante: "Comprador Interessado",
      cpfMascarado: "***.789.123-**",
      canalConfirmacao: "presencial_tablet",
      ipOrigem: "189.40.15.30",
    });

    expect(assinado.status).toBe("assinado");
    expect(assinado.assinatura).toBeDefined();
    expect(assinado.assinatura?.nomeAssinante).toBe("Comprador Interessado");
    expect(assinado.assinatura?.hashSha256.length).toBe(64);
    expect(assinado.assinatura?.canalConfirmacao).toBe("presencial_tablet");
  });
});
