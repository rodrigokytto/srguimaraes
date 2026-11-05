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
  essencial(c?.cpf, "CPF do proprietário");
  essencial(c?.rg, "RG do proprietário");
  essencial(c?.enderecoPrivado, "Endereço privado do imóvel");
  essencial(c?.valorPretendido && c.valorPretendido > 0, "Valor pretendido");
  if (d.objetivo === "vender") {
    essencial(c?.comissaoVendaPct !== undefined, "Comissão da venda");
    essencial(c?.formaPagamento?.length, "Forma de pagamento da venda");
  } else {
    essencial(c?.primeiroAluguelPct !== undefined, "Comissão do primeiro aluguel");
    essencial(c?.administracaoPct !== undefined, "Taxa mensal de administração");
    essencial(c?.renovacaoPct !== undefined, "Taxa de renovação");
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
  conferir(c?.proprietarioTelefone, "Telefone do proprietário");
  conferir(c?.profissao, "Profissão do proprietário");
  conferir(c?.estadoCivil && c.estadoCivil !== "a_confirmar", "Estado civil");
  conferir(c?.enderecoProprietario, "Residência do proprietário");
  conferir(c?.possuiConjuge && c.possuiConjuge !== "a_confirmar", "Existência de cônjuge");
  if (c?.possuiConjuge === "sim")
    for (const [valor, nome] of [
      [c.conjugeNome, "Nome do cônjuge"],
      [c.conjugeCpf, "CPF do cônjuge"],
      [c.conjugeRg, "RG do cônjuge"],
      [c.conjugeProfissao, "Profissão do cônjuge"],
      [c.conjugeTelefone, "Contato do cônjuge"],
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
    conferir(c?.condominio !== undefined, "Valor do condomínio (inclusive zero quando não houver)");
    if (c?.condominio && c.condominio > 0) conferir(c.condominioForma, "Forma de cobrança do condomínio");
    conferir(c?.iptuResponsavel && c.iptuResponsavel !== "a_confirmar", "Responsável pelo IPTU");
    if (c?.iptuResponsavel === "inquilino") conferir(c.iptuForma, "Forma de cobrança do IPTU");
    if (c?.cobraPintura === "sim") conferir(c.pintura, "Condições da pintura");
    for (const [valor, nome] of [
      [c?.proprietarioDeclaraIr, "Declaração de renda do proprietário"],
      [c?.autorizaDeclaracaoIr, "Autorização de declaração pelo inquilino"],
      [c?.cobraPintura, "Cobrança da pintura"],
    ])
      conferir(valor && valor !== "a_confirmar", nome!);
  }
  return { aplicavel: true, faltantes, minutaFaltantes };
}

/** Cópia interna da versão salva; não atribui validação nem inclui repasse sem permissão. */
export function prepararFichaCaptacao(
  d: DadosFicha,
  empresa: string,
  versao: number,
  financeiro = false,
  responsavel = "A confirmar",
) {
  const checklist = checklistCaptacao(d);
  if (!checklist.aplicavel) throw Error("Esta ficha não é uma captação.");
  const c = d.captacao;
  const valor = (v: unknown) =>
    v === undefined || v === null || v === ""
      ? "A confirmar"
      : Array.isArray(v)
        ? v.length
          ? v.join(", ")
          : "A confirmar"
        : typeof v === "boolean"
          ? v
            ? "Sim"
            : "Não"
          : String(v);
  const rotulos: Record<string, string> = {
    a_vista: "À vista",
    parcelado: "Parcelado",
    financiado: "Financiado",
    permuta: "Permuta",
    a_confirmar: "A confirmar",
    sim: "Sim",
    nao: "Não",
    nao_aplicavel: "Não se aplica",
    proprietario: "Proprietário",
    inquilino: "Inquilino",
    qualificar: "A qualificar",
    busca: "Em busca / captação",
    opcoes: "Opções apresentadas",
    visita: "Visita",
    proposta: "Proposta",
    concluido: "Concluído",
    suspenso: "Suspenso",
  };
  const opcoes = new Set([
    "possuiConjuge",
    "comprovanteResidencia",
    "matricula",
    "autorizacao",
    "iptuResponsavel",
    "proprietarioDeclaraIr",
    "autorizaDeclaracaoIr",
    "cobraPintura",
    "formaPagamento",
  ]);
  const moeda = (v: number | undefined) =>
    v === undefined ? "A confirmar" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const secao = (titulo: string, linhas: [string, unknown][]) => ({
    titulo,
    campos: linhas.map(([rotulo, v]) => ({ rotulo, valor: valor(v) })),
  });
  const campos = (mapa: [keyof NonNullable<DadosFicha["captacao"]>, string][]) =>
    mapa.map(([k, n]): [string, unknown] => {
      const v = c?.[k];
      return [
        n,
        !opcoes.has(k)
          ? v
          : Array.isArray(v)
            ? v.map((x) => rotulos[x] ?? x)
            : typeof v === "string"
              ? (rotulos[v] ?? v)
              : v,
      ];
    });
  const secoes = [
    secao("Identificação da captação", [
      ...campos([
        ["dataCaptacao", "Data da captação"],
        ["codigoImovel", "Código site"],
        ["chaves", "Chaves e acesso"],
        ["captadorId", "Captador"],
      ]),
      ["Tipo do imóvel", d.tipos],
      ["Cidade", d.cidade],
      ["Valor pretendido", moeda(c?.valorPretendido)],
    ]),
    secao(
      "Proprietário — dados privados",
      campos([
        ["proprietarioNome", "Nome"],
        ["proprietarioTelefone", "Contato"],
        ["cpf", "CPF informado"],
        ["rg", "RG informado"],
        ["estadoCivil", "Estado civil"],
        ["profissao", "Profissão"],
        ["enderecoProprietario", "Endereço residencial"],
        ["bairroProprietario", "Bairro do proprietário"],
        ["referenciaProprietario", "Referência da residência"],
        ["comprovanteResidencia", "Comprovante de residência"],
        ["possuiConjuge", "Possui cônjuge"],
      ]),
    ),
    ...(c?.possuiConjuge === "nao"
      ? []
      : [
          secao(
            "Cônjuge — dados privados",
            campos([
              ["conjugeNome", "Nome do cônjuge"],
              ["conjugeCpf", "CPF informado"],
              ["conjugeRg", "RG informado"],
              ["conjugeProfissao", "Profissão"],
              ["conjugeTelefone", "Contato"],
              ["conjugeResidencia", "Residência"],
            ]),
          ),
        ]),
    secao(
      "Imóvel e negociação",
      campos([
        ["enderecoPrivado", "Endereço privado do imóvel"],
        ["bairroImovel", "Bairro do imóvel"],
        ["referenciaImovel", "Referência do imóvel"],
        ["matricula", "Situação informada da matrícula"],
        ["areaTerreno", "Terreno (m²)"],
        ["areaConstruida", "Construção (m²)"],
        ["descricaoImovel", "Descrição"],
        ["propostaTexto", "Proposta"],
        ["situacaoImovel", "Situação interna"],
        ["negociacaoInterna", "Negociação interna"],
      ]),
    ),
    ...(d.objetivo === "locar"
      ? [
          secao("Locação e encargos", [
            ...campos([
              ["energiaUc", "UC Energisa"],
              ["samaeUc", "UC SAMAE"],
              ["condominioForma", "Forma de cobrança do condomínio"],
              ["iptuResponsavel", "Responsável pelo IPTU"],
              ["iptuForma", "Forma de cobrança do IPTU"],
              ["proprietarioDeclaraIr", "Proprietário declara IR"],
              ["autorizaDeclaracaoIr", "Autoriza declaração pelo inquilino"],
              ["cobraPintura", "Cobra pintura"],
              ["pintura", "Condições da pintura"],
              ["encargosConfirmados", "Encargos conferidos pela equipe"],
            ]),
            ["Condomínio (R$)", moeda(c?.condominio)],
            ["IPTU anual (R$)", moeda(c?.iptuAnual)],
          ]),
        ]
      : []),
    secao("Remuneração e autorização", [
      ...campos(
        d.objetivo === "vender"
          ? [
              ["comissaoVendaPct", "Comissão de venda (%)"],
              ["formaPagamento", "Pagamento aceito"],
            ]
          : [
              ["primeiroAluguelPct", "Primeiro aluguel (%)"],
              ["administracaoPct", "Administração mensal (%)"],
              ["renovacaoPct", "Renovação (%)"],
            ],
      ),
      ...campos([
        ["condicoesRemuneracao", "Condições negociadas"],
        ["qualificacaoIntermediadora", "Intermediadora"],
        ["textoPrivacidade", "Texto de privacidade para revisão"],
        ["autorizacao", "Situação informada da autorização"],
        ["autorizacaoModeloRevisado", "Revisão declarada pela equipe"],
      ]),
    ]),
    secao("Acompanhamento interno", [
      ["Etapa", rotulos[d.etapa] ?? d.etapa],
      ["Próxima ação", d.proximaAcao],
      [
        "Prazo (Cuiabá)",
        new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", dateStyle: "short", timeStyle: "short" }).format(
          new Date(d.prazoAcao),
        ),
      ],
      ["Responsável", responsavel],
      ["Observações", d.observacoes],
    ]),
  ];
  if (financeiro && c?.financeiro)
    secoes.push(
      secao("Repasse — acesso financeiro", [
        ["Banco", c.financeiro.banco],
        ["Agência", c.financeiro.agencia],
        ["Conta", c.financeiro.conta],
        ["Pix", c.financeiro.pix],
      ]),
    );
  return {
    titulo: `FICHA INTERNA DE CAPTAÇÃO — ${d.objetivo === "vender" ? "VENDA" : "LOCAÇÃO"}`,
    empresa,
    versao,
    secoes,
    pendencias: checklist.faltantes,
    aviso:
      "USO INTERNO — contém dados pessoais. Campos declarados não comprovam titularidade, conferência documental ou assinatura. Fotos, medidor e documentos permanecem nos anexos privados da ficha.",
  };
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
      `Eu, ${c.proprietarioNome}, RG ${c.rg}, CPF ${c.cpf}, autorizo ${c.qualificacaoIntermediadora} a ${venda ? "vender" : "locar e administrar"} o imóvel de minha propriedade localizado em ${c.enderecoPrivado}, bairro ${c.bairroImovel || "a conferir"}, ${d.cidade}, pelo valor de ${valor}.`,
      venda
        ? `Pagamento: ${c.formaPagamento.map((x) => ({ a_vista: "à vista", parcelado: "parcelado", financiado: "financiado", permuta: "permuta" })[x]).join(", ")}. Comissão: ${c.comissaoVendaPct}% sobre o valor da venda.`
        : `Remuneração: ${c.primeiroAluguelPct}% do primeiro aluguel, ${c.administracaoPct}% mensal pela administração e ${c.renovacaoPct}% referente à renovação com o mesmo inquilino.`,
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

/** Conteúdo canônico enviado ao motor próprio, sem notas internas ou dados bancários. */
export function prepararAutorizacaoAssinavel(d: DadosFicha, empresa: string, versao: number) {
  const minuta = prepararMinuta(d, empresa, versao);
  return {
    titulo: minuta.titulo.replace("MINUTA — ", ""),
    // Somente os blocos de data/assinatura manuscrita são substituídos pelo manifesto.
    // Sublinhados nos dados declarados devem ser preservados integralmente.
    texto: minuta.paragrafos
      .slice(1, -3)
      .concat(minuta.paragrafos.at(-1)!)
      .map((p) =>
        p.replace(/^Tratamento de dados — texto informado e revisado pela equipe: /, "Tratamento de dados pessoais: "),
      )
      .concat(
        "A assinatura eletrônica, quando concluída, é comprovada no manifesto anexo, com data, consentimento e evidências.",
      )
      .join("\n\n"),
  };
}
