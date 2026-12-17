/**
 * Nova Agenda Profissional do Grupo Guimarães & Guimaraes (Estilo Google Agenda & Barbearia Dino).
 * Visões por Dia (grid horária), Semana, Mês e Por Equipe (Corretores, Engenheiros, Especialistas).
 * Cobertura multi-negócios: Imobiliária, Construtora, Ótica e TV/Mídia.
 * Fuso horário: Tangará da Serra / Cuiabá (UTC-4).
 */

import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import { z } from "zod";
import { normalizarTenantUuid } from "./repositorio-helper.ts";

export const businessAgendaSchema = z.enum(["imobiliaria", "construtora", "otica", "tv"]);
export type BusinessAgenda = z.infer<typeof businessAgendaSchema>;

export const statusCompromissoSchema = z.enum(["agendado", "confirmado", "em_andamento", "concluido", "cancelado"]);
export type StatusCompromisso = z.infer<typeof statusCompromissoSchema>;

export const compromissoAgendaSchema = z.object({
  id: z.string(),
  titulo: z.string(),
  business: businessAgendaSchema,
  categoria: z.string(), // ex: visita_imovel, vistoria_obra, concretagem, optometria, gravacao_drone
  inicio: z.string(), // formato ISO YYYY-MM-DDTHH:mm:ss
  fim: z.string(),
  dia: z.string(), // YYYY-MM-DD
  responsavel: z.object({
    id: z.string(),
    nome: z.string(),
    cargo: z.string(),
    equipe: z.enum(["corretores", "engenharia", "otica", "midia"]),
    avatar: z.string().optional(),
    cor: z.string().optional(),
  }),
  clienteOuFornecedor: z
    .object({
      nome: z.string(),
      telefone: z.string().optional(),
      documento: z.string().optional(),
      tipo: z.enum(["cliente", "fornecedor", "empreiteiro", "paciente"]).optional(),
    })
    .optional(),
  local: z.string(),
  status: statusCompromissoSchema,
  observacoes: z.string().optional(),
  lembreteMinutosAntes: z.number().optional(),
  corTag: z.string().optional(),
});
export type CompromissoAgenda = z.infer<typeof compromissoAgendaSchema>;

export class AgendaGoogleGrupoService {
  private static repo: RepositorioRegistros = new RegistrosMemoria();
  private static barramento: BarramentoEventos | null = null;

  static configurar(repo: RepositorioRegistros | null, barramento?: BarramentoEventos | null): void {
    if (repo) {
      AgendaGoogleGrupoService.repo = repo;
    }
    AgendaGoogleGrupoService.barramento = barramento ?? null;
  }

