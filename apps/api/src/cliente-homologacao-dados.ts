import { createHash, randomUUID } from "node:crypto";
import type { TransacaoRegistros } from "@plataforma/db";
import type { ArquivosEstudio } from "./estudio-arquivos.ts";
import { FOTOS_HOMOLOGACAO_ANTES, FOTOS_HOMOLOGACAO_DEPOIS } from "./fotos-vistorias-homologacao.ts";

/**
 * Utilitário para gerar um PDF mínimo e válido em formato Base64 com cabeçalhos reais.
 */
export function gerarPdfHomologacaoBase64(titulo: string, subtitulo: string, linhas: string[]): string {
  let stream = `BT\n/F1 16 Tf\n40 760 Td\n(${titulo}) Tj\n/F1 11 Tf\n0 -24 Td\n(${subtitulo}) Tj\n/F1 9 Tf\n`;
  let y = -20;
  for (const linha of linhas) {
    // Sanitizar caracteres especiais para Latin1
    const sanitizada = linha
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\\()]/g, "");
    stream += `0 ${y} Td\n(${sanitizada}) Tj\n`;
    y = -16;
  }
  stream += "ET";
  const streamBytes = Buffer.from(stream, "latin1");

  const pdf = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length ${streamBytes.length} >>
stream
${stream}
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000244 00000 n 
0000000350 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
427
%%EOF`;

  return Buffer.from(pdf, "latin1").toString("base64");
}

function uuidDeterminista(semente: string): string {
  const hash = createHash("md5").update(semente).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

export interface ParametrosHomologacaoRodrigo {
  tenantId: string;
  empresaId: string;
  clienteId: string;
  nomeCliente: string;
  loginCliente: string;
  arquivos?: ArquivosEstudio;
}

/**
 * Garante que o cliente Rodrigo Gonçalves possua a suíte completa de dados
 * para homologação detalhada de todas as abas do Aplicativo Guimarães Cliente:
 * - Contratos ativos e termo aditivo pendente de assinatura
 * - Boletos pendentes (em aberto e vencido para negociação/acordo)
 * - Histórico de cobranças quitadas com comprovantes de liquidação
 * - Vistoria em andamento pendente de conclusão pelo usuário
 * - Vistoria de entrada concluída com fotos "Antes", pronta para conferência, contestação e assinatura touch
 * - Fotos periciais fictícias com metadados (GPS, SHA-256, laudo)
 * - Documentos PDF para download
 * - Chamados de atendimento em aberto e respondido
 * - Dossiê de crédito imobiliário aprovado
 * - Lembretes de aluguel por WhatsApp
 */
export async function provisionarDadosCompletosRodrigo(
  tx: TransacaoRegistros,
  params: ParametrosHomologacaoRodrigo,
): Promise<void> {
  const { tenantId, empresaId, nomeCliente, loginCliente, arquivos } = params;
  const clienteId = String(params.clienteId || "cli-rodrigo-homologacao");
  const agora = new Date();
  const momentoIso = agora.toISOString();
  const prazo48hIso = new Date(agora.getTime() + 48 * 3_600_000).toISOString();
  const diasAtrasIso = (dias: number) => new Date(agora.getTime() - dias * 86_400_000).toISOString();

  // IDs estáveis baseados no clienteId para idempotência (em conformidade com z.string().uuid())
  const contratoId = uuidDeterminista(`${clienteId}:contrato-principal`);
  const contratoAditivoId = uuidDeterminista(`${clienteId}:contrato-aditivo`);
  const vistoriaEntradaId = uuidDeterminista(`${clienteId}:vistoria-entrada`);
  const vistoriaPeriodicaId = uuidDeterminista(`${clienteId}:vistoria-periodica`);

  // =========================================================================
  // 1. CONTRATOS DO CLIENTE
  // =========================================================================
  const textoContratoLocacao = `INSTRUMENTO PARTICULAR DE LOCAÇÃO RESIDENCIAL DE IMÓVEL URBANO
CONTRATO N° CTR-2026-TARUMA-01

