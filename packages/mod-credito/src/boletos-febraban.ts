/**
 * Módulo Soberano de Emissão de Boletos Bancários e Bolecode Febraban
 * Guimarães Imóveis & Construtora · Correspondente Bancário
 *
 * Normas atendidas:
 * - Padrão Febraban 44 posições (Código de Barras) e 47 posições (Linha Digitável)
 * - Módulo 10 para blocos 1, 2 e 3 da linha digitável
 * - Módulo 11 para o Dígito Verificador Geral do código de barras
 * - Padrão Banco Central do Brasil para Bolecode (Boleto Híbrido com QR Code Pix dinâmico EMVCo)
 * - Padrão Febraban CNAB 240 / 400 para arquivos de remessa e retorno bancário
 */

export interface DadosEmissaoBoleto {
  id?: string;
  codigoBanco: "104" | "001" | "341" | "237" | "033" | "756" | "748";
  nomeBanco?: string;
  numeroDocumento: string;
  nossoNumero: string;
  dataVencimento: string; // YYYY-MM-DD
  dataEmissao?: string; // YYYY-MM-DD
  valorCentavos: number;
  tipoCobranca: "sinal_reserva" | "corretagem_intermediacao" | "parcela_construtora" | "taxa_avaliacao_engenharia";
  beneficiario: {
    nome: string;
    cnpj: string;
    endereco: string;
    agencia: string;
    conta: string;
    carteira: string;
    codigoCedente?: string;
  };
  pagador: {
    nome: string;
    cpfCnpj: string;
    endereco: string;
    cidade: string;
    uf: string;
    cep: string;
    telefoneWhatsApp?: string;
  };
  instrucoes?: string[];
  chavePixBeneficiario?: string;
}

export interface BoletoProcessado {
  id: string;
  codigoBanco: string;
  nomeBanco: string;
  codigoBarras: string;
  linhaDigitavel: string;
  linhaDigitavelFormatada: string;
  fatorVencimento: string;
  valorFormatado: string;
  valorCentavos: number;
  dataVencimento: string;
  dataEmissao: string;
  nossoNumero: string;
  nossoNumeroFormatado: string;
  numeroDocumento: string;
  tipoCobranca: string;
  beneficiario: DadosEmissaoBoleto["beneficiario"];
  pagador: DadosEmissaoBoleto["pagador"];
  instrucoes: string[];
  pixCopiaECola: string;
  svgCodigoBarras: string;
  status: "emitido" | "liquidado" | "vencido" | "cancelado";
  linkWhatsApp?: string;
}

export const BANCOS_BOLETO = {
  "104": {
    codigo: "104",
    nome: "Caixa Econômica Federal",
    apelido: "Caixa",
    moeda: "9",
    carteiraPadrao: "14",
    digitoBanco: "0",
  },
  "001": {
    codigo: "001",
    nome: "Banco do Brasil S.A.",
    apelido: "Banco do Brasil",
    moeda: "9",
    carteiraPadrao: "17",
    digitoBanco: "9",
  },
  "341": {
    codigo: "341",
    nome: "Itaú Unibanco S.A.",
    apelido: "Itaú",
    moeda: "9",
    carteiraPadrao: "109",
    digitoBanco: "7",
  },
  "237": {
    codigo: "237",
    nome: "Banco Bradesco S.A.",
    apelido: "Bradesco",
    moeda: "9",
    carteiraPadrao: "09",
    digitoBanco: "2",
  },
  "033": {
    codigo: "033",
    nome: "Banco Santander (Brasil) S.A.",
    apelido: "Santander",
    moeda: "9",
    carteiraPadrao: "101",
    digitoBanco: "7",
  },
  "756": {
    codigo: "756",
    nome: "Banco Cooperativo Sicoob S.A.",
    apelido: "Sicoob",
    moeda: "9",
    carteiraPadrao: "01",
    digitoBanco: "0",
  },
  "748": {
    codigo: "748",
    nome: "Banco Cooperativo Sicredi S.A.",
    apelido: "Sicredi",
    moeda: "9",
    carteiraPadrao: "01",
    digitoBanco: "X",
  },
} as const;

/**
 * Calcula o módulo 10 conforme Febraban (pesos 2 e 1 alternados da direita para a esquerda).
 */
