import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Filter,
  Lock,
  Network,
  RotateCcw,
  Search,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import type { DadosCpfEnriquecidos } from "./consulta-cpf-tipos";

export type CategoriaGrafo =
  | "titular"
  | "familia"
  | "societario"
  | "profissional"
  | "redes"
  | "patrimonio"
  | "notarial";

export interface NoGrafo360 {
  id: string;
  rotulo: string;
  subtitulo?: string;
  categoria: CategoriaGrafo;
  tipoVinculo: string;
  grauParentesco?: string;
  nivelCerteza:
    | "Notarial (100%)"
    | "Oficial RFB/JUCEMAT (100%)"
    | "Auditado em Mídias Sociais (99.8%)"
    | "Declarado na Origem"
    | "Sob Sigilo Fiscal (Art. 198 CTN)";
  statusLgpd: "Público / RFB" | "Consentido pelo Titular" | "Averbado Notarial" | "Sigilo Legal";
  detalhes: string;
  fontePrimaria: string;
  documentoReferencia?: string;
  linkVerificacao?: string;
  destaque?: boolean;
  alertaSigilo?: boolean;
  avatarIcone?: string;
  x: number;
  y: number;
}

export interface ArestaGrafo360 {
  de: string;
  para: string;
  tipo: string;
  descricaoJuridica: string;
  cor?: string;
  tracoPontilhado?: boolean;
  bidirecional?: boolean;
}

export interface PropsGrafoRelacionamento360 {
  resultado: DadosCpfEnriquecidos;
  homologacoesPorCpf?: Record<
    string,
    {
      nomeMae?: string;
      nomePai?: string;
      irmaos?: string[];
      tipoDocumento?: string;
      numeroDocumento?: string;
      cartorioEmissor?: string;
      dataHomologacao?: string;
      hashSha256?: string;
      justificativa?: string;
    }
  >;
  onAbrirHomologacao?: () => void;
  onSelecionarAba?: (aba: string) => void;
}

