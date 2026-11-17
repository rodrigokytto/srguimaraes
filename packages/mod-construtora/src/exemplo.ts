import { randomUUID } from "node:crypto";
import { mesDe, somarDias, somarMesesAoMes } from "./datas.ts";
import type { ServicoConstrutora } from "./servico.ts";
import type { Obra } from "./tipos.ts";

/**
 * Dados de exemplo, identificados com "(exemplo)", carregados só no modo em memória para a tela
 * não abrir vazia. Nenhum valor veio de obra real; preços SINAPI aqui são fictícios.
 */
const SINAPI_EXEMPLO = `codigo;descricao;unidade;preco
94965;CONCRETO FCK 25MPA PREPARADO EM BETONEIRA (exemplo);M3;512,40
92775;ARMACAO DE PILAR OU VIGA COM ACO CA-50 10MM (exemplo);KG;14,85
103324;ALVENARIA DE VEDACAO COM BLOCO CERAMICO 14X9X19 (exemplo);M2;78,90
87879;CHAPISCO EM ALVENARIA COM ARGAMASSA 1:3 (exemplo);M2;6,12
88489;PINTURA LATEX ACRILICA DUAS DEMAOS (exemplo);M2;17,35`;

export async function carregarExemplo(s: ServicoConstrutora, tenant: string, empresa: string): Promise<void> {
  const hoje = s.hoje();
  const dia = (n: number) => somarDias(hoje, n);
  const mesAtual = mesDe(hoje);
  const ENG = "exemplo-engenheiro";
  const MESTRE = "exemplo-mestre";
  const FISCAL = "exemplo-fiscal";
  const COMERCIAL = "exemplo-comercial";
  const uf = "MT" as const;
  const mesRef = somarMesesAoMes(mesAtual, -2);
  await s.importarSinapi(tenant, SINAPI_EXEMPLO, {
    uf,
    mes: mesRef,
    desoneracao: "nao_desonerado",
    tipoPadrao: "composicao",
  });
  const sinapi = (codigo: string) => ({
    tipo: "sinapi" as const,
    uf,
    mes: mesRef,
    desoneracao: "nao_desonerado" as const,
    codigo,
  });
  const cotacao = (fornecedor: string) => ({ tipo: "cotacao" as const, fornecedor, data: dia(-70) });

  // ----- Obra por encomenda em andamento -----
  let obra: Obra = await s.salvarObra(tenant, empresa, ENG, {
    codigo: "OB-01",
    nome: "Residencial Tarumã · Casa Padrão A (exemplo)",
    tipo: "encomenda",
    endereco: { logradouro: "Rua Exemplo", numero: "100", bairro: "Jardim Europa", cidade: "Tangará da Serra", uf },
    clientePessoaId: randomUUID(),
    inicioPrevisto: dia(-60),
    fimPrevisto: dia(120),
    responsavelTecnico: { nome: "Eng. Responsável (exemplo)", registro: "CREA-MT 000000" },
    areaConstruidaM2: 180,
  });
  const v1 = (await s.novaVersaoOrcamento(tenant, empresa, ENG, obra.id)).orcamento;
  const etapa = (nome: string) => v1.etapas.find((e) => e.nome === nome)?.id;
  const itens: Record<string, Parameters<ServicoConstrutora["salvarRascunho"]>[3]["etapas"][number]["itens"]> = {
    "Serviços preliminares": [
      {
        tipo: "insumo",
        descricao: "Locação da obra e barracão (exemplo)",
        unidade: "VB",
        quantidade: 1,
        precoUnitarioCentavos: 850000,
        origem: cotacao("Fornecedor A (exemplo)"),
      },
    ],
    Fundação: [
      {
        tipo: "composicao",
        descricao: "Concreto fck 25 MPa (exemplo)",
        unidade: "M3",
        quantidade: 18,
        precoUnitarioCentavos: 0,
        origem: sinapi("94965"),
      },
      {
        tipo: "composicao",
        descricao: "Armação CA-50 (exemplo)",
        unidade: "KG",
        quantidade: 900,
        precoUnitarioCentavos: 0,
        origem: sinapi("92775"),
      },
    ],
    Estrutura: [
      {
        tipo: "composicao",
        descricao: "Concreto fck 25 MPa (exemplo)",
        unidade: "M3",
        quantidade: 32,
        precoUnitarioCentavos: 0,
        origem: sinapi("94965"),
      },
      {
        tipo: "composicao",
        descricao: "Armação CA-50 (exemplo)",
        unidade: "KG",
        quantidade: 2600,
        precoUnitarioCentavos: 0,
        origem: sinapi("92775"),
      },
    ],
    Alvenaria: [
      {
        tipo: "composicao",
        descricao: "Alvenaria de bloco cerâmico (exemplo)",
        unidade: "M2",
        quantidade: 420,
        precoUnitarioCentavos: 0,
        origem: sinapi("103324"),
      },
    ],
    Cobertura: [
      {
        tipo: "insumo",
        descricao: "Telhado completo com estrutura metálica (exemplo)",
        unidade: "M2",
        quantidade: 200,
        precoUnitarioCentavos: 16500,
        origem: cotacao("Fornecedor B (exemplo)"),
      },
    ],
    Instalações: [
      {
        tipo: "insumo",
        descricao: "Instalações elétricas e hidráulicas (exemplo)",
        unidade: "VB",
        quantidade: 1,
        precoUnitarioCentavos: 4200000,
        origem: cotacao("Fornecedor C (exemplo)"),
      },
    ],
    Revestimentos: [
      {
        tipo: "composicao",
        descricao: "Chapisco interno e externo (exemplo)",
        unidade: "M2",
        quantidade: 840,
        precoUnitarioCentavos: 0,
        origem: sinapi("87879"),
      },
    ],
    "Pintura e acabamentos": [
      {
        tipo: "composicao",
        descricao: "Pintura látex acrílica (exemplo)",
        unidade: "M2",
        quantidade: 840,
        precoUnitarioCentavos: 0,
        origem: sinapi("88489"),
      },
    ],
  };
  const aprovado = await s.salvarRascunho(tenant, empresa, ENG, {
    orcamentoId: v1.id,
    bdi: v1.bdi,
    etapas: v1.etapas.map((e) => ({ id: e.id, nome: e.nome, itens: itens[e.nome] ?? [] })),
  });
  await s.aprovarOrcamento(tenant, empresa, ENG, aprovado.id);
  ({ obra } = await s.alterarStatusObra(tenant, empresa, ENG, obra.id, "em_andamento"));
  // O exemplo começou há 60 dias: ajusta o início real só nos dados fictícios.
  await s.repo.transacao(tenant, async (tx) => {
    obra.inicioReal = obra.inicioPrevisto;
    await tx.salvar("obra", obra.id, empresa, obra);
  });

  const ids: Record<string, string> = {};
  const tarefa = async (nome: string, etapaNome: string, duracaoDias: number, pred: string[], motivo?: string) => {
    const v = await s.salvarTarefa(tenant, empresa, ENG, {
      obraId: obra.id,
      id: ids[nome],
      nome,
      etapaId: etapa(etapaNome) ?? null,
      duracaoDias,
      predecessoras: pred.map((p) => ids[p] as string),
      motivo,
    });
    ids[nome] = v.tarefas.find((t) => t.nome === nome)?.id as string;
  };
  await tarefa("Serviços preliminares", "Serviços preliminares", 5, []);
  await tarefa("Fundação", "Fundação", 15, ["Serviços preliminares"]);
  await tarefa("Estrutura", "Estrutura", 25, ["Fundação"]);
  await tarefa("Alvenaria", "Alvenaria", 20, ["Estrutura"]);
  await tarefa("Instalações", "Instalações", 20, ["Estrutura"]);
  await tarefa("Cobertura", "Cobertura", 10, ["Alvenaria"]);
  await tarefa("Revestimentos", "Revestimentos", 15, ["Alvenaria", "Instalações"]);
  await tarefa("Pintura e acabamentos", "Pintura e acabamentos", 12, ["Cobertura", "Revestimentos"]);
  await s.definirLinhaBase(tenant, empresa, ENG, obra.id);
  await tarefa(
    "Estrutura",
    "Estrutura",
    38,
    ["Fundação"],
    "Chuvas acima da média e atraso na entrega do aço (exemplo).",
  );
  for (const [nome, percentual] of [
    ["Serviços preliminares", 100],
    ["Fundação", 100],
    ["Estrutura", 60],
  ] as const)
    await s.atualizarProgresso(tenant, empresa, { obraId: obra.id, tarefaId: ids[nome] as string, percentual });

  const itemDe = (descricaoInicio: string, etapaNome: string) =>
    aprovado.etapas.find((e) => e.nome === etapaNome)?.itens.find((i) => i.descricao.startsWith(descricaoInicio))
      ?.id as string;
  const m1 = await s.salvarMedicao(tenant, empresa, MESTRE, {
    obraId: obra.id,
    periodoInicio: dia(-60),
    periodoFim: dia(-31),
    itens: [
      { itemId: itemDe("Locação", "Serviços preliminares"), percentualAcumulado: 100 },
      { itemId: itemDe("Concreto", "Fundação"), percentualAcumulado: 100 },
      { itemId: itemDe("Armação", "Fundação"), percentualAcumulado: 100 },
    ],
  });
  await s.enviarMedicao(tenant, empresa, MESTRE, m1.id);
  await s.aprovarMedicao(tenant, empresa, FISCAL, m1.id);
  await s.pagarMedicao(tenant, empresa, FISCAL, m1.id, "Transferência 0001 (exemplo)");
  const m2 = await s.salvarMedicao(tenant, empresa, MESTRE, {
    obraId: obra.id,
    periodoInicio: dia(-30),
    periodoFim: dia(-1),
    itens: [
      { itemId: itemDe("Concreto", "Estrutura"), percentualAcumulado: 60 },
      { itemId: itemDe("Armação", "Estrutura"), percentualAcumulado: 70 },
    ],
  });
  await s.enviarMedicao(tenant, empresa, MESTRE, m2.id);

  const compra = async (
    n: number,
    etapaNome: string,
    descricao: string,
    valor: number,
    dias: number,
    nf: string | null,
  ) =>
    s.registrarCompra(tenant, empresa, ENG, {
      chave: `exemplo-compra-${n.toString().padStart(4, "0")}`,
      obraId: obra.id,
      etapaId: etapa(etapaNome) as string,
      fornecedor: { nome: `Fornecedor ${n} (exemplo)` },
      descricao,
      valorCentavos: valor,
      data: dia(dias),
      documento: nf ? { tipo: "nf", numero: nf } : null,
      recebida: !!nf,
    });
  await compra(1, "Serviços preliminares", "Barracão e ligação provisória (exemplo)", 850000, -55, "NF 1001");
  await compra(2, "Fundação", "Concreto usinado (exemplo)", 900000, -45, "NF 1002");
  await compra(3, "Fundação", "Aço CA-50 (exemplo)", 1300000, -40, "NF 1003");
  await compra(4, "Estrutura", "Concreto usinado (exemplo)", 1150000, -12, null);
  await compra(5, "Alvenaria", "Blocos cerâmicos (exemplo)", 2100000, -3, null);

  for (const [d, assinar] of [
    [-2, true],
    [-1, false],
  ] as const) {
    const diario = await s.registrarDiario(tenant, empresa, MESTRE, {
      obraId: obra.id,
      data: dia(d),
      clima: { manha: "bom", tarde: d === -1 ? "chuva" : "nublado" },
      equipe: [
        { funcao: "Pedreiro", quantidade: 4 },
        { funcao: "Servente", quantidade: 3 },
        { funcao: "Armador", quantidade: 2 },
      ],
      atividades: "Concretagem das vigas do pavimento superior e montagem de formas (exemplo).",
      ocorrencias: d === -1 ? "Chuva à tarde interrompeu a concretagem por 2 h (exemplo)." : "",
      fotos: [{ url: "documentos://exemplo/foto-estrutura.jpg", legenda: "Vigas concretadas (exemplo)" }],
    });
    if (assinar) await s.assinarDiario(tenant, empresa, ENG, diario.id);
  }

  // ----- Casas próprias para venda -----
  const obra2 = await s.salvarObra(tenant, empresa, ENG, {
    codigo: "OB-02",
    nome: "Sobrado Moderno · Jardim São Paulo (exemplo)",
    tipo: "casa_venda",
    endereco: {
      logradouro: "Avenida Exemplo",
      numero: "S/N",
      bairro: "Jardim São Paulo",
      cidade: "Tangará da Serra",
      uf,
    },
    inicioPrevisto: dia(-30),
    fimPrevisto: dia(180),
    responsavelTecnico: { nome: "Engª. Juliana Mendes Prado", registro: "CREA-MT 098432/D" },
    areaConstruidaM2: 310,
  });
  const v2 = (await s.novaVersaoOrcamento(tenant, empresa, ENG, obra2.id)).orcamento;
  const etapa2 = (nome: string) => v2.etapas.find((e) => e.nome === nome)?.id;
  const aprovado2 = await s.salvarRascunho(tenant, empresa, ENG, {
    orcamentoId: v2.id,
    bdi: v2.bdi,
    etapas: v2.etapas.map((e) => ({
      id: e.id,
      nome: e.nome,
      itens: [
        {
          tipo: "composicao" as const,
          descricao: `Serviço ${e.nome} (exemplo)`,
          unidade: "M2",
          quantidade: 150,
          precoUnitarioCentavos: 0,
          origem: sinapi("103324"),
        },
      ],
    })),
  });
  await s.aprovarOrcamento(tenant, empresa, ENG, aprovado2.id);
  await s.alterarStatusObra(tenant, empresa, ENG, obra2.id, "em_andamento");
  const t2_1 = await s.salvarTarefa(tenant, empresa, ENG, {
    obraId: obra2.id,
    nome: "Serviços Preliminares & Sondagem",
    etapaId: etapa2("Serviços preliminares") ?? null,
    duracaoDias: 10,
    predecessoras: [],
  });
  const idT2_1 = t2_1.tarefas.find((t) => t.nome === "Serviços Preliminares & Sondagem")?.id as string;
  await s.definirLinhaBase(tenant, empresa, ENG, obra2.id);
  if (idT2_1) await s.atualizarProgresso(tenant, empresa, { obraId: obra2.id, tarefaId: idT2_1, percentual: 100 });
  const item2_1 = aprovado2.etapas[0]?.itens[0]?.id;
  if (item2_1) {
    const med2 = await s.salvarMedicao(tenant, empresa, MESTRE, {
      obraId: obra2.id,
      periodoInicio: dia(-30),
      periodoFim: dia(-5),
      itens: [{ itemId: item2_1, percentualAcumulado: 52 }],
    });
    await s.enviarMedicao(tenant, empresa, MESTRE, med2.id);
    await s.aprovarMedicao(tenant, empresa, FISCAL, med2.id);
  }
  await s.registrarCompra(tenant, empresa, ENG, {
    chave: "exemplo-compra-ob2-0001",
    obraId: obra2.id,
    etapaId: etapa2("Serviços preliminares") ?? v2.etapas[0]!.id,
    fornecedor: { nome: "Fornecedor Estruturas MT (exemplo)" },
    descricao: "Concreto e formas para fundação",
    valorCentavos: 46384000,
    data: dia(-15),
    documento: { tipo: "nf", numero: "NF 5021" },
    recebida: true,
  });

  // ----- Obra 3: Residencial Fabiano · Vila 8 Casas -----
  const obra3 = await s.salvarObra(tenant, empresa, ENG, {
    codigo: "OB-03",
    nome: "Residencial Fabiano · Vila 8 Casas (exemplo)",
    tipo: "encomenda",
    endereco: {
      logradouro: "Rua 24",
      numero: "1100",
      bairro: "Vila Fabiano",
      cidade: "Tangará da Serra",
      uf,
    },
    clientePessoaId: randomUUID(),
    inicioPrevisto: dia(-40),
    fimPrevisto: dia(200),
    responsavelTecnico: { nome: "Eng. Paulo Henrique Zanin", registro: "CREA-MT 120489/D" },
    areaConstruidaM2: 680,
  });
  const v3 = (await s.novaVersaoOrcamento(tenant, empresa, ENG, obra3.id)).orcamento;
  const etapa3 = (nome: string) => v3.etapas.find((e) => e.nome === nome)?.id;
  const aprovado3 = await s.salvarRascunho(tenant, empresa, ENG, {
    orcamentoId: v3.id,
    bdi: v3.bdi,
    etapas: v3.etapas.map((e) => ({
      id: e.id,
      nome: e.nome,
      itens: [
        {
          tipo: "composicao" as const,
          descricao: `Serviço ${e.nome} (exemplo)`,
          unidade: "M2",
          quantidade: 300,
          precoUnitarioCentavos: 0,
          origem: sinapi("103324"),
        },
      ],
    })),
  });
  await s.aprovarOrcamento(tenant, empresa, ENG, aprovado3.id);
  await s.alterarStatusObra(tenant, empresa, ENG, obra3.id, "em_andamento");
  const t3_1 = await s.salvarTarefa(tenant, empresa, ENG, {
    obraId: obra3.id,
    nome: "Terraplenagem e Canteiro Central",
    etapaId: etapa3("Serviços preliminares") ?? null,
    duracaoDias: 15,
    predecessoras: [],
  });
  const idT3_1 = t3_1.tarefas.find((t) => t.nome === "Terraplenagem e Canteiro Central")?.id as string;
  await s.definirLinhaBase(tenant, empresa, ENG, obra3.id);
  if (idT3_1) await s.atualizarProgresso(tenant, empresa, { obraId: obra3.id, tarefaId: idT3_1, percentual: 100 });
  const item3_1 = aprovado3.etapas[0]?.itens[0]?.id;
  if (item3_1) {
    const med3 = await s.salvarMedicao(tenant, empresa, MESTRE, {
      obraId: obra3.id,
      periodoInicio: dia(-40),
      periodoFim: dia(-10),
      itens: [{ itemId: item3_1, percentualAcumulado: 34 }],
    });
    await s.enviarMedicao(tenant, empresa, MESTRE, med3.id);
    await s.aprovarMedicao(tenant, empresa, FISCAL, med3.id);
  }
  await s.registrarCompra(tenant, empresa, ENG, {
    chave: "exemplo-compra-ob3-0001",
    obraId: obra3.id,
    etapaId: etapa3("Serviços preliminares") ?? v3.etapas[0]!.id,
    fornecedor: { nome: "Fornecedor Pavimentação MT (exemplo)" },
    descricao: "Insumos e terraplenagem inicial",
    valorCentavos: 49300000,
    data: dia(-20),
    documento: { tipo: "nf", numero: "NF 6032" },
    recebida: true,
  });

  // ----- Obra 4: Comercial Léo Pastel · Retrofit & Ampliação -----
  const obra4 = await s.salvarObra(tenant, empresa, ENG, {
    codigo: "OB-04",
    nome: "Comercial Léo Pastel · Retrofit & Ampliação (exemplo)",
    tipo: "encomenda",
    endereco: {
      logradouro: "Av. Tancredo Neves",
      numero: "880",
      bairro: "Centro",
      cidade: "Tangará da Serra",
      uf,
    },
    clientePessoaId: randomUUID(),
    inicioPrevisto: dia(-75),
    fimPrevisto: dia(15),
    responsavelTecnico: { nome: "Engª. Juliana Mendes Prado", registro: "CREA-MT 098432/D" },
    areaConstruidaM2: 180,
  });
  const v4 = (await s.novaVersaoOrcamento(tenant, empresa, ENG, obra4.id)).orcamento;
  const etapa4 = (nome: string) => v4.etapas.find((e) => e.nome === nome)?.id;
  const aprovado4 = await s.salvarRascunho(tenant, empresa, ENG, {
    orcamentoId: v4.id,
    bdi: v4.bdi,
    etapas: v4.etapas.map((e) => ({
      id: e.id,
      nome: e.nome,
      itens: [
        {
          tipo: "composicao" as const,
          descricao: `Serviço ${e.nome} (exemplo)`,
          unidade: "M2",
          quantidade: 90,
          precoUnitarioCentavos: 0,
          origem: sinapi("88489"),
        },
      ],
    })),
  });
  await s.aprovarOrcamento(tenant, empresa, ENG, aprovado4.id);
  await s.alterarStatusObra(tenant, empresa, ENG, obra4.id, "em_andamento");
  const t4_1 = await s.salvarTarefa(tenant, empresa, ENG, {
    obraId: obra4.id,
    nome: "Demolições Controladas & Reforço Metálico",
    etapaId: etapa4("Serviços preliminares") ?? null,
    duracaoDias: 20,
    predecessoras: [],
  });
  const idT4_1 = t4_1.tarefas.find((t) => t.nome === "Demolições Controladas & Reforço Metálico")?.id as string;
  await s.definirLinhaBase(tenant, empresa, ENG, obra4.id);
  if (idT4_1) await s.atualizarProgresso(tenant, empresa, { obraId: obra4.id, tarefaId: idT4_1, percentual: 91 });
  const item4_1 = aprovado4.etapas[0]?.itens[0]?.id;
  if (item4_1) {
    const med4 = await s.salvarMedicao(tenant, empresa, MESTRE, {
      obraId: obra4.id,
      periodoInicio: dia(-75),
      periodoFim: dia(-5),
      itens: [{ itemId: item4_1, percentualAcumulado: 91 }],
    });
    await s.enviarMedicao(tenant, empresa, MESTRE, med4.id);
    await s.aprovarMedicao(tenant, empresa, FISCAL, med4.id);
  }
  await s.registrarCompra(tenant, empresa, ENG, {
    chave: "exemplo-compra-ob4-0001",
    obraId: obra4.id,
    etapaId: etapa4("Serviços preliminares") ?? v4.etapas[0]!.id,
    fornecedor: { nome: "Fornecedor Comercial TGA (exemplo)" },
    descricao: "Revestimento Epóxi e Cozinha Industrial",
    valorCentavos: 19565000,
    data: dia(-25),
    documento: { tipo: "nf", numero: "NF 7044" },
    recebida: true,
  });
  for (let m = 3; m >= 1; m--)
    await s.informarIncc(tenant, empresa, COMERCIAL, {
      mes: somarMesesAoMes(mesAtual, -m),
      indice: [1109.92, 1104.4, 1100][m - 1] as number,
    });
  const unidades = [];
  for (const [n, preco] of [
    [1, 34900000],
    [2, 35900000],
    [3, 37900000],
    [4, 41900000],
  ] as const)
    unidades.push(
      await s.salvarUnidade(tenant, empresa, COMERCIAL, {
        obraId: obra2.id,
        codigo: `Casa ${String(n).padStart(2, "0")}`,
        descricao: `Casa térrea 2 quartos, 72 m² (exemplo)`,
        areaM2: 72,
        precoTabelaCentavos: preco,
        mesBaseIncc: somarMesesAoMes(mesAtual, -3),
      }),
    );
  const casa2 = unidades[1];
  if (casa2) {
    const { proposta } = await s.criarProposta(tenant, empresa, COMERCIAL, {
      chave: "exemplo-proposta-0001",
      unidadeId: casa2.id,
      pessoaId: randomUUID(),
      condicoes: {
        valorCentavos: casa2.precoTabelaCentavos,
        entradaCentavos: 3590000,
        entradaVencimento: dia(-20),
        parcelas: { quantidade: 6, valorCentavos: 250000, primeiroVencimento: dia(10) },
        vencimentoChaves: dia(270),
        financiamento: { sistema: "sac", taxaAnualPercentual: 10.5, prazoMeses: 360 },
      },
    });
    await s.aprovarProposta(tenant, empresa, COMERCIAL, proposta.id);
  }
}