export function calcularDvModulo10(bloco: string): number {
  let soma = 0;
  let peso = 2;
  for (let i = bloco.length - 1; i >= 0; i--) {
    let mul = Number.parseInt(bloco[i]!, 10) * peso;
    if (mul > 9) {
      mul = Math.floor(mul / 10) + (mul % 10);
    }
    soma += mul;
    peso = peso === 2 ? 1 : 2;
  }
  const resto = soma % 10;
  return resto === 0 ? 0 : 10 - resto;
}

/**
 * Calcula o módulo 11 conforme Febraban (pesos 2 a 9 da direita para a esquerda).
 * Se o resto da divisão por 11 for 0, 1 ou 10, o DV adotado é 1.
 */
export function calcularDvModulo11Febraban(codigo43: string): number {
  let soma = 0;
  let peso = 2;
  for (let i = codigo43.length - 1; i >= 0; i--) {
    soma += Number.parseInt(codigo43[i]!, 10) * peso;
    peso++;
    if (peso > 9) {
      peso = 2;
    }
  }
  const resto = soma % 11;
  const dac = 11 - resto;
  if (dac === 0 || dac === 10 || dac === 11) {
    return 1;
  }
  return dac;
}

/**
 * Calcula o Fator de Vencimento Febraban.
 * Base 0: 07/10/1997 = fator 1000.
 * A virada oficial de 9999 ocorreu em 21/02/2025 (fator 9999) e iniciou novo ciclo em 1000 a partir de 22/02/2025.
 */
export function calcularFatorVencimentoFebraban(dataVencimentoStr: string): string {
  const [ano, mes, dia] = dataVencimentoStr.slice(0, 10).split("-").map(Number);
  const dataVenc = new Date(Date.UTC(ano!, mes! - 1, dia!));

  // Base do novo ciclo Febraban (22/02/2025 = 1000)
  const dataCiclo2 = new Date(Date.UTC(2025, 1, 22));
  const diffDias = Math.floor((dataVenc.getTime() - dataCiclo2.getTime()) / (1000 * 60 * 60 * 24));

  const fator = 1000 + diffDias;
  if (fator < 1000) {
    // Se for antes de 2025, calcula pela base clássica 07/10/1997
    const dataClassica = new Date(Date.UTC(1997, 9, 7));
    const diffClassico = Math.floor((dataVenc.getTime() - dataClassica.getTime()) / (1000 * 60 * 60 * 24));
    return String(Math.max(1000, 1000 + diffClassico)).slice(0, 4);
  }
  return String(fator % 10000).padStart(4, "0");
}

/**
 * Monta o Campo Livre de 25 caracteres específico de cada banco emissor.
 */
export function montarCampoLivre(dados: DadosEmissaoBoleto): string {
  const nossoNumLimpo = dados.nossoNumero.replace(/\D/g, "");
  const agLimpa = dados.beneficiario.agencia.replace(/\D/g, "").padStart(4, "0").slice(0, 4);
  const contaLimpa = dados.beneficiario.conta.replace(/\D/g, "").padStart(7, "0").slice(0, 7);
  const carteiraLimpa = (dados.beneficiario.carteira || "14").replace(/\D/g, "").padStart(2, "0").slice(0, 2);

  switch (dados.codigoBanco) {
    case "104": {
      // Caixa Econômica Federal (SIGCB)
      // Carteira (2) + Nosso Número (15) + Agência (4) + Operação/Cedente (4)
      const codCedente = (dados.beneficiario.codigoCedente || "123456").replace(/\D/g, "").padStart(4, "0").slice(0, 4);
      const num15 = nossoNumLimpo.padStart(15, "0").slice(0, 15);
      return `${carteiraLimpa}${num15}${agLimpa}${codCedente}`.slice(0, 25);
    }
    case "001": {
      // Banco do Brasil
      // Convênio de 7 dígitos + Nosso Número de 10 dígitos + Carteira de 2 dígitos + Zeros
      const convenio = (dados.beneficiario.codigoCedente || "1234567").replace(/\D/g, "").padStart(7, "0").slice(0, 7);
      const num10 = nossoNumLimpo.padStart(10, "0").slice(0, 10);
      return `${convenio}${num10}${carteiraLimpa}000000`.slice(0, 25);
    }
    case "341": {
      // Itaú Unibanco
      // Carteira (3) + Nosso Número (8) + DAC(Ag/Conta/Carteira/NossoNum) (1) + Agência (4) + Conta (5) + DAC (1) + Zeros (3)
      const cart3 = (dados.beneficiario.carteira || "109").padStart(3, "0").slice(0, 3);
      const num8 = nossoNumLimpo.padStart(8, "0").slice(0, 8);
      const conta5 = contaLimpa.slice(0, 5);
      const dacAgConta = calcularDvModulo10(`${agLimpa}${conta5}`);
      return `${cart3}${num8}0${agLimpa}${conta5}${dacAgConta}000`.slice(0, 25);
    }
    case "237": {
      // Banco Bradesco
      // Agência (4) + Carteira (2) + Nosso Número (11) + Conta (7) + Zero (1)
      const num11 = nossoNumLimpo.padStart(11, "0").slice(0, 11);
      return `${agLimpa}${carteiraLimpa}${num11}${contaLimpa}0`.slice(0, 25);
    }
    default: {
      // Padrão genérico / Cooperativas Sicoob (756) e Sicredi (748) / Santander (033)
      const num12 = nossoNumLimpo.padStart(12, "0").slice(0, 12);
      return `${agLimpa}${carteiraLimpa}${num12}${contaLimpa}`.slice(0, 25);
    }
  }
}