  static async popularDemonstracao(tenantId: string): Promise<CompromissoAgenda[]> {
    const tUuid = normalizarTenantUuid(tenantId);
    const existentes = await AgendaGoogleGrupoService.repo.transacao(tUuid, async (tx) =>
      tx.listar<CompromissoAgenda>("agenda_compromisso_grupo"),
    );
    if (existentes.length > 0) return existentes;

    // Gerar compromissos em torno da data atual
    const d = new Date();
    const dia0 = d.toISOString().slice(0, 10);

    // Dia seguinte
    const dAmanha = new Date(Date.now() + 86400000);
    const diaAmanha = dAmanha.toISOString().slice(0, 10);

    // Dia depois de amanhã
    const dDepois = new Date(Date.now() + 86400000 * 2);
    const diaDepois = dDepois.toISOString().slice(0, 10);

    const compromissosIniciais: CompromissoAgenda[] = [
      {
        id: "AG-2026-001",
        titulo: "Visita com Cliente - Casa 12 Residencial Tarumã",
        business: "imobiliaria",
        categoria: "visita_imovel",
        inicio: `${dia0}T08:30:00`,
        fim: `${dia0}T09:30:00`,
        dia: dia0,
        responsavel: {
          id: "USR-01",
          nome: "Mariana Lemos",
          cargo: "Corretora de Alto Padrão",
          equipe: "corretores",
          cor: "#0080A9",
        },
        clienteOuFornecedor: {
          nome: "Dr. Marcelo Castilho",
          telefone: "(65) 99988-1234",
          tipo: "cliente",
        },
        local: "Residencial Tarumã - Casa 12, Tangará da Serra - MT",
        status: "confirmado",
        observacoes: "Cliente interessado no financiamento direto com a construtora.",
        corTag: "#0080A9",
      },
      {
        id: "AG-2026-002",
        titulo: "Vistoria Técnica de Concretagem da Laje 02",
        business: "construtora",
        categoria: "concretagem",
        inicio: `${dia0}T10:00:00`,
        fim: `${dia0}T12:00:00`,
        dia: dia0,
        responsavel: {
          id: "USR-02",
          nome: "Eng. Ricardo Silveira",
          cargo: "Engenheiro Residente",
          equipe: "engenharia",
          cor: "#E65100",
        },
        clienteOuFornecedor: {
          nome: "Usina Parecis de Concreto",
          telefone: "(65) 3326-8800",
          tipo: "fornecedor",
        },
        local: "Canteiro Residencial Tarumã, Rua dos Ipês 450",
        status: "agendado",
        observacoes: "Chegada dos 4 caminhões betoneira com 32m³ de concreto Fck 30 MPa.",
        corTag: "#E65100",
      },
      {
        id: "AG-2026-003",
        titulo: "Exame de Optometria Computadorizada",
        business: "otica",
        categoria: "optometria",
        inicio: `${dia0}T14:00:00`,
        fim: `${dia0}T14:45:00`,
        dia: dia0,
        responsavel: {
          id: "USR-03",
          nome: "Dra. Amanda Peixoto",
          cargo: "Optometrista Responsável",
          equipe: "otica",
          cor: "#2E7D32",
        },
        clienteOuFornecedor: {
          nome: "Sra. Helena Meireles",
          telefone: "(65) 99877-3321",
          tipo: "paciente",
        },
        local: "Ótica Guimarães - Matriz Tangará (Av. Brasil, 820)",
        status: "confirmado",
        observacoes: "Prescrição de lentes multifocais digitais antirreflexo.",
        corTag: "#2E7D32",
      },
      {
        id: "AG-2026-004",
        titulo: "Gravação Aérea com Drone 4K do Canteiro",
        business: "tv",
        categoria: "gravacao_drone",
        inicio: `${dia0}T16:00:00`,
        fim: `${dia0}T17:30:00`,
        dia: dia0,
        responsavel: {
          id: "USR-04",
          nome: "Lucas FilmMaker",
          cargo: "Produtor Audiovisual",
          equipe: "midia",
          cor: "#6A1B9A",
        },
        clienteOuFornecedor: {
          nome: "Equipe de Marketing Guimarães",
          tipo: "cliente",
        },
        local: "Canteiro Jardim São Paulo - Lote 08, Tangará da Serra",
        status: "confirmado",
        observacoes: "Captação da tomada pôr-do-sol para o Estúdio de Vídeos de Engenharia.",
        corTag: "#6A1B9A",
      },
      {
        id: "AG-2026-005",
        titulo: "Medição de Empreiteiro e Fechamento Quinzenal",
        business: "construtora",
        categoria: "medicao_empreiteiro",
        inicio: `${diaAmanha}T09:00:00`,
        fim: `${diaAmanha}T11:00:00`,
        dia: diaAmanha,
        responsavel: {
          id: "USR-02",
          nome: "Eng. Ricardo Silveira",
          cargo: "Engenheiro Residente",
          equipe: "engenharia",
          cor: "#E65100",
        },
        clienteOuFornecedor: {
          nome: "Empreiteira Silva & Filhos",
          telefone: "(65) 99234-5566",
          tipo: "empreiteiro",
        },
        local: "Jardim São Paulo - Lote 08",
        status: "agendado",
        observacoes: "Conferência física das alvenarias do 2º pavimento.",
        corTag: "#E65100",
      },
      {
        id: "AG-2026-006",
        titulo: "Reunião de Fechamento de Venda e Assinatura",
        business: "imobiliaria",
        categoria: "reuniao_fechamento",
        inicio: `${diaAmanha}T14:30:00`,
        fim: `${diaAmanha}T16:00:00`,
        dia: diaAmanha,
        responsavel: {
          id: "USR-05",
          nome: "Carlos Mendes",
          cargo: "Corretor Associado",
          equipe: "corretores",
          cor: "#0080A9",
        },
        clienteOuFornecedor: {
          nome: "Eng. Fernando Albuquerque",
          telefone: "(65) 99912-7890",
          tipo: "cliente",
        },
        local: "Sala de Negócios Guimaraes Imóveis, Centro Tangará",
        status: "confirmado",
        observacoes: "Assinatura digital da minuta gerada na Central de Contratos.",
        corTag: "#0080A9",
      },
      {
        id: "AG-2026-007",
        titulo: "Entrega de Armações de Grife e Lentes Zeiss",
        business: "otica",
        categoria: "entrega_laboratorio",
        inicio: `${diaDepois}T11:00:00`,
        fim: `${diaDepois}T11:30:00`,
        dia: diaDepois,
        responsavel: {
          id: "USR-03",
          nome: "Dra. Amanda Peixoto",
          cargo: "Optometrista Responsável",
          equipe: "otica",
          cor: "#2E7D32",
        },
        clienteOuFornecedor: {
          nome: "Sr. Gabriel Antunes",
          telefone: "(65) 99881-4433",
          tipo: "paciente",
        },
        local: "Ótica Guimarães",
        status: "agendado",
        corTag: "#2E7D32",
      },
    ];

    await AgendaGoogleGrupoService.repo.transacao(tUuid, async (tx) => {
      for (const comp of compromissosIniciais) {
        await tx.salvar("agenda_compromisso_grupo", comp.id, null, comp);
      }
    });
    return compromissosIniciais;
  }