LOCADORA: GUIMARÃES IMÓVEIS LTDA (ADMINISTRADORA EXCLUSIVA)
LOCATÁRIO: ${nomeCliente.toUpperCase()} - LOGIN: ${loginCliente}
IMÓVEL: Residencial Tarumã · Casa 3 Suítes (TARUMA-CS44) · Cuiabá - MT

CLÁUSULA PRIMEIRA - DO OBJETO E FINALIDADE
O presente instrumento tem por objeto a locação exclusivamente residencial da Casa n° 44 do Residencial Tarumã, contendo 3 suítes, sala de estar e jantar, cozinha gourmet, lavabo, garagem para 2 veículos e área externa privativa.

CLÁUSULA SEGUNDA - DO VALOR E ENCARGOS
O aluguel mensal ajustado é de R$ 2.450,00 (dois mil quatrocentos e cinquenta reais), acrescido da taxa ordinária de condomínio no valor de R$ 320,00 e parcela de IPTU no valor de R$ 80,00, totalizando o encargo mensal de R$ 2.850,00.

CLÁUSULA TERCEIRA - DO PAGAMENTO E VENCIMENTO
O aluguel deverá ser liquidado até o dia 20 de cada mês através de boleto bancário ou chave Pix oficial da administradora integrada ao banco parceiro Sicredi.

CLÁUSULA QUARTA - DAS GARANTIAS LOCATÍCIAS
A presente locação é garantida por Seguro Fiança Locatícia emitido pela Seguradora Tokio Marine (Apólice n° 0842-99120-MT).

CLÁUSULA QUINTA - DA VISTORIA
O locatário declara ter vistoriado o imóvel na entrega de chaves mediante laudo pericial fotográfico de entrada, comprometendo-se a restituí-lo nas mesmas condições de conservação.

Cuiabá/MT, 01 de janeiro de 2026.
Assinado digitalmente pelas partes com certificação eletrônica.`;

  const textoAditivoPendente = `TERMO ADITIVO AO CONTRATO DE LOCAÇÃO CTR-2026-TARUMA-01
PENDENTE DE ASSINATURA ELETRÔNICA PELO LOCATÁRIO

As partes ajustam a autorização expressa para instalação de sistema de energia solar fotovoltaica e ar condicionado inverter na suíte master e sala.
O locatário assinará eletronicamente este termo na tela do aplicativo Guimarães Cliente para validação perante a administradora.