/**
 * Gera o Código de Barras (44 posições) e a Linha Digitável (47 posições) segundo a Febraban.
 */
export function calcularFebrabanBoleto(dados: DadosEmissaoBoleto): {
  codigoBarras: string;
  linhaDigitavel: string;
  linhaDigitavelFormatada: string;
  fatorVencimento: string;
  valorFormatado: string;
  dvGeral: number;
} {
  const bancoInfo = BANCOS_BOLETO[dados.codigoBanco] || BANCOS_BOLETO["104"];
  const codBanco = bancoInfo.codigo;
  const moeda = bancoInfo.moeda;
  const fatorVencimento = calcularFatorVencimentoFebraban(dados.dataVencimento);
  const valorFormatado = String(Math.round(dados.valorCentavos)).padStart(10, "0");
  const campoLivre = montarCampoLivre(dados);

  // 1. Monta os 43 dígitos sem o DV geral (posições 1-4 e 6-44)
  const codigoSemDv = `${codBanco}${moeda}${fatorVencimento}${valorFormatado}${campoLivre}`;
  const dvGeral = calcularDvModulo11Febraban(codigoSemDv);

  // 2. Código de barras completo de 44 posições
  const codigoBarras = `${codBanco}${moeda}${dvGeral}${fatorVencimento}${valorFormatado}${campoLivre}`;

  // 3. Linha digitável (47 posições divididas em 5 campos)
  // Campo 1: BBB9 + campo_livre[0..5] + DV Mod 10
  const c1 = `${codBanco}${moeda}${campoLivre.slice(0, 5)}`;
  const dv1 = calcularDvModulo10(c1);
  const f1 = `${c1.slice(0, 5)}.${c1.slice(5)}${dv1}`;

  // Campo 2: campo_livre[5..15] + DV Mod 10
  const c2 = campoLivre.slice(5, 15);
  const dv2 = calcularDvModulo10(c2);
  const f2 = `${c2.slice(0, 5)}.${c2.slice(5)}${dv2}`;

  // Campo 3: campo_livre[15..25] + DV Mod 10
  const c3 = campoLivre.slice(15, 25);
  const dv3 = calcularDvModulo10(c3);
  const f3 = `${c3.slice(0, 5)}.${c3.slice(5)}${dv3}`;

  // Campo 4: DV Geral
  const f4 = String(dvGeral);

  // Campo 5: Fator de Vencimento (4) + Valor do Título (10)
  const f5 = `${fatorVencimento}${valorFormatado}`;

  const linhaDigitavel = `${c1}${dv1}${c2}${dv2}${c3}${dv3}${f4}${f5}`;
  const linhaDigitavelFormatada = `${f1} ${f2} ${f3} ${f4} ${f5}`;

  return {
    codigoBarras,
    linhaDigitavel,
    linhaDigitavelFormatada,
    fatorVencimento,
    valorFormatado,
    dvGeral,
  };
}

/**
 * Gera o SVG vetorial de alta precisão do código de barras Interleaved 2 of 5 (I25) Febraban.
 */
