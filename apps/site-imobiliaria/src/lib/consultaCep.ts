/**
 * Serviço Unificado de Consulta de CEP e Endereço Completo
 * Integração: ViaCEP + BrasilAPI + Catálogo Oficial de Tangará da Serra (MT)
 */
import { buscarCepTangara, CEPS_TANGARA, formatarCep, limparCep } from "./cepsTangara";

export interface ResultadoConsultaCep {
  cep: string;
  cepFormatado: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
  complemento?: string;
  bairroId?: string;
  viasSugeridas?: string[];
  taxaDeslocamento: number;
  tempoMedioMin: number;
  atendidoTangara: boolean;
  origem: "viacep" | "brasilapi" | "catalogo_local";
  mensagem?: string;
}

/**
 * Consulta endereço completo a partir do CEP.
 * 1. Consulta catálogo local de Tangará da Serra para dados imediatos de taxa e zona.
 * 2. Consulta ViaCEP online para obter logradouro, bairro e localidade oficiais dos Correios.
 * 3. Fallback para BrasilAPI se o ViaCEP falhar.
 * 4. Fallback final para catálogo local se ambos estiverem offline.
 */
export async function consultarEnderecoPorCep(cepEntrada: string): Promise<ResultadoConsultaCep | null> {
  const limpo = limparCep(cepEntrada);
  if (limpo.length !== 8) return null;

  const cepFormatado = formatarCep(limpo);
  const infoLocal = buscarCepTangara(limpo);
  const atendidoTangara = limpo.startsWith("7830") || Boolean(infoLocal);

  // Inicializa com dados da base local de Tangará se existir
  let logradouro = infoLocal?.logradourosPrincipais?.[0] || "";
  let bairro = infoLocal?.bairro || "";
  let cidade = "Tangará da Serra";
  let uf = "MT";
  let complemento = "";
  const viasSugeridas = infoLocal?.logradourosPrincipais || [];
  const taxaDeslocamento = infoLocal?.taxaDeslocamento ?? 0;
  const tempoMedioMin = infoLocal?.tempoMedioMin ?? 15;
  let origem: ResultadoConsultaCep["origem"] = "catalogo_local";

  // Tentativa 1: ViaCEP com timeout de 3 segundos
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    const resp = await fetch(`https://viacep.com.br/ws/${limpo}/json/`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (resp.ok) {
      const data = await resp.json();
      if (!data.erro) {
        if (data.logradouro) logradouro = data.logradouro;
        if (data.bairro) bairro = data.bairro;
        if (data.localidade) cidade = data.localidade;
        if (data.uf) uf = data.uf;
        if (data.complemento) complemento = data.complemento;
        origem = "viacep";
      }
    }
  } catch {
    // Tentativa 2: BrasilAPI como fallback
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      const resp = await fetch(`https://brasilapi.com.br/api/cep/v1/${limpo}`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (resp.ok) {
        const data = await resp.json();
        if (data.street) logradouro = data.street;
        if (data.neighborhood) bairro = data.neighborhood;
        if (data.city) cidade = data.city;
        if (data.state) uf = data.state;
        origem = "brasilapi";
      }
    } catch {
      // Mantém dados do catálogo local se ambas as APIs falharem
    }
  }

  // Tenta localizar o bairroId compatível com Tangará da Serra
  let bairroId = infoLocal?.bairroId;
  if (!bairroId && bairro) {
    const normalizado = bairro
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    const match = CEPS_TANGARA.find((c) => {
      const bNome = c.bairro
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      return bNome.includes(normalizado) || normalizado.includes(bNome);
    });
    if (match) bairroId = match.bairroId;
  }

  return {
    cep: limpo,
    cepFormatado,
    logradouro,
    bairro: bairro || "Centro",
    cidade,
    uf,
    complemento,
    bairroId: bairroId || "centro",
    viasSugeridas,
    taxaDeslocamento,
    tempoMedioMin,
    atendidoTangara,
    origem,
    mensagem: atendidoTangara
      ? `Endereço localizado em ${cidade} (${uf}) - Base de Atendimento Tangará da Serra`
      : `Endereço localizado em ${cidade} (${uf})`,
  };
}