Status: AGUARDANDO ASSINATURA DIGITAL DO CLIENTE.`;

  await tx.salvar("contrato", contratoId, empresaId, {
    id: contratoId,
    empresa: empresaId,
    clienteId,
    referencia: "CTR-2026-TARUMA-01",
    titulo: "Contrato de Locação Residencial · Residencial Tarumã (Casa 3 Suítes)",
    inicio: "2026-01-01",
    fim: "2028-12-31",
    texto: textoContratoLocacao,
    status: "ativo",
    criadoEm: momentoIso,
    revisao: 1,
    partes: [
      {
        papel: "locatario",
        nome: nomeCliente,
        documento: "042.891.231-90",
        email: loginCliente,
        situacao: "assinado",
        assinadoEm: momentoIso,
        ordem: 1,
      },
      {
        papel: "locador",
        nome: "Guimarães Imóveis Ltda",
        documento: "00.000.000/0001-91",
        email: "contato@guimaraes.kytto.com.br",
        situacao: "assinado",
        assinadoEm: momentoIso,
        ordem: 2,
      },
    ],
    confirmacao: { data: momentoIso, evidencia: "Assinado com certificação digital", autor: "sistema" },
  });

  await tx.salvar("contrato", contratoAditivoId, empresaId, {
    id: contratoAditivoId,
    empresa: empresaId,
    clienteId,
    referencia: "ADT-2026-TARUMA-01",
    titulo: "Termo Aditivo de Locação e Benfeitorias · Pendente de Assinatura",
    inicio: "2026-11-01",
    fim: "2028-12-31",
    texto: textoAditivoPendente,
    status: "pendente_assinatura",
    pendenteAssinatura: true,
    criadoEm: momentoIso,
    revisao: 1,
    partes: [
      {
        papel: "locatario",
        nome: nomeCliente,
        documento: "042.891.231-90",
        email: loginCliente,
        situacao: "pendente",
        ordem: 1,
      },
      {
        papel: "locador",
        nome: "Guimarães Imóveis Ltda",
        documento: "00.000.000/0001-91",
        email: "contato@guimaraes.kytto.com.br",
        situacao: "assinado",
        assinadoEm: momentoIso,
        ordem: 2,
      },
    ],
  });

  // =========================================================================
  // 2. COBRANÇAS PENDENTES (EM ABERTO E VENCIDA PARA ACORDO)
  // =========================================================================
  // Boleto 1: Em aberto no prazo corrente
  const cob1Id = uuidDeterminista(`${clienteId}:cobranca-2026-11`);
  await tx.salvar("cobranca", cob1Id, empresaId, {
    id: cob1Id,
    empresa: empresaId,
    clienteId,
    contratoId,
    descricao: "Aluguel e Encargos · Competência 11/2026 (Aluguel R$ 2.450 + Cond. R$ 320 + IPTU R$ 80)",
    valorCentavos: 285000,
    vencimento: "2026-12-20",
    natureza: "receber" as const,
    chave: "FAT-2026-11-TARUMA",
    cancelada: false,
    criadoEm: momentoIso,
  });

  // Boleto 2: Em aberto vencido (permite testar a aba Pendências e Acordo e upload de comprovante)
  const cob2Id = uuidDeterminista(`${clienteId}:cobranca-2026-10`);
  await tx.salvar("cobranca", cob2Id, empresaId, {
    id: cob2Id,
    empresa: empresaId,
    clienteId,
    contratoId,
    descricao: "Aluguel e Encargos · Competência 10/2026 (Pendente de Acordo ou Comprovante)",
    valorCentavos: 285000,
    vencimento: "2026-11-20",
    natureza: "receber" as const,
    chave: "FAT-2026-10-TARUMA",
    cancelada: false,
    criadoEm: momentoIso,
  });

  // Boleto 3: Taxa de serviço em aberto
  const cob3Id = uuidDeterminista(`${clienteId}:cobranca-taxa-vistoria`);
  await tx.salvar("cobranca", cob3Id, empresaId, {
    id: cob3Id,
    empresa: empresaId,
    clienteId,
    contratoId,
    descricao: "Taxa Operacional de Vistoria Pericial 2026",
    valorCentavos: 18000,
    vencimento: "2026-12-25",
    natureza: "receber" as const,
    chave: "TAXA-VIST-2026",
    cancelada: false,
    criadoEm: momentoIso,
  });

  // =========================================================================
  // 3. HISTÓRICO DE PAGAMENTOS (COBRANÇAS LIQUIDADAS COM MOVIMENTOS)
  // =========================================================================
  const historicoQuitado = [
    { mes: "09", venc: "2026-09-20", dataLiq: "2026-09-19", auth: "SIC-894125" },
    { mes: "08", venc: "2026-08-20", dataLiq: "2026-08-18", auth: "SIC-784112" },
    { mes: "07", venc: "2026-07-20", dataLiq: "2026-07-20", auth: "SIC-672901" },
    { mes: "06", venc: "2026-06-20", dataLiq: "2026-06-19", auth: "SIC-561820" },
  ];

  for (const item of historicoQuitado) {
    const cId = uuidDeterminista(`${clienteId}:cobranca-hist-${item.mes}`);
    const mId = uuidDeterminista(`${clienteId}:mov-hist-${item.mes}`);

    await tx.salvar("cobranca", cId, empresaId, {
      id: cId,
      empresa: empresaId,
      clienteId,
      contratoId,
      descricao: `Aluguel e Encargos · Competência ${item.mes}/2026`,
      valorCentavos: 285000,
      vencimento: item.venc,
      natureza: "receber" as const,
      chave: `FAT-2026-${item.mes}-TARUMA`,
      cancelada: false,
      criadoEm: momentoIso,
    });

    await tx.salvar("movimento", mId, empresaId, {
      id: mId,
      empresa: empresaId,
      clienteId,
      cobrancaId: cId,
      referencia: `LIQ-SICREDI-PIX-${item.mes}`,
      valorCentavos: 285000,
      data: item.dataLiq,
      evidencia: `Compensação automática via Pix Sicredi - Autenticação Bancária ${item.auth}`,
      tipo: "liquidacao" as const,
      origem: "provedor" as const,
      criadoEm: momentoIso,
    });
  }

  // =========================================================================
  // 4. VISTORIAS DO CLIENTE (ENTRADA CONCLUÍDA E PERIÓDICA EM ANDAMENTO)
  // =========================================================================
  // Montagem dos cômodos da Vistoria de Entrada (Fotos "Antes")
  const comodosEntrada = FOTOS_HOMOLOGACAO_ANTES.map((fDef) => {
    const fotoId = randomUUID();
    const chaveArquivo = `${tenantId}/${empresaId}/${vistoriaEntradaId}/${fotoId}`;

    if (arquivos) {
      const bytes = Buffer.from(fDef.base64, "base64");
      arquivos.salvar(chaveArquivo, bytes, "image/jpeg").catch(() => {});
    }

    return {
      nome: fDef.comodo,
      estadoGeral: "Bom" as const,
      paredesPintura: "Pintura acrílica acetinada na cor gelo, íntegra sem manchas ou avarias.",
      pisoRodape: "Porcelanato acetinado retificado com rodapés embutidos sem trincas.",
      tetoForro: "Gesso rebaixado com spots de LED embutidos funcionando perfeitamente.",
      portasFechaduras: "Fechadura digital biométrica e maçanetas operando perfeitamente.",
      esquadriasJanelas: "Alumínio preto linha Suprema e vidros temperados 10mm sem riscos.",
      eletrica: "Pontos de tomada e interruptores testados e identificados 110V/220V.",
      hidraulica: "Torneiras monocomando Docol e conexões vedadas sem nenhum vazamento.",
      observacoes: fDef.detalhe,
      fotos: [
        {
          id: fotoId,
          arquivo: chaveArquivo,
          mime: "image/jpeg",
          legenda: fDef.legenda,
          dataHora: momentoIso,
          gps: "-14.6212,-57.4891",
          hashSha256: fDef.hashSha256,
          avariaDetectada: false,
          conteudoBase64: fDef.base64,
        },
      ],
    };
  });

  // Vistoria 1: Entrada - Concluída / Aguardando Assinatura Touch e Conferência
  await tx.salvar("vistoria", vistoriaEntradaId, empresaId, {
    id: vistoriaEntradaId,
    protocolo: "VIST-2026-00001",
    contratoId,
    vistoriaEntradaId: null,
    imovelId: null,
    imovelCodigo: "TARUMA-CS44",
    imovelTitulo: "Residencial Tarumã · Casa Alto Padrão (3 Suítes)",
    tipoVistoria: "entrada",
    tipo: "entrada",
    dataHora: momentoIso,
    vistoriadorId: "sistema:homologacao",
    vistoriadorNome: "Vistoriador Pericial Guimarães Imóveis",
    locatarioNome: nomeCliente,
    locadorNome: "Guimarães Imóveis Ltda (Administradora)",
    medidores: {
      energiaUc: "UC-489120-MT",
      energiaLeituraKwh: 1420,
      aguaHidrometro: "HID-89412-DMAE",
      aguaLeituraM3: 38,
    },
    chavesEntregues: [
      { tipo: "Chave Principal e Portão Eletrônico", quantidade: 3 },
      { tipo: "Controle Remoto Garagem", quantidade: 2 },
    ],
    comodos: comodosEntrada,
    status: "concluida",
    concluidaEm: momentoIso,
    prazoContestacaoLimite: prazo48hIso,
    assinaturas: [],
    criadoEm: momentoIso,
    atualizadoEm: momentoIso,
  });

  // Contestação demonstrativa na vistoria de entrada
  const contestacaoId = uuidDeterminista(`${clienteId}:contestacao-entrada`);
  await tx.salvar("vistoria_contestacao", contestacaoId, empresaId, {
    id: contestacaoId,
    vistoriaId: vistoriaEntradaId,
    comodoNome: "Cozinha & Bancada",
    relato: "Pequeno detalhe no rejunte próximo à pia, comunicado para constar no histórico pericial.",
    status: "deferida",
    parecerImobiliaria: "Contestação acolhida e registrada no laudo sem qualquer ônus ao locatário.",
    criadoEm: momentoIso,
    atualizadoEm: momentoIso,
  });

  // Montagem dos cômodos da Vistoria Periódica (Fotos "Depois")
  const comodosPeriodica = FOTOS_HOMOLOGACAO_DEPOIS.map((fDef) => {
    const fotoId = randomUUID();
    const chaveArquivo = `${tenantId}/${empresaId}/${vistoriaPeriodicaId}/${fotoId}`;

    if (arquivos) {
      const bytes = Buffer.from(fDef.base64, "base64");
      arquivos.salvar(chaveArquivo, bytes, "image/jpeg").catch(() => {});
    }

    return {
      nome: fDef.comodo,
      estadoGeral: "Bom" as const,
      paredesPintura: "Paredes conservadas com marcas normais e leves de uso cotidiano.",
      pisoRodape: "Porcelanato conservado com rodapés intactos.",
      tetoForro: "Forro de gesso e iluminação funcionando normalmente.",
      portasFechaduras: "Fechaduras operando perfeitamente.",
      esquadriasJanelas: "Vidros e esquadrias de alumínio em ótimo estado de conservação.",
      eletrica: "Quadro e tomadas testadas e operacionais.",
      hidraulica: "Tubulações e torneiras íntegras.",
      observacoes: fDef.detalhe,
      fotos: [
        {
          id: fotoId,
          arquivo: chaveArquivo,
          mime: "image/jpeg",
          legenda: fDef.legenda,
          dataHora: momentoIso,
          gps: "-14.6212,-57.4891",
          hashSha256: fDef.hashSha256,
          avariaDetectada: false,
          enviadoPor: "cliente" as const,
          conteudoBase64: fDef.base64,
        },
      ],
    };
  });

  // Vistoria 2: Periódica - Em andamento / Pendente de Concluir pelo Usuário no App
  await tx.salvar("vistoria", vistoriaPeriodicaId, empresaId, {
    id: vistoriaPeriodicaId,
    protocolo: "VIST-2026-00042",
    contratoId,
    vistoriaEntradaId: vistoriaEntradaId,
    imovelId: null,
    imovelCodigo: "TARUMA-CS44",
    imovelTitulo: "Residencial Tarumã · Casa Alto Padrão (3 Suítes)",
    tipoVistoria: "periodica",
    tipo: "periodica",
    dataHora: momentoIso,
    vistoriadorId: "sistema:homologacao",
    vistoriadorNome: "Autovistoria Periódica (Aplicativo Cliente)",
    locatarioNome: nomeCliente,
    locadorNome: "Guimarães Imóveis Ltda (Administradora)",
    medidores: {
      energiaUc: "UC-489120-MT",
      energiaLeituraKwh: 1680,
      aguaHidrometro: "HID-89412-DMAE",
      aguaLeituraM3: 52,
    },
    chavesEntregues: [],
    comodos: comodosPeriodica,
    status: "em_andamento",
    prazoContestacaoLimite: prazo48hIso,
    assinaturas: [],
    criadoEm: momentoIso,
    atualizadoEm: momentoIso,
  });

  // =========================================================================
  // 5. DOCUMENTOS PDF PARA DOWNLOAD
  // =========================================================================
  const docs = [
    {
      id: uuidDeterminista(`${clienteId}:doc-contrato-locacao`),
      nome: "Contrato_Locacao_Residencial_Taruma.pdf",
      titulo: "CONTRATO DE LOCACAO RESIDENCIAL",
      subtitulo: "Guimarães Imoveis Ltda - Contrato CTR-2026-TARUMA-01",
      linhas: [
        `Locatario: ${nomeCliente}`,
        "Imovel: Residencial Taruma - Casa 3 Suites",
        "Vigencia: 01/01/2026 a 31/12/2028",
        "Valor Mensal: R$ 2.450,00 + Encargos R$ 400,00",
        "Garantia: Seguro Fianca Tokio Marine",
        "Documento assinado digitalmente com certificado ICP-Brasil.",
      ],
    },
    {
      id: uuidDeterminista(`${clienteId}:doc-laudo-vistoria`),
      nome: "Termo_Vistoria_Entrada_Oficial.pdf",
      titulo: "LAUDO DE VISTORIA PERICIAL DE ENTRADA",
      subtitulo: "Protocolo VIST-2026-00001 - Pericia Fotografica",
      linhas: [
        "Imovel: TARUMA-CS44 - Residencial Taruma",
        "Vistoriador: Equipe Pericial Guimarães Imoveis",
        `Data do Laudo: ${momentoIso.slice(0, 10)}`,
        "Comodos inspecionados: Fachada, Sala, Cozinha, Suite, Gourmet",
        "Status: Concluido sem avarias impeditivas",
        "Fotos com carimbo de tempo SHA-256 e geolocalizacao.",
      ],
    },
    {
      id: uuidDeterminista(`${clienteId}:doc-apolice-seguro`),
      nome: "Apolice_Seguro_Fianca_Tokio_Marine.pdf",
      titulo: "APOLICE DE SEGURO FIANCA LOCATICIA",
      subtitulo: "Tokio Marine Seguradora - Apolice 0842-99120-MT",
      linhas: [
        "Segurado: Guimarães Imoveis Ltda",
        `Garantido: ${nomeCliente}`,
        "Cobertura: Aluguel, Condominio, IPTU e Danos ao Imovel",
        "Vigencia da Apolice: 2026 a 2028",
      ],
    },
    {
      id: uuidDeterminista(`${clienteId}:doc-regulamento-interno`),
      nome: "Regulamento_Interno_Condominio_Taruma.pdf",
      titulo: "REGULAMENTO INTERNO DO CONDOMINIO",
      subtitulo: "Residencial Taruma - Convencao Condominial",
      linhas: [
        "Normas de convivencia, uso de areas comuns e horarios de silencio.",
        "Acesso de prestadores de servico e utilizacao da area gourmet.",
      ],
    },
    {
      id: uuidDeterminista(`${clienteId}:doc-termo-aditivo`),
      nome: "Aditivo_Contratual_Taruma_Pendente_Assinatura.pdf",
      titulo: "TERMO ADITIVO PENDENTE DE ASSINATURA",
      subtitulo: "Aditivo CTR-2026-TARUMA-01 - Instalacao Solar",
      linhas: [
        "Autorizacao expressa de benfeitorias pelo locatario.",
        "Pendente de assinatura eletronica na tela do aplicativo.",
      ],
    },
  ];

  for (const doc of docs) {
    const b64 = gerarPdfHomologacaoBase64(doc.titulo, doc.subtitulo, doc.linhas);
    await tx.salvar("documento", doc.id, empresaId, {
      id: doc.id,
      empresa: empresaId,
      clienteId,
      contratoId,
      nome: doc.nome,
      mime: "application/pdf",
      base64: b64,
      conteudoBase64: b64,
      tamanho: Buffer.from(b64, "base64").length,
      criadoEm: momentoIso,
      revisao: 1,
      arquivado: false,
    });
  }

  // =========================================================================
  // 6. ATENDIMENTO E CHAMADOS (ABERTO E RESPONDIDO)
  // =========================================================================
  const chamado1Id = uuidDeterminista(`${clienteId}:chamado-01`);
  await tx.salvar("chamado", chamado1Id, empresaId, {
    id: chamado1Id,
    empresa: empresaId,
    clienteId,
    assunto: "Manutenção preventiva e higienização do ar condicionado split da suíte",
    categoria: "manutencao" as const,
    mensagem: "Olá! Gostaria de solicitar a manutenção preventiva e higienização do aparelho split da suíte master.",
    situacao: "respondido" as const,
    criadoEm: momentoIso,
    mensagens: [
      {
        id: randomUUID(),
        autor: "cliente" as const,
        texto: "Olá! Gostaria de solicitar a manutenção preventiva e higienização do aparelho split da suíte master.",
        em: momentoIso,
      },
      {
        id: randomUUID(),
        autor: "equipe" as const,
        texto:
          "Olá Rodrigo! Solicitação recebida com sucesso. Já abrimos a ordem de serviço com a equipe credenciada da Resolve para a visita na próxima quinta-feira às 14h.",
        em: momentoIso,
      },
    ],
  });

  const chamado2Id = uuidDeterminista(`${clienteId}:chamado-02`);
  await tx.salvar("chamado", chamado2Id, empresaId, {
    id: chamado2Id,
    empresa: empresaId,
    clienteId,
    assunto: "Autorização para instalação de rede de proteção na sacada",
    categoria: "outro" as const,
    mensagem:
      "Prezada administração, solicito autorização formal para fixação de rede de proteção na sacada e janelas conforme as especificações técnicas do condomínio.",
    situacao: "aberto" as const,
    criadoEm: momentoIso,
    mensagens: [
      {
        id: randomUUID(),
        autor: "cliente" as const,
        texto:
          "Prezada administração, solicito autorização formal para fixação de rede de proteção na sacada e janelas conforme as especificações técnicas do condomínio.",
        em: momentoIso,
      },
    ],
  });

  const chamado3Id = uuidDeterminista(`${clienteId}:chamado-03`);
  await tx.salvar("chamado", chamado3Id, empresaId, {
    id: chamado3Id,
    empresa: empresaId,
    clienteId,
    assunto: "Solicitação de 2ª via da Tag de Acesso veicular da garagem",
    categoria: "outro" as const,
    mensagem: "Segunda via da tag de acesso veicular expedida e entregue pela portaria central.",
    situacao: "resolvido" as const,
    criadoEm: diasAtrasIso(45),
    atualizadoEm: diasAtrasIso(44),
    mensagens: [
      {
        id: randomUUID(),
        autor: "cliente" as const,
        texto: "Bom dia, perdi a tag do portão veicular e gostaria de solicitar uma 2ª via.",
        em: diasAtrasIso(45),
      },
      {
        id: randomUUID(),
        autor: "atendimento" as const,
        texto: "Olá Rodrigo! Nova tag configurada com sucesso. Disponível para retirada na recepção.",
        em: diasAtrasIso(44),
      },
    ],
  });

  // =========================================================================
  // 7. DOSSIÊ DE CRÉDITO IMOBILIÁRIO (ABA CRÉDITO)
  // =========================================================================
  const dossieCreditoId = uuidDeterminista(`${clienteId}:dossie-credito`);
  await tx.salvar("credito_dossie", dossieCreditoId, empresaId, {
    id: dossieCreditoId,
    clienteId,
    referencia: "CORBAN-2026-HAB-0842",
    produto: "Financiamento Imobiliário SBPE / Casa Verde e Amarela",
    situacao: "aprovada_banco",
    atualizadoEm: momentoIso,
    instituicoes: [
      {
        instituicao: "Sicredi Integração",
        situacao: "aprovada",
        validade: "2027-06-30",
      },
      {
        instituicao: "Caixa Econômica Federal",
        situacao: "aprovada",
        validade: "2027-05-15",
      },
      {
        instituicao: "Banco do Brasil",
        situacao: "em_analise",
        validade: "2027-04-10",
      },
    ],
  });

  // =========================================================================
  // 8. PREFERÊNCIAS DE LEMBRETE (WHATSAPP ATIVADO)
  // =========================================================================
  await tx.salvar("lembretes_aluguel", clienteId, empresaId, {
    whatsapp: true,
    atualizadoEm: momentoIso,
  });
}