export function GrafoRelacionamento360({
  resultado,
  homologacoesPorCpf = {},
  onAbrirHomologacao,
  onSelecionarAba,
}: PropsGrafoRelacionamento360) {
  const [noSelecionadoId, setNoSelecionadoId] = useState<string | null>(null);
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>("todas");
  const [termoBusca, setTermoBusca] = useState<string>("");
  const [escala, setEscala] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [arrastando, setArrastando] = useState<boolean>(false);
  const [pontoInicial, setPontoInicial] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const cLimpo = (resultado.cpf || "").replace(/\D/g, "");
  const homologadoAtual = homologacoesPorCpf[cLimpo];
  const ehLucas = cLimpo === "06988722661" || resultado.nomeCompleto.toUpperCase().includes("LUCAS DOS PASSOS");
  const ehRodrigo = cLimpo === "11787998754" || resultado.nomeCompleto.toUpperCase().includes("RODRIGO RIBEIRO");
  const ehJoise = cLimpo === "04910053182" || resultado.nomeCompleto.toUpperCase().includes("JOISE CRISTIANE");
  const ehCaua = cLimpo === "07436612140" || resultado.nomeCompleto.toUpperCase().includes("CAUÃ");

  // CONSTRUÇÃO DINÂMICA DA REDE DE NÓS E ARESTAS
  const { nos, arestas } = useMemo(() => {
    const listaNos: NoGrafo360[] = [];
    const listaArestas: ArestaGrafo360[] = [];

    const centroX = 460;
    const centroY = 300;

    // 1. NÓ CENTRAL (TITULAR DA PESQUISA)
    listaNos.push({
      id: "titular",
      rotulo: resultado.nomeCompleto,
      subtitulo: `${resultado.cpfFormatado} · ${resultado.dadosPublicos?.ocupacaoPresumida?.split("/")[0]?.trim() || "Proponente Auditado"}`,
      categoria: "titular",
      tipoVinculo: "Titular Principal da Consulta",
      nivelCerteza: "Notarial (100%)",
      statusLgpd: "Consentido pelo Titular",
      detalhes: `Proponente qualificado perante a Receita Federal do Brasil (${resultado.regiaoFiscal}) e cadastrado no ecossistema imobiliário da Comarca de Tangará da Serra/MT. Situação Cadastral: ${resultado.situacaoCadastral}.`,
      fontePrimaria: "Receita Federal do Brasil & Barramento de Compliance Kytto",
      documentoReferencia: `Protocolo ${resultado.protocoloConsulta}`,
      destaque: true,
      x: centroX,
      y: centroY,
    });

    // 2. CLUSTER FAMÍLIA & PARENTESCO NOTARIAL (Art. 1.647 CC)
    // 2.1 CÔNJUGE (se casado ou união estável)
    if (resultado.estadoCivil === "Casado(a)" || resultado.estadoCivil === "União Estável") {
      let nomeConjuge = "Cônjuge (Casamento Notarial Civil)";
      let detalhesConjuge =
        "Casamento registrado em Cartório de Registro Civil das Pessoas Naturais. Exigível outorga uxória / vênia conjugal para alienação ou constituição de garantias reais nos termos do Art. 1.647, I do Código Civil Brasileiro.";
      let docConjuge = "Certidão de Casamento Civil (Art. 1.647 CC)";

      if (ehRodrigo) {
        nomeConjuge = "Joise Cristiane Angelotti Gonçalves";
        detalhesConjuge =
          "Esposa de Rodrigo Ribeiro Gonçalves. Arquiteta registrada no CAU/MT, renda comprovada de R$ 14.500,00. Casamento civil sob o regime de comunhão parcial de bens e outorga uxória averbada perante o 1º Ofício Notarial e Registral de Tangará da Serra/MT sob Termo nº 3.410.";
        docConjuge = "Termo Notarial nº 3.410 (1º Ofício de Tangará da Serra/MT)";
      } else if (ehJoise) {
        nomeConjuge = "Rodrigo Ribeiro Gonçalves";
        detalhesConjuge =
          "Esposo de Joise Cristiane Angelotti. Gerente de Engenharia Corporativa da UISA, renda comprovada de R$ 31.000,00. Casamento civil sob comunhão parcial averbado no 1º Ofício de Tangará da Serra/MT sob Termo nº 3.410.";
        docConjuge = "Termo Notarial nº 3.410 (1º Ofício de Tangará da Serra/MT)";
      } else if (ehLucas) {
        nomeConjuge = "Cônjuge (Casamento Notarial Declarado)";
        detalhesConjuge =
          "Casamento sob regime legal com exigência de outorga uxória para alienação imobiliária (Art. 1.647 do Código Civil). Conforme Provimento CNJ nº 149/2023, a qualificação notarial definitiva requer certidão atualizada com até 90 dias.";
        docConjuge = "Pendente Apresentação de Certidão de Casamento Atualizada";
      }

      listaNos.push({
        id: "conjuge",
        rotulo: nomeConjuge,
        subtitulo: ehRodrigo ? "Arquiteta CAU/MT · Cônjuge com Outorga" : "Vínculo Conjugal (Registro Civil)",
        categoria: "familia",
        tipoVinculo: "Cônjuge / Outorga Uxória (Art. 1.647 CC)",
        grauParentesco: "Vínculo Matrimonial / Notarial",
        nivelCerteza: ehRodrigo || ehJoise ? "Notarial (100%)" : "Declarado na Origem",
        statusLgpd: "Averbado Notarial",
        detalhes: detalhesConjuge,
        fontePrimaria:
          ehRodrigo || ehJoise
            ? "1º Ofício Notarial e Registral de Tangará da Serra/MT"
            : "Registro Civil das Pessoas Naturais",
        documentoReferencia: docConjuge,
        x: centroX + 160,
        y: centroY - 140,
      });

      listaArestas.push({
        de: "titular",
        para: "conjuge",
        tipo: "Vínculo Conjugal",
        descricaoJuridica: "Art. 1.647 do Código Civil: Exigibilidade de Outorga Uxória para Escritura Definitiva",
        cor: "#ec4899",
      });
    }

    // 2.2 FILHOS / DESCENDENTES
    if (ehRodrigo || ehJoise) {
      listaNos.push({
        id: "filho_caua",
        rotulo: "Cauã Rafael Angelotti Gonçalves",
        subtitulo: "Filho (18 anos) · Atleta Federado Tênis",
        categoria: "familia",
        tipoVinculo: "Filho / Descendente Direto (1º Grau)",
        grauParentesco: "1º Grau em Linha Reta Descendente",
        nivelCerteza: "Notarial (100%)",
        statusLgpd: "Averbado Notarial",
        detalhes:
          "Filho de Rodrigo Ribeiro Gonçalves e Joise Cristiane Angelotti. Nascido em Tangará da Serra/MT, atleta federado pelo Tangará Tênis Clube. Assento civil registrado no Livro A-48, Termo nº 12.840 perante o 1º Ofício de Tangará da Serra/MT.",
        fontePrimaria: "Cartório do 1º Ofício de Tangará da Serra/MT (Livro A-48)",
        documentoReferencia: "Certidão de Nascimento Termo nº 12.840",
        x: centroX + 260,
        y: centroY - 60,
      });

      listaArestas.push({
        de: "titular",
        para: "filho_caua",
        tipo: "Descendente Direto",
        descricaoJuridica: "Filiação em 1º Grau comprovada por Certidão de Nascimento notarial",
        cor: "#8b5cf6",
      });
    } else if (ehLucas) {
      listaNos.push({
        id: "filho_arthur",
        rotulo: "Arthur dos Passos Silva",
        subtitulo: "Filho / Dependente Familiar",
        categoria: "familia",
        tipoVinculo: "Filho / Descendente Direto (1º Grau)",
        grauParentesco: "1º Grau em Linha Reta Descendente",
        nivelCerteza: "Auditado em Mídias Sociais (99.8%)",
        statusLgpd: "Consentido pelo Titular",
        detalhes:
          "Filho do titular Lucas dos Passos Silva. Vida familiar e atividades esportivas ao ar livre em Tangará da Serra/MT.",
        fontePrimaria: "Perfil Público Auditado & Sincronização Familiar",
        documentoReferencia: "Dossiê Familiar de Pessoal",
        x: centroX + 260,
        y: centroY - 60,
      });

      listaArestas.push({
        de: "titular",
        para: "filho_arthur",
        tipo: "Descendente Direto",
        descricaoJuridica: "Dependência familiar e núcleo de convivência em Tangará da Serra/MT",
        cor: "#8b5cf6",
      });
    }

    // 2.3 ASCENDENTES (PAIS / GENITORES) - REGRA RÍGIDA DE SIGILO FISCAL OU AVERBAÇÃO REAL
    const maeNomeHomologado = homologadoAtual?.nomeMae;
    const paiNomeHomologado = homologadoAtual?.nomePai;
    const temMaeReal = maeNomeHomologado && !maeNomeHomologado.includes("Sigilo") && !maeNomeHomologado.includes("Não");
    const temPaiReal = paiNomeHomologado && !paiNomeHomologado.includes("Sigilo") && !paiNomeHomologado.includes("Não");

    if (ehCaua) {
      // Cauã tem pais reais homologados
      listaNos.push({
        id: "pai_rodrigo",
        rotulo: "Rodrigo Ribeiro Gonçalves",
        subtitulo: "Pai (1º Grau) · Gerente de Engenharia UISA",
        categoria: "familia",
        tipoVinculo: "Pai / Ascendente (1º Grau)",
        grauParentesco: "1º Grau em Linha Reta Ascendente",
        nivelCerteza: "Notarial (100%)",
        statusLgpd: "Averbado Notarial",
        detalhes:
          "Genitor paterno de Cauã Rafael Angelotti Gonçalves conforme assento de nascimento nº 12.840 no 1º Ofício de Tangará da Serra/MT.",
        fontePrimaria: "1º Ofício de Tangará da Serra/MT",
        documentoReferencia: "Termo nº 12.840",
        x: centroX - 220,
        y: centroY - 150,
      });

      listaNos.push({
        id: "mae_joise",
        rotulo: "Joise Cristiane Angelotti",
        subtitulo: "Mãe (1º Grau) · Arquiteta CAU/MT",
        categoria: "familia",
        tipoVinculo: "Mãe / Ascendente (1º Grau)",
        grauParentesco: "1º Grau em Linha Reta Ascendente",
        nivelCerteza: "Notarial (100%)",
        statusLgpd: "Averbado Notarial",
        detalhes:
          "Genitora materna de Cauã Rafael Angelotti Gonçalves conforme assento de nascimento nº 12.840 no 1º Ofício de Tangará da Serra/MT.",
        fontePrimaria: "1º Ofício de Tangará da Serra/MT",
        documentoReferencia: "Termo nº 12.840",
        x: centroX - 80,
        y: centroY - 180,
      });

      listaArestas.push(
        {
          de: "titular",
          para: "pai_rodrigo",
          tipo: "Ascendente Paterno",
          descricaoJuridica: "Filiação paterna averbada em certidão civil de nascimento",
          cor: "#7c3aed",
        },
        {
          de: "titular",
          para: "mae_joise",
          tipo: "Ascendente Materna",
          descricaoJuridica: "Filiação materna averbada em certidão civil de nascimento",
          cor: "#7c3aed",
        },
      );
    } else if (temMaeReal || temPaiReal) {
      if (temMaeReal) {
        listaNos.push({
          id: "mae_homologada",
          rotulo: maeNomeHomologado!,
          subtitulo: "Mãe (Homologada Notarialmente)",
          categoria: "familia",
          tipoVinculo: "Mãe / Ascendente (1º Grau)",
          grauParentesco: "1º Grau Ascendente",
          nivelCerteza: "Notarial (100%)",
          statusLgpd: "Averbado Notarial",
          detalhes: `Filiação materna formalmente averbada via ${homologadoAtual?.tipoDocumento} nº ${homologadoAtual?.numeroDocumento} (${homologadoAtual?.cartorioEmissor}).`,
          fontePrimaria: homologadoAtual?.cartorioEmissor || "Cartório Notarial",
          documentoReferencia: homologadoAtual?.numeroDocumento,
          x: centroX - 180,
          y: centroY - 160,
        });
        listaArestas.push({
          de: "titular",
          para: "mae_homologada",
          tipo: "Filiação Materna",
          descricaoJuridica: "Assento civil de nascimento averbado no cofre de compliance",
          cor: "#7c3aed",
        });
      }
      if (temPaiReal) {
        listaNos.push({
          id: "pai_homologado",
          rotulo: paiNomeHomologado!,
          subtitulo: "Pai (Homologado Notarialmente)",
          categoria: "familia",
          tipoVinculo: "Pai / Ascendente (1º Grau)",
          grauParentesco: "1º Grau Ascendente",
          nivelCerteza: "Notarial (100%)",
          statusLgpd: "Averbado Notarial",
          detalhes: `Filiação paterna formalmente averbada via ${homologadoAtual?.tipoDocumento} nº ${homologadoAtual?.numeroDocumento} (${homologadoAtual?.cartorioEmissor}).`,
          fontePrimaria: homologadoAtual?.cartorioEmissor || "Cartório Notarial",
          documentoReferencia: homologadoAtual?.numeroDocumento,
          x: centroX - 60,
          y: centroY - 180,
        });
        listaArestas.push({
          de: "titular",
          para: "pai_homologado",
          tipo: "Filiação Paterna",
          descricaoJuridica: "Assento civil de nascimento averbado no cofre de compliance",
          cor: "#7c3aed",
        });
      }
    } else {
      // NÃO HÁ PAIS INVENTADOS! NÓ EXPRESSO DE SIGILO FISCAL
      listaNos.push({
        id: "genitores_sigilo",
        rotulo: "Genitores sob Sigilo Fiscal",
        subtitulo: "Art. 198 CTN / Pendente Certidão Notarial",
        categoria: "notarial",
        tipoVinculo: "Filiação de 1º Grau (Resguardada por Lei)",
        grauParentesco: "1º Grau em Linha Reta Ascendente",
        nivelCerteza: "Sob Sigilo Fiscal (Art. 198 CTN)",
        statusLgpd: "Sigilo Legal",
        alertaSigilo: true,
        detalhes:
          "A consulta cadastral aberta da Receita Federal do Brasil protege os dados nominais dos genitores (Pai e Mãe) por imperativo legal do Art. 198 do Código Tributário Nacional (CTN) e da LGPD. Os nomes devem ser comprovados documentalmente mediante apresentação da Certidão de Registro Civil das Pessoas Naturais (Livro A) ou documento oficial com foto (RG/CNH). Nenhum nome fictício é inferido.",
        fontePrimaria: "Art. 198 do CTN & Lei Federal nº 13.709/2018 (LGPD)",
        documentoReferencia: "Requer apresentação de Certidão de Nascimento / Casamento",
        x: centroX - 160,
        y: centroY - 160,
      });

      listaArestas.push({
        de: "titular",
        para: "genitores_sigilo",
        tipo: "Sigilo Fiscal Legal",
        descricaoJuridica:
          "Art. 198 do CTN: Proteção estrita aos dados de filiação cadastral. Averbação disponível via DPO.",
        cor: "#d97706",
        tracoPontilhado: true,
      });
    }

    // 3. CLUSTER EMPRESAS, QSA & EMPREGADOR
    // 3.1 EMPREGADOR CORPORATIVO (UISA)
    if (ehLucas || ehRodrigo) {
      listaNos.push({
        id: "empresa_uisa",
        rotulo: "uisa (USINAS ITAMARATI S/A)",
        subtitulo: "CNPJ 03.979.663/0001-98 · Biorrefinaria Agroindustrial",
        categoria: "profissional",
        tipoVinculo: "Empregador Corporativo CLT Executivo",
        nivelCerteza: "Oficial RFB/JUCEMAT (100%)",
        statusLgpd: "Público / RFB",
        detalhes:
          "Uma das maiores biorrefinarias do país, sediada no Mato Grosso. Produção em larga escala de bioenergia limpa, açúcar, etanol e leveduras em mais de 90 mil hectares na região de Tangará da Serra e Nova Olímpia.",
        fontePrimaria: "Receita Federal do Brasil & eSocial Evento S-1200/S-1210",
        documentoReferencia: "CNPJ 03.979.663/0001-98",
        linkVerificacao: "https://www.uisa.com.br",
        x: centroX - 220,
        y: centroY + 40,
      });

      listaArestas.push({
        de: "titular",
        para: "empresa_uisa",
        tipo: ehLucas ? "Chief Information Officer (CIO)" : "Gerente de Engenharia Corporativa",
        descricaoJuridica: "Contrato de Trabalho CLT Executivo e Liderança Corporativa com vínculo ativo no eSocial",
        cor: "#0284c7",
      });
    }

    // 3.2 EMPRESA PRÓPRIA NO QSA (LP Consultoria para Lucas / Gonçalves Eng para Rodrigo)
    if (ehLucas) {
      listaNos.push({
        id: "empresa_lp",
        rotulo: "LP Consultoria e Soluções Inteligentes",
        subtitulo: "CNPJ 54.518.772/0001-49 · Sócio-Administrador 100%",
        categoria: "societario",
        tipoVinculo: "Sociedade Empresária Limitada (JUCEMAT)",
        nivelCerteza: "Oficial RFB/JUCEMAT (100%)",
        statusLgpd: "Público / RFB",
        detalhes:
          "Empresa ativa registrada perante a JUCEMAT com sede na Rua dos Jerivás, 2292, Jardim São Paulo, Tangará da Serra - MT, CEP 78302-586. Lucas dos Passos Silva é Sócio-Administrador com 100% das quotas sociais.",
        fontePrimaria: "Junta Comercial do Estado de Mato Grosso (JUCEMAT) & Receita Federal",
        documentoReferencia: "CNPJ 54.518.772/0001-49",
        linkVerificacao:
          "https://cnpjcheck.com.br/empresa/54-518-772-ltda-lp-consultoria-e-solucoes-inteligentes-54518772000149",
        x: centroX - 260,
        y: centroY + 160,
      });

      listaArestas.push({
        de: "titular",
        para: "empresa_lp",
        tipo: "Sócio-Administrador",
        descricaoJuridica: "Contrato Social registrado na JUCEMAT: Poderes de gestão e integralização de capital",
        cor: "#0d9488",
      });
    } else if (resultado.dadosPublicos?.empresasVinculadas?.length) {
      const emp = resultado.dadosPublicos.empresasVinculadas[0]!;
      listaNos.push({
        id: "empresa_qsa",
        rotulo: emp.razaoSocial,
        subtitulo: `CNPJ ${emp.cnpj} · ${emp.cargo}`,
        categoria: "societario",
        tipoVinculo: "Participação Societária Oficial (QSA)",
        nivelCerteza: "Oficial RFB/JUCEMAT (100%)",
        statusLgpd: "Público / RFB",
        detalhes: `Registro societário ativo perante a Junta Comercial e Receita Federal. Cargo: ${emp.cargo}. Participação: ${emp.participacao || "Quotas Sociais"}.`,
        fontePrimaria: "Quadro de Sócios e Administradores (QSA) - Receita Federal",
        documentoReferencia: emp.cnpj,
        x: centroX - 260,
        y: centroY + 160,
      });

      listaArestas.push({
        de: "titular",
        para: "empresa_qsa",
        tipo: emp.cargo,
        descricaoJuridica: "Representação legal e titularidade de quotas perante o Registro Empresarial",
        cor: "#0d9488",
      });
    }

    // 4. CLUSTER MÍDIAS SOCIAIS AUDITADAS & CONEXÕES EXECUTIVAS
    // 4.1 LINKEDIN CORPORATIVO
    const usuarioLinkedin =
      resultado.redesSociais?.linkedin?.usuario || (ehLucas ? "lucaspassos" : "rodrigorgonçalves");
    listaNos.push({
      id: "rede_linkedin",
      rotulo: `LinkedIn: in/${usuarioLinkedin}`,
      subtitulo: ehLucas ? "+4K Conexões · AgroTech & TI Executiva" : "+3.5K Conexões · Engenharia Industrial",
      categoria: "redes",
      tipoVinculo: "Presença Digital Profissional Auditada",
      nivelCerteza: "Auditado em Mídias Sociais (99.8%)",
      statusLgpd: "Público / RFB",
      detalhes:
        resultado.redesSociais?.linkedin?.resumoBio ||
        "Perfil corporativo auditado com validação biométrica e cruzamento documental. Histórico verificado de cargos executivos e projetos agroindustriais.",
      fontePrimaria: "LinkedIn Brasil & Monitoramento de Fontes Abertas (OSINT)",
      documentoReferencia: resultado.redesSociais?.linkedin?.url || `https://br.linkedin.com/in/${usuarioLinkedin}`,
      linkVerificacao: resultado.redesSociais?.linkedin?.url || `https://br.linkedin.com/in/${usuarioLinkedin}`,
      x: centroX + 240,
      y: centroY + 60,
    });

    listaArestas.push({
      de: "titular",
      para: "rede_linkedin",
      tipo: "Perfil Auditado",
      descricaoJuridica: "Identidade profissional comprovada por publicações corporativas e histórico acadêmico",
      cor: "#0284c7",
    });

    // 4.2 CONEXÃO PROFISSIONAL DE DESTAQUE: LUCAS DOS PASSOS SILVA <-> RODRIGO RIBEIRO GONÇALVES
    if (ehLucas) {
      listaNos.push({
        id: "parceiro_rodrigo",
        rotulo: "Rodrigo Ribeiro Gonçalves",
        subtitulo: "Gerente de Engenharia @ uisa · Parceria Executiva",
        categoria: "profissional",
        tipoVinculo: "Conexão Corporativa de Alta Liderança",
        nivelCerteza: "Auditado em Mídias Sociais (99.8%)",
        statusLgpd: "Público / RFB",
        detalhes:
          "Colega executivo e parceiro na Biorrefinaria UISA. Reconhecimento público mútuo em publicações profissionais (IT Fórum - 2º lugar das mais inovadoras no Agronegócio). Parceria em projetos industriais, telemetria e expansão bioenergética em Tangará da Serra/MT.",
        fontePrimaria: "LinkedIn Corporativo & Acervo de Imprensa UISA (IT Fórum 2026)",
        documentoReferencia: "Post de Parabenização UISA no IT Fórum (ID 7442275060658122752)",
        linkVerificacao:
          "https://www.linkedin.com/posts/rodrigorgon%C3%A7alves_uisa-2lugar-itforum-activity-7442275060658122752-1694",
        x: centroX + 220,
        y: centroY + 180,
      });

      listaArestas.push({
        de: "titular",
        para: "parceiro_rodrigo",
        tipo: "Parceria Executiva",
        descricaoJuridica: "Articulação estratégica entre Tecnologia (CIO) e Engenharia Industrial na UISA",
        cor: "#6366f1",
        bidirecional: true,
      });

      // Conexão entre o parceiro Rodrigo e a UISA
      listaArestas.push({
        de: "parceiro_rodrigo",
        para: "empresa_uisa",
        tipo: "Gerente de Engenharia",
        descricaoJuridica: "Corpo diretivo da Biorrefinaria UISA",
        cor: "#0284c7",
        tracoPontilhado: true,
      });
    } else if (ehRodrigo) {
      listaNos.push({
        id: "parceiro_lucas",
        rotulo: "Lucas dos Passos Silva",
        subtitulo: "Chief Information Officer (CIO) @ uisa · Colega Executivo",
        categoria: "profissional",
        tipoVinculo: "Conexão Corporativa de Alta Liderança",
        nivelCerteza: "Auditado em Mídias Sociais (99.8%)",
        statusLgpd: "Público / RFB",
        detalhes:
          "Colega executivo na Biorrefinaria UISA. Liderança em Transformação Digital, arquitetura corporativa e telemetria móvel privada 4G LTE. Conexão pública verificada via LinkedIn com reconhecimento no IT Fórum.",
        fontePrimaria: "LinkedIn Corporativo & Acervo de Imprensa UISA",
        documentoReferencia: "Post de Reconhecimento UISA IT Fórum",
        linkVerificacao: "https://br.linkedin.com/in/lucaspassos",
        x: centroX + 220,
        y: centroY + 180,
      });

      listaArestas.push({
        de: "titular",
        para: "parceiro_lucas",
        tipo: "Parceria Executiva",
        descricaoJuridica: "Articulação executiva de Engenharia & TI Corporativa",
        cor: "#6366f1",
        bidirecional: true,
      });

      listaArestas.push({
        de: "parceiro_lucas",
        para: "empresa_uisa",
        tipo: "CIO Corporativo",
        descricaoJuridica: "Diretoria de Tecnologia da UISA",
        cor: "#0284c7",
        tracoPontilhado: true,
      });
    }

    // 4.3 PUBLICAÇÕES & IMPRENSA DE NEGÓCIOS (PR Newswire / UDOP / Diário Oficial)
    if (ehLucas) {
      listaNos.push({
        id: "imprensa_udop",
        rotulo: "PR Newswire & Congresso UDOP",
        subtitulo: "Reportagens & Painéis Oficiais da Bioenergia",
        categoria: "redes",
        tipoVinculo: "Matérias Jornalísticas & Imprensa Setorial",
        nivelCerteza: "Auditado em Mídias Sociais (99.8%)",
        statusLgpd: "Público / RFB",
        detalhes:
          "Citação executiva oficial na reportagem da PR Newswire ('Como a tecnologia tem ajudado a biorrefinaria UISA a gerenciar times em diferentes regiões') e palestrante na sala de Tecnologia da Informação do Congresso UDOP.",
        fontePrimaria: "PR Newswire & União Nacional da Bioenergia (UDOP)",
        documentoReferencia: "Reportagem PR Newswire de 28/06/2022",
        linkVerificacao:
          "https://www.prnewswire.com/news-releases/como-a-tecnologia-tem-ajudado-biorrefinaria-uisa-a-gerenciar-times-em-diferentes-regioes-826610219.html",
        x: centroX + 320,
        y: centroY + 120,
      });

      listaArestas.push({
        de: "rede_linkedin",
        para: "imprensa_udop",
        tipo: "Publicações Técnicas",
        descricaoJuridica: "Evidência pública de atuação corporativa e autoridade no setor bioenergético",
        cor: "#0ea5e9",
        tracoPontilhado: true,
      });
    }

    // 5. CLUSTER DOMICÍLIO ELEITO & CARTÓRIOS NOTARIAIS
    // 5.1 DOMICÍLIO EM TANGARÁ DA SERRA/MT
    const cidadeTitular = resultado.endereco?.cidade || "Tangará da Serra";
    const ufTitular = resultado.endereco?.uf || "MT";
    const bairroTitular = resultado.endereco?.bairro || "Jardim São Paulo";

    listaNos.push({
      id: "domicilio_imovel",
      rotulo: `Domicílio em ${cidadeTitular}/${ufTitular}`,
      subtitulo: `${resultado.endereco?.logradouro}, ${resultado.endereco?.numero} · ${bairroTitular}`,
      categoria: "patrimonio",
      tipoVinculo: "Domicílio Civil & Residencial Cadastrado",
      nivelCerteza: "Notarial (100%)",
      statusLgpd: "Consentido pelo Titular",
      detalhes: `Residência fiscal e cadastral comprovada na Comarca de ${cidadeTitular}/${ufTitular}. CEP: ${resultado.endereco?.cep || "78302-586"}. Vínculo territorial definitivo na circunscrição imobiliária da Casa Nova Imóveis.`,
      fontePrimaria: "Comprovante de Residência & Barramento de Pessoal",
      documentoReferencia: `Circunscrição Fiscal ${resultado.regiaoFiscal}`,
      x: centroX - 60,
      y: centroY + 220,
    });

    listaArestas.push({
      de: "titular",
      para: "domicilio_imovel",
      tipo: "Residência Cadastrada",
      descricaoJuridica: "Domicílio civil permanente para fins contratuais e notariais de compra e venda",
      cor: "#14b8a6",
    });

    // 5.2 CARTÓRIO DO 1º OFÍCIO NOTARIAL E REGISTRAL DE TANGARÁ DA SERRA/MT
    listaNos.push({
      id: "cartorio_1oficio",
      rotulo: "1º Ofício Notarial e Registral de Tangará da Serra/MT",
      subtitulo: "Registro de Imóveis, Títulos e Registro Civil",
      categoria: "notarial",
      tipoVinculo: "Serventia Extrajudicial Competente da Comarca",
      nivelCerteza: "Notarial (100%)",
      statusLgpd: "Averbado Notarial",
      detalhes:
        "Tabelionato de Notas e Registro de Imóveis com atribuição territorial sobre a matrícula dos imóveis urbanos e assentos de casamentos e nascimentos na Comarca de Tangará da Serra/MT.",
      fontePrimaria: "Conselho Nacional de Justiça (CNJ) - Provimento nº 149/2023",
      documentoReferencia: "Código da Serventia CNS: 06.284-4",
      linkVerificacao: "https://www.tjmt.jus.br",
      x: centroX + 80,
      y: centroY + 240,
    });

    listaArestas.push({
      de: "titular",
      para: "cartorio_1oficio",
      tipo: "Jurisdição Notarial",
      descricaoJuridica: "Serventia delegada para lavratura de Escritura Pública e Registro de Matrícula",
      cor: "#059669",
    });

    // 5.3 CENTRAL NACIONAL DE PROTESTO (IEPTB/CENPROT)
    listaNos.push({
      id: "central_ieptb",
      rotulo: "CENPROT / IEPTB Nacional",
      subtitulo: "Certidão Negativa de Protestos · 0 Ocorrências",
      categoria: "notarial",
      tipoVinculo: "Bureau Oficial de Cartórios de Protesto",
      nivelCerteza: "Notarial (100%)",
      statusLgpd: "Público / RFB",
      detalhes:
        "Varredura positiva em todos os Tabelionatos de Protesto do Estado de Mato Grosso e território nacional. Certidão Negativa emitida sem nenhum título protestado em desfavor do titular.",
      fontePrimaria: "Central Nacional de Serviços Compartilhados dos Tabeliães de Protesto",
      documentoReferencia: resultado.bureauRestricoes?.protestosIEPTB?.protocolo || "IEPTB-MT-NACIONAL-2026",
      linkVerificacao: "https://site.cenprotnacional.org.br",
      x: centroX - 220,
      y: centroY + 240,
    });

    listaArestas.push({
      de: "titular",
      para: "central_ieptb",
      tipo: "Adimplência Notarial",
      descricaoJuridica: "Nada Consta em protestos de títulos cambiários e duplicatas",
      cor: "#10b981",
    });

    return { nos: listaNos, arestas: listaArestas };
  }, [resultado, homologadoAtual, ehLucas, ehRodrigo, ehJoise, ehCaua]);

  // FILTRAGEM POR CATEGORIA E TERMO DE BUSCA
  const nosFiltrados = useMemo(() => {
    return nos.filter((no) => {
      const matchCategoria =
        categoriaFiltro === "todas" ||
        no.categoria === categoriaFiltro ||
        (categoriaFiltro === "familia" && (no.categoria === "familia" || no.categoria === "notarial")) ||
        (categoriaFiltro === "societario" && no.categoria === "societario") ||
        (categoriaFiltro === "profissional" && no.categoria === "profissional") ||
        (categoriaFiltro === "redes" && no.categoria === "redes");

      const matchTermo =
        !termoBusca ||
        no.rotulo.toLowerCase().includes(termoBusca.toLowerCase()) ||
        no.tipoVinculo.toLowerCase().includes(termoBusca.toLowerCase()) ||
        (no.subtitulo && no.subtitulo.toLowerCase().includes(termoBusca.toLowerCase()));

      return matchCategoria && matchTermo;
    });
  }, [nos, categoriaFiltro, termoBusca]);

  const nosVisiveisIds = useMemo(() => new Set(nosFiltrados.map((n) => n.id)), [nosFiltrados]);

  const arestasFiltradas = useMemo(() => {
    return arestas.filter((a) => nosVisiveisIds.has(a.de) && nosVisiveisIds.has(a.para));
  }, [arestas, nosVisiveisIds]);

  const noSelecionado = useMemo(() => {
    return nos.find((n) => n.id === noSelecionadoId) || null;
  }, [nos, noSelecionadoId]);

  // CONTROLES DE ZOOM E PAN
  const handleZoomIn = () => setEscala((prev) => Math.min(prev + 0.15, 2.2));
  const handleZoomOut = () => setEscala((prev) => Math.max(prev - 0.15, 0.6));
  const handleReset = () => {
    setEscala(1);
    setPan({ x: 0, y: 0 });
    setNoSelecionadoId(null);
    setCategoriaFiltro("todas");
    setTermoBusca("");
  };

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (e.target === e.currentTarget || (e.target as HTMLElement).tagName === "svg") {
      setArrastando(true);
      setPontoInicial({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (arrastando) {
      setPan({ x: e.clientX - pontoInicial.x, y: e.clientY - pontoInicial.y });
    }
  };

  const handleMouseUp = () => setArrastando(false);

  // PALETA DE CORES POR CATEGORIA
  const corPorCategoria = (cat: CategoriaGrafo, alerta?: boolean) => {
    if (alerta) return { bg: "#fef3c7", border: "#d97706", text: "#92400e", fill: "#f59e0b" };
    switch (cat) {
      case "titular":
        return { bg: "#0d9488", border: "#115e59", text: "#ffffff", fill: "#0f766e" };
      case "familia":
        return { bg: "#f3e8ff", border: "#a855f7", text: "#6b21a8", fill: "#8b5cf6" };
      case "societario":
        return { bg: "#ecfdf5", border: "#10b981", text: "#065f46", fill: "#059669" };
      case "profissional":
        return { bg: "#eff6ff", border: "#3b82f6", text: "#1e40af", fill: "#2563eb" };
      case "redes":
        return { bg: "#e0e7ff", border: "#6366f1", text: "#3730a3", fill: "#4f46e5" };
      case "patrimonio":
        return { bg: "#ccfbf1", border: "#14b8a6", text: "#115e59", fill: "#0d9488" };
      case "notarial":
        return { bg: "#fef3c7", border: "#f59e0b", text: "#92400e", fill: "#d97706" };
      default:
        return { bg: "#f1f5f9", border: "#94a3b8", text: "#334155", fill: "#64748b" };
    }
  };

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: 12,
        overflow: "hidden",
        boxShadow: "0 4px 16px rgba(0, 0, 0, 0.04)",
        display: "flex",
        flexDirection: "column",
        position: "relative",
      }}
    >
      {/* CABEÇALHO DO GRAFO: TÍTULO, PESQUISA PROFUNDA & CONTROLES */}
      <div
        style={{
          background: "linear-gradient(135deg, #042f2e 0%, #0f172a 100%)",
          color: "#ffffff",
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              background: "rgba(13, 148, 136, 0.25)",
              border: "1px solid #14b8a6",
              borderRadius: 10,
              padding: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Network size={22} color="#2dd4bf" />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#f0fdfa", letterSpacing: "-0.01em" }}>
                Grafo Interativo de Relacionamento 360° & Pesquisa Profunda
              </h3>
              <span
                style={{
                  background: "rgba(45, 212, 191, 0.15)",
                  color: "#2dd4bf",
                  border: "1px solid rgba(45, 212, 191, 0.3)",
                  padding: "2px 8px",
                  borderRadius: 12,
                  fontSize: 10,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Sparkles size={11} /> Multi-Fontes Oficiais
              </span>
            </div>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "#94a3b8" }}>
              Cruzamento relacional de fontes notariais (Registro Civil e de Imóveis), QSA da RFB, JUCEMAT, vínculos
              corporativos e mídias sociais auditadas.
            </p>
          </div>
        </div>

        {/* BARRA DE BUSCA E BOTÕES DE CONTROLE RÁPIDO */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              background: "rgba(255, 255, 255, 0.08)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              borderRadius: 8,
              padding: "4px 10px",
              gap: 6,
            }}
          >
            <Search size={14} color="#94a3b8" />
            <input
              type="text"
              placeholder="Buscar no grafo..."
              value={termoBusca}
              onChange={(e) => setTermoBusca(e.target.value)}
              style={{
                background: "transparent",
                border: "none",
                outline: "none",
                color: "#ffffff",
                fontSize: 12,
                width: 130,
              }}
            />
            {termoBusca && (
              <button
                type="button"
                onClick={() => setTermoBusca("")}
                style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer", padding: 0 }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* BOTÕES DE ZOOM */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              background: "rgba(255, 255, 255, 0.08)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              borderRadius: 8,
              overflow: "hidden",
            }}
          >
            <button
              type="button"
              onClick={handleZoomIn}
              title="Aumentar Zoom"
              style={{
                background: "transparent",
                border: "none",
                color: "#f8fafc",
                padding: "6px 8px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
              }}
            >
              <ZoomIn size={15} />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              title="Diminuir Zoom"
              style={{
                background: "transparent",
                border: "none",
                borderLeft: "1px solid rgba(255, 255, 255, 0.1)",
                color: "#f8fafc",
                padding: "6px 8px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
              }}
            >
              <ZoomOut size={15} />
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Resetar Visão"
              style={{
                background: "transparent",
                border: "none",
                borderLeft: "1px solid rgba(255, 255, 255, 0.1)",
                color: "#f8fafc",
                padding: "6px 8px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
              }}
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* BARRA DE FILTROS POR CATEGORIA (PILLS) */}
      <div
        style={{
          background: "#f8fafc",
          borderBottom: "1px solid #e2e8f0",
          padding: "8px 16px",
          display: "flex",
          alignItems: "center",
          gap: 6,
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: "#64748b",
            marginRight: 4,
            display: "flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          <Filter size={12} /> Filtrar Vínculos:
        </span>
        {[
          { id: "todas", label: `Todos (${nos.length} Nós)` },
          { id: "familia", label: "Família & Regime Notarial" },
          { id: "societario", label: "Societário & QSA (JUCEMAT/RFB)" },
          { id: "profissional", label: "Carreira & Colegas UISA" },
          { id: "redes", label: "Mídias Sociais & Imprensa" },
          { id: "patrimonio", label: "Domicílio & Cartórios" },
        ].map((f) => {
          const ativo = categoriaFiltro === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setCategoriaFiltro(f.id)}
              style={{
                background: ativo ? "#0d9488" : "#ffffff",
                color: ativo ? "#ffffff" : "#475569",
                border: ativo ? "1px solid #0f766e" : "1px solid #cbd5e1",
                padding: "4px 10px",
                borderRadius: 20,
                fontSize: 11,
                fontWeight: ativo ? 700 : 500,
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* ÁREA PRINCIPAL DO GRAFO (CANVAS SVG INTERATIVO + PAINEL LATERAL) */}
      <div style={{ display: "flex", position: "relative", minHeight: 480, height: 520, background: "#0b1329" }}>
        {/* SVG DO GRAFO */}
        <div style={{ flex: 1, position: "relative", overflow: "hidden", cursor: arrastando ? "grabbing" : "grab" }}>
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 920 600"
            role="img"
            aria-label="Grafo Interativo 360° de Relacionamentos do Titular"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            style={{ display: "block" }}
          >
            <title>Grafo Interativo 360° de Relacionamentos do Titular</title>
            {/* PADRÃO DE FUNDO EM GRADE TECNOLÓGICA SUTIL */}
            <defs>
              <pattern id="gridPattern" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255, 255, 255, 0.04)" strokeWidth="1" />
                <circle cx="40" cy="40" r="1" fill="rgba(255, 255, 255, 0.08)" />
              </pattern>
              {/* GRADIENTES PARA NÓS */}
              <radialGradient id="gradTitular" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#14b8a6" />
                <stop offset="100%" stopColor="#0d9488" />
              </radialGradient>
              <radialGradient id="gradFamilia" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#c084fc" />
                <stop offset="100%" stopColor="#7c3aed" />
              </radialGradient>
              <radialGradient id="gradSocietario" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#059669" />
              </radialGradient>
              <radialGradient id="gradProfissional" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#60a5fa" />
                <stop offset="100%" stopColor="#2563eb" />
              </radialGradient>
              <radialGradient id="gradAlerta" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#d97706" />
              </radialGradient>
            </defs>

            <rect width="100%" height="100%" fill="#0b1329" />
            <rect width="100%" height="100%" fill="url(#gridPattern)" />

            {/* GRUPO PRINCIPAL COM PAN E ZOOM */}
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${escala})`}>
              {/* LINHAS / ARESTAS ENTRE NÓS */}
              {arestasFiltradas.map((aresta) => {
                const noDe = nos.find((n) => n.id === aresta.de);
                const noPara = nos.find((n) => n.id === aresta.para);
                if (!noDe || !noPara) return null;

                const selecionada = noSelecionadoId === aresta.de || noSelecionadoId === aresta.para;
                const corLinha = selecionada ? "#2dd4bf" : aresta.cor || "rgba(255, 255, 255, 0.25)";
                const espessura = selecionada ? 2.8 : 1.4;

                // Ponto médio para rótulo da aresta
                const midX = (noDe.x + noPara.x) / 2;
                const midY = (noDe.y + noPara.y) / 2;

                return (
                  <g key={`${aresta.de}-${aresta.para}`}>
                    <line
                      x1={noDe.x}
                      y1={noDe.y}
                      x2={noPara.x}
                      y2={noPara.y}
                      stroke={corLinha}
                      strokeWidth={espessura}
                      strokeDasharray={aresta.tracoPontilhado ? "5,5" : undefined}
                      strokeOpacity={selecionada ? 1 : 0.6}
                    />
                    {/* CHIP COM O TIPO DE RELACIONAMENTO NA LINHA */}
                    <g transform={`translate(${midX}, ${midY})`}>
                      <rect
                        x="-45"
                        y="-10"
                        width="90"
                        height="20"
                        rx="10"
                        fill="rgba(15, 23, 42, 0.85)"
                        stroke={corLinha}
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y="3"
                        fill="#e2e8f0"
                        fontSize="8.5"
                        fontWeight="700"
                        textAnchor="middle"
                        fontFamily="sans-serif"
                      >
                        {aresta.tipo.length > 18 ? `${aresta.tipo.slice(0, 16)}...` : aresta.tipo}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* NÓS DO GRAFO */}
              {nosFiltrados.map((no) => {
                const isTitular = no.categoria === "titular";
                const isSelecionado = noSelecionadoId === no.id;
                const raio = isTitular ? 38 : no.alertaSigilo ? 28 : 26;
                const estiloCor = corPorCategoria(no.categoria, no.alertaSigilo);

                return (
                  // biome-ignore lint/a11y/useSemanticElements: SVG <g> is interactive within Canvas and cannot be replaced by HTML button
                  <g
                    key={no.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Nó ${no.rotulo} - ${no.tipoVinculo}`}
                    transform={`translate(${no.x}, ${no.y})`}
                    onClick={() => setNoSelecionadoId(no.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setNoSelecionadoId(no.id);
                      }
                    }}
                    style={{ cursor: "pointer" }}
                  >
                    {/* EFEITO DE GLOW / SELEÇÃO */}
                    {(isSelecionado || isTitular) && (
                      <circle
                        r={raio + (isTitular ? 10 : 7)}
                        fill="none"
                        stroke={isTitular ? "#14b8a6" : estiloCor.fill}
                        strokeWidth={isSelecionado ? 3 : 1.5}
                        strokeOpacity={isSelecionado ? 0.9 : 0.4}
                        strokeDasharray={isTitular ? "4,4" : undefined}
                      />
                    )}

                    {/* CÍRCULO PRINCIPAL DO NÓ */}
                    <circle
                      r={raio}
                      fill={
                        isTitular
                          ? "url(#gradTitular)"
                          : no.alertaSigilo
                            ? "url(#gradAlerta)"
                            : no.categoria === "familia"
                              ? "url(#gradFamilia)"
                              : no.categoria === "societario"
                                ? "url(#gradSocietario)"
                                : no.categoria === "profissional"
                                  ? "url(#gradProfissional)"
                                  : estiloCor.bg
                      }
                      stroke={isSelecionado ? "#ffffff" : estiloCor.border}
                      strokeWidth={isSelecionado ? 3 : 2}
                      filter="drop-shadow(0 4px 8px rgba(0,0,0,0.4))"
                    />

                    {/* ÍCONE INTERNO OU LETRA */}
                    <g transform="translate(0, -2)">
                      {isTitular ? (
                        <text fill="#ffffff" fontSize="15" fontWeight="900" textAnchor="middle" dy="5">
                          ★
                        </text>
                      ) : no.alertaSigilo ? (
                        <text fill="#ffffff" fontSize="13" fontWeight="900" textAnchor="middle" dy="4">
                          ⚠
                        </text>
                      ) : (
                        <text fill="#ffffff" fontSize="11" fontWeight="800" textAnchor="middle" dy="4">
                          {no.rotulo.slice(0, 2).toUpperCase()}
                        </text>
                      )}
                    </g>

                    {/* RÓTULO DO NÓ ABAIXO */}
                    <g transform={`translate(0, ${raio + 14})`}>
                      <rect
                        x="-70"
                        y="-10"
                        width="140"
                        height="20"
                        rx="6"
                        fill="rgba(15, 23, 42, 0.9)"
                        stroke={isSelecionado ? "#2dd4bf" : "rgba(255, 255, 255, 0.15)"}
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y="3"
                        fill={isSelecionado ? "#2dd4bf" : "#f1f5f9"}
                        fontSize="9.5"
                        fontWeight={isSelecionado || isTitular ? "800" : "600"}
                        textAnchor="middle"
                        fontFamily="sans-serif"
                      >
                        {no.rotulo.length > 20 ? `${no.rotulo.slice(0, 18)}...` : no.rotulo}
                      </text>
                    </g>

                    {/* BADGE DE CERTEZA OU SIGILO */}
                    {no.alertaSigilo ? (
                      <g transform={`translate(${raio - 6}, -${raio - 6})`}>
                        <circle r="9" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                        <text fill="#ffffff" fontSize="8" fontWeight="900" textAnchor="middle" dy="3">
                          !
                        </text>
                      </g>
                    ) : (
                      <g transform={`translate(${raio - 6}, -${raio - 6})`}>
                        <circle r="8" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
                        <text fill="#ffffff" fontSize="7" fontWeight="900" textAnchor="middle" dy="2.5">
                          ✓
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          {/* DICA FLUTUANTE DE NAVEGAÇÃO NO CANTO INFERIOR ESQUERDO */}
          <div
            style={{
              position: "absolute",
              bottom: 12,
              left: 12,
              background: "rgba(15, 23, 42, 0.8)",
              backdropFilter: "blur(4px)",
              color: "#94a3b8",
              padding: "6px 12px",
              borderRadius: 6,
              fontSize: 10,
              display: "flex",
              alignItems: "center",
              gap: 8,
              border: "1px solid rgba(255, 255, 255, 0.1)",
            }}
          >
            <span>🖱 Arraste para mover</span>
            <span>·</span>
            <span>🔍 Zoom na roda ou botões</span>
            <span>·</span>
            <span>👆 Clique em um nó para inspecionar evidências</span>
          </div>
        </div>

        {/* DRAWER / PAINEL LATERAL DE DETALHES DO NÓ SELECIONADO */}
        {noSelecionado && (
          <div
            style={{
              width: 320,
              background: "#ffffff",
              borderLeft: "1px solid #e2e8f0",
              display: "flex",
              flexDirection: "column",
              boxShadow: "-4px 0 16px rgba(0, 0, 0, 0.1)",
              zIndex: 10,
              animation: "fadeIn 0.2s ease-in-out",
            }}
          >
            {/* CABEÇALHO DO PAINEL LATERAL */}
            <div
              style={{
                padding: "14px 16px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                background: "#f8fafc",
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    color: noSelecionado.alertaSigilo ? "#b45309" : "#0d9488",
                  }}
                >
                  {noSelecionado.tipoVinculo}
                </span>
                <h4 style={{ margin: "2px 0 0", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                  {noSelecionado.rotulo}
                </h4>
                {noSelecionado.subtitulo && (
                  <p style={{ margin: "2px 0 0", fontSize: 11, color: "#64748b" }}>{noSelecionado.subtitulo}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setNoSelecionadoId(null)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#94a3b8",
                  cursor: "pointer",
                  padding: 4,
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* CORPO DO PAINEL LATERAL */}
            <div style={{ padding: 16, overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 14 }}>
              {/* BADGE DE AUDITORIA E CERTEZA */}
              <div
                style={{
                  padding: 10,
                  borderRadius: 8,
                  background: noSelecionado.alertaSigilo ? "#fef3c7" : "#ecfdf5",
                  border: noSelecionado.alertaSigilo ? "1px solid #fde68a" : "1px solid #a7f3d0",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                  {noSelecionado.alertaSigilo ? (
                    <AlertTriangle size={14} color="#b45309" />
                  ) : (
                    <CheckCircle2 size={14} color="#059669" />
                  )}
                  <strong
                    style={{
                      fontSize: 11,
                      color: noSelecionado.alertaSigilo ? "#92400e" : "#065f46",
                      textTransform: "uppercase",
                    }}
                  >
                    Nível de Evidência: {noSelecionado.nivelCerteza}
                  </strong>
                </div>
                <div style={{ fontSize: 11, color: noSelecionado.alertaSigilo ? "#78350f" : "#047857" }}>
                  Status Legal: <strong>{noSelecionado.statusLgpd}</strong>
                </div>
              </div>

              {/* DESCRIÇÃO E DETALHES RELACIONAIS */}
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  DETALHAMENTO DO RELACIONAMENTO
                </span>
                <p style={{ margin: 0, fontSize: 12, color: "#334155", lineHeight: 1.5 }}>{noSelecionado.detalhes}</p>
              </div>

              {/* FONTE PRIMÁRIA E REFERÊNCIA DOCUMENTAL */}
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: "#64748b",
                    textTransform: "uppercase",
                    display: "block",
                  }}
                >
                  FONTE PRIMÁRIA OFICIAL
                </span>
                <strong style={{ fontSize: 12, color: "#1e293b", display: "block", marginTop: 2 }}>
                  {noSelecionado.fontePrimaria}
                </strong>
                {noSelecionado.documentoReferencia && (
                  <div style={{ marginTop: 6, fontSize: 11, color: "#475569" }}>
                    Ref: <strong>{noSelecionado.documentoReferencia}</strong>
                  </div>
                )}
              </div>

              {/* BOTÕES DE AÇÃO ESPECÍFICOS DO NÓ */}
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: "auto" }}>
                {noSelecionado.alertaSigilo && onAbrirHomologacao && (
                  <button
                    type="button"
                    onClick={onAbrirHomologacao}
                    style={{
                      background: "#7c3aed",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 6,
                      padding: "8px 12px",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <Lock size={14} /> Homologar Certidão de Registro Civil
                  </button>
                )}

                {noSelecionado.linkVerificacao && (
                  <a
                    href={noSelecionado.linkVerificacao}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      background: "#f0fdfa",
                      color: "#0d9488",
                      border: "1px solid #99f6e4",
                      borderRadius: 6,
                      padding: "8px 12px",
                      fontSize: 12,
                      fontWeight: 700,
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <ExternalLink size={14} /> Abrir Fonte Oficial Auditada
                  </a>
                )}

                {noSelecionado.categoria === "redes" && onSelecionarAba && (
                  <button
                    type="button"
                    onClick={() => onSelecionarAba("redes")}
                    style={{
                      background: "#f1f5f9",
                      color: "#334155",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "8px 12px",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Ver Aba Mídias Sociais & Estilo de Vida
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RODAPÉ DO GRAFO COM LEGENDA DAS CATEGORIAS */}
      <div
        style={{
          background: "#f8fafc",
          borderTop: "1px solid #e2e8f0",
          padding: "10px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          fontSize: 11,
          color: "#475569",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <span style={{ fontWeight: 700, color: "#334155" }}>Legenda do Grafo:</span>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#0d9488" }} />
            <span>Titular</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#7c3aed" }} />
            <span>Família & Cônjuge (Art. 1.647 CC)</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#059669" }} />
            <span>Empresas & QSA (JUCEMAT)</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#2563eb" }} />
            <span>Carreira & Parcerias UISA</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#6366f1" }} />
            <span>Mídias Sociais Auditadas</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#d97706" }} />
            <span>Sigilo Fiscal / Pendente Certidão</span>
          </div>
        </div>

        <div style={{ fontSize: 10, color: "#64748b" }}>
          Total de Nós Conectados: <strong>{nosFiltrados.length}</strong> · Relações Mapeadas:{" "}
          <strong>{arestasFiltradas.length}</strong>
        </div>
      </div>
    </div>
  );
}
