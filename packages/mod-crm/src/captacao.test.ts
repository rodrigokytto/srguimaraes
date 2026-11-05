import { describe, expect, it } from "vitest";
import { checklistCaptacao, prepararAutorizacaoAssinavel, prepararFichaCaptacao, prepararMinuta } from "./captacao.ts";
import { fichaClienteSchema } from "./ficha-cliente.ts";

const dados = () =>
  fichaClienteSchema.parse({
    objetivo: "locar",
    responsavelId: "equipe",
    proximaAcao: "Conferir",
    prazoAcao: "2026-11-01T12:00:00Z",
    captacao: {},
  });
describe("modelos de captação", () => {
  it("zera pendências de preenchimento com todos os campos, sem validar documentos automaticamente", () => {
    const d = dados();
    Object.assign(d, { tipos: ["casa"] });
    Object.assign(d.captacao!, {
      dataCaptacao: "2026-11-03",
      codigoImovel: "FICTICIO____01",
      chaves: "Chaves fictícias",
      proprietarioNome: "Proprietário fictício",
      proprietarioTelefone: "Contato fictício",
      cpf: "00000000000",
      rg: "RG fictício",
      profissao: "Profissão fictícia",
      estadoCivil: "Solteiro(a)",
      enderecoProprietario: "Residência fictícia",
      possuiConjuge: "nao",
      enderecoPrivado: "Endereço fictício",
      valorPretendido: 1500,
      areaTerreno: 300,
      areaConstruida: 120,
      descricaoImovel: "Descrição fictícia",
      captadorId: "Equipe fictícia",
      energiaUc: "ENERGIA_FICTICIA",
      samaeUc: "AGUA_FICTICIA",
      encargosConfirmados: true,
      condominio: 0,
      iptuResponsavel: "proprietario",
      proprietarioDeclaraIr: "nao",
      autorizaDeclaracaoIr: "nao",
      cobraPintura: "nao",
      primeiroAluguelPct: 100,
      administracaoPct: 10,
      renovacaoPct: 5,
      comissaoVendaPct: 5,
      formaPagamento: ["a_vista"],
      qualificacaoIntermediadora: "Empresa fictícia",
      textoPrivacidade: "Texto fictício revisado",
      autorizacaoModeloRevisado: true,
    });
    for (const objetivo of ["locar", "vender"] as const) {
      const ficha = { ...d, objetivo };
      expect(checklistCaptacao(ficha).faltantes).toEqual([]);
      expect(prepararMinuta(ficha, "Empresa", 1).assinada).toBe(false);
      const assinavel = prepararAutorizacaoAssinavel(ficha, "Empresa", 1);
      expect(assinavel.titulo).not.toContain("MINUTA");
      expect(assinavel.texto).toContain("quando concluída");
      expect(assinavel.texto).toContain("FICTICIO____01");
      expect(assinavel.texto).not.toContain("____ de ____________________");
      expect(assinavel.texto).not.toContain("texto informado e revisado pela equipe:");
      expect(assinavel.texto).not.toContain("MINUTA PARA CONFERÊNCIA");
      expect(assinavel.texto).toContain("Texto fictício revisado");
      expect(ficha.captacao?.matricula).toBe("pendente");
      expect(ficha.captacao?.autorizacao).toBe("pendente");
    }
  });
  it("imprime todos os campos sem confundir dado ausente, zero e conferência", () => {
    const d = dados();
    Object.assign(d.captacao!, {
      bairroProprietario: "Bairro fictício do proprietário",
      referenciaProprietario: "Referência fictícia",
      condominio: 0,
      financeiro: {
        banco: "Banco fictício",
        agencia: "Agência fictícia",
        conta: "Conta fictícia",
        pix: "Pix fictício",
      },
    });
    const ficha = prepararFichaCaptacao(d, "Empresa fictícia", 3);
    expect(ficha.versao).toBe(3);
    expect(ficha.secoes.flatMap((s) => s.campos)).toContainEqual({ rotulo: "Condomínio (R$)", valor: "R$ 0,00" });
    const texto = JSON.stringify(ficha);
    expect(texto).toContain("Bairro fictício do proprietário");
    expect(texto).toContain("A confirmar");
    expect(texto).not.toContain("Banco fictício");
    expect(texto).not.toContain("Pix fictício");
    expect(JSON.stringify(prepararFichaCaptacao(d, "Empresa fictícia", 3, true))).toContain("Banco fictício");
    expect(() => prepararFichaCaptacao({ ...d, objetivo: "comprar" }, "Empresa", 1)).toThrow("captação");
  });
  it("mantém códigos e textos privados exatos e traduz somente opções estruturadas", () => {
    const d = dados();
    Object.assign(d.captacao!, {
      codigoImovel: "CA_FICTICIO_01",
      negociacaoInterna: "Referência interna ITEM_02",
      formaPagamento: ["a_vista"],
    });
    const campos = prepararFichaCaptacao({ ...d, objetivo: "vender" }, "Empresa", 1).secoes.flatMap((s) => s.campos);
    expect(campos).toContainEqual({ rotulo: "Código site", valor: "CA_FICTICIO_01" });
    expect(campos).toContainEqual({ rotulo: "Negociação interna", valor: "Referência interna ITEM_02" });
    expect(campos).toContainEqual({ rotulo: "Pagamento aceito", valor: "À vista" });
    expect(campos).toContainEqual({ rotulo: "Etapa", valor: "A qualificar" });
  });
  it("checklist pede contato e formas de encargos somente quando aplicáveis", () => {
    const d = dados();
    Object.assign(d.captacao!, { iptuResponsavel: "inquilino", cobraPintura: "sim", condominio: 100 });
    expect(checklistCaptacao(d).faltantes).toEqual(
      expect.arrayContaining([
        "Telefone do proprietário",
        "Forma de cobrança do condomínio",
        "Forma de cobrança do IPTU",
        "Condições da pintura",
      ]),
    );
    const venda = checklistCaptacao({ ...d, objetivo: "vender" }).faltantes;
    expect(venda).not.toContain("Forma de cobrança do condomínio");
    expect(venda).not.toContain("Condições da pintura");
  });
  it("aceita fichas antigas e mostra campos faltantes em vez de preenchê-los", () => {
    const d = dados();
    expect(checklistCaptacao(d).faltantes).toContain("CPF do proprietário");
    expect(() => prepararMinuta(d, "Casa Nova", 1)).toThrow("Complete");
  });
  it("prepara minuta da versão exata sem considerar assinatura ou guardar banco", () => {
    const d = dados();
    Object.assign(d.captacao!, {
      proprietarioNome: "Pessoa fictícia",
      cpf: "00000000000",
      rg: "RG fictício",
      enderecoPrivado: "Endereço fictício",
      valorPretendido: 1500,
      primeiroAluguelPct: 100,
      administracaoPct: 10,
      renovacaoPct: 5,
      qualificacaoIntermediadora: "Empresa fictícia",
      textoPrivacidade: "Texto fictício revisado",
      autorizacaoModeloRevisado: true,
    });
    const r = prepararMinuta(d, "Casa Nova", 3);
    expect(r.versao).toBe(3);
    expect(r.assinada).toBe(false);
    expect(r.paragrafos.join(" ")).toContain("1.500,00");
    expect(r.paragrafos.join(" ")).toContain("100%");
    expect(r.titulo).toContain("LOCAÇÃO");
  });
  it("distingue venda e locação, não aceita porcentagem fora do limite nem banco no CRM", () => {
    const d = dados();
    expect(fichaClienteSchema.safeParse({ ...d, captacao: { comissaoVendaPct: 101 } }).success).toBe(false);
    expect(fichaClienteSchema.safeParse({ ...d, captacao: { banco: "Não guardar aqui" } }).success).toBe(false);
    expect(checklistCaptacao({ ...d, objetivo: "vender" }).faltantes).not.toContain("Taxa mensal de administração");
  });
});