export function gerarSvgCodigoBarrasI25(codigo44: string, altura = 56): string {
  const padrao: Record<string, string> = {
    "0": "00110",
    "1": "10001",
    "2": "01001",
    "3": "11000",
    "4": "00101",
    "5": "10100",
    "6": "01100",
    "7": "00011",
    "8": "10010",
    "9": "01010",
  };

  const larguraFina = 1;
  const larguraLarga = 3;

  // Início (Start): Barra fina, espaço fino, barra fina, espaço fino
  const elementos: Array<{ tipo: "B" | "E"; largura: number }> = [
    { tipo: "B", largura: larguraFina },
    { tipo: "E", largura: larguraFina },
    { tipo: "B", largura: larguraFina },
    { tipo: "E", largura: larguraFina },
  ];

  for (let i = 0; i < codigo44.length; i += 2) {
    const d1 = codigo44[i] || "0";
    const d2 = codigo44[i + 1] || "0";
    const p1 = padrao[d1] || "00110";
    const p2 = padrao[d2] || "00110";

    for (let j = 0; j < 5; j++) {
      elementos.push({
        tipo: "B",
        largura: p1[j] === "1" ? larguraLarga : larguraFina,
      });
      elementos.push({
        tipo: "E",
        largura: p2[j] === "1" ? larguraLarga : larguraFina,
      });
    }
  }

  // Fim (Stop): Barra larga, espaço fino, barra fina
  elementos.push(
    { tipo: "B", largura: larguraLarga },
    { tipo: "E", largura: larguraFina },
    { tipo: "B", largura: larguraFina },
  );

  let x = 6;
  const rects: string[] = [];

  for (const el of elementos) {
    if (el.tipo === "B") {
      rects.push(`<rect x="${x}" y="0" width="${el.largura}" height="${altura}" fill="#000000" />`);
    }
    x += el.largura;
  }
  x += 6;

  return `<svg viewBox="0 0 ${x} ${altura}" width="100%" height="${altura}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Código de barras Febraban">\n  <rect width="${x}" height="${altura}" fill="#FFFFFF" />\n  ${rects.join("\n  ")}\n</svg>`;
}

/**
 * Gera payload EMVCo Pix Copia e Cola para Bolecode (Boleto com Pix Dinâmico)
 */
export function gerarBolecodePix(
  chavePix: string,
  nomeRecebedor: string,
  cidade: string,
  valorCentavos: number,
  txid: string,
): string {
  const chave = chavePix.trim();
  const nome = nomeRecebedor.slice(0, 25).trim();
  const cid = cidade.slice(0, 15).trim().toUpperCase();
  const valorStr = (valorCentavos / 100).toFixed(2);
  const txidLimpo = txid.replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "COBGUIMARAES";

  function emv(id: string, valor: string): string {
    const tam = String(valor.length).padStart(2, "0");
    return `${id}${tam}${valor}`;
  }

  const merchantAccount = emv("00", "br.gov.bcb.pix") + emv("01", chave);
  const additionalData = emv("05", txidLimpo);

  const payloadSemCrc =
    emv("00", "01") +
    emv("01", "12") +
    emv("26", merchantAccount) +
    emv("52", "0000") +
    emv("53", "986") +
    emv("54", valorStr) +
    emv("58", "BR") +
    emv("59", nome) +
    emv("60", cid) +
    emv("62", additionalData) +
    "6304";

  let crc = 0xffff;
  for (let i = 0; i < payloadSemCrc.length; i++) {
    crc ^= payloadSemCrc.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc = crc << 1;
      }
      crc &= 0xffff;
    }
  }
  const crcStr = crc.toString(16).toUpperCase().padStart(4, "0");
  return `${payloadSemCrc}${crcStr}`;
}

/**
 * Emite e processa o boleto completo com Bolecode e código de barras.
 */
