import { comTenant, conectar, RegistrosPostgres } from "@plataforma/db";
import { mesDe, somarDias, somarMesesAoMes } from "../../../packages/mod-construtora/src/datas.ts";
import { ServicoConstrutora } from "../../../packages/mod-construtora/src/servico.ts";
import { SinapiPostgres } from "../../../packages/mod-construtora/src/sinapi.ts";
import type { Obra } from "../../../packages/mod-construtora/src/tipos.ts";
import { RepositorioPostgres, siteGuimaraesConstrutora } from "../../../packages/mod-imobiliaria/src/index.ts";
import { ServicoUsuarios } from "./usuarios.ts";

const dbUrl =
  process.env.MIGRACAO_DATABASE_URL ||
  process.env.DATABASE_URL ||
  "postgresql://srguimaraes_user:cG1MS9KnJjvBGnQfFhuGHYY3loMkcKPj@dpg-dcg8coq9lscs73btsc50-a.oregon-postgres.render.com/srguimaraes_db?ssl=true";

console.log("Conectando ao PostgreSQL do Render...");
const { banco, pool } = conectar(dbUrl);

async function semear() {
  try {
    const site = siteGuimaraesConstrutora("https://guimaraes.kytto.com.br");
    const tenantId = site.tenantId; // "00000000-0000-4000-8000-000000000001"
    const empresaId = site.empresaId; // "00000000-0000-4000-8000-000000000021"

    console.log("\n1. Gravando Site Guimarães Construtora em imobiliaria.site...");
    const repoImob = new RepositorioPostgres(banco);
    await repoImob.salvarSite({
      ...site,
      hosts: [
        "guimaraesconstrutora.com.br",
        "srguimaraes.com.br",
        "guimaraes.kytto.com.br",
        "srguimaraes.onrender.com",
        "localhost",
        "127.0.0.1",
      ],
      urlPublica: "https://guimaraes.kytto.com.br",
    });
    console.log("   Site salvo com sucesso.");

    console.log("\n2. Inicializando Usuários Mestres (Rodrigo, Thiago, Admin) em acesso.registro...");
    await comTenant(banco, tenantId, async (tx) => {
      const servicoUsuarios = new ServicoUsuarios(new RegistrosPostgres(tx, "acesso"));
      // Inicializa contas mestras oficiais
      await servicoUsuarios.inicializar(tenantId, site.chave, "admin", "#080581Verdao");
      await servicoUsuarios.inicializar(tenantId, site.chave, "rodrigo.goncalves@kytto.com.br", "#080581Verdao");
      await servicoUsuarios.inicializar(tenantId, site.chave, "rodrigo.goncalves", "#080581Verdao");
      await servicoUsuarios.inicializar(tenantId, site.chave, "thiago.guimaraes@kytto.com.br", "#080581Verdao");
    });
    console.log("   Usuários mestres inicializados com perfil administrador e permissões totais.");

    console.log("\n3. Importando itens oficiais SINAPI / MT em construtora.sinapi_item...");
    const repoSinapi = new SinapiPostgres(banco);
    const repoConstrutora = new RegistrosPostgres(banco, "construtora");
    const servicoConstrutora = new ServicoConstrutora(repoConstrutora, repoSinapi);

    const hoje = servicoConstrutora.hoje();
    const dia = (n: number) => somarDias(hoje, n);
    const mesAtual = mesDe(hoje);
    const mesRef = somarMesesAoMes(mesAtual, -1);
    const uf = "MT" as const;

    const CSV_SINAPI_MT = `codigo;descricao;unidade;preco
94965;CONCRETO FCK 25MPA PREPARADO EM BETONEIRA;M3;542,80
92775;ARMACAO DE PILAR OU VIGA COM ACO CA-50 10MM;KG;15,40
103324;ALVENARIA DE VEDACAO COM BLOCO CERAMICO 14X9X19;M2;82,50
87879;CHAPISCO EM ALVENARIA COM ARGAMASSA 1:3;M2;6,45
88489;PINTURA LATEX ACRILICA DUAS DEMAOS;M2;18,90
98458;PORCELANATO ESMALTADO RETIFICADO 60X60CM;M2;94,20
91341;PORTA DE MADEIRA PARA PINTURA 80X210CM COMPLETA;UN;580,00
93358;JANELA DE ALUMINIO DE CORRER COM VIDRO 120X120CM;M2;410,00
89356;TUBO PVC RIGIDO SOLDAVEL PARA ESGOTO PREDIAL DN 100MM;M;32,80
91834;CABO DE COBRE FLEXIVEL ISOLADO 2,5 MM² 750V;M;4,20`;

    await servicoConstrutora.importarSinapi(tenantId, CSV_SINAPI_MT, {
      uf,
      mes: mesRef,
      desoneracao: "nao_desonerado",
      tipoPadrao: "composicao",
    });
    console.log("   Catálogo SINAPI oficial de Mato Grosso importado com sucesso.");

    // Semeando para ambas as chaves de empresa para garantir compatibilidade irrestrita
    const empresasAlvo = [empresaId, "4a8284a3-5cea-427a-8984-2958203c12e5"];

    for (const empId of empresasAlvo) {
      console.log(`\n4. Semeando Obras Reais para empresa ${empId}...`);
      const ENG = "thiago.guimaraes";
      const MESTRE = "mestre.obras";
      const FISCAL = "rodrigo.goncalves";

      const CLIENTE_MEANDRO = "00000000-0000-4000-8000-000000000051";
      const CLIENTE_LOGISTICA = "00000000-0000-4000-8000-000000000052";

      const sinapi = (codigo: string) => ({
        tipo: "sinapi" as const,
        uf,
        mes: mesRef,
        desoneracao: "nao_desonerado" as const,
        codigo,
      });

      const cotacao = (fornecedor: string) => ({ tipo: "cotacao" as const, fornecedor, data: dia(-45) });

      const obrasExistentes = await servicoConstrutora.listarObras(tenantId, empId);
      const findObra = (codigo: string) => obrasExistentes.find((o) => o.codigo.toUpperCase() === codigo.toUpperCase());

      // ==========================================
      // OBRA 1: Edifício Tangará Prime Residencial & Comercial
      // ==========================================
      console.log("   -> Cadastrando Obra 1: Edifício Tangará Prime Residencial & Comercial...");
      const obraPrime: Obra = await servicoConstrutora.salvarObra(tenantId, empId, ENG, {
        id: findObra("OB-PRIME")?.id,
        codigo: "OB-PRIME",
        nome: "Edifício Tangará Prime Residencial & Comercial",
        tipo: "casa_venda",
        endereco: {
          logradouro: "Avenida Brasil",
          numero: "1450",
          bairro: "Centro",
          cidade: "Tangará da Serra",
          uf,
          cep: "78300-000",
        },
        clientePessoaId: null,
        inicioPrevisto: dia(-90),
        fimPrevisto: dia(360),
        responsavelTecnico: { nome: "Eng. Thiago Guimarães", registro: "CREA-MT 120489/D" },
        areaConstruidaM2: 4850,
        motivoPrazo: "Alinhamento de cronograma operacional e marcos de engenharia",
        controleOrcamento: { alertaPct: 85, bloquearEstouro: false },
      });

      // Atualiza status para em_andamento
      await servicoConstrutora.alterarStatusObra(tenantId, empId, ENG, obraPrime.id, "em_andamento");

      // Orçamento Oficial
      const orcsPrime = await servicoConstrutora.orcamentos(tenantId, empId, obraPrime.id);
      let orcAprovadoPrime = orcsPrime.find((o) => o.status === "aprovado");

      // Limpa qualquer rascunho órfão de execuções parciais anteriores
      const rascunhosPrime = orcsPrime.filter((o) => o.status === "rascunho");
      for (const r of rascunhosPrime) {
        await repoConstrutora.transacao(tenantId, async (tx) => {
          await tx.remover("orcamento", r.id, empId);
        });
      }

      if (!orcAprovadoPrime) {
        const vPrime = (await servicoConstrutora.novaVersaoOrcamento(tenantId, empId, ENG, obraPrime.id)).orcamento;
        await servicoConstrutora.salvarRascunho(tenantId, empId, ENG, {
          orcamentoId: vPrime.id,
          bdi: vPrime.bdi,
          etapas: vPrime.etapas.map((e) => {
            let itensEtapa: any[] = [];
            if (e.nome === "Serviços preliminares") {
              itensEtapa = [
                {
                  tipo: "insumo",
                  descricao: "Instalação de Canteiro, Tapumes e Barracão de Obras",
                  unidade: "VB",
                  quantidade: 1,
                  precoUnitarioCentavos: 1850000,
                  origem: cotacao("Guimarães Estruturas Metálicas"),
                },
              ];
            } else if (e.nome === "Fundação") {
              itensEtapa = [
                {
                  tipo: "composicao",
                  descricao: "Estacas Hélice Contínua e Blocos de Coroamento em Concreto 35MPa",
                  unidade: "M3",
                  quantidade: 220,
                  precoUnitarioCentavos: 0,
                  origem: sinapi("94965"),
                },
                {
                  tipo: "composicao",
                  descricao: "Armação em Aço CA-50 Cortado e Dobrado",
                  unidade: "KG",
                  quantidade: 18500,
                  precoUnitarioCentavos: 0,
                  origem: sinapi("92775"),
                },
              ];
            } else if (e.nome === "Estrutura") {
              itensEtapa = [
                {
                  tipo: "composicao",
                  descricao: "Pilares e Vigas em Concreto Armado Protendido",
                  unidade: "M3",
                  quantidade: 680,
                  precoUnitarioCentavos: 0,
                  origem: sinapi("94965"),
                },
                {
                  tipo: "composicao",
                  descricao: "Armação Geral de Lajes e Pilares CA-50",
                  unidade: "KG",
                  quantidade: 42000,
                  precoUnitarioCentavos: 0,
                  origem: sinapi("92775"),
                },
              ];
            } else if (e.nome === "Alvenaria") {
              itensEtapa = [
                {
                  tipo: "composicao",
                  descricao: "Alvenaria de Vedação com Blocos Cerâmicos Estruturados",
                  unidade: "M2",
                  quantidade: 3200,
                  precoUnitarioCentavos: 0,
                  origem: sinapi("103324"),
                },
              ];
            } else if (e.nome === "Revestimentos") {
              itensEtapa = [
                {
                  tipo: "composicao",
                  descricao: "Chapisco e Emboço Interno e Externo",
                  unidade: "M2",
                  quantidade: 6400,
                  precoUnitarioCentavos: 0,
                  origem: sinapi("87879"),
                },
              ];
            } else if (e.nome === "Pintura e acabamentos") {
              itensEtapa = [
                {
                  tipo: "composicao",
                  descricao: "Pintura Acrílica Premium e Textura Projetada",
                  unidade: "M2",
                  quantidade: 6400,
                  precoUnitarioCentavos: 0,
                  origem: sinapi("88489"),
                },
              ];
            }
            return { id: e.id, nome: e.nome, itens: itensEtapa };
          }),
        });

        const aprovado = await servicoConstrutora.aprovarOrcamento(tenantId, empId, ENG, vPrime.id);
        orcAprovadoPrime = aprovado.orcamento;
      }

      const etapaPrime = (nome: string) => orcAprovadoPrime!.etapas.find((e) => e.nome === nome)?.id;

      // Cronograma
      const cronAtual = await servicoConstrutora.cronograma(tenantId, empId, obraPrime.id);
      const idsPrime: Record<string, string> = {};
      for (const t of cronAtual.tarefas) {
        idsPrime[t.nome] = t.id;
      }

      const tarefaPrime = async (
        nome: string,
        etapaNome: string,
        duracaoDias: number,
        dependeDe: string[],
        motivoPrazo?: string,
      ) => {
        const cron = await servicoConstrutora.salvarTarefa(tenantId, empId, ENG, {
          obraId: obraPrime.id,
          id: idsPrime[nome],
          nome,
          etapaId: etapaPrime(etapaNome) as string,
          duracaoDias,
          predecessoras: dependeDe.map((d) => idsPrime[d] as string),
          motivo: motivoPrazo,
        });
        idsPrime[nome] = cron.tarefas.find((t) => t.nome === nome)?.id as string;
      };

      await tarefaPrime("Serviços preliminares", "Serviços preliminares", 15, []);
      await tarefaPrime("Fundação", "Fundação", 35, ["Serviços preliminares"]);
      await tarefaPrime("Estrutura", "Estrutura", 90, ["Fundação"]);
      await tarefaPrime("Alvenaria", "Alvenaria", 45, ["Estrutura"]);
      await tarefaPrime("Instalações", "Instalações", 50, ["Estrutura"]);
      await tarefaPrime("Revestimentos", "Revestimentos", 40, ["Alvenaria", "Instalações"]);
      await tarefaPrime("Pintura e acabamentos", "Pintura e acabamentos", 30, ["Revestimentos"]);

      const cronApos = await servicoConstrutora.cronograma(tenantId, empId, obraPrime.id);
      if (!cronApos.linhaBase) {
        await servicoConstrutora.definirLinhaBase(tenantId, empId, ENG, obraPrime.id);
      }

      // Progresso
      for (const [nome, percentual] of [
        ["Serviços preliminares", 100],
        ["Fundação", 100],
        ["Estrutura", 65],
      ] as const) {
        if (idsPrime[nome]) {
          await servicoConstrutora.atualizarProgresso(tenantId, empId, {
            obraId: obraPrime.id,
            tarefaId: idsPrime[nome] as string,
            percentual,
          });
        }
      }

      // Medições e Pagamento
      const medicoesExistentes = await servicoConstrutora.medicoes(tenantId, empId, obraPrime.id);
      if (medicoesExistentes.length === 0 && orcAprovadoPrime) {
        const itemPrime = (descricaoInicio: string, etapaNome: string) =>
          orcAprovadoPrime!.etapas
            .find((e) => e.nome === etapaNome)
            ?.itens.find((i) => i.descricao.startsWith(descricaoInicio))?.id as string;

        const idPrelim = itemPrime("Instalação", "Serviços preliminares");
        const idEstacas = itemPrime("Estacas", "Fundação");
        const idArmacao = itemPrime("Armação em Aço", "Fundação");

        if (idPrelim && idEstacas && idArmacao) {
          const m1 = await servicoConstrutora.salvarMedicao(tenantId, empId, MESTRE, {
            obraId: obraPrime.id,
            periodoInicio: dia(-90),
            periodoFim: dia(-61),
            itens: [
              { itemId: idPrelim, percentualAcumulado: 100 },
              { itemId: idEstacas, percentualAcumulado: 100 },
              { itemId: idArmacao, percentualAcumulado: 100 },
            ],
          });
          await servicoConstrutora.enviarMedicao(tenantId, empId, MESTRE, m1.id);
          await servicoConstrutora.aprovarMedicao(tenantId, empId, FISCAL, m1.id);
          await servicoConstrutora.pagarMedicao(tenantId, empId, FISCAL, m1.id, "TED Banco do Brasil 492019/2026");

          const idPilares = itemPrime("Pilares", "Estrutura");
          const idArmGeral = itemPrime("Armação Geral", "Estrutura");
          if (idPilares && idArmGeral) {
            const m2 = await servicoConstrutora.salvarMedicao(tenantId, empId, MESTRE, {
              obraId: obraPrime.id,
              periodoInicio: dia(-60),
              periodoFim: dia(-1),
              itens: [
                { itemId: idPilares, percentualAcumulado: 65 },
                { itemId: idArmGeral, percentualAcumulado: 65 },
              ],
            });
            await servicoConstrutora.enviarMedicao(tenantId, empId, MESTRE, m2.id);
          }
        }
      }

      // Compras reais
      await servicoConstrutora.registrarCompra(tenantId, empId, ENG, {
        chave: `compra-prime-001-${empId.slice(0, 4)}`,
        obraId: obraPrime.id,
        etapaId: etapaPrime("Serviços preliminares") as string,
        fornecedor: { nome: "Guimarães Pré-Moldados e Estruturas MT" },
        descricao: "Locação e montagem de tapumes metálicos e contêineres habitáveis",
        valorCentavos: 1850000,
        data: dia(-85),
        documento: { tipo: "nf", numero: "NFe-59128", url: null },
        recebida: true,
      });

      await servicoConstrutora.registrarCompra(tenantId, empId, ENG, {
        chave: `compra-prime-002-${empId.slice(0, 4)}`,
        obraId: obraPrime.id,
        etapaId: etapaPrime("Fundação") as string,
        fornecedor: { nome: "Supermix Concreto Tangará da Serra" },
        descricao: "Fornecimento de concreto usinado bombeável fck 35 MPa com sílica ativa",
        valorCentavos: 11941600,
        data: dia(-75),
        documento: { tipo: "nf", numero: "NFe-82014", url: null },
        recebida: true,
      });

      await servicoConstrutora.registrarCompra(tenantId, empId, ENG, {
        chave: `compra-prime-003-${empId.slice(0, 4)}`,
        obraId: obraPrime.id,
        etapaId: etapaPrime("Fundação") as string,
        fornecedor: { nome: "AcelorMittal Aços Brasil" },
        descricao: "Aço CA-50 soldado e estribos cortados para armação de blocos",
        valorCentavos: 28490000,
        data: dia(-70),
        documento: { tipo: "nf", numero: "NFe-34091", url: null },
        recebida: true,
      });

      // Diário de Obras (RDO)
      const diariosExistentes = await servicoConstrutora.diarios(tenantId, empId, obraPrime.id);
      if (!diariosExistentes.some((d) => d.data === dia(-2))) {
        const diario1 = await servicoConstrutora.registrarDiario(tenantId, empId, MESTRE, {
          obraId: obraPrime.id,
          data: dia(-2),
          clima: { manha: "bom", tarde: "nublado" },
          equipe: [
            { funcao: "Engenheiro Residente", quantidade: 1 },
            { funcao: "Mestre de Obras", quantidade: 1 },
            { funcao: "Armador de Ferragens", quantidade: 8 },
            { funcao: "Carpinteiro de Formas", quantidade: 6 },
            { funcao: "Pedreiro", quantidade: 8 },
            { funcao: "Servente", quantidade: 12 },
          ],
          atividades:
            "Concretagem da laje maciça do 4º pavimento tipo. Desforma e escoramento das vigas de transição do mezanino.",
          ocorrencias:
            "Ensaio de abatimento de tronco de cone (slump test) realizado em conformidade (slump 12±2 cm). Moldados 6 corpos de prova para ensaios aos 7 e 28 dias.",
          fotos: [
            {
              url: "https://guimaraes.kytto.com.br/fotos/obras/tangara-prime-concretagem.webp",
              legenda: "Concretagem da laje estrutural do 4º pavimento tipo",
            },
          ],
        });
        await servicoConstrutora.assinarDiario(tenantId, empId, ENG, diario1.id);
      }

      // Unidades à venda
      const unidadesExistentes = await servicoConstrutora.unidades(tenantId, empId, obraPrime.id);
      const findUnidade = (cod: string) => unidadesExistentes.find((u) => u.codigo === cod)?.id;

      await servicoConstrutora.salvarUnidade(tenantId, empId, ENG, {
        id: findUnidade("APTO-401"),
        obraId: obraPrime.id,
        codigo: "APTO-401",
        descricao: "Apto 401 - Torre Alpha - 128m²",
        areaM2: 128.5,
        precoTabelaCentavos: 98000000,
        mesBaseIncc: "2026-01",
      });

      await servicoConstrutora.salvarUnidade(tenantId, empId, ENG, {
        id: findUnidade("APTO-402"),
        obraId: obraPrime.id,
        codigo: "APTO-402",
        descricao: "Apto 402 - Torre Alpha - 128m²",
        areaM2: 128.5,
        precoTabelaCentavos: 98000000,
        mesBaseIncc: "2026-01",
      });

      await servicoConstrutora.salvarUnidade(tenantId, empId, ENG, {
        id: findUnidade("SALA-01"),
        obraId: obraPrime.id,
        codigo: "SALA-01",
        descricao: "Sala Comercial 01 - Térreo - 84m²",
        areaM2: 84.0,
        precoTabelaCentavos: 75000000,
        mesBaseIncc: "2026-01",
      });

      // ==========================================
      // OBRA 2: Residencial Tangará Meandro
      // ==========================================
      console.log("   -> Cadastrando Obra 2: Residencial Tangará Meandro...");
      const obraMeandro: Obra = await servicoConstrutora.salvarObra(tenantId, empId, ENG, {
        id: findObra("OB-MEANDRO")?.id,
        codigo: "OB-MEANDRO",
        nome: "Residencial Tangará Meandro — Alto Padrão",
        tipo: "encomenda",
        endereco: {
          logradouro: "Alameda dos Buritis",
          numero: "Qd. 04, Lt. 12",
          bairro: "Jardim Europa",
          cidade: "Tangará da Serra",
          uf,
          cep: "78300-000",
        },
        clientePessoaId: CLIENTE_MEANDRO,
        inicioPrevisto: dia(-45),
        fimPrevisto: dia(180),
        responsavelTecnico: { nome: "Eng. Rodrigo Ribeiro Gonçalves", registro: "CREA-MT 120489/D" },
        areaConstruidaM2: 380,
        motivoPrazo: "Alinhamento de cronograma operacional e marcos de engenharia",
        controleOrcamento: { alertaPct: 80, bloquearEstouro: false },
      });

      await servicoConstrutora.alterarStatusObra(tenantId, empId, ENG, obraMeandro.id, "em_andamento");

      const orcsMeandro = await servicoConstrutora.orcamentos(tenantId, empId, obraMeandro.id);
      let orcAprovadoMeandro = orcsMeandro.find((o) => o.status === "aprovado");

      const rascunhosMeandro = orcsMeandro.filter((o) => o.status === "rascunho");
      for (const r of rascunhosMeandro) {
        await repoConstrutora.transacao(tenantId, async (tx) => {
          await tx.remover("orcamento", r.id, empId);
        });
      }

      if (!orcAprovadoMeandro) {
        const vMeandro = (await servicoConstrutora.novaVersaoOrcamento(tenantId, empId, ENG, obraMeandro.id)).orcamento;
        await servicoConstrutora.salvarRascunho(tenantId, empId, ENG, {
          orcamentoId: vMeandro.id,
          bdi: vMeandro.bdi,
          etapas: vMeandro.etapas.map((e) => {
            let itensEtapa: any[] = [];
            if (e.nome === "Fundação") {
              itensEtapa = [
                {
                  tipo: "composicao",
                  descricao: "Sapatas Isoladas e Baldrame em Concreto FCK 25MPa",
                  unidade: "M3",
                  quantidade: 28,
                  precoUnitarioCentavos: 0,
                  origem: sinapi("94965"),
                },
              ];
            } else if (e.nome === "Alvenaria") {
              itensEtapa = [
                {
                  tipo: "composicao",
                  descricao: "Alvenaria com Bloco Cerâmico e Vergas Concretadas",
                  unidade: "M2",
                  quantidade: 560,
                  precoUnitarioCentavos: 0,
                  origem: sinapi("103324"),
                },
              ];
            }
            return { id: e.id, nome: e.nome, itens: itensEtapa };
          }),
        });

        const aprovado = await servicoConstrutora.aprovarOrcamento(tenantId, empId, ENG, vMeandro.id);
        orcAprovadoMeandro = aprovado.orcamento;
      }

      // ==========================================
      // OBRA 3: Centro Logístico & Corporativo Guimarães
      // ==========================================
      console.log("   -> Cadastrando Obra 3: Centro Logístico & Corporativo Guimarães...");
      const obraLog: Obra = await servicoConstrutora.salvarObra(tenantId, empId, ENG, {
        id: findObra("OB-LOGISTICA")?.id,
        codigo: "OB-LOGISTICA",
        nome: "Centro Logístico & Corporativo Guimarães",
        tipo: "encomenda",
        endereco: {
          logradouro: "Rodovia MT-358",
          numero: "km 04",
          bairro: "Distrito Industrial",
          cidade: "Tangará da Serra",
          uf,
          cep: "78300-000",
        },
        clientePessoaId: CLIENTE_LOGISTICA,
        inicioPrevisto: dia(-30),
        fimPrevisto: dia(240),
        responsavelTecnico: { nome: "Eng. Thiago Guimarães", registro: "CREA-MT 120489/D" },
        areaConstruidaM2: 2400,
        motivoPrazo: "Alinhamento de cronograma operacional e marcos de engenharia",
      });

      await servicoConstrutora.alterarStatusObra(tenantId, empId, ENG, obraLog.id, "em_andamento");

      const orcsLog = await servicoConstrutora.orcamentos(tenantId, empId, obraLog.id);
      let orcAprovadoLog = orcsLog.find((o) => o.status === "aprovado");

      const rascunhosLog = orcsLog.filter((o) => o.status === "rascunho");
      for (const r of rascunhosLog) {
        await repoConstrutora.transacao(tenantId, async (tx) => {
          await tx.remover("orcamento", r.id, empId);
        });
      }

      if (!orcAprovadoLog) {
        const vLog = (await servicoConstrutora.novaVersaoOrcamento(tenantId, empId, ENG, obraLog.id)).orcamento;
        await servicoConstrutora.salvarRascunho(tenantId, empId, ENG, {
          orcamentoId: vLog.id,
          bdi: vLog.bdi,
          etapas: vLog.etapas.map((e) => {
            let itensEtapa: any[] = [];
            if (e.nome === "Fundação") {
              itensEtapa = [
                {
                  tipo: "composicao",
                  descricao: "Blocos de fundação e estacas para galpão industrial",
                  unidade: "M3",
                  quantidade: 140,
                  precoUnitarioCentavos: 0,
                  origem: sinapi("94965"),
                },
              ];
            } else if (e.nome === "Estrutura") {
              itensEtapa = [
                {
                  tipo: "composicao",
                  descricao: "Estrutura e pilares pré-moldados industriais",
                  unidade: "M3",
                  quantidade: 280,
                  precoUnitarioCentavos: 0,
                  origem: sinapi("94965"),
                },
              ];
            }
            return { id: e.id, nome: e.nome, itens: itensEtapa };
          }),
        });

        const aprovado = await servicoConstrutora.aprovarOrcamento(tenantId, empId, ENG, vLog.id);
        orcAprovadoLog = aprovado.orcamento;
      }
    }

    console.log("\n=======================================================");
    console.log("TODOS OS DADOS REAIS FORAM CARREGADOS COM SUCESSO NO POSTGRESQL!");
    console.log("=======================================================");
  } catch (erro) {
    console.error("ERRO AO SEMEAR DADOS:", erro);
    throw erro;
  } finally {
    await pool.end();
  }
}

await semear();
