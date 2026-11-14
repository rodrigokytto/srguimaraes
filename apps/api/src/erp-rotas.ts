/**
 * Rotas HTTP Fastify para o ERP Integrado Master.
 */

import {
  ALIQUOTAS_MT,
  CONFIG_REFORMA_2026,
  REGRAS_MATRIZ_TRIBUTARIA,
  simularTributacaoCompleta,
} from "@plataforma/mod-fiscal";
import type { FastifyInstance } from "fastify";
import { servicoErpMasterCompleto } from "./erp-servico.ts";

export async function registrarErp(app: FastifyInstance) {
  // 1. Fazendas & Agro
  app.get("/api/erp/agro/fazendas", async () => {
    return servicoErpMasterCompleto.listarFazendas();
  });

  app.get("/api/erp/agro/romaneios", async () => {
    return servicoErpMasterCompleto.listarRomaneiosAgro();
  });

  // 2. Holding & Governança Corporativa
  app.get("/api/erp/holding/governanca", async () => {
    return servicoErpMasterCompleto.obterGovernanca();
  });

  // 3. App de Campo & Canhotos Digitais
  app.get("/api/erp/campo/canhotos", async () => {
    return servicoErpMasterCompleto.listarCanhotos();
  });

  // 4. Vision AI & Câmeras LPR
  app.get("/api/erp/vision-ai/cameras", async () => {
    return servicoErpMasterCompleto.listarCameras();
  });

  // 5. Módulo Fiscal & Matriz Tributária SEFAZ-MT / Reforma 2026
  app.get("/api/erp/fiscal/matriz-tributaria", async (req) => {
    const { q, tipo } = (req.query as { q?: string; tipo?: string }) || {};
    let regras = [...REGRAS_MATRIZ_TRIBUTARIA];
    if (tipo && tipo !== "TODAS") {
      regras = regras.filter((r) => r.tipoOperacao === tipo);
    }
    if (q) {
      const termo = q.toLowerCase();
      regras = regras.filter(
        (r) =>
          r.codigoRegra.toLowerCase().includes(termo) ||
          r.descricaoGrupo.toLowerCase().includes(termo) ||
          r.ncm.includes(termo) ||
          r.cest?.includes(termo),
      );
    }
    return {
      sucesso: true,
      total: regras.length,
      parametrosMT: ALIQUOTAS_MT,
      regras,
    };
  });

  app.get("/api/erp/fiscal/parametros-mt", async () => {
    return {
      sucesso: true,
      parametros: ALIQUOTAS_MT,
      reforma2026: CONFIG_REFORMA_2026,
    };
  });

  app.post("/api/erp/fiscal/simular", async (req) => {
    const corpo = (req.body as Parameters<typeof simularTributacaoCompleta>[0]) || {};
    const resultado = simularTributacaoCompleta(corpo);
    return {
      sucesso: true,
      simulacao: resultado,
    };
  });

  app.get("/api/erp/fiscal/sped-bloco-k", async () => {
    return {
      sucesso: true,
      periodoApuracao: "11/2026",
      estabelecimento: {
        cnpj: "01.234.567/0001-89",
        inscricaoEstadual: "13.456.789-0",
        razaoSocial: "GRUPO CASA NOVA IMÓVEIS & SERVIÇOS LTDA",
        municipio: "Tangará da Serra / MT",
        codigoIbge: "5107958",
      },
      registrosBlocoK: [
        { registro: "K100", dataInicio: "01/11/2026", dataFim: "30/11/2026", status: "Aberto" },
        {
          registro: "K200",
          item: "Cimento CP II-Z-32 50kg",
          ncm: "25232910",
          qtdEstoque: 420,
          unidade: "SC",
          valorUnit: 38.5,
        },
        {
          registro: "K200",
          item: "Tinta Acrílica Fosca Premium 18L",
          ncm: "32089011",
          qtdEstoque: 85,
          unidade: "GL",
          valorUnit: 249.9,
        },
        {
          registro: "K200",
          item: "Tubo PVC Soldável 25mm 6m",
          ncm: "39172300",
          qtdEstoque: 310,
          unidade: "BR",
          valorUnit: 18.9,
        },
        {
          registro: "K200",
          item: "Cabo Flexível 2.5mm² 750V 100m",
          ncm: "85444900",
          qtdEstoque: 65,
          unidade: "RL",
          valorUnit: 189.0,
        },
        {
          registro: "K200",
          item: "Fechadura Digital Biométrica Smart",
          ncm: "83014000",
          qtdEstoque: 24,
          unidade: "UN",
          valorUnit: 499.0,
        },
      ],
      dimob: {
        anoCalendario: 2026,
        situacaoEspecial: "Normal",
        contratosLocacaoAtivos: 38,
        contratosVendaIntermediados: 12,
        valorTotalLocacoesMes: 78500.0,
        valorTotalComissoesMes: 154000.0,
        statusTransmissaoRfb: "Pronto para Escrituração Digital",
      },
    };
  });

  app.get("/api/erp/fiscal/notas-fiscais", async () => {
    return {
      sucesso: true,
      notas: [
        {
          id: "nf-001",
          numero: "NFS-e 2026/0891",
          tipo: "NFS-e",
          cliente: "Dra. Beatriz Albuquerque",
          valor: 680.0,
          iss: 20.4,
          status: "AUTORIZADA",
          data: "14/11/2026 10:45",
          chave: "51261101234567000189000000008911001",
          prefeitura: "Tangará da Serra",
        },
        {
          id: "nf-002",
          numero: "NF-e 2026/0042",
          tipo: "NF-e",
          cliente: "Condomínio Edifício Royal Park",
          valor: 14500.0,
          icms: 2465.0,
          status: "AUTORIZADA",
          data: "12/11/2026 16:30",
          chave: "51261101234567000189550010000000421002",
          sefaz: "SEFAZ-MT",
        },
        {
          id: "nf-003",
          numero: "NFS-e 2026/0890",
          tipo: "NFS-e",
          cliente: "Boutique Floratta Moda",
          valor: 2850.0,
          iss: 85.5,
          status: "AUTORIZADA",
          data: "12/11/2026 14:15",
          chave: "51261101234567000189000000008901003",
          prefeitura: "Tangará da Serra",
        },
        {
          id: "nf-004",
          numero: "NFS-e 2026/0889",
          tipo: "NFS-e",
          cliente: "Ricardo Toledo Mendes",
          valor: 420.0,
          iss: 12.6,
          status: "AUTORIZADA",
          data: "11/11/2026 11:20",
          chave: "51261101234567000189000000008891004",
          prefeitura: "Tangará da Serra",
        },
        {
          id: "nf-005",
          numero: "NF-e 2026/0041",
          tipo: "NF-e",
          cliente: "Agropecuária Vale do Parecis",
          valor: 3950.0,
          icms: 671.5,
          status: "AUTORIZADA",
          data: "10/11/2026 09:10",
          chave: "51261101234567000189550010000000411005",
          sefaz: "SEFAZ-MT",
        },
      ],
    };
  });
}