export function emitirBoletoBancario(dados: DadosEmissaoBoleto): BoletoProcessado {
  const id = dados.id || `BOL-${Date.now().toString(36).toUpperCase()}`;
  const bancoInfo = BANCOS_BOLETO[dados.codigoBanco] || BANCOS_BOLETO["104"];
  const febraban = calcularFebrabanBoleto(dados);
  const svgCodigoBarras = gerarSvgCodigoBarrasI25(febraban.codigoBarras);

  const chavePix = dados.chavePixBeneficiario || "financeiro@guimaraesimoveis.com.br";
  const pixCopiaECola = gerarBolecodePix(
    chavePix,
    dados.beneficiario.nome,
    "TANGARA DA SERRA",
    dados.valorCentavos,
    id,
  );

  const valorFormatadoReais = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(dados.valorCentavos / 100);

  const dataEmissao = dados.dataEmissao || new Date().toISOString().slice(0, 10);

  const instrucoesPadrao =
    dados.instrucoes && dados.instrucoes.length > 0
      ? dados.instrucoes
      : [
          "PAGÁVEL EM QUALQUER BANCO OU CORRESPONDENTE BANCÁRIO ATÉ O VENCIMENTO.",
          "APÓS O VENCIMENTO, COBRAR MULTA DE 2,00% E JUROS DE MORA DE 1,00% AO MÊS.",
          "BOLETO HÍBRIDO (BOLECODE): PAGUE INSTANTANEAMENTE ESCANEANDO O QR CODE PIX ACIMA.",
          "NÃO RECEBER APÓS 30 DIAS DO VENCIMENTO SEM AUTORIZAÇÃO DA GUIMARÃES IMÓVEIS.",
        ];

  const mensagemWhatsApp = `Olá, ${dados.pagador.nome}! Segue o boleto emitido pela Guimarães Imóveis & Construtora.\n\n📄 *Documento:* ${dados.numeroDocumento}\n💰 *Valor:* ${valorFormatadoReais}\n📅 *Vencimento:* ${dados.dataVencimento.split("-").reverse().join("/")}\n\n🔢 *Linha Digitável:*\n${febraban.linhaDigitavelFormatada}\n\n⚡ *Pix Copia e Cola (Liquidação Imediata):*\n${pixCopiaECola}\n\nObrigado por confiar na Guimarães!`;

  const linkWhatsApp = dados.pagador.telefoneWhatsApp
    ? `https://wa.me/55${dados.pagador.telefoneWhatsApp.replace(/\D/g, "")}?text=${encodeURIComponent(mensagemWhatsApp)}`
    : undefined;

  return {
    id,
    codigoBanco: bancoInfo.codigo,
    nomeBanco: bancoInfo.nome,
    codigoBarras: febraban.codigoBarras,
    linhaDigitavel: febraban.linhaDigitavel,
    linhaDigitavelFormatada: febraban.linhaDigitavelFormatada,
    fatorVencimento: febraban.fatorVencimento,
    valorFormatado: valorFormatadoReais,
    valorCentavos: dados.valorCentavos,
    dataVencimento: dados.dataVencimento,
    dataEmissao,
    nossoNumero: dados.nossoNumero,
    nossoNumeroFormatado: `${dados.beneficiario.carteira}/${dados.nossoNumero}`,
    numeroDocumento: dados.numeroDocumento,
    tipoCobranca: dados.tipoCobranca,
    beneficiario: dados.beneficiario,
    pagador: dados.pagador,
    instrucoes: instrucoesPadrao,
    pixCopiaECola,
    svgCodigoBarras,
    status: "emitido",
    linkWhatsApp,
  };
}

/**
 * Geração de Arquivo de Remessa CNAB 240 (Padrão Febraban).
 */
