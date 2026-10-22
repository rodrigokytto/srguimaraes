/**
 * Dados de EXEMPLO do Cliente 360 (só no modo em memória). Todas as pessoas são fictícias:
 * nomes inventados, CPFs gerados com dígito verificador válido, telefones com prefixo 99999
 * e e-mails no domínio exemplo.com.br. Mostram os casos que a tela precisa ensinar:
 * união por CPF, por e-mail e por telefone + nome, um par incerto para revisão, um homônimo
 * com CPF diferente, visitante do site identificado (alias) e consentimentos por empresa.
 */
import type { EmpresaGrupo } from "./scores.ts";
import type { ServicoC360 } from "./servico.ts";

/** CPF fictício: 9 dígitos de base + dígitos verificadores calculados. */
export function cpfFicticio(base: string): string {
  const d = (s: string, p: number) => {
    let soma = 0;
    for (let i = 0; i < s.length; i++) soma += Number(s[i]) * (p - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  const d1 = d(base, 10);
  return `${base}${d1}${d(`${base}${d1}`, 11)}`;
}

const TEXTO_MARKETING =
  "Autorizo o envio de novidades e lembretes desta empresa pelo canal escolhido. Posso revogar quando quiser.";
const TEXTO_GRUPO =
  "Autorizo o compartilhamento dos meus dados cadastrais com as demais empresas do grupo para receber ofertas.";

export async function carregarExemploC360(
  servico: ServicoC360,
  tenantId: string,
  empresas: EmpresaGrupo[],
  agora: Date,
) {
  const de = (tipo: EmpresaGrupo["tipo"]) => empresas.find((e) => e.tipo === tipo);
  const imob = de("imobiliaria");
  const otica = de("otica");
  const construtora = de("construtora");
  if (!imob || !otica) return;
  const diasAtras = (n: number) => new Date(agora.getTime() - n * 86_400_000).toISOString();
  const recibo = (texto: string, origem: string, dias: number) => ({
    versaoTexto: "2026-01",
    texto,
    origem,
    coletadoEm: diasAtras(dias),
  });
  const cpfAna = cpfFicticio("400289221");
  const cpfHomonimo = cpfFicticio("400289335");
  const cpfCarlos = cpfFicticio("400290118");

  const importados = await servico.importar(tenantId, "exemplo", [
    {
      empresaId: imob.id,
      sistema: "crm-imobiliaria",
      idExterno: "EX-IMOB-001",
      tipoFonte: "contrato",
      nome: "Ana Paula de Souza (exemplo)",
      documento: cpfAna,
      nascimento: "1986-04-12",
      emails: ["ana.exemplo@exemplo.com.br"],
      telefones: ["(65) 99999-0101"],
      endereco: "Rua das Acácias, 120, Jardim Exemplo, Cuiabá, 78000-100",
      papel: "locatario",
      consentimentos: [
        {
          finalidade: "compartilhamento_grupo",
          canal: "whatsapp",
          status: "concedido",
          recibo: recibo(TEXTO_GRUPO, "contrato de locação", 400),
        },
      ],
    },
    {
      empresaId: otica.id,
      sistema: "pdv-otica",
      idExterno: "EX-OT-7781",
      tipoFonte: "venda",
      nome: "Ana Paula Sousa (exemplo)",
      documento: cpfAna,
      telefones: ["65 9999-0101"],
      papel: "cliente_otica",
      consentimentos: [
        {
          finalidade: "marketing_proprio",
          canal: "whatsapp",
          status: "concedido",
          recibo: recibo(TEXTO_MARKETING, "balcão da loja Centro", 420),
        },
      ],
    },
    {
      empresaId: imob.id,
      sistema: "site",
      idExterno: "EX-LEAD-55",
      tipoFonte: "lead_site",
      nome: "Ana P. Souza (exemplo)",
      emails: ["ana.exemplo@exemplo.com.br"],
      papel: "lead",
    },
    {
      empresaId: otica.id,
      sistema: "pdv-otica",
      idExterno: "EX-OT-9001",
      tipoFonte: "venda",
      nome: "Carlos Eduardo Lima (exemplo)",
      documento: cpfCarlos,
      nascimento: "1979-09-30",
      telefones: ["(65) 99999-0202"],
      endereco: "Av. Brasil, 455, Centro, 78005-200",
      papel: "cliente_otica",
      consentimentos: [
        {
          finalidade: "marketing_proprio",
          canal: "sms",
          status: "concedido",
          recibo: recibo(TEXTO_MARKETING, "balcão da loja Centro", 700),
        },
      ],
    },
    {
      empresaId: imob.id,
      sistema: "crm-imobiliaria",
      idExterno: "EX-IMOB-014",
      tipoFonte: "importacao",
      nome: "Carlos Eduardo Lima (exemplo)",
      nascimento: "1979-09-30",
      endereco: "Avenida Brasil nº 455, 78005200",
      papel: "proprietario",
    },
    {
      empresaId: imob.id,
      sistema: "crm-imobiliaria",
      idExterno: "EX-IMOB-020",
      tipoFonte: "importacao",
      nome: "Carlos Eduardo Lima (exemplo)",
      endereco: "Av. Brasil, 455, Centro, 78005-200",
      papel: "lead",
    },
    {
      empresaId: otica.id,
      sistema: "pdv-otica",
      idExterno: "EX-OT-3302",
      tipoFonte: "venda",
      nome: "Ana Paula de Souza (exemplo)",
      documento: cpfHomonimo,
      telefones: ["(65) 99999-0303"],
      papel: "cliente_otica",
      consentimentos: [
        {
          finalidade: "marketing_proprio",
          canal: "whatsapp",
          status: "revogado",
          recibo: recibo("Revogado no balcão a pedido do cliente.", "balcão da loja Shopping", 30),
        },
      ],
    },
    ...(construtora
      ? [
          {
            empresaId: construtora.id,
            sistema: "vendas-construtora",
            idExterno: "EX-CONS-12",
            tipoFonte: "contrato",
            nome: "Marcos Vinícius de Souza (exemplo)",
            documento: cpfFicticio("400291004"),
            telefones: ["(65) 99999-0404"],
            emails: ["marcos.exemplo@exemplo.com.br"],
            papel: "comprador_unidade" as const,
          },
        ]
      : []),
  ]);

  const evento = (
    contrato: "track",
    empresaId: string,
    sistema: string,
    idExterno: string,
    tipo: string,
    titulo: string,
    dias: number,
    valorCentavos?: number,
  ) =>
    servico.registrarEvento(tenantId, "exemplo", {
      contrato,
      empresaId,
      sistema,
      idExterno,
      tipo,
      titulo,
      valorCentavos: valorCentavos ?? null,
      em: diasAtras(dias),
    });
  await evento(
    "track",
    imob.id,
    "crm-imobiliaria",
    "EX-IMOB-001",
    "imobiliaria.contrato_locacao",
    "Contrato de locação assinado",
    400,
    280000,
  );
  await evento("track", otica.id, "pdv-otica", "EX-OT-7781", "otica.venda", "Compra de armação e lentes", 380, 89000);
  await evento("track", imob.id, "site", "EX-LEAD-55", "site.interesse_imovel", "Pediu visita a um apartamento", 12);
  await evento("track", otica.id, "pdv-otica", "EX-OT-9001", "otica.venda", "Compra de óculos de sol", 60, 45000);
  await evento("track", otica.id, "pdv-otica", "EX-OT-9001", "otica.os_entregue", "Óculos entregue ao cliente", 55);
  await evento(
    "track",
    imob.id,
    "crm-imobiliaria",
    "EX-IMOB-014",
    "imobiliaria.imovel_captado",
    "Imóvel captado para venda",
    20,
  );
  await evento("track", otica.id, "pdv-otica", "EX-OT-3302", "otica.venda", "Compra de lentes de contato", 200, 32000);

  // Visitante anônimo do site que depois se identificou.
  await evento("track", imob.id, "site", "visitante-ex-9f3", "site.pagina", "Viu imóveis de 2 quartos", 15);
  await servico.registrarEvento(tenantId, "exemplo", {
    contrato: "alias",
    empresaId: imob.id,
    sistema: "site",
    anonimoId: "visitante-ex-9f3",
    idExterno: "EX-LEAD-55",
    em: diasAtras(12),
  });

  const anaContrato = importados.ids[0];
  const marcos = construtora ? importados.ids[7] : undefined;
  if (anaContrato && marcos)
    await servico.registrarRelacionamento(tenantId, {
      registroOrigem: anaContrato,
      registroDestino: marcos,
      tipo: "conjuge",
      fonte: "escritura de compra e venda (exemplo)",
    });

  await servico.unificar(tenantId, "exemplo", "Carga de exemplo");
  await servico.salvarSegmento(tenantId, "exemplo", {
    nome: "Clientes em mais de uma empresa",
    descricao: "Pessoas com cadastro em duas ou mais empresas do grupo.",
    regra: { ">=": [{ var: "empresas.length" }, 2] },
  });
  await servico.salvarSegmento(tenantId, "exemplo", {
    nome: "Cadastro incompleto",
    descricao: "Qualidade do cadastro abaixo de 70.",
    regra: { "<": [{ var: "qualidade" }, 70] },
  });
  await servico.recalcularScores(tenantId);
}
