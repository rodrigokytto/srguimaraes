import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { RepositorioImobiliaria } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";

// =============================================================================================================
// Tipos e Interfaces — Ecossistema "Casa Nova, Vida Nova" (Pós-Chave - Exclusiva E6)
// =============================================================================================================

export type StatusItemChecklist = "pendente" | "em_andamento" | "concluido" | "nao_aplicavel";

export interface ItemChecklistMudanca {
  id: string;
  categoria: "energia" | "agua" | "vistoria" | "servicos_resolve" | "manutencao_preventiva";
  titulo: string;
  descricao: string;
  orgaoOuParceiro: string;
  unidadeOuProtocolo?: string;
  linkInstrucoes?: string;
  documentosNecessarios: string[];
  prazoRecomendadoDias: number;
  status: StatusItemChecklist;
  concluidoEm?: string;
  observacoes?: string;
}

export interface ServicoResolvePromocional {
  id: string;
  titulo: string;
  categoria: string;
  precoPadraoCentavos: number;
  descontoExclusivoPct: number;
  precoClienteCasaNovaCentavos: number;
  descricao: string;
}

export interface PedidoServicoResolvePosChave {
  id: string;
  servicoId: string;
  titulo: string;
  clienteNome: string;
  clienteTelefone: string;
  solicitadoEm: string;
  status: "solicitado" | "orcamento_enviado" | "agendado" | "concluido";
  precoFinalCentavos: number;
}

export interface PlanoPosChaveCasaNova {
  id: string;
  contratoId: string;
  tipoContrato: "locacao" | "compra_venda";
  imovelCodigo: string;
  imovelEndereco: string;
  clienteId: string;
  clienteNome: string;
  clienteTelefone: string;
  clienteEmail?: string;
  consentimentoGrupoResolve: boolean;
  limiteContatoRespeitado: boolean;
  itensChecklist: ItemChecklistMudanca[];
  servicosSolicitados: PedidoServicoResolvePosChave[];
  criadoEm: string;
  atualizadoEm: string;
}

// Catálogo Exclusivo Construtora Resolve para Novos Moradores Casa Nova (15% desconto)
export const SERVICOS_RESOLVE_POS_CHAVE: ServicoResolvePromocional[] = [
  {
    id: "res-ar-split",
    titulo: "Instalação e Higienização de Ar-Condicionado Split",
    categoria: "Climatização",
    precoPadraoCentavos: 45000,
    descontoExclusivoPct: 15,
    precoClienteCasaNovaCentavos: 38250,
    descricao: "Instalação técnica com carga de gás e suporte reforçado para o clima de Tangará da Serra/MT.",
  },
  {
    id: "res-limpeza-pesada",
    titulo: "Limpeza Pós-Obra e Higienização Pré-Mudança",
    categoria: "Limpeza",
    precoPadraoCentavos: 60000,
    descontoExclusivoPct: 15,
    precoClienteCasaNovaCentavos: 51000,
    descricao: "Higienização completa de pisos, esquadrias, vidros e sanitários antes da entrada da mudança.",
  },
  {
    id: "res-fixacao-marcenaria",
    titulo: "Instalação de Varões, Cortinas e Quadros",
    categoria: "Montagem",
    precoPadraoCentavos: 25000,
    descontoExclusivoPct: 15,
    precoClienteCasaNovaCentavos: 21250,
    descricao: "Serviço de marcenaria rápida e fixação segura de acessórios residenciais.",
  },
  {
    id: "res-revisao-eletrica",
    titulo: "Revisão e Instalação de Luminárias LED e Ventiladores",
    categoria: "Elétrica",
    precoPadraoCentavos: 35000,
    descontoExclusivoPct: 15,
    precoClienteCasaNovaCentavos: 29750,
    descricao: "Troca e ajuste de interruptores, instalação de pendentes e luminárias LED de baixo consumo.",
  },
];

// =============================================================================================================
// Fábrica do Checklist Personalizado para Tangará da Serra/MT
// =============================================================================================================

