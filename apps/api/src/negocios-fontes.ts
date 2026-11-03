import { createHash } from "node:crypto";
import type { criarModuloConstrutora } from "@plataforma/mod-construtora";
import type { FonteNegocios, SinalNegocio } from "@plataforma/mod-crm";
import type { criarModuloImobiliaria } from "@plataforma/mod-imobiliaria";

type Carteira = Awaited<ReturnType<ReturnType<typeof criarModuloImobiliaria>["comercial"]["diagnosticoNegocios"]>>;
type Construtora = Awaited<ReturnType<ReturnType<typeof criarModuloConstrutora>["comercial"]["diagnosticoNegocios"]>>;
const hash = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex");
const normalizar = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
const centavos = (v: number | null | undefined) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 10_000_000_000 ? Math.round(v * 100) : undefined;
function linkFonte(s: string) {
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" || u.username || u.password) return null;
    u.hash = "";
    if (
      u.search &&
      !(
        u.hostname.endsWith(".gov.br") &&
        [...u.searchParams].every(
          ([k, v]) => ["id_projeto_investimento", "id", "ano", "sequencial"].includes(k) && /^[0-9.-]{1,60}$/.test(v),
        )
      )
    )
      u.search = "";
    return u.href;
  } catch {
    return null;
  }
}
export function sinaisCarteira(c: Carteira, pessoas: Map<string, string>, agora: string): FonteNegocios[] {
  const fontes = new Map<string, SinalNegocio[]>();
  const registrar = (fonte: string, s: SinalNegocio) => fontes.get(fonte)!.push(s);
  for (const id of ["imobiliaria_carteira", "imobiliaria_captacao", "imobiliaria_locacao", "imobiliaria_terrenos"])
    fontes.set(id, []);
  const grupos = new Map<string, { pedidos: Carteira["pedidos"]; pessoas: Set<string> }>();
  for (const l of c.pedidos) {
    const imovel = c.imoveis.find((i) => i.id === l.imovelId);
    const cidade = l.procura?.cidade ?? imovel?.cidade ?? "Cidade a confirmar";
    const base = {
      chave: l.id,
      titulo: `Revisar atendimento ${l.protocolo}`,
      descricao: "Conferir necessidade atual, condições e próxima ação do atendimento registrado.",
      cidade,
      referencia: `Atendimento ${l.protocolo}`,
      url: "/plataforma/pedidos",
      observadoEm: agora,
      versao: hash([l.atualizadoEm, l.status, l.compativeis, imovel?.atualizadoEm]),
      natureza: "demanda_propria" as const,
      pendencias: pessoas.has(l.id)
        ? []
        : ["Vincular o atendimento ao cadastro canônico antes de identificar o cliente."],
      ...(pessoas.get(l.id) ? { pessoaId: pessoas.get(l.id) } : {}),
    };
    if (["visita_agendada", "proposta"].includes(l.status))
      registrar("imobiliaria_carteira", {
        ...base,
        frente: "retomar_negociacao",
        titulo: `Retomar visita ou proposta ${l.protocolo}`,
        descricao:
          "Conferir andamento e registrar retorno, responsável e prazo. O status não comprova visita realizada ou venda.",
      });
    else if (l.tipo !== "anunciar")
      registrar("imobiliaria_carteira", {
        ...base,
        frente:
          imovel && ["sala_comercial", "barracao", "predio_comercial"].includes(imovel.tipo)
            ? "atender_empresa"
            : "recuperar_carteira",
      });
    if (l.anuncio?.finalidade === "aluguel")
      registrar("imobiliaria_locacao", {
        ...base,
        frente: "administrar_locacao",
        titulo: `Avaliar administração do anúncio ${l.protocolo}`,
        descricao:
          "Pedido próprio de anúncio para locação. Conferir titularidade, interesse e condições da administração; nenhuma contratação é presumida.",
      });
    if (
      l.procura &&
      !l.procura.textoLivre &&
      !l.compativeis.length &&
      pessoas.has(l.id) &&
      Date.parse(agora) - Date.parse(l.atualizadoEm) <= 30 * 86400000
    ) {
      const f = l.procura;
      const requisitos = {
        criteriosHash: f.criteriosHash,
        cidade: normalizar(cidade),
        bairros: f.bairros?.map(normalizar).sort(),
        tipos: f.tipos?.slice().sort(),
        finalidade: f.finalidade ?? "a_confirmar",
        precoMin: f.precoMin,
        precoMax: f.precoMax,
        quartosMin: f.quartosMin,
        areaMin: f.areaMin,
      };
      const k = hash(requisitos);
      const g = grupos.get(k) ?? { pedidos: [], pessoas: new Set<string>() };
      g.pedidos.push(l);
      g.pessoas.add(pessoas.get(l.id)!);
      grupos.set(k, g);
    }
  }
  for (const [k, g] of grupos)
    if (g.pessoas.size >= 2) {
      const f = g.pedidos[0]!.procura!;
      const requisitos = [
        f.bairros?.join(", "),
        f.tipos?.join(", "),
        f.finalidade,
        typeof f.precoMax === "number" ? `teto declarado R$ ${f.precoMax.toLocaleString("pt-BR")}` : null,
      ]
        .filter(Boolean)
        .join(" · ");
      registrar("imobiliaria_captacao", {
        chave: k,
        frente: "captar_demanda",
        titulo: `Captação para ${g.pessoas.size} clientes distintos`,
        descricao: `Procura sem correspondência no estoque próprio: ${requisitos}. Conferir atualidade do interesse e a oferta do grupo antes de captar.`,
        cidade: f.cidade ?? "Cidade a confirmar",
        referencia: "Procura própria com identidade canônica",
        url: "/plataforma/pedidos",
        observadoEm: agora,
        versao: hash([k, [...g.pessoas].sort(), g.pedidos.map((p) => p.atualizadoEm).sort()]),
        natureza: "demanda_propria",
        pendencias: ["Confirmar o interesse e a disponibilidade das ofertas do grupo."],
        clientesDistintos: g.pessoas.size,
      });
    }
  for (const i of c.imoveis)
    if (i.tipo === "terreno" && i.finalidades.includes("venda"))
      registrar("imobiliaria_terrenos", {
        chave: i.id,
        frente: "terreno_permuta",
        titulo: `Estudar terreno ${i.codigo}${i.aceitaPermuta ? " com permuta indicada" : ""}`,
        descricao:
          "Terreno anunciado no estoque próprio. Estudo depende de titularidade, parâmetros urbanísticos, ambiente, demanda e orçamento. Aceite de permuta não representa viabilidade ou acordo.",
        cidade: i.cidade,
        referencia: `Imóvel ${i.codigo}`,
        url: "/plataforma/imoveis",
        observadoEm: agora,
        versao: hash([i.atualizadoEm, i.precoVenda, i.aceitaPermuta]),
        natureza: "oferta_propria",
        pendencias: ["Estudo urbanístico, ambiental e econômico pendente de conferência."],
        ...(centavos(i.precoVenda) !== undefined
          ? { valorReferenciaCentavos: centavos(i.precoVenda), naturezaValor: "preco_anunciado" as const }
          : {}),
      });
  return [...fontes].map(([id, sinais]) => ({ id, disponivel: true, sinais, parcial: c.parcial }));
}
export function sinaisConstrutora(d: Construtora): FonteNegocios[] {
  const internos: SinalNegocio[] = [];
  const estoque: SinalNegocio[] = [];
  const hoje = d.observadoEm;
  for (const u of d.unidades) {
    const o = d.obras.find((o) => o.id === u.obraId);
    if (!o || o.status === "paralisada" || o.tipo !== "casa_venda" || u.status !== "disponivel") continue;
    estoque.push({
      chave: u.id,
      frente: "vender_unidade",
      titulo: `Preparar venda de unidade da obra ${o.codigo}`,
      descricao:
        "Unidade disponível no estoque da construtora. Identificar público interessado e conferir disponibilidade e condições antes da proposta.",
      cidade: o.cidade,
      referencia: `Unidade ${u.id}`,
      url: "/plataforma/construtora",
      observadoEm: hoje,
      versao: hash([u.atualizadaEm, u.precoTabelaCentavos]),
      natureza: "oferta_propria",
      pendencias: ["Identificar interessado e confirmar condições da unidade."],
      valorReferenciaCentavos: u.precoTabelaCentavos,
      naturezaValor: "preco_tabela",
    });
  }
  for (const o of d.obras)
    if (o.tipo === "encomenda" && o.status === "planejada")
      internos.push({
        chave: `obra:${o.id}`,
        frente: "obra_privada",
        titulo: `Preparar proposta da obra ${o.codigo}`,
        descricao:
          "Obra por encomenda registrada e ainda planejada. Conferir contrato existente, escopo, orçamento e capacidade antes de apresentar nova proposta.",
        cidade: o.cidade,
        referencia: `Obra ${o.codigo}`,
        url: "/plataforma/construtora",
        observadoEm: hoje,
        versao: hash([o.status, o.clientePessoaId]),
        natureza: "operacao_propria",
        pendencias: ["Conferir se a obra já possui contrato para evitar duplicidade comercial."],
        ...(o.clientePessoaId ? { pessoaId: o.clientePessoaId } : {}),
      });
  for (const p of d.propostas)
    if (p.status === "aberta") {
      const o = d.obras.find((o) => o.id === p.obraId);
      if (o)
        internos.push({
          chave: `proposta:${p.id}`,
          frente: "vender_unidade",
          titulo: `Acompanhar proposta da obra ${o.codigo}`,
          descricao:
            "Proposta aberta da construtora. Conferir interesse e condições; aprovação de proposta não é assinatura de contrato nem recebimento.",
          cidade: o.cidade,
          referencia: `Proposta ${p.id}`,
          url: "/plataforma/construtora",
          observadoEm: hoje,
          versao: hash([p.status, p.decididaEm, p.valorCentavos]),
          natureza: "demanda_propria",
          pendencias: [],
          pessoaId: p.pessoaId,
          valorReferenciaCentavos: p.valorCentavos,
          naturezaValor: "preco_tabela",
        });
    }
  for (const op of d.operacao) {
    const o = d.obras.find((o) => o.id === op.obraId);
    if (!o || !(op.recebimentosSemDocumento > 0 || (op.consumoOrcamentoPct ?? 0) > 100)) continue;
    internos.push({
      chave: `margem:${o.id}`,
      frente: "margem_obra",
      titulo: `Revisar custos da obra ${o.codigo}`,
      descricao: `${op.recebimentosSemDocumento} compras recebidas sem documento; consumo documentado do orçamento ${op.consumoOrcamentoPct === null ? "não calculado" : `${op.consumoOrcamentoPct}%`}. Conferir compromissos e custos antes de afirmar economia.`,
      cidade: o.cidade,
      referencia: `Operação da obra ${o.codigo}`,
      url: "/plataforma/construtora/suprimentos",
      observadoEm: hoje,
      versao: hash(op),
      natureza: "operacao_propria",
      pendencias: ["Economia depende de comparação documentada; não é receita de venda."],
      ...(op.orcamentoCentavos !== null
        ? { valorReferenciaCentavos: op.orcamentoCentavos, naturezaValor: "orcamento" as const }
        : {}),
    });
  }
  const privados: SinalNegocio[] = [];
  for (const p of d.projetosPrivados ?? []) {
    if (/conclu[ií]d|entregue|cancelad|arquivad/i.test(p.etapa)) continue;
    const url = linkFonte(p.fonteUrl);
    if (!url) continue;
    privados.push({
      chave: p.id,
      frente: p.origem === "proprio" ? "obra_privada" : "servico_complementar",
      titulo: `Avaliar projeto ${p.nome}`.slice(0, 180),
      descricao: `Projeto ${p.origem} registrado em dossiê da empresa, etapa declarada: ${p.etapa}. Conferir escopo, direitos de acesso e demanda disponível antes da proposta; a referência não presume contratação.`,
      cidade: p.cidade,
      referencia: `Dossiê ${p.id}`,
      url,
      // A referência tem só o dia: início do dia em MT, sem inventar uma hora futura na madrugada.
      observadoEm: new Date(`${p.referencia}T00:00:00-04:00`).toISOString(),
      versao: hash([p.revisao, p.etapa, p.referencia]),
      natureza: "referencia_privada",
      pendencias: ["Conferir documentos e interesse atual do responsável pelo projeto."],
    });
  }
  const fontes: FonteNegocios[] = [
    { id: "construtora_projetos_privados", disponivel: true, sinais: privados },
    { id: "construtora_estoque", disponivel: true, sinais: estoque },
    { id: "construtora_operacao", disponivel: true, sinais: internos },
  ];
  for (const id of ["pncp", "obrasgov", "contratos", "pca", "transferegov"] as const) {
    const fonte = d.sinais.fontes.find((f) => f.id === id);
    const disponivel = !!fonte?.coletadoEm && fonte.estado === "sucesso" && !fonte.desatualizada;
    const sinais: SinalNegocio[] = [];
    if (disponivel && id === "pncp")
      for (const e of d.sinais.editais) {
        const url = linkFonte(e.url);
        if (!url) continue;
        sinais.push({
          chave: e.id,
          frente: "licitacao",
          titulo: e.objeto.slice(0, 180),
          descricao: `Edital de ${e.orgao}. Conferir objeto, prazo, retificações, documentação e capacidade antes de decidir participar.`,
          cidade: e.cidade,
          referencia: `Edital PNCP ${e.id}`,
          url,
          observadoEm: fonte!.coletadoEm!,
          versao: hash(e),
          natureza: "referencia_publica",
          pendencias: ["Habilitação, capacidade e custo de participação precisam ser conferidos."],
          prazoFonte: e.encerraEm.slice(0, 10),
          prazoFonteEm: new Date(e.encerraEm).toISOString(),
          ...(centavos(e.valorEstimado) !== undefined
            ? { valorReferenciaCentavos: centavos(e.valorEstimado), naturezaValor: "estimativa_publica" as const }
            : {}),
        });
      }
    if (disponivel && id !== "pncp")
      for (const p of d.sinais.projetos.filter((p) => p.fonte === id)) {
        const url = linkFonte(p.url);
        if (!url || !p.municipios.length) continue;
        const planejamento = id === "pca" || id === "transferegov";
        sinais.push({
          chave: p.id,
          frente: planejamento ? "planejamento_publico" : "servico_complementar",
          titulo: p.objeto.slice(0, 180),
          descricao: `${p.orgao} · situação declarada: ${p.etapa}. ${planejamento ? "Planejamento não é edital aberto nem contratação garantida." : "Projeto ou contrato já identificado: investigar escopo, execução e eventual demanda complementar; não presume serviço disponível."}`,
          cidade: p.municipios
            .map((m) => m.cidade)
            .join(", ")
            .slice(0, 100),
          referencia: `${id} ${p.id}`,
          url,
          observadoEm: p.observadoEm ?? fonte!.coletadoEm!,
          versao: hash({ ...p, observadoEm: undefined }),
          natureza: "referencia_publica",
          pendencias: ["Confirmar atualidade, demanda acessível e forma de contratação."],
          ...(centavos(p.valor) !== undefined
            ? { valorReferenciaCentavos: centavos(p.valor), naturezaValor: "estimativa_publica" as const }
            : {}),
        });
      }
    fontes.push({ id: `construtora_${id}`, disponivel, sinais, parcial: fonte?.parcial ?? false });
  }
  return fontes;
}
