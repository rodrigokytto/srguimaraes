import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { ArmazemPessoasMemoria } from "./armazem.ts";
import { cpfFicticio, EMPRESAS_EXEMPLO } from "./exemplo.ts";
import { criarModuloPessoas } from "./modulo.ts";
import { NOME_SERVICO_VINCULOS, type ServicoVinculos } from "./tipos.ts";

const T = "00000000-0000-4000-8000-0000000000b1";
const agora = () => new Date("2026-10-21T12:00:00.000Z");

function montar(exemplo = false) {
  const m = criarModuloPessoas({ armazem: new ArmazemPessoasMemoria(), exemplo, agora });
  const eventos = new BarramentoMemoria();
  const servicos = new RegistroServicos();
  const chamar = (permissoes: string[], usuarioId = "usuario-1") =>
    m.router.createCaller({ tenantId: T, usuarioId, permissoes: new Set(permissoes), db: null, eventos, servicos });
  return { m, eventos, servicos, chamar };
}

describe("módulo pessoas: rotas do Cliente 360", () => {
  it("separa a consulta cadastral da permissão para consultar atendimento comercial", async () => {
    const { chamar } = montar();
    expect(await chamar(["pessoas.ler"]).clientes.resumo()).toMatchObject({ podeConsultarCrm: false });
    expect(await chamar(["pessoas.ler", "crm.comercial.ler"]).clientes.resumo()).toMatchObject({
      podeConsultarCrm: true,
    });
    expect(await chamar(["*"]).clientes.resumo()).toMatchObject({ podeConsultarCrm: true });
  });

  it("mantém as rotas e a ferramenta originais e acrescenta as novas", () => {
    const { m } = montar();
    const rotas = Object.keys(m.router._def.procedures);
    expect(rotas).toEqual(
      expect.arrayContaining([
        "criar",
        "buscar",
        "perfil",
        "clientes.perfil",
        "clientes.julgar",
        "clientes.lgpd.anonimizar",
      ]),
    );
    expect(m.modulo.ferramentas?.map((f) => f.nome)).toEqual([
      "pessoas_identificar_cliente",
      "pessoas_resumo_atendimento",
      "pessoas_segmentos_da_pessoa",
      "pessoas_proximas_acoes",
    ]);
    expect(m.modulo.ferramentas?.every((f) => !f.efeitoColateral)).toBe(true);
  });

  it("exige permissão no servidor e mascara sem pessoas.ver_dados_completos", async () => {
    const { chamar } = montar();
    const cpf = cpfFicticio("123123123");
    const gravar = chamar(["pessoas.gravar"]);
    const r = await gravar.clientes.identificar({
      ...EMPRESAS_EXEMPLO.otica,
      sistema: "pdv",
      idExterno: "1",
      nome: "Marta Rocha",
      documento: cpf,
      telefones: ["(65) 99900-1111"],
    });
    await expect(chamar([]).clientes.perfil({ pessoaId: r.pessoaId })).rejects.toThrow("pessoas.ler");
    const mascarado = await chamar(["pessoas.ler"]).clientes.perfil({ pessoaId: r.pessoaId });
    expect(JSON.stringify(mascarado)).not.toContain(cpf);
    expect(mascarado.dadosCompletos).toBe(false);
    const completo = await chamar(["pessoas.ler", "pessoas.ver_dados_completos"]).clientes.perfil({
      pessoaId: r.pessoaId,
    });
    expect(completo.identidades.find((i) => i.tipo === "cpf")?.valor).toBe(
      cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4"),
    );
    await expect(
      chamar(["pessoas.ler"]).clientes.separar({ pessoaId: r.pessoaId, registros: [r.registroId], motivo: "teste" }),
    ).rejects.toThrow("pessoas.revisar");
    await expect(chamar(["pessoas.ler"]).clientes.lgpd.exportar({ pessoaId: r.pessoaId })).rejects.toThrow(
      "pessoas.lgpd",
    );
    await expect(
      chamar(["pessoas.ler"]).clientes.consentimentos.revogar({
        pessoaId: r.pessoaId,
        empresaId: EMPRESAS_EXEMPLO.otica.empresaId,
        finalidade: "marketing_proprio",
      }),
    ).rejects.toThrow("pessoas.consentimento");
    await expect(
      chamar(["pessoas.lgpd"]).clientes.lgpd.anonimizar({
        pessoaId: r.pessoaId,
        confirmacao: "sim" as never,
        motivo: "pedido",
      }),
    ).rejects.toThrow();
    // A trilha registra quem abriu e se viu os dados completos.
    const acessos = await chamar(["pessoas.lgpd"]).clientes.lgpd.acessos({ pessoaId: r.pessoaId });
    expect(acessos.map((a) => a.completo).sort()).toEqual([false, true]);
  });

  it("resolve referência de origem só dentro da empresa e tenant, sem retornar contatos", async () => {
    const { m, chamar } = montar();
    const cadastro = await chamar(["pessoas.gravar"]).clientes.identificar({
      ...EMPRESAS_EXEMPLO.otica,
      sistema: "imobiliaria",
      idExterno: "pedido-ficticio",
      nome: "Cliente da referência",
      telefones: ["(65) 99900-1111"],
    });
    expect(await m.servico.pessoaDaFonte(T, EMPRESAS_EXEMPLO.otica.empresaId, "imobiliaria", "pedido-ficticio")).toBe(
      cadastro.pessoaId,
    );
    expect(
      await m.servico.pessoaDaFonte(T, EMPRESAS_EXEMPLO.imobiliaria.empresaId, "imobiliaria", "pedido-ficticio"),
    ).toBeNull();
    expect(
      await m.servico.pessoaDaFonte(
        "00000000-0000-4000-8000-000000000099",
        EMPRESAS_EXEMPLO.otica.empresaId,
        "imobiliaria",
        "pedido-ficticio",
      ),
    ).toBeNull();
  });

  it("recusa campo de saúde no cadastro pela API (campo fora da lista)", async () => {
    const { chamar } = montar();
    await expect(
      chamar(["pessoas.gravar"]).clientes.identificar({
        ...EMPRESAS_EXEMPLO.otica,
        sistema: "pdv",
        idExterno: "2",
        nome: "Fulano de Tal",
        receita: { olhoDireito: {} },
      } as never),
    ).rejects.toThrow(/unrecognized_key|saúde/);
  });

  it("dados de exemplo identificados, fila de revisão e ferramentas sem saúde e sem documento", async () => {
    const { m, chamar, eventos, servicos } = montar(true);
    const ler = chamar(["pessoas.ler"]);
    const resumo = await ler.clientes.resumo();
    expect(resumo).toMatchObject({ exemplo: true, dadosCompletos: false });
    const lista = await ler.clientes.listar({});
    const nomes = lista.map((p) => p.nome);
    expect(nomes).toContain("Mariana Alves Ribeiro");
    expect(nomes).toContain("Ana Paula Ferreira");
    expect(nomes).toContain("Pedro Ferreira");
    expect(nomes.filter((n) => /Comercial Silva/.test(n))).toHaveLength(1);
    expect(nomes.filter((n) => /Lu[iz]+s? Henrique/.test(n))).toHaveLength(1);
    expect(nomes.filter((n) => /T(h)?iago/.test(n))).toHaveLength(2);
    const fila = await ler.clientes.conflitos();
    expect(fila).toHaveLength(1);
    const mariana = lista.find((p) => p.nome === "Mariana Alves Ribeiro")!;
    expect(mariana.empresas).toEqual(["imobiliaria", "otica"]);
    const perfil = await ler.clientes.perfil({ pessoaId: mariana.id });
    const convite = perfil.proximasAcoes.find((a) => a.codigo === "convite_otica");
    expect(convite).toMatchObject({ permitida: false });
    expect(perfil.segmentos.map((s) => s.nome)).toEqual(["Ótica com marketing permitido (exemplo)"]);
    const ana = lista.find((p) => p.nome === "Ana Paula Ferreira")!;
    const familia = (await ler.clientes.perfil({ pessoaId: ana.id })).familia;
    expect(familia).toEqual([{ pessoaId: expect.any(String), nome: "Pedro F.", relacoes: ["mesmo telefone"] }]);

    const ctx = { tenantId: T, usuarioId: "agente", permissoes: new Set(["pessoas.ler"]), db: null, eventos, servicos };
    for (const f of m.modulo.ferramentas!.slice(1)) {
      const saida = JSON.stringify(await f.executar(ctx, { pessoaId: mariana.id }));
      expect(saida).not.toMatch(/receita|esferic|dioptria|olho/i);
      // Ids (UUID) são aleatórios e podem ter 11 dígitos seguidos: saem antes de procurar CPF.
      const semIds = saida.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<id>");
      expect(semIds).not.toMatch(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/);
    }
    // O serviço "pessoas.vinculos" usado por CRM e ótica responde pelo Cliente 360.
    await m.modulo.iniciar?.({ db: null, eventos, servicos });
    const empresas = await servicos.obter<ServicoVinculos>(NOME_SERVICO_VINCULOS).empresasDaPessoa(T, mariana.id);
    expect(empresas).toEqual([EMPRESAS_EXEMPLO.imobiliaria.empresaId, EMPRESAS_EXEMPLO.otica.empresaId].sort());
  });

  it("julgar pela API publica os eventos de domínio", async () => {
    const { chamar, eventos } = montar(true);
    const ler = chamar(["pessoas.ler"]);
    const [par] = await ler.clientes.conflitos();
    await chamar(["pessoas.revisar"]).clientes.julgar({
      registroA: par!.a.id,
      registroB: par!.b.id,
      decisao: "mesma",
      motivo: "Confirmado no balcão",
    });
    expect(eventos.historico.map((e) => e.tipo)).toContain("pessoas.pessoa.unificada");
    expect(await ler.clientes.conflitos()).toHaveLength(0);
  });

  it("prospecção e cadência autônoma respeitam contagens reais, consentimento por empresa/grupo e limite de 48h/30d", async () => {
    const { chamar } = montar(false);
    const admin = chamar(["pessoas.ler", "pessoas.gravar", "pessoas.consentimento", "pessoas.ver_dados_completos"]);

    // 1. Cliente da Ótica SEM compartilhamento_grupo (oferta cruzada para Imobiliária deve ser bloqueada)
    const cliOticaSemGrupo = await admin.clientes.identificar({
      ...EMPRESAS_EXEMPLO.otica,
      sistema: "pdv",
      idExterno: "ot-sem-grupo",
      nome: "Cliente Otica Restrito",
      documento: cpfFicticio("511222333"),
      nascimento: "1985-03-10",
      telefones: ["(65) 99911-1010"],
      emails: ["restrito@exemplo.com.br"],
      endereco: { logradouro: "Av. Brasil", numero: "100", bairro: "Centro", cidade: "Tangará da Serra", uf: "MT" },
      consentimentos: [
        { finalidade: "marketing_proprio", situacao: "concedido", baseLegal: "consentimento", canal: "pdv" },
      ],
    });

    // 2. Cliente da Ótica COM compartilhamento_grupo (oferta cruzada para Imobiliária permitida)
    const cliOticaComGrupo = await admin.clientes.identificar({
      ...EMPRESAS_EXEMPLO.otica,
      sistema: "pdv",
      idExterno: "ot-com-grupo",
      nome: "Cliente Otica Elegivel Ouro",
      documento: cpfFicticio("611222333"),
      nascimento: "1990-07-22",
      telefones: ["(65) 99922-2020"],
      emails: ["elegivel@exemplo.com.br"],
      endereco: {
        logradouro: "Av. Brasil",
        numero: "200",
        bairro: "Centro",
        cidade: "Tangará da Serra",
        uf: "MT",
        cep: "78300-000",
      },
      consentimentos: [
        { finalidade: "marketing_proprio", situacao: "concedido", baseLegal: "consentimento", canal: "pdv" },
        { finalidade: "compartilhamento_grupo", situacao: "concedido", baseLegal: "consentimento", canal: "pdv" },
      ],
    });

    // 3. Cliente da Imobiliária COM marketing_proprio concedido
    const cliImobElegivel = await admin.clientes.identificar({
      ...EMPRESAS_EXEMPLO.imobiliaria,
      sistema: "imobiliaria",
      idExterno: "im-elegivel",
      nome: "Cliente Imobiliaria Elegivel Ouro",
      documento: cpfFicticio("711222333"),
      nascimento: "1982-11-05",
      telefones: ["(65) 99933-3030"],
      emails: ["imob@exemplo.com.br"],
      endereco: {
        logradouro: "Rua A",
        numero: "50",
        bairro: "Jardim Europa",
        cidade: "Tangará da Serra",
        uf: "MT",
        cep: "78300-100",
      },
      consentimentos: [
        { finalidade: "marketing_proprio", situacao: "concedido", baseLegal: "consentimento", canal: "site" },
      ],
    });

    // Diagnóstico traz contagens reais do banco (3 pessoas ativas, 2 elegíveis, 1 retido sem consentimento)
    const diagInicial = await admin.clientes.prospeccao.diagnostico({
      empresaTipo: "imobiliaria",
      filtroGovernanca: "todos",
      limite: 50,
    });
    expect(diagInicial.totaisBase.pessoasAtivas).toBe(3);
    expect(diagInicial.governanca.elegiveisAgora).toBe(2);
    expect(diagInicial.governanca.elegiveisMarketingProprio).toBe(1);
    expect(diagInicial.governanca.elegiveisOfertaCruzada).toBe(1);
    expect(diagInicial.governanca.retidosSemConsentimento).toBe(1);

    // Filtros de relacionamento próprio vs. oferta cruzada
    const diagProprios = await admin.clientes.prospeccao.diagnostico({
      empresaTipo: "imobiliaria",
      filtroGovernanca: "proprios",
    });
    expect(diagProprios.itens).toHaveLength(1);
    expect(diagProprios.itens[0]?.id).toBe(cliImobElegivel.pessoaId);

    const diagCruzada = await admin.clientes.prospeccao.diagnostico({
      empresaTipo: "imobiliaria",
      filtroGovernanca: "oferta_cruzada",
    });
    expect(diagCruzada.itens).toHaveLength(1);
    expect(diagCruzada.itens[0]?.id).toBe(cliOticaComGrupo.pessoaId);

    // Matriz multiempresa na Ficha 360: cliente da Ótica sem compartilhamento_grupo é elegível na Ótica, mas bloqueado na Imobiliária e Construtora
    const perfilOticaSemGrupo = await admin.clientes.perfil({
      pessoaId: cliOticaSemGrupo.pessoaId,
      empresaTipo: "imobiliaria",
    });
    expect(perfilOticaSemGrupo.prospeccaoPorEmpresa.otica.permitida).toBe(true);
    expect(perfilOticaSemGrupo.prospeccaoPorEmpresa.otica.ofertaCruzada).toBe(false);
    expect(perfilOticaSemGrupo.prospeccaoPorEmpresa.imobiliaria.permitida).toBe(false);
    expect(perfilOticaSemGrupo.prospeccaoPorEmpresa.construtora.permitida).toBe(false);

    // Simular lote (dry-run) não grava evento contato_ativo nem ativa quarentena
    const simulacao = await admin.clientes.prospeccao.executarCadencia({
      escopo: "todos_elegiveis",
      tamanhoLote: 25,
      empresaTipo: "imobiliaria",
      canal: "cadencia_guimaraes",
      modo: "simular",
      template: "video_tour_1min",
    });
    expect(simulacao.simulado).toBe(true);
    expect(simulacao.disparadosCount).toBe(2);

    // Tentar abordar individualmente o cliente da Ótica sem compartilhamento_grupo deve falhar no servidor
    await expect(
      admin.clientes.prospeccao.registrarAbordagem({
        pessoaId: cliOticaSemGrupo.pessoaId,
        empresaTipo: "imobiliaria",
        canal: "whatsapp_guimaraes",
      }),
    ).rejects.toThrow(/LGPD|compartilhamento no grupo/i);

    // Executar cadência autônoma dispara apenas para os elegíveis e grava evento contato_ativo real
    const resultadoCadencia = await admin.clientes.prospeccao.executarCadencia({
      escopo: "todos_elegiveis",
      tamanhoLote: 25,
      empresaTipo: "imobiliaria",
      canal: "cadencia_guimaraes",
    });
    expect(resultadoCadencia.disparadosCount).toBe(2);
    expect(resultadoCadencia.ignoradosSemConsentimento).toBe(1);
    expect(resultadoCadencia.restantesElegiveis).toBe(0);

    // Agora os 2 contatos abordados entraram na quarentena de 48h (respeitaLimiteContato)
    const diagPosCadencia = await admin.clientes.prospeccao.diagnostico({
      empresaTipo: "imobiliaria",
      filtroGovernanca: "todos",
      limite: 50,
    });
    expect(diagPosCadencia.governanca.elegiveisAgora).toBe(0);
    expect(diagPosCadencia.governanca.retidosLimiteContato).toBe(2);
    expect(diagPosCadencia.historicoCadencia.lotes).toHaveLength(1);
    expect(diagPosCadencia.historicoCadencia.lotes[0]?.totalDisparos).toBe(2);
    expect(diagPosCadencia.historicoCadencia.ultimasAbordagens).toHaveLength(2);

    // Tentar abordar novamente qualquer um dos 2 dentro das 48h deve ser bloqueado pelo servidor
    await expect(
      admin.clientes.prospeccao.registrarAbordagem({
        pessoaId: cliImobElegivel.pessoaId,
        empresaTipo: "imobiliaria",
      }),
    ).rejects.toThrow(/48h|limite de contatos/i);

    // Conceder compartilhamento_grupo ao primeiro cliente da Ótica torna-o elegível imediatamente
    await admin.clientes.prospeccao.definirConsentimento({
      pessoaId: cliOticaSemGrupo.pessoaId,
      finalidade: "compartilhamento_grupo",
      situacao: "concedido",
      baseLegal: "consentimento",
      canal: "painel_gestao",
    });
    const perfilLiberado = await admin.clientes.perfil({ pessoaId: cliOticaSemGrupo.pessoaId });
    expect(perfilLiberado.prospeccao.permitida).toBe(true);
    expect(perfilLiberado.prospeccao.ofertaCruzada).toBe(true);
    expect(perfilLiberado.prospeccao.finalidadeExigida).toBe("compartilhamento_grupo");

    // E o perfil de quem já recebeu disparo mostra o bloqueio de 48h e a linha do tempo com contato_ativo
    const perfilEmQuarentena = await admin.clientes.perfil({ pessoaId: cliOticaComGrupo.pessoaId });
    expect(perfilEmQuarentena.prospeccao.permitida).toBe(false);
    expect(perfilEmQuarentena.prospeccao.limiteContato.permitido).toBe(false);
    expect(perfilEmQuarentena.prospeccao.limiteContato.liberadoEm).toBeTruthy();
    expect(perfilEmQuarentena.linhaDoTempo.some((e) => e.tipo === "contato_ativo")).toBe(true);

    // Testar registro de atividade real de CRM (ligação e reunião/visita)
    const resAtividade = await admin.clientes.prospeccao.registrarAtividade({
      pessoaId: cliOticaSemGrupo.pessoaId,
      tipoAtividade: "reuniao_visita",
      desfecho: "visita_agendada",
      canal: "presencial",
      resumo: "Visita agendada para sábado às 10h no Residencial Solar das Águas com o corretor",
    });
    expect(resAtividade.ok).toBe(true);
    expect(resAtividade.tipoAtividade).toBe("reuniao_visita");

    // Verificar que a atividade aparece na linha do tempo da Ficha 360
    const perfilComAtividade = await admin.clientes.perfil({ pessoaId: cliOticaSemGrupo.pessoaId });
    expect(perfilComAtividade.linhaDoTempo.some((e) => Boolean(e.resumo?.includes("Visita agendada")))).toBe(true);

    // Testar atualização de consentimento em lote
    const resLoteConsentimento = await admin.clientes.prospeccao.atualizarConsentimentoLote({
      pessoaIds: [cliImobElegivel.pessoaId, cliOticaSemGrupo.pessoaId],
      finalidade: "marketing_proprio",
      situacao: "concedido",
      baseLegal: "consentimento",
      canal: "painel_lote",
    });
    expect(resLoteConsentimento.total).toBe(2);
    expect(resLoteConsentimento.sucesso).toBe(2);
    expect(resLoteConsentimento.falhas).toBe(0);
  });
});