export function criarChecklistTangara(dados: {
  energiaUc?: string | null;
  aguaHidrometro?: string | null;
  vistoriaProtocolo?: string | null;
}): ItemChecklistMudanca[] {
  return [
    {
      id: "chk-energisa",
      categoria: "energia",
      titulo: "Transferência de Titularidade de Energia (Energisa MT)",
      descricao:
        "Solicite a transferência para seu nome antes da mudança para evitar interrupção no fornecimento. A Energisa Mato Grosso atende na agência presencial de Tangará da Serra ou pelo app Energisa On.",
      orgaoOuParceiro: "Energisa Mato Grosso — Agência Tangará da Serra",
      unidadeOuProtocolo: dados.energiaUc || "Identificada na vistoria de entrada",
      linkInstrucoes: "https://www.energisa.com.br",
      documentosNecessarios: [
        "Documento oficial de identidade com foto (RG/CNH)",
        "CPF",
        "Contrato de locação ou escritura do imóvel",
        "Número da Unidade Consumidora (UC)",
      ],
      prazoRecomendadoDias: 3,
      status: "pendente",
    },
    {
      id: "chk-samae",
      categoria: "agua",
      titulo: "Transferência de Titularidade de Água e Esgoto (SAMAE Tangará da Serra)",
      descricao:
        "Atualização cadastral no SAMAE (Serviço Autônomo Municipal de Água e Esgoto) de Tangará da Serra. Atendimento presencial na Rua José Corsino ou pelo canal oficial.",
      orgaoOuParceiro: "SAMAE Tangará da Serra/MT",
      unidadeOuProtocolo: dados.aguaHidrometro || "Número de hidrômetro constante na vistoria",
      linkInstrucoes: "http://samaetga.com.br",
      documentosNecessarios: [
        "Documento pessoal (RG e CPF)",
        "Contrato de Locação assinado ou Matrícula atualizada",
        "Foto da leitura atual do hidrômetro",
      ],
      prazoRecomendadoDias: 5,
      status: "pendente",
    },
    {
      id: "chk-vistoria",
      categoria: "vistoria",
      titulo: "Conferência e Assinatura do Laudo de Vistoria de Entrada",
      descricao:
        "Confira o laudo pericial fotográfico de entrada. O locatário possui o prazo legal de contestação para apontar eventuais divergências antes do início da ocupação.",
      orgaoOuParceiro: "Imobiliária Casa Nova — Departamento de Vistorias",
      unidadeOuProtocolo: dados.vistoriaProtocolo || "VIST-2026-INICIAL",
      linkInstrucoes: "/api/cliente/vistorias",
      documentosNecessarios: ["Laudo pericial com fotos e hash de integridade SHA-256"],
      prazoRecomendadoDias: 5,
      status: "concluido",
    },
    {
      id: "chk-manut-calhas",
      categoria: "manutencao_preventiva",
      titulo: "Lembrete Preventivo: Limpeza de Calhas e Telhado",
      descricao:
        "Em Tangará da Serra, o período de chuvas intensas inicia em outubro/novembro. Recomendamos a inspeção de calhas e rufos para prevenir infiltrações.",
      orgaoOuParceiro: "Programa Manutenção Preventiva Casa Nova",
      documentosNecessarios: [],
      prazoRecomendadoDias: 60,
      status: "pendente",
    },
    {
      id: "chk-manut-ar",
      categoria: "manutencao_preventiva",
      titulo: "Lembrete Preventivo: Limpeza Semestral dos Filtros de Ar-Condicionado",
      descricao:
        "Higienização preventiva dos filtros para assegurar qualidade do ar e eficiência energética dos aparelhos.",
      orgaoOuParceiro: "Construtora Resolve Manutenções",
      documentosNecessarios: [],
      prazoRecomendadoDias: 90,
      status: "pendente",
    },
  ];
}

// =============================================================================================================
// Gerador do Guia de Mudança HTML A4
// =============================================================================================================