export function gerarArquivoRemessaCnab240(boletos: BoletoProcessado[], sequencialArquivo = 1): string {
  if (boletos.length === 0) {
    throw new Error("Nenhum boleto fornecido para geração de arquivo CNAB 240.");
  }

  const primeiro = boletos[0]!;
  const codBanco = primeiro.codigoBanco.padStart(3, "0");
  const agora = new Date();
  const ddmmaaaa = `${String(agora.getDate()).padStart(2, "0")}${String(agora.getMonth() + 1).padStart(2, "0")}${agora.getFullYear()}`;
  const hhmmss = `${String(agora.getHours()).padStart(2, "0")}${String(agora.getMinutes()).padStart(2, "0")}${String(agora.getSeconds()).padStart(2, "0")}`;

  const padStr = (s: string, len: number) => (s || "").slice(0, len).padEnd(len, " ");
  const padNum = (n: number | string, len: number) =>
    String(n || "")
      .replace(/\D/g, "")
      .slice(0, len)
      .padStart(len, "0");

  const cnpjBeneficiario = padNum(primeiro.beneficiario.cnpj, 14);
  const nomeBeneficiario = padStr(primeiro.beneficiario.nome.toUpperCase(), 30);
  const agencia = padNum(primeiro.beneficiario.agencia, 5);
  const conta = padNum(primeiro.beneficiario.conta, 12);
  const convenio = padStr(primeiro.beneficiario.codigoCedente || "1234567", 20);

  const linhas: string[] = [];

  // 1. Registro Header de Arquivo (Tipo 0)
  const headerArquivo =
    codBanco +
    "0000" +
    "0" +
    padStr("", 9) +
    "2" + // CNPJ
    cnpjBeneficiario +
    convenio +
    agencia +
    "0" + // DV Ag
    conta +
    "0" + // DV Conta
    "0" +
    nomeBeneficiario +
    padStr(primeiro.nomeBanco.toUpperCase(), 30) +
    padStr("", 10) +
    "1" + // Remessa
    ddmmaaaa +
    hhmmss +
    padNum(sequencialArquivo, 6) +
    "103" + // Layout CNAB 240
    "00000" +
    padStr("", 20) +
    padStr("", 20) +
    padStr("", 29);

  linhas.push(headerArquivo);

  // 2. Registro Header de Lote (Tipo 1)
  const headerLote =
    codBanco +
    "0001" +
    "1" +
    "R" + // Remessa
    "01" + // Cobrança Registrada
    "00" +
    "060" + // Layout lote
    " " +
    "2" +
    cnpjBeneficiario +
    convenio +
    agencia +
    "0" +
    conta +
    "0" +
    "0" +
    nomeBeneficiario +
    padStr("REMESSA GUIMARÃES CORBAN", 40) +
    padNum(sequencialArquivo, 8) +
    ddmmaaaa +
    padNum(0, 8) +
    padStr("", 74);

  linhas.push(headerLote);

  let seqRegistroLote = 1;
  let valorTotalCentavos = 0;

  // 3. Registros Detalhe (Segmento P e Segmento Q para cada boleto)
  for (const b of boletos) {
    valorTotalCentavos += b.valorCentavos;
    const [aV, mV, dV] = b.dataVencimento.split("-");
    const dataVencDdmmaaaa = `${dV}${mV}${aV}`;

    // Segmento P
    const segP =
      codBanco +
      "0001" +
      "3" +
      padNum(seqRegistroLote++, 5) +
      "P" +
      " " +
      "01" + // Entrada de título
      agencia +
      "0" +
      conta +
      "0" +
      "0" +
      padNum(b.nossoNumero, 20) +
      "1" + // Cobrança Simples
      "1" + // Forma cadastramento (Com registro)
      "1" + // Tipo documento (Tradicional)
      "2" + // Emissão do boleto pelo próprio beneficiário
      "2" + // Distribuição pelo beneficiário
      padStr(b.numeroDocumento, 15) +
      dataVencDdmmaaaa +
      padNum(b.valorCentavos, 15) +
      padNum(0, 5) + // Agência cobradora
      " " +
      "02" + // Espécie título: Duplicata Mercantil
      "N" + // Aceite
      ddmmaaaa +
      "1" + // Código de juros simples
      dataVencDdmmaaaa +
      padNum(100, 15) + // Juros 1%
      "0" + // Código desconto
      padNum(0, 8) +
      padNum(0, 15) +
      padNum(0, 15) + // IOF
      padNum(0, 15) + // Abatimento
      padStr(b.id, 25) +
      "3" + // Não protestar
      "00" +
      "1" + // Baixar após 30 dias
      "30" +
      "09" + // Real
      padNum(0, 10) +
      "  ";

    linhas.push(segP);

    // Segmento Q (Dados do Pagador)
    const tipoInscricaoPagador = b.pagador.cpfCnpj.replace(/\D/g, "").length > 11 ? "2" : "1";
    const numInscricaoPagador = padNum(b.pagador.cpfCnpj, 15);
    const nomePagador = padStr(b.pagador.nome.toUpperCase(), 40);
    const endPagador = padStr(b.pagador.endereco.toUpperCase(), 40);
    const cepPagador = padNum(b.pagador.cep, 8);
    const cidadePagador = padStr(b.pagador.cidade.toUpperCase(), 15);
    const ufPagador = padStr(b.pagador.uf.toUpperCase(), 2);

    const segQ =
      codBanco +
      "0001" +
      "3" +
      padNum(seqRegistroLote++, 5) +
      "Q" +
      " " +
      "01" +
      tipoInscricaoPagador +
      numInscricaoPagador +
      nomePagador +
      endPagador +
      padStr("", 15) +
      cepPagador +
      cidadePagador +
      ufPagador +
      "0" +
      padNum(0, 15) +
      padStr("", 40) +
      padStr("", 3) +
      padStr("", 28);

    linhas.push(segQ);
  }

  // 4. Trailer de Lote (Tipo 5)
  const totalRegistrosLote = seqRegistroLote + 1; // Registros detalhe + header de lote + trailer de lote
  const trailerLote =
    codBanco +
    "0001" +
    "5" +
    padStr("", 9) +
    padNum(totalRegistrosLote, 6) +
    padNum(boletos.length, 6) +
    padNum(valorTotalCentavos, 17) +
    padNum(0, 6) +
    padNum(0, 17) +
    padNum(0, 6) +
    padNum(0, 17) +
    padNum(0, 6) +
    padNum(0, 17) +
    padStr("", 8) +
    padStr("", 117);

  linhas.push(trailerLote);

  // 5. Trailer de Arquivo (Tipo 9)
  const totalLinhasArquivo = linhas.length + 1;
  const trailerArquivo =
    codBanco +
    "9999" +
    "9" +
    padStr("", 9) +
    "000001" + // 1 lote
    padNum(totalLinhasArquivo, 6) +
    padNum(0, 6) +
    padStr("", 205);

  linhas.push(trailerArquivo);

  return linhas.join("\r\n");
}