  static async listar(
    tenantId: string,
    filtro?: {
      dia?: string;
      business?: BusinessAgenda;
      equipe?: "corretores" | "engenharia" | "otica" | "midia";
      status?: StatusCompromisso;
      responsavelId?: string;
    },
  ): Promise<CompromissoAgenda[]> {
    let itens = await AgendaGoogleGrupoService.popularDemonstracao(tenantId);

    if (filtro?.dia) {
      itens = itens.filter((i) => i.dia === filtro.dia);
    }
    if (filtro?.business) {
      itens = itens.filter((i) => i.business === filtro.business);
    }
    if (filtro?.equipe) {
      itens = itens.filter((i) => i.responsavel.equipe === filtro.equipe);
    }
    if (filtro?.status) {
      itens = itens.filter((i) => i.status === filtro.status);
    }
    if (filtro?.responsavelId) {
      itens = itens.filter((i) => i.responsavel.id === filtro.responsavelId);
    }

    return itens.sort((a, b) => a.inicio.localeCompare(b.inicio));
  }

  static async criar(tenantId: string, dados: Omit<CompromissoAgenda, "id">): Promise<CompromissoAgenda> {
    const itens = await AgendaGoogleGrupoService.popularDemonstracao(tenantId);
    const tUuid = normalizarTenantUuid(tenantId);

    const novoId = `AG-2026-${String(itens.length + 1).padStart(3, "0")}`;
    const novo: CompromissoAgenda = {
      ...dados,
      id: novoId,
      dia: dados.dia || dados.inicio.slice(0, 10),
    };

    await AgendaGoogleGrupoService.repo.transacao(tUuid, async (tx) => {
      await tx.salvar("agenda_compromisso_grupo", novo.id, null, novo);
    });

    if (AgendaGoogleGrupoService.barramento) {
      await AgendaGoogleGrupoService.barramento.publicar("agenda.compromisso_criado", tenantId, novo);
    }

    return novo;
  }

  static async atualizarStatus(tenantId: string, id: string, status: StatusCompromisso): Promise<CompromissoAgenda> {
    await AgendaGoogleGrupoService.popularDemonstracao(tenantId);
    const tUuid = normalizarTenantUuid(tenantId);
    const existente = await AgendaGoogleGrupoService.repo.transacao(tUuid, async (tx) =>
      tx.obter<CompromissoAgenda>("agenda_compromisso_grupo", id),
    );
    if (!existente) {
      throw new Error(`Compromisso ${id} não encontrado.`);
    }

    const item = { ...existente, status };
    await AgendaGoogleGrupoService.repo.transacao(tUuid, async (tx) => {
      await tx.salvar("agenda_compromisso_grupo", item.id, null, item);
    });

    return item;
  }

  /**
   * Exporta os compromissos no padrão iCalendar (.ics), compatível com Google Agenda, Apple Calendar e Outlook.
   */
  static exportarIcs(compromissos: CompromissoAgenda[]): string {
    const linhas: string[] = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Guimarães e Guimaraes//Agenda Multi-Business//PT-BR",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:Agenda Guimarães & Guimaraes",
      "X-WR-TIMEZONE:America/Cuiaba",
    ];

    for (const c of compromissos) {
      const dtStart = c.inicio.replace(/[-:]/g, "") + "Z";
      const dtEnd = c.fim.replace(/[-:]/g, "") + "Z";

      linhas.push(
        "BEGIN:VEVENT",
        `UID:${c.id}@nossaguimaraes.kytto.com.br`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:[${c.business.toUpperCase()}] ${c.titulo}`,
        `DESCRIPTION:Responsável: ${c.responsavel.nome} (${c.responsavel.cargo})\\nLocal: ${c.local}\\nStatus: ${c.status}${c.observacoes ? "\\nObs: " + c.observacoes : ""}`,
        `LOCATION:${c.local}`,
        `STATUS:${c.status === "cancelado" ? "CANCELLED" : "CONFIRMED"}`,
        "END:VEVENT",
      );
    }

    linhas.push("END:VCALENDAR");
    return linhas.join("\r\n");
  }
}