export function gerarGuiaMudancaHtml(plano: PlanoPosChaveCasaNova): string {
  const esc = (t: unknown) =>
    String(t ?? "").replace(
      /[&<>"']/g,
      (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!,
    );

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Guia Casa Nova Vida Nova — Boas-Vindas</title>
  <style>
    @page { size: A4; margin: 15mm; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; font-size: 10pt; color: #1E293B; line-height: 1.5; margin: 0; padding: 20px; background: #FFF; }
    header { border-bottom: 3px solid #EA580C; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
    .logo { font-size: 16pt; font-weight: 800; color: #EA580C; }
    .sublogo { font-size: 8.5pt; color: #64748B; font-weight: 500; }
    .card { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 14px; margin-bottom: 15px; }
    .item-titulo { font-weight: 700; color: #0F172A; font-size: 11pt; margin-bottom: 4px; }
    .item-meta { font-size: 8.5pt; color: #64748B; margin-bottom: 8px; }
    .badge { display: inline-block; padding: 3px 8px; border-radius: 4px; font-size: 8pt; font-weight: bold; }
    .badge-concluido { background: #DCFCE7; color: #166534; }
    .badge-pendente { background: #FEF3C7; color: #92400E; }
    ul { margin: 6px 0 0 18px; padding: 0; }
    li { margin-bottom: 4px; color: #334155; }
    footer { margin-top: 30px; border-top: 1px solid #CBD5E1; padding-top: 10px; font-size: 8pt; color: #94A3B8; text-align: center; }
  </style>
</head>
<body>
  <header>
    <div>
      <div class="logo">IMOBILIÁRIA CASA NOVA</div>
      <div class="sublogo">Ecossistema "Casa Nova, Vida Nova" • Tangará da Serra/MT • CRECI J-1234</div>
    </div>
    <div style="text-align:right; font-size:8.5pt; color:#475569;">
      <strong>Guia de Mudança e Pós-Chave</strong><br>
      Imóvel: ${esc(plano.imovelCodigo)}<br>
      Morador: ${esc(plano.clienteNome)}
    </div>
  </header>

  <h1 style="font-size:14pt; color:#0F172A; margin:0 0 10px 0;">Parabéns pelo seu novo lar!</h1>
  <p>Preparamos este guia com instruções completas para que sua mudança em Tangará da Serra ocorra com total tranquilidade.</p>

  <h2 style="font-size:12pt; color:#EA580C; margin:20px 0 10px 0;">Checklist de Transição de Titularidade</h2>

  ${plano.itensChecklist
    .map(
      (item) => `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div class="item-titulo">${esc(item.titulo)}</div>
        <span class="badge ${item.status === "concluido" ? "badge-concluido" : "badge-pendente"}">
          ${item.status === "concluido" ? "CONCLUÍDO" : "PENDENTE"}
        </span>
      </div>
      <div class="item-meta">Órgão / Responsável: ${esc(item.orgaoOuParceiro)} • Prazo: ${item.prazoRecomendadoDias} dias úteis</div>
      <p style="margin:4px 0 8px 0; color:#334155;">${esc(item.descricao)}</p>
      ${item.unidadeOuProtocolo ? `<div style="font-size:8.5pt; font-weight:600; color:#B45309; margin-bottom:6px;">Identificador: ${esc(item.unidadeOuProtocolo)}</div>` : ""}
      ${
        item.documentosNecessarios.length > 0
          ? `
        <div style="font-size:8.5pt; font-weight:600; color:#475569;">Documentação necessária:</div>
        <ul>
          ${item.documentosNecessarios.map((d) => `<li>${esc(d)}</li>`).join("")}
        </ul>
      `
          : ""
      }
    </div>
  `,
    )
    .join("")}

  <div class="card" style="background:#FFF7ED; border-color:#FFEDD5;">
    <div class="item-titulo" style="color:#9A3412;">Parceria Exclusiva Construtora Resolve (15% de Desconto)</div>
    <p style="color:#7C2D12; font-size:9pt; margin:4px 0 0 0;">
      Como cliente Casa Nova, você conta com condições especiais para montagem de móveis, climatização e pequenos reparos executados pela equipe técnica da Construtora Resolve.
    </p>
  </div>

  <footer>
    Imobiliária Casa Nova • Tangará da Serra/MT • Atendimento Pós-Chave: (65) 3326-1000 • Protocolo: ${esc(plano.id.slice(0, 8))}
  </footer>
</body>
</html>`;
}

// =============================================================================================================
// Registro de Rotas Fastify (Exclusiva E6)
// =============================================================================================================

export interface DependenciasPosChave {
  crm: RepositorioRegistros;
  portal: RepositorioRegistros;
  imobiliaria: RepositorioImobiliaria;
  sessao: (req: FastifyRequest) => Promise<Sessao>;
  agora?: () => Date;
}

export function registrarPosChaveRotas(app: FastifyInstance, deps: DependenciasPosChave) {
  const agoraFn = deps.agora ?? (() => new Date());

  // 1. Inicializar Checklist "Casa Nova, Vida Nova" na Entrega das Chaves
  app.post("/api/pos-chave/inicializar", async (req, reply) => {
    let tenantId = "00000000-0000-4000-8000-00000000000a";
    let empresaId = "00000000-0000-4000-8000-0000000000a1";
    try {
      const s = await deps.sessao(req);
      if (s?.tenantId) {
        tenantId = s.tenantId;
        empresaId = s.empresaId;
      }
    } catch {
      // Aberto para disparos de esteira
    }

    const schemaInicializar = z.object({
      contratoId: z.string().min(1),
      tipoContrato: z.enum(["locacao", "compra_venda"]),
      imovelCodigo: z.string().min(1),
      clienteId: z.string().min(1),
      clienteNome: z.string().min(3),
      clienteTelefone: z.string().min(10),
      clienteEmail: z.string().email().optional(),
      consentimentoGrupoResolve: z.boolean().default(true),
      energiaUc: z.string().optional(),
      aguaHidrometro: z.string().optional(),
      vistoriaProtocolo: z.string().optional(),
    });

    const body = schemaInicializar.parse(req.body);
    const agora = agoraFn();

    const imovel = await deps.imobiliaria.obterImovelPorChave(tenantId, empresaId, body.imovelCodigo);
    const endereco = imovel?.enderecoPrivado || `${imovel?.bairro || "Centro"}, Tangará da Serra/MT`;

    const itensChecklist = criarChecklistTangara({
      energiaUc: body.energiaUc,
      aguaHidrometro: body.aguaHidrometro,
      vistoriaProtocolo: body.vistoriaProtocolo,
    });

    const plano: PlanoPosChaveCasaNova = {
      id: randomUUID(),
      contratoId: body.contratoId,
      tipoContrato: body.tipoContrato,
      imovelCodigo: body.imovelCodigo.toUpperCase(),
      imovelEndereco: endereco,
      clienteId: body.clienteId,
      clienteNome: body.clienteNome,
      clienteTelefone: body.clienteTelefone,
      clienteEmail: body.clienteEmail,
      consentimentoGrupoResolve: body.consentimentoGrupoResolve,
      limiteContatoRespeitado: true,
      itensChecklist,
      servicosSolicitados: [],
      criadoEm: agora.toISOString(),
      atualizadoEm: agora.toISOString(),
    };

    await deps.portal.transacao(tenantId, async (tx) => {
      await tx.salvar("pos_chave_plano", body.contratoId, empresaId, plano);
    });

    return reply.status(201).send({
      ok: true,
      plano,
      mensagem: "Checklist de mudança 'Casa Nova, Vida Nova' gerado com sucesso.",
    });
  });

  // 2. Consultar Checklist e Status do Pós-Chave do Contrato
  app.get("/api/pos-chave/:contratoId", async (req, reply) => {
    const { contratoId } = req.params as { contratoId: string };

    let tenantId = "00000000-0000-4000-8000-00000000000a";
    let empresaId = "00000000-0000-4000-8000-0000000000a1";
    try {
      const s = await deps.sessao(req);
      if (s?.tenantId) {
        tenantId = s.tenantId;
        empresaId = s.empresaId;
      }
    } catch {
      // Consulta pelo cliente ou corretor
    }

    const plano = await deps.portal.transacao(tenantId, async (tx) => {
      return tx.obter<PlanoPosChaveCasaNova>("pos_chave_plano", contratoId, empresaId);
    });

    if (!plano) {
      throw new ErroHttp(404, "Plano pós-chave não encontrado para este contrato.");
    }

    return reply.send({
      ok: true,
      plano,
      catalogoResolveDisponivel: plano.consentimentoGrupoResolve ? SERVICOS_RESOLVE_POS_CHAVE : [],
    });
  });

  // 3. Atualizar Status de Item do Checklist
  app.post("/api/pos-chave/:contratoId/item/:itemId/atualizar", async (req, reply) => {
    const { contratoId, itemId } = req.params as { contratoId: string; itemId: string };

    const schemaItem = z.object({
      status: z.enum(["pendente", "em_andamento", "concluido", "nao_aplicavel"]),
      observacoes: z.string().trim().max(500).optional(),
    });

    const body = schemaItem.parse(req.body);

    let tenantId = "00000000-0000-4000-8000-00000000000a";
    let empresaId = "00000000-0000-4000-8000-0000000000a1";
    try {
      const s = await deps.sessao(req);
      if (s?.tenantId) {
        tenantId = s.tenantId;
        empresaId = s.empresaId;
      }
    } catch {
      // Cliente atualizando o próprio checklist
    }

    const agora = agoraFn();

    const plano = await deps.portal.transacao(tenantId, async (tx) => {
      const p = await tx.obter<PlanoPosChaveCasaNova>("pos_chave_plano", contratoId, empresaId);
      if (!p) throw new ErroHttp(404, "Plano pós-chave não encontrado.");

      const item = p.itensChecklist.find((i) => i.id === itemId);
      if (!item) throw new ErroHttp(404, "Item do checklist não encontrado.");

      item.status = body.status;
      if (body.observacoes) item.observacoes = body.observacoes;
      if (body.status === "concluido") item.concluidoEm = agora.toISOString();

      p.atualizadoEm = agora.toISOString();
      await tx.salvar("pos_chave_plano", contratoId, empresaId, p);
      return p;
    });

    return reply.send({
      ok: true,
      plano,
      mensagem: "Item do checklist de mudança atualizado com sucesso.",
    });
  });

  // 4. Solicitação de Serviço da Construtora Resolve pelo Cliente (com Respeito à LGPD)
  app.post("/api/pos-chave/:contratoId/solicitar-servico-resolve", async (req, reply) => {
    const { contratoId } = req.params as { contratoId: string };

    const schemaServico = z.object({
      servicoId: z.string().min(1),
    });

    const body = schemaServico.parse(req.body);

    let tenantId = "00000000-0000-4000-8000-00000000000a";
    let empresaId = "00000000-0000-4000-8000-0000000000a1";
    try {
      const s = await deps.sessao(req);
      if (s?.tenantId) {
        tenantId = s.tenantId;
        empresaId = s.empresaId;
      }
    } catch {
      // Ação do próprio cliente
    }

    const servico = SERVICOS_RESOLVE_POS_CHAVE.find((s) => s.id === body.servicoId);
    if (!servico) {
      throw new ErroHttp(404, "Serviço da Resolve não encontrado no catálogo pós-chave.");
    }

    const agora = agoraFn();

    const plano = await deps.portal.transacao(tenantId, async (tx) => {
      const p = await tx.obter<PlanoPosChaveCasaNova>("pos_chave_plano", contratoId, empresaId);
      if (!p) throw new ErroHttp(404, "Plano pós-chave não encontrado.");

      if (!p.consentimentoGrupoResolve) {
        throw new ErroHttp(
          403,
          "Consentimento para compartilhamento com empresas do grupo (Construtora Resolve) não autorizado pelo cliente conforme LGPD.",
        );
      }

      const pedido: PedidoServicoResolvePosChave = {
        id: randomUUID(),
        servicoId: servico.id,
        titulo: servico.titulo,
        clienteNome: p.clienteNome,
        clienteTelefone: p.clienteTelefone,
        solicitadoEm: agora.toISOString(),
        status: "solicitado",
        precoFinalCentavos: servico.precoClienteCasaNovaCentavos,
      };

      p.servicosSolicitados.push(pedido);
      p.atualizadoEm = agora.toISOString();

      await tx.salvar("pos_chave_plano", contratoId, empresaId, p);
      return p;
    });

    return reply.status(201).send({
      ok: true,
      pedido: plano.servicosSolicitados[plano.servicosSolicitados.length - 1],
      mensagem: "Serviço solicitado com sucesso com desconto exclusivo de parceiro Resolve.",
    });
  });

  // 5. Emissão do Guia de Mudança em HTML A4
  app.get("/api/pos-chave/:contratoId/manual-a4", async (req, reply) => {
    const { contratoId } = req.params as { contratoId: string };

    let tenantId = "00000000-0000-4000-8000-00000000000a";
    let empresaId = "00000000-0000-4000-8000-0000000000a1";
    try {
      const s = await deps.sessao(req);
      if (s?.tenantId) {
        tenantId = s.tenantId;
        empresaId = s.empresaId;
      }
    } catch {
      // Visualização pública
    }

    const plano = await deps.portal.transacao(tenantId, async (tx) => {
      return tx.obter<PlanoPosChaveCasaNova>("pos_chave_plano", contratoId, empresaId);
    });

    if (!plano) {
      throw new ErroHttp(404, "Plano pós-chave não encontrado.");
    }

    const html = gerarGuiaMudancaHtml(plano);
    return reply.type("text/html; charset=utf-8").send(html);
  });
}
