/**
 * Dados de EXEMPLO do Cliente 360 (só no modo em memória, identificados na tela).
 * Pessoas fictícias; os CPFs são gerados aqui só para passar no dígito verificador.
 */
import type { ServicoCliente360 } from "./cliente360.ts";

/** CPF fictício com dígitos verificadores válidos a partir de 9 dígitos. */
export function cpfFicticio(base: string): string {
  const d = base.replace(/\D/g, "").padStart(9, "0").slice(0, 9);
  const dig = (s: string, p: number) => {
    let soma = 0;
    for (let i = 0; i < s.length; i++) soma += Number(s[i]) * (p - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  const d1 = dig(d, 10);
  return `${d}${d1}${dig(`${d}${d1}`, 11)}`;
}

export const EMPRESAS_EXEMPLO = {
  imobiliaria: {
    empresaId: "00000000-0000-4000-8360-000000000001",
    empresaTipo: "imobiliaria",
    empresaNome: "Imobiliária (exemplo)",
  },
  otica: { empresaId: "00000000-0000-4000-8360-000000000002", empresaTipo: "otica", empresaNome: "Óticas (exemplo)" },
  construtora: {
    empresaId: "00000000-0000-4000-8360-000000000003",
    empresaTipo: "construtora",
    empresaNome: "Construtora (exemplo)",
  },
} as const;

export async function carregarExemplo(servico: ServicoCliente360, tenantId: string, agora: Date) {
  const { imobiliaria: im, otica: ot, construtora: co } = EMPRESAS_EXEMPLO;
  const dia = (n: number) => new Date(agora.getTime() - n * 86_400_000).toISOString();
  const sistema = "exemplo";
  const autor = "exemplo";
  const consent = (finalidade: "marketing_proprio" | "compartilhamento_grupo", situacao: "concedido" | "negado") => ({
    finalidade,
    situacao,
    baseLegal: "consentimento",
    canal: "exemplo",
  });
  const cadastro = (empresa: typeof im | typeof ot | typeof co, idExterno: string, dados: Record<string, unknown>) =>
    servico.identificar(tenantId, { ...empresa, sistema, idExterno, ...dados } as never, autor);
  const evento = (
    empresa: { empresaId: string },
    idExterno: string,
    tipo: string,
    dias: number,
    valorCentavos?: number,
  ) =>
    servico.rastrear(tenantId, {
      registro: { empresaId: empresa.empresaId, sistema, idExterno },
      tipo: tipo as never,
      ocorridoEm: dia(dias),
      valorCentavos,
      chave: `exemplo:${idExterno}:${tipo}:${dias}`,
    });

  // 1. Mesma pessoa na ótica e na imobiliária (mesmo CPF): unificada por regra.
  const cpfMariana = cpfFicticio("401203305");
  await cadastro(ot, "OT-1001", {
    nome: "Mariana Alves Ribeiro",
    documento: cpfMariana,
    nascimento: "1988-04-12",
    telefones: ["(65) 90000-0001"],
    emails: ["mariana.exemplo@exemplo.com.br"],
    endereco: {
      logradouro: "Av. Brasil",
      numero: "450",
      bairro: "Centro",
      cidade: "Tangará da Serra",
      uf: "MT",
      cep: "78300-000",
    },
    vinculos: ["cliente_otica"],
    consentimentos: [consent("marketing_proprio", "concedido"), consent("compartilhamento_grupo", "concedido")],
  });
  await cadastro(im, "IM-77", {
    nome: "Mariana A. Ribeiro",
    documento: cpfMariana,
    telefones: ["65 9911-2001"],
    vinculos: ["locatario"],
    consentimentos: [consent("marketing_proprio", "negado")],
  });
  await evento(ot, "OT-1001", "compra", 420, 125_000);
  await evento(ot, "OT-1001", "compra", 1020, 89_000);
  await evento(im, "IM-77", "locacao_inicio", 900, 180_000);
  for (const d of [20, 50, 80]) await evento(im, "IM-77", "pagamento", d, 180_000);
  await evento(im, "IM-77", "visita", 15);
  await evento(ot, "OT-1001", "contato_ativo", 1);

  // 2. Faixa cinza: nome soa igual e mesmo endereço, sem documento — vai para revisão humana.
  const flores = {
    logradouro: "R. das Flores",
    numero: "120",
    complemento: "Qd. 3 Lt. 4",
    bairro: "Jardim Europa",
    cidade: "Tangará da Serra",
    uf: "MT",
    cep: "78300-100",
  };
  await cadastro(ot, "OT-1002", { nome: "Thiago Souza Lima", endereco: flores, vinculos: ["cliente_otica"] });
  await cadastro(co, "CO-15", {
    nome: "Tiago Sousa Lima",
    endereco: { ...flores, logradouro: "Rua das Flores", complemento: "Quadra 3 Lote 4" },
    vinculos: ["cliente_construtora"],
  });
  await evento(ot, "OT-1002", "compra", 200, 64_000);
  await evento(co, "CO-15", "proposta", 10, 35_000_000);

  // 3. Família que divide o telefone: pessoas diferentes (aba Família).
  await cadastro(ot, "OT-1003", {
    nome: "Ana Paula Ferreira",
    telefones: ["(65) 90000-0001"],
    vinculos: ["cliente_otica"],
  });
  await cadastro(ot, "OT-1004", {
    nome: "Pedro Ferreira",
    telefones: ["(65) 90000-0001"],
    vinculos: ["cliente_otica"],
  });
  await evento(ot, "OT-1003", "compra", 330, 98_000);

  // 4. Mesma empresa com forma jurídica diferente e mesmo telefone.
  await cadastro(im, "IM-90", {
    nome: "Comercial Silva LTDA",
    telefones: ["(65) 3326-4004"],
    vinculos: ["proprietario"],
  });
  await cadastro(co, "CO-31", { nome: "Comercial Silva - ME", telefones: ["65 3326-4004"], vinculos: ["fornecedor"] });

  // 5. Luiz/Luis com o mesmo celular (com e sem o 9º dígito).
  await cadastro(co, "CO-40", {
    nome: "Luiz Henrique Batista",
    telefones: ["(65) 90000-0001"],
    vinculos: ["comprador"],
    consentimentos: [consent("marketing_proprio", "concedido")],
  });
  await cadastro(ot, "OT-1005", {
    nome: "Luis Henrique Batista",
    telefones: ["65 9933-5005"],
    vinculos: ["cliente_otica"],
  });
  await evento(co, "CO-40", "compra", 400, 42_000_000);

  await servico.salvarSegmento(
    tenantId,
    {
      nome: "Ótica com marketing permitido (exemplo)",
      descricao: "Clientes da ótica que aceitaram receber ofertas da ótica",
      regra: { and: [{ in: ["otica", { var: "empresas" }] }, { "==": [{ var: "marketing_otica" }, true] }] },
    },
    autor,
  );
}