/**
 * Leitura e Processamento de Arquivo de Retorno CNAB 240
 */
export function processarRetornoCnab240(conteudoArquivo: string): {
  codigoBanco: string;
  dataGeracao: string;
  totalTitulos: number;
  totalLiquidadoCentavos: number;
  titulos: Array<{
    nossoNumero: string;
    numeroDocumento: string;
    valorTituloCentavos: number;
    valorPagoCentavos: number;
    codigoOcorrencia: string;
    descricaoOcorrencia: string;
    dataLiquidacao: string;
    liquidado: boolean;
  }>;
} {
  const linhas = conteudoArquivo.split(/\r?\n/).filter((l) => l.length >= 240);
  if (linhas.length < 3) {
    throw new Error("Arquivo CNAB 240 inválido: menos de 3 linhas detectadas.");
  }

  const header = linhas[0]!;
  const codigoBanco = header.slice(0, 3);
  const dataGeracao = header.slice(143, 151);

  const titulos: Array<{
    nossoNumero: string;
    numeroDocumento: string;
    valorTituloCentavos: number;
    valorPagoCentavos: number;
    codigoOcorrencia: string;
    descricaoOcorrencia: string;
    dataLiquidacao: string;
    liquidado: boolean;
  }> = [];

  let totalLiquidadoCentavos = 0;

  for (const l of linhas) {
    const tipoRegistro = l.slice(7, 8);
    const segmento = l.slice(13, 14);

    if (tipoRegistro === "3" && segmento === "T") {
      // Segmento T traz o nosso número, valor do título e código da ocorrência
      const nossoNumero = l.slice(37, 57).trim();
      const codOcorrencia = l.slice(15, 17);
      const valorTitulo = Number.parseInt(l.slice(81, 96), 10) || 0;
      const numeroDoc = l.slice(58, 73).trim();

      // Códigos de liquidação Febraban: 06 (Liquidação normal), 07 (Liquidação parcial), 09 (Baixa)
      const liquidado = codOcorrencia === "06" || codOcorrencia === "07";
      const valorPago = liquidado ? valorTitulo : 0;
      if (liquidado) {
        totalLiquidadoCentavos += valorPago;
      }

      const desc =
        codOcorrencia === "06"
          ? "Liquidação normal confirmada pelo banco"
          : codOcorrencia === "02"
            ? "Entrada confirmada no banco"
            : codOcorrencia === "03"
              ? "Entrada rejeitada pelo banco"
              : codOcorrencia === "09"
                ? "Baixa de título efetuada"
                : `Ocorrência bancária código ${codOcorrencia}`;

      titulos.push({
        nossoNumero,
        numeroDocumento: numeroDoc,
        valorTituloCentavos: valorTitulo,
        valorPagoCentavos: valorPago,
        codigoOcorrencia: codOcorrencia,
        descricaoOcorrencia: desc,
        dataLiquidacao: dataGeracao,
        liquidado,
      });
    }
  }

  return {
    codigoBanco,
    dataGeracao,
    totalTitulos: titulos.length,
    totalLiquidadoCentavos,
    titulos,
  };
}
