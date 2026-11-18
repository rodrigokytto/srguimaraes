import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import {
  BarramentoMemoria,
  type ContextoPlataforma,
  NOME_SERVICO_ASSINATURA_CONTRATOS,
  RegistroServicos,
  type ServicoAssinaturaContratos,
} from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloConstrutora, PERMISSOES_CONSTRUTORA, SinapiMemoria } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";

function montar(servicos = new RegistroServicos(), permissoes: string[] = [...PERMISSOES_CONSTRUTORA]) {
  const eventos = new BarramentoMemoria();
  const m = criarModuloConstrutora({
    repositorio: new RegistrosMemoria(),
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async () => ({ id: faker.string.uuid(), nome: "Construtora" }),
    agora: () => new Date("2026-11-16T12:00:00Z"),
  });
  const ctx: ContextoPlataforma = {
    tenantId: T,
    usuarioId: "usuario-a",
    permissoes: new Set(permissoes),
    db: null,
    eventos,
    servicos,
  };
  return { c: m.router.createCaller(ctx) };
}

const entrada = {
  numeroContrato: "CT-2026-001",
  tituloContrato: "Fornecimento fictício de cimento",
  conteudoMinuta: "Minuta fictícia de fornecimento para ensaio automatizado, sem efeito jurídico algum.",
  signatarios: [{ nome: "Pessoa Fictícia", cpf: "00000001244", papel: "Fornecedor", canal: "presencial" as const }],
};

describe("assinatura de contratos com o certificado A1 da empresa", () => {
  it("sem o módulo Documentos, a situação é honesta e o envio é recusado com motivo", async () => {
    const { c } = montar();
    expect(await c.compras.situacaoSeloIcp()).toMatchObject({
      certificadoConfigurado: false,
      assinaturaDisponivel: false,
      situacao: "ausente",
    });
    await expect(c.compras.enviarContratoAssinaturaIcp(entrada)).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
  });

  it("com o módulo Documentos, cria o envelope por lá e devolve links e endereço de conferência", async () => {
    const servicos = new RegistroServicos();
    const recebido: unknown[] = [];
    servicos.registrar<ServicoAssinaturaContratos>(NOME_SERVICO_ASSINATURA_CONTRATOS, {
      situacao: async () => ({
        certificadoConfigurado: true,
        origem: "plataforma",
        titular: "EMPRESA FICTICIA LTDA",
        emissor: "AC FICTICIA",
        validoAte: "2027-11-01T00:00:00.000Z",
        diasParaVencer: 350,
        situacao: "valido",
        cadeiaIcpBrasilVerificada: true,
        carimboTempoConfigurado: false,
        assinaturaDisponivel: true,
      }),
      criar: async (_ctx, e) => {
        recebido.push(e);
        return {
          id: faker.string.uuid(),
          codigo: "ABCD-EFGH-JKLM",
          links: [{ nome: "Pessoa Fictícia", link: "https://teste/assinar/token" }],
          urlVerificacao: "https://teste/verificar-assinatura/ABCD-EFGH-JKLM",
        };
      },
      consultar: async () => {
        throw new Error("não usado");
      },
      carimbar: async () => {
        throw new Error("não usado");
      },
    });
    const { c } = montar(servicos);
    expect((await c.compras.situacaoSeloIcp()).cadeiaIcpBrasilVerificada).toBe(true);
    const r = await c.compras.enviarContratoAssinaturaIcp(entrada);
    expect(r.links).toHaveLength(1);
    expect(r.urlVerificacao).toContain("verificar-assinatura");
    expect(recebido[0]).toMatchObject({ titulo: "CT-2026-001 - Fornecimento fictício de cimento", prazoDias: 15 });
  });

  it("quem só lê a construtora não envia contrato para assinatura", async () => {
    const { c } = montar(new RegistroServicos(), ["construtora.ler"]);
    await expect(c.compras.enviarContratoAssinaturaIcp(entrada)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

/**
 * Trava de regressão da validação de 11/11/2026: textos e números que já foram publicados como se fossem
 * medidos ou certificados não podem voltar ao código, venha a mudança de quem vier.
 */
describe("sem promessa falsa de ICP-Brasil ou de monitoramento", () => {
  const raiz = join(import.meta.dirname, "..", "..", "..");
  const arquivos = [
    ...readdirSync(join(import.meta.dirname))
      .filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith(".test.ts"))
      .map((f) => join(import.meta.dirname, f)),
    join(raiz, "apps", "site-imobiliaria", "src", "plataforma", "CompradorInteligenteNossaCasa.tsx"),
  ];
  const proibidos: [RegExp, string][] = [
    [/latenciaRede:\s*"18 ms"|"18 ms"/, "latência fixa de 18 ms"],
    [/100% OPERACIONAL/, "status fixo 100% OPERACIONAL"],
    [/compras180c-7d287829/, "revisão do Cloud Run escrita à mão"],
    [/Horário Oficial de Brasília/, "relógio do navegador apresentado como horário oficial"],
    [/Qualificada · ICP-Brasil/, "assinatura qualificada sem certificado"],
    [/Biometria Facial ICP-Brasil/, "biometria atribuída à ICP-Brasil"],
    [/Motor Criptográfico ICP-Brasil/, "motor ICP-Brasil sem certificado"],
    [/carimbo de tempo ICP-Brasil e hash/, "carimbo ICP-Brasil sem ACT"],
  ];
  it.each(proibidos)("não contém %s", (padrao, motivo) => {
    const achados = arquivos.filter((a) => padrao.test(readFileSync(a, "utf8")));
    expect(achados, motivo).toEqual([]);
  });
});
