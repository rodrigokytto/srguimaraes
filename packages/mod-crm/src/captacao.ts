import type { DadosFicha } from "./ficha-cliente.ts";

export function checklistCaptacao(d: DadosFicha) {
  if (!["vender", "locar"].includes(d.objetivo))
    return { aplicavel: false, faltantes: [] as string[], minutaFaltantes: [] as string[] };
  const c = d.captacao;
  const minutaFaltantes: string[] = [];
  const essencial = (ok: unknown, nome: string) => {
    if (!ok) minutaFaltantes.push(nome);
  };
  essencial(c?.proprietarioNome, "Nome do proprietário");
  essencial(c?.proprietarioCpf, "CPF do proprietário");
  essencial(c?.proprietarioRg, "RG do proprietário");
  essencial(c?.enderecoPrivado, "Endereço privado do imóvel");
  essencial(c?.valorPretendido && c.valorPretendido > 0, "Valor pretendido");
  if (d.objetivo === "vender") {
    essencial(c?.comissaoVenda !== undefined, "Comissão da venda");
    essencial(c?.pagamentoVenda?.length, "Forma de pagamento da venda");
  } else {
    essencial(c?.comissaoInicial !== undefined, "Comissão do primeiro aluguel");
    essencial(c?.taxaAdministracao !== undefined, "Taxa mensal de administração");
    essencial(c?.taxaRenovacao !== undefined, "Taxa de renovação");
  }
  essencial(c?.qualificacaoIntermediadora, "Qualificação da intermediadora");
  essencial(c?.textoPrivacidade, "Cláusula de tratamento de dados revisada");
  essencial(c?.autorizacaoModeloRevisado, "Revisão das condições da autorização");
  const faltantes = [...minutaFaltantes];
  const conferir = (ok: unknown, nome: string) => {
    if (!ok) faltantes.push(nome);
  };
  conferir(c?.dataCaptacao, "Data da captação");
  conferir(c?.codigoImovel, "Código do imóvel");
  conferir(d.tipos.length, "Tipo de imóvel");
  conferir(c?.chaves, "Controle de chaves");
  conferir(c?.proprietarioProfissao, "Profissão do proprietário");
  conferir(c?.estadoCivil && c.estadoCivil !== "a_confirmar", "Estado civil");
  conferir(c?.proprietarioResidencia, "Residência do proprietário");
  conferir(c?.possuiConjuge && c.possuiConjuge !== "a_confirmar", "Existência de cônjuge");
  if (c?.possuiConjuge === "sim")
    for (const [valor, nome] of [
      [c.conjugeNome, "Nome do cônjuge"],
      [c.conjugeCpf, "CPF do cônjuge"],
      [c.conjugeRg, "RG do cônjuge"],
      [c.conjugeProfissao, "Profissão do cônjuge"],
      [c.conjugeContato, "Contato do cônjuge"],
      [c.conjugeResidencia, "Residência do cônjuge"],
    ])
      conferir(valor, nome!);
  conferir(c?.areaTerreno !== undefined, "Área do terreno");
  conferir(c?.areaConstruida !== undefined, "Área construída");
  conferir(c?.descricaoImovel, "Descrição do imóvel");
  conferir(c?.captadorId, "Captador");
  if (d.objetivo === "locar") {
    conferir(c?.energiaUc, "UC Energisa");
    conferir(c?.samaeUc, "UC SAMAE");
    conferir(c?.encargosConfirmados, "Encargos confirmados");
    conferir(c?.iptuResponsavel && c.iptuResponsavel !== "a_confirmar", "Responsável pelo IPTU");
    for (const [valor, nome] of [
      [c?.declaraRenda, "Declaração de renda do proprietário"],
      [c?.autorizaDeclaracaoInquilino, "Autorização de declaração pelo inquilino"],
      [c?.cobraPintura, "Cobrança da pintura"],
    ])
      conferir(valor && valor !== "a_confirmar", nome!);
  }
  return { aplicavel: true, faltantes, minutaFaltantes };
}
export function prepararMinuta(d: DadosFicha, empresa: string, versao: number) {
  const checklist = checklistCaptacao(d);
  if (!checklist.aplicavel) throw Error("Esta ficha não é uma captação.");
  if (checklist.minutaFaltantes.length)
    throw Error(`Complete antes de gerar: ${checklist.minutaFaltantes.join(", ")}.`);
  const c = d.captacao!;
  const venda = d.objetivo === "vender";
  const valor = c.valorPretendido!.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return {
    titulo: `MINUTA — AUTORIZAÇÃO PARA ${venda ? "VENDA" : "LOCAÇÃO"} DE IMÓVEL`,
    empresa,
    versao,
    assinada: false as const,
    paragrafos: [
      "MINUTA PARA CONFERÊNCIA. A geração não comprova assinatura, consentimento, titularidade ou validação documental.",
      `Eu, ${c.proprietarioNome}, RG ${c.proprietarioRg}, CPF ${c.proprietarioCpf}, autorizo ${c.qualificacaoIntermediadora} a ${venda ? "vender" : "locar e administrar"} o imóvel de minha propriedade localizado em ${c.enderecoPrivado}, bairro ${c.bairroImovel || "a conferir"}, ${d.cidade}, pelo valor de ${valor}.`,
      venda
        ? `Pagamento: ${c.pagamentoVenda.map((x) => ({ avista: "à vista", parcelado: "parcelado", financiado: "financiado" })[x]).join(", ")}. Comissão: ${c.comissaoVenda}% sobre o valor da venda.`
        : `Remuneração: ${c.comissaoInicial}% do primeiro aluguel, ${c.taxaAdministracao}% mensal pela administração e ${c.taxaRenovacao}% referente à renovação com o mesmo inquilino.`,
      venda
        ? "A autorização de venda permanece válida até a venda do imóvel, conforme o modelo fornecido, sujeita à conferência e assinatura das partes."
        : "A autorização de locação e administração permanece válida até o término da locação ou rescisão expressa, conforme o modelo fornecido, sujeita à conferência e assinatura das partes.",
      "Autorizo a divulgação do imóvel nos meios físicos ou digitais habitualmente utilizados pela imobiliária, por suas próprias expensas, e o acompanhamento da operação.",
      "A remuneração será devida mesmo após o prazo da autorização quando o interessado tiver sido apresentado pela imobiliária, conforme condições revisadas entre as partes.",
      ...(c.condicoesRemuneracao ? [`Condições negociadas: ${c.condicoesRemuneracao}`] : []),
      `Tratamento de dados — texto informado e revisado pela equipe: ${c.textoPrivacidade}`,
      `${d.cidade}, ____ de ____________________ de ______.`,
      "________________________________________\nProprietário(a) / Locador(a)",
      `Referência interna: ${c.codigoImovel || "sem código"} · versão ${versao}.`,
    ],
  };
}
