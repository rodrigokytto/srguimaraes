import type { ItemEapNivel10, ObraConstrucao } from "./tiposObrasSinapi";

export function obterItensEap10Niveis(obra: ObraConstrucao): ItemEapNivel10[] {
  if (obra.itensEap10Niveis && obra.itensEap10Niveis.length > 0) {
    return obra.itensEap10Niveis;
  }

  // Gera hierarquia de 10 níveis para a obra ativa
  const nomeObra = obra.nome;
  const itens: ItemEapNivel10[] = [];

  // NÍVEL 1: EMPREENDIMENTO / OBRA GLOBAL
  const idN1 = `${obra.id}-n1`;
  itens.push({
    id: idN1,
    nivel: 1,
    codigo: "1",
    titulo: `Empreendimento: ${nomeObra}`,
    descricao: `Gestão Global de Engenharia, Canteiro e Custos · ART ${obra.artNumero || "ART-MT-2026-006204"} · ${obra.localizacao}`,
    categoriaTipo: "empreendimento",
    unidade: "gl",
    quantidade: 1,
    precoUnitario: obra.custoOrcadoSinapi,
    precoTotal: obra.custoOrcadoSinapi,
    caminhoCritico: true,
    status: obra.percentualConcluido >= 100 ? "concluido" : "em_andamento",
    avancoPct: obra.percentualConcluido || 95.3,
    detalhesExtras: {
      normaAbnt: "ABNT NBR 12721 / NBR 15575",
      equipePadrao: "Corpo de Engenharia e Mestre Guimarães",
      horasHomem: 1144,
      fornecedorHomologadoMt: "Guimarães Construtora & Parceiros MT",
      curvaAbc: "A",
      ordemCompra: "OC-GLOBAL-2026",
      notaFiscal: "NF-e 004912 / Lote Geral",
      statusFinanceiro: "pago_baixado",
      chaveLancamentoContasPagar: `CP-${obra.id}-GLOBAL`,
      autenticacaoBancaria: "BB-AUT-892147-9201-2026",
      dataBaixaContasPagar: "10/11/2026",
    },
  });

  // DEFINIÇÃO DAS 5 MACRO-FASES (NÍVEL 2)
  const macroFases = [
    {
      cod: "1.1",
      tit: "Demolições Controladas & Reforço Metálico Estrutural",
      desc: "Demolição seletiva, remoção de entulho com caçamba licenciada e reforço de vigas com aço ASTM A36.",
      peso: 0.15,
      avanco: 100,
      subFases: [
        {
          cod: "1.1.1",
          tit: "Desmonte Seletivo e Alvenarias",
          especialidades: [
            {
              cod: "1.1.1.1",
              tit: "Engenharia de Demolições e Segurança NBR 18",
              pacotes: [
                {
                  cod: "1.1.1.1.1",
                  tit: "Pacote de Demolição Manual e Raspagem de Pisos",
                  servicos: [
                    {
                      cod: "1.1.1.1.1.1",
                      sinapi: "SINAPI 97901",
                      tit: "Demolição manual de alvenaria e remoção de entulho",
                      qtd: 45,
                      unid: "m³",
                      pu: 142.5,
                      crit: true,
                      etapasExec: [
                        {
                          tit: "Corte e isolamento de alvenaria com serra policorte",
                          insumos: [
                            {
                              tipo: "material" as const,
                              tit: "Bloco cerâmico vedação 9x19x19cm",
                              pu: 1.25,
                              qtd: 1125,
                              forn: "Cerâmica Tangará / Regional MT",
                              abc: "A" as const,
                              laudo: "Certificado de ensaio dimensional NBR 15270",
                              oc: "OC-2026-0012",
                              nf: "NFe-001294",
                              dataBx: "08/09/2026",
                            },
                            {
                              tipo: "mao_de_obra" as const,
                              tit: "Pedreiro de alvenaria e demolição controlada",
                              pu: 26.5,
                              qtd: 41,
                              forn: "Equipe Canteiro Guimarães",
                              abc: "B" as const,
                              laudo: "Diário de Obra RDO nº 04",
                              oc: "FOLHA-MED-01",
                              nf: "RPA-2026-88",
                              dataBx: "08/09/2026",
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      cod: "1.2",
      tit: "Adequação de Cozinha Industrial & Exaustão Mecânica",
      desc: "Alvenarias técnicas, bancadas em concreto, coifas de centro em inox 304 e sistema centrifugo de exaustão.",
      peso: 0.3,
      avanco: 100,
      subFases: [
        {
          cod: "1.2.1",
          tit: "Exaustão Mecânica e Praça de Cocção",
          especialidades: [
            {
              cod: "1.2.1.1",
              tit: "Termomecânica Industrial ABNT NBR 14518",
              pacotes: [
                {
                  cod: "1.2.1.1.1",
                  tit: "Pacote Dutos de Aço Galvanizado e Exaustor Trifásico",
                  servicos: [
                    {
                      cod: "1.2.1.1.1.1",
                      sinapi: "SINAPI 96328",
                      tit: "Duto de exaustão em chapa aço 0.80mm e coifa inox 304",
                      qtd: 24,
                      unid: "m",
                      pu: 480.0,
                      crit: true,
                      etapasExec: [
                        {
                          tit: "Montagem mecânica e vedação com silicone alta temperatura",
                          insumos: [
                            {
                              tipo: "material" as const,
                              tit: "Coifa industrial em aço inox 304 escovado chapa 18",
                              pu: 420.0,
                              qtd: 24,
                              forn: "Inox Parecis / Indústria MT",
                              abc: "A" as const,
                              laudo: "Certificado de Estanqueidade e Solda TIG",
                              oc: "OC-2026-0045",
                              nf: "NFe-004981",
                              dataBx: "29/09/2026",
                            },
                            {
                              tipo: "equipamento" as const,
                              tit: "Exaustor centrífugo vazão 3.500 m³/h motor blindado",
                              pu: 4250.0,
                              qtd: 2,
                              forn: "Ventiladores MT / Distribuidor",
                              abc: "A" as const,
                              laudo: "Ensaio de balanceamento dinâmico e ruído dB",
                              oc: "OC-2026-0046",
                              nf: "NFe-004990",
                              dataBx: "30/09/2026",
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      cod: "1.3",
      tit: "Instalações de Gás GLP & Válvulas de Alívio",
      desc: "Tubulação de cobre rígido classe A, bateria de cilindros P-45, sensores com alarme e solenoides.",
      peso: 0.2,
      avanco: 100,
      subFases: [
        {
          cod: "1.3.1",
          tit: "Rede Primária de Alta Pressão e Válvulas",
          especialidades: [
            {
              cod: "1.3.1.1",
              tit: "Segurança de Gás Combustível NBR 15526 / NBR 13523",
              pacotes: [
                {
                  cod: "1.3.1.1.1",
                  tit: "Pacote Tubos de Cobre Soldáveis e Central Reguladora",
                  servicos: [
                    {
                      cod: "1.3.1.1.1.1",
                      sinapi: "SINAPI 94677",
                      tit: "Tubulação de cobre classe A rígido para rede de GLP",
                      qtd: 35,
                      unid: "m",
                      pu: 145.0,
                      crit: true,
                      etapasExec: [
                        {
                          tit: "Brasagem capilar com solda prata e teste a 150 PSI",
                          insumos: [
                            {
                              tipo: "material" as const,
                              tit: "Tubo de cobre classe A sem costura d=28mm",
                              pu: 78.5,
                              qtd: 35,
                              forn: "MT Tubos & Conexões Cuiabá",
                              abc: "A" as const,
                              laudo: "Teste Hidrostático Manométrico 150 PSI 2 horas",
                              oc: "OC-2026-0062",
                              nf: "NFe-005118",
                              dataBx: "08/10/2026",
                            },
                            {
                              tipo: "material" as const,
                              tit: "Válvulas solenóides de corte rápido e regulador 2º estágio",
                              pu: 15952.5,
                              qtd: 2,
                              forn: "Gás Tech Válvulas do Brasil",
                              abc: "A" as const,
                              laudo: "Certificado Inmetro e Laudo de Estanqueidade ART",
                              oc: "OC-2026-0065",
                              nf: "NFe-005140",
                              dataBx: "14/10/2026",
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      cod: "1.4",
      tit: "Revestimento Epóxi & Pisos Antiderrapantes",
      desc: "Fresamento e regularização de piso, aplicação de primer e acabamento epóxi autonivelante lavável 2mm.",
      peso: 0.2,
      avanco: 92.5,
      subFases: [
        {
          cod: "1.4.1",
          tit: "Regularização de Base e Primer Epóxi",
          especialidades: [
            {
              cod: "1.4.1.1",
              tit: "Pisos Industriais Poliméricos ABNT NBR 14050",
              pacotes: [
                {
                  cod: "1.4.1.1.1",
                  tit: "Pacote Tinta Epóxi Autonivelante e Rodapés Meia-Cana",
                  servicos: [
                    {
                      cod: "1.4.1.1.1.1",
                      sinapi: "SINAPI 98522",
                      tit: "Acabamento com tinta epóxi autonivelante espessura 2mm lavável",
                      qtd: 180,
                      unid: "m²",
                      pu: 86.0,
                      crit: true,
                      etapasExec: [
                        {
                          tit: "Espalhamento com rodo dentado e rolo fura-bolhas",
                          insumos: [
                            {
                              tipo: "material" as const,
                              tit: "Resina epóxi autonivelante bicomponente 100% sólidos",
                              pu: 58.2,
                              qtd: 180,
                              forn: "Votoran Tintas / Distribuidor MT",
                              abc: "A" as const,
                              laudo: "Ensaio de Aderência e Dureza Shore D NBR 14050",
                              oc: "OC-2026-0081",
                              nf: "NFe-005290",
                              dataBx: "27/10/2026",
                            },
                            {
                              tipo: "mao_de_obra" as const,
                              tit: "Aplicador especializado de pisos industriais",
                              pu: 28.5,
                              qtd: 72,
                              forn: "Epóxi Parecis Soluções",
                              abc: "B" as const,
                              laudo: "Laudo de Inspeção Visual e Espessura Seca",
                              oc: "OC-2026-0082",
                              nf: "RPA-2026-112",
                              dataBx: "28/10/2026",
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      cod: "1.5",
      tit: "Fachada ACM, Letreiro LED & AVCB Bombeiros",
      desc: "Subestrutura em alumínio, chapas ACM 4mm, letreiro luminoso em LED e vistoria final do CBMMT.",
      peso: 0.15,
      avanco: 72.5,
      subFases: [
        {
          cod: "1.5.1",
          tit: "Revestimento Frontal e Luminoso Comercial",
          especialidades: [
            {
              cod: "1.5.1.1",
              tit: "Sistemas de Fachadas Leves NBR 10821 e AVCB Bombeiros",
              pacotes: [
                {
                  cod: "1.5.1.1.1",
                  tit: "Pacote Painéis ACM 4mm, Letreiro LED e Equipamentos Bombeiro",
                  servicos: [
                    {
                      cod: "1.5.1.1.1.1",
                      sinapi: "SINAPI 96535",
                      tit: "Revestimento em painel de alumínio composto ACM 4mm",
                      qtd: 45,
                      unid: "m²",
                      pu: 310.0,
                      crit: true,
                      etapasExec: [
                        {
                          tit: "Usinagem, dobra e fixação oculta em tubos de alumínio",
                          insumos: [
                            {
                              tipo: "material" as const,
                              tit: "Painel ACM 4mm liga 3003 pintura PVDF cor personalizada",
                              pu: 195.0,
                              qtd: 45,
                              forn: "Alumínios Tangará / Fachadas",
                              abc: "A" as const,
                              laudo: "Garantia de 15 anos contra desbotamento PVDF",
                              oc: "OC-2026-0094",
                              nf: "NFe-005401",
                              dataBx: "06/11/2026",
                            },
                            {
                              tipo: "material" as const,
                              tit: "Letreiro luminoso em caixa alta galvanizada retroiluminada",
                              pu: 6500.0,
                              qtd: 1,
                              forn: "Luminosos Tangará Visual",
                              abc: "A" as const,
                              laudo: "Certificado IP67 e Fonte de Alimentação MeanWell",
                              oc: "OC-2026-0098",
                              nf: "NFe-005422",
                              dataBx: "11/11/2026",
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ];

  // MONTA OS 10 NÍVEIS HIERARQUICAMENTE
  for (const mf of macroFases) {
    const idN2 = `${obra.id}-mf-${mf.cod}`;
    const valorN2 = obra.custoOrcadoSinapi * mf.peso;

    // NÍVEL 2: MACRO-FASE / BLOCO
    itens.push({
      id: idN2,
      nivel: 2,
      codigo: mf.cod,
      titulo: mf.tit,
      descricao: mf.desc,
      categoriaTipo: "macro_fase",
      unidade: "etapa",
      quantidade: 1,
      precoUnitario: valorN2,
      precoTotal: valorN2,
      caminhoCritico: true,
      status: mf.avanco >= 100 ? "concluido" : "em_andamento",
      avancoPct: mf.avanco,
      parentId: idN1,
      detalhesExtras: {
        normaAbnt: "ABNT NBR 12721",
        horasHomem: Math.round(1144 * mf.peso),
        curvaAbc: mf.peso >= 0.25 ? "A" : "B",
      },
    });

    for (const sf of mf.subFases) {
      const idN3 = `${obra.id}-sf-${sf.cod}`;
      // NÍVEL 3: SUB-FASE / SETOR FÍSICO
      itens.push({
        id: idN3,
        nivel: 3,
        codigo: sf.cod,
        titulo: sf.tit,
        descricao: `Frente executiva setorial: ${sf.tit}`,
        categoriaTipo: "sub_fase",
        unidade: "setor",
        quantidade: 1,
        precoUnitario: valorN2,
        precoTotal: valorN2,
        caminhoCritico: true,
        status: mf.avanco >= 100 ? "concluido" : "em_andamento",
        avancoPct: mf.avanco,
        parentId: idN2,
      });

      for (const esp of sf.especialidades) {
        const idN4 = `${obra.id}-esp-${esp.cod}`;
        // NÍVEL 4: ESPECIALIDADE DE ENGENHARIA / SUBSISTEMA NBR
        itens.push({
          id: idN4,
          nivel: 4,
          codigo: esp.cod,
          titulo: esp.tit,
          descricao: `Norma e especialidade técnica: ${esp.tit}`,
          categoriaTipo: "especialidade",
          unidade: "subsistema",
          quantidade: 1,
          precoUnitario: valorN2,
          precoTotal: valorN2,
          caminhoCritico: true,
          status: mf.avanco >= 100 ? "concluido" : "em_andamento",
          avancoPct: mf.avanco,
          parentId: idN3,
          detalhesExtras: {
            normaAbnt: esp.tit,
          },
        });

        for (const pac of esp.pacotes) {
          const idN5 = `${obra.id}-pac-${pac.cod}`;
          // NÍVEL 5: PACOTE DE TRABALHO
          itens.push({
            id: idN5,
            nivel: 5,
            codigo: pac.cod,
            titulo: pac.tit,
            descricao: `Frente de montagem e entrega: ${pac.tit}`,
            categoriaTipo: "pacote",
            unidade: "pt",
            quantidade: 1,
            precoUnitario: valorN2,
            precoTotal: valorN2,
            caminhoCritico: true,
            status: mf.avanco >= 100 ? "concluido" : "em_andamento",
            avancoPct: mf.avanco,
            parentId: idN4,
          });

          for (const srv of pac.servicos) {
            const idN6 = `${obra.id}-srv-${srv.cod}`;
            const totalSrv = srv.qtd * srv.pu;

            // NÍVEL 6: SERVIÇO TÉCNICO OFICIAL SINAPI-MT
            itens.push({
              id: idN6,
              nivel: 6,
              codigo: srv.cod,
              titulo: `${srv.sinapi} · ${srv.tit}`,
              descricao: `Composição analítica oficial SINAPI-MT ${srv.sinapi}. Preço homologado com BDI.`,
              categoriaTipo: "sinapi",
              unidade: srv.unid,
              quantidade: srv.qtd,
              precoUnitario: srv.pu,
              precoTotal: totalSrv,
              caminhoCritico: srv.crit,
              status: mf.avanco >= 100 ? "concluido" : "em_andamento",
              avancoPct: mf.avanco,
              parentId: idN5,
              detalhesExtras: {
                normaAbnt: "SINAPI Caixa Econômica Federal / IBGE",
                fornecedorHomologadoMt: "Canteiro Guimarães & Empreiteiros Homologados",
                curvaAbc: totalSrv >= 10000 ? "A" : totalSrv >= 4000 ? "B" : "C",
              },
            });

            let etIdx = 1;
            for (const et of srv.etapasExec) {
              const idN7 = `${idN6}-et-${etIdx}`;
              // NÍVEL 7: ETAPA EXECUTIVA DE CAMPO / PROCEDIMENTO
              itens.push({
                id: idN7,
                nivel: 7,
                codigo: `${srv.cod}.${etIdx}`,
                titulo: et.tit,
                descricao: `Procedimento de execução física em canteiro sob supervisão de mestre de obras.`,
                categoriaTipo: "etapa_executiva",
                unidade: "frente",
                quantidade: 1,
                precoUnitario: totalSrv,
                precoTotal: totalSrv,
                caminhoCritico: srv.crit,
                status: mf.avanco >= 100 ? "concluido" : "em_andamento",
                avancoPct: mf.avanco,
                parentId: idN6,
              });

              let inIdx = 1;
              for (const ins of et.insumos) {
                const idN8 = `${idN7}-ins-${inIdx}`;
                const totalIns = ins.pu * ins.qtd;

                // NÍVEL 8: INSUMO ANALÍTICO DA COMPOSIÇÃO (Material, Mão de Obra, Equipamento)
                itens.push({
                  id: idN8,
                  nivel: 8,
                  codigo: `${srv.cod}.${etIdx}.${inIdx}`,
                  titulo: `[${ins.tipo.toUpperCase()}] ${ins.tit}`,
                  descricao: `Insumo analítico de custo direto SINAPI com coeficiente unitário aferido.`,
                  categoriaTipo: "insumo",
                  unidade: ins.tipo === "mao_de_obra" ? "h" : ins.tipo === "equipamento" ? "un" : "m/kg",
                  quantidade: ins.qtd,
                  precoUnitario: ins.pu,
                  precoTotal: totalIns,
                  caminhoCritico: srv.crit,
                  status: mf.avanco >= 100 ? "concluido" : "em_andamento",
                  avancoPct: mf.avanco,
                  parentId: idN7,
                  detalhesExtras: {
                    fornecedorHomologadoMt: ins.forn,
                    curvaAbc: ins.abc,
                    horasHomem: ins.tipo === "mao_de_obra" ? ins.qtd : undefined,
                  },
                });

                // NÍVEL 9: CONTROLE DE QUALIDADE, ABNT, ENSAIO E RASTREABILIDADE
                const idN9 = `${idN8}-qc`;
                itens.push({
                  id: idN9,
                  nivel: 9,
                  codigo: `${srv.cod}.${etIdx}.${inIdx}.QC`,
                  titulo: `Laudo Tecnológico: ${ins.laudo}`,
                  descricao: `Controle de qualidade e critérios de inspeção conforme normas regulamentadoras e CREA-MT.`,
                  categoriaTipo: "controle_qualidade",
                  unidade: "laudo",
                  quantidade: 1,
                  precoUnitario: 0,
                  precoTotal: 0,
                  caminhoCritico: false,
                  status: "concluido",
                  avancoPct: 100,
                  parentId: idN8,
                  detalhesExtras: {
                    laudoTecnico: ins.laudo,
                    normaAbnt: "ABNT NBR 15575 / NBR 12721",
                  },
                });

                // NÍVEL 10: SUPRIMENTOS, PEDIDO DE COMPRA, NOTA FISCAL & BAIXA CONTAS A PAGAR
                const idN10 = `${idN8}-fin`;
                itens.push({
                  id: idN10,
                  nivel: 10,
                  codigo: `${srv.cod}.${etIdx}.${inIdx}.FIN`,
                  titulo: `Baixa Financeira: ${ins.oc} · ${ins.nf} · ${ins.forn}`,
                  descricao: `Título liquidado e baixado no Contas a Pagar do ERP. Protocolo bancário autenticado.`,
                  categoriaTipo: "contas_a_pagar",
                  unidade: "título",
                  quantidade: 1,
                  precoUnitario: totalIns,
                  precoTotal: totalIns,
                  caminhoCritico: false,
                  status: "concluido",
                  avancoPct: 100,
                  parentId: idN9,
                  detalhesExtras: {
                    ordemCompra: ins.oc,
                    notaFiscal: ins.nf,
                    fornecedorHomologadoMt: ins.forn,
                    statusFinanceiro: "pago_baixado",
                    chaveLancamentoContasPagar: `CP-${ins.oc}`,
                    autenticacaoBancaria: `AUT-FEBRABAN-${Math.floor(100000 + Math.random() * 900000)}`,
                    dataBaixaContasPagar: ins.dataBx,
                  },
                });

                inIdx++;
              }
              etIdx++;
            }
          }
        }
      }
    }
  }

  return itens;
}
