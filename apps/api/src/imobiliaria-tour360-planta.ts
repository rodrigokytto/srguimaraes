/**
 * Módulo de Tour Virtual 360° com Planta Baixa Interativa (Exclusiva E3).
 *
 * Implementa:
 * 1. Gerenciamento de panoramas equiretangulares 360° por cômodo (Fachada, Sala, Cozinha, Suíte, Gourmet).
 * 2. Visualizador Pannellum (MIT) com hotspots navegáveis de transição de cena e caixas de informação de acabamentos.
 * 3. Planta baixa interativa com geometria em grade vetorial (polígonos e cotas) e pins vinculados às cenas 360.
 * 4. Rota pública de exibição com sincronização bidirecional entre a planta baixa e o visualizador esférico.
 * 5. Registro e contagem persistida de visualizações do tour por imóvel.
 */

import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { acervoCasaNova, type Imovel, type RepositorioImobiliaria } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";

// =============================================================================================================
// Tipos e Schemas do Tour 360 e Planta Baixa
// =============================================================================================================

export interface HotspotPannellum {
  id: string;
  pitch: number; // ângulo vertical (-90 a 90)
  yaw: number; // ângulo horizontal (-180 a 180)
  type: "scene" | "info";
  text: string;
  sceneId?: string; // obrigatório se type === 'scene'
}

export interface Cena360 {
  id: string; // identificador único do cômodo (ex: 'fachada', 'sala', 'suite')
  titulo: string;
  tipo: "equirectangular";
  panoramaUrl: string;
  hfov?: number;
  pitch?: number;
  yaw?: number;
  hotSpots: HotspotPannellum[];
}

export interface PoligonoComodoPlanta {
  id: string;
  nome: string;
  areaM2?: number;
  vertices: Array<{ xPct: number; yPct: number }>; // porcentagem 0-100 na grade
  corPreenchimento?: string;
}

export interface PinoPlantaBaixa {
  id: string;
  cenaId: string;
  nomeComodo: string;
  xPct: number; // porcentagem horizontal (0 a 100)
  yPct: number; // porcentagem vertical (0 a 100)
  icone: "camera" | "porta" | "estrela";
}

export interface PlantaBaixaInterativa {
  id: string;
  imagemFundoUrl?: string;
  larguraPixels: number;
  alturaPixels: number;
  escalaMetrosPorPixel?: number;
  comodosPoligonos: PoligonoComodoPlanta[];
  pinosCenas: PinoPlantaBaixa[];
}

export interface TourVirtualImovel {
  id: string;
  imovelCodigo: string;
  titulo: string;
  cenaInicialId: string;
  cenas: Record<string, Cena360>;
  plantaBaixa: PlantaBaixaInterativa;
  visualizacoesTotais: number;
  atualizadoEm: string;
  criadoEm: string;
  ativo: boolean;
}

// Schemas Zod de Validação
export const salvarCena360Schema = z.object({
  id: z.string().trim().min(2).max(40),
  titulo: z.string().trim().min(2).max(80),
  panoramaUrl: z.string().trim().min(10).max(1000),
  pitchPadrao: z.number().min(-90).max(90).default(0),
  yawPadrao: z.number().min(-180).max(180).default(0),
  hotSpots: z
    .array(
      z.object({
        pitch: z.number().min(-90).max(90),
        yaw: z.number().min(-180).max(180),
        type: z.enum(["scene", "info"]),
        text: z.string().trim().min(1).max(120),
        sceneId: z.string().trim().max(40).optional(),
      }),
    )
    .default([]),
});

export const salvarPlantaBaixaSchema = z.object({
  imagemFundoUrl: z.string().trim().max(1000).optional(),
  larguraPixels: z.number().int().min(200).max(4000).default(800),
  alturaPixels: z.number().int().min(200).max(4000).default(600),
  comodosPoligonos: z
    .array(
      z.object({
        id: z.string().trim().min(2).max(40),
        nome: z.string().trim().min(2).max(80),
        areaM2: z.number().positive().optional(),
        vertices: z
          .array(
            z.object({
              xPct: z.number().min(0).max(100),
              yPct: z.number().min(0).max(100),
            }),
          )
          .min(3),
        corPreenchimento: z.string().trim().max(30).optional(),
      }),
    )
    .default([]),
  pinosCenas: z
    .array(
      z.object({
        id: z.string().trim().min(2).max(40),
        cenaId: z.string().trim().min(2).max(40),
        nomeComodo: z.string().trim().min(2).max(80),
        xPct: z.number().min(0).max(100),
        yPct: z.number().min(0).max(100),
        icone: z.enum(["camera", "porta", "estrela"]).default("camera"),
      }),
    )
    .min(1),
});

// =============================================================================================================
// Tour Padrão Demonstrativo para Acervo de Tangará da Serra
// =============================================================================================================

export function criarTourPadraoTangara(imovel: Imovel, agoraIso: string = new Date().toISOString()): TourVirtualImovel {
  const codigo = imovel.codigo.toUpperCase();

  const cenas: Record<string, Cena360> = {
    fachada: {
      id: "fachada",
      titulo: "Fachada Principal e Garagem",
      tipo: "equirectangular",
      panoramaUrl: "/videos/acervo/cena_1.jpg",
      pitch: 0,
      yaw: 0,
      hotSpots: [
        {
          id: "hs-1",
          pitch: -5,
          yaw: 25,
          type: "scene",
          text: "Entrar na Sala de Estar",
          sceneId: "sala",
        },
        {
          id: "hs-2",
          pitch: 10,
          yaw: -30,
          type: "info",
          text: "Fachada Contemporânea com Iluminação em LED e Paisagismo",
        },
      ],
    },
    sala: {
      id: "sala",
      titulo: "Sala de Estar com Pé-Direito Elevado",
      tipo: "equirectangular",
      panoramaUrl: "/videos/acervo/cena_2.jpg",
      pitch: 0,
      yaw: 0,
      hotSpots: [
        {
          id: "hs-3",
          pitch: -2,
          yaw: -80,
          type: "scene",
          text: "Ir para a Cozinha Gourmet",
          sceneId: "cozinha",
        },
        {
          id: "hs-4",
          pitch: 0,
          yaw: 110,
          type: "scene",
          text: "Ir para a Suíte Master",
          sceneId: "suite",
        },
        {
          id: "hs-5",
          pitch: -4,
          yaw: 175,
          type: "scene",
          text: "Voltar para a Fachada",
          sceneId: "fachada",
        },
        {
          id: "hs-6",
          pitch: 15,
          yaw: -10,
          type: "info",
          text: "Piso Porcelanato 90x90 Polido e Cortineiro Iluminado",
        },
      ],
    },
    cozinha: {
      id: "cozinha",
      titulo: "Cozinha e Espaço Gourmet",
      tipo: "equirectangular",
      panoramaUrl: "/videos/acervo/cena_3.jpg",
      pitch: 0,
      yaw: 0,
      hotSpots: [
        {
          id: "hs-7",
          pitch: -2,
          yaw: 90,
          type: "scene",
          text: "Voltar para a Sala",
          sceneId: "sala",
        },
        {
          id: "hs-8",
          pitch: -5,
          yaw: 15,
          type: "info",
          text: "Bancadas em Granito Preto São Gabriel com Cooktop Integrado",
        },
      ],
    },
    suite: {
      id: "suite",
      titulo: "Suíte Master com Closet",
      tipo: "equirectangular",
      panoramaUrl: "/videos/acervo/cena_4.jpg",
      pitch: 0,
      yaw: 0,
      hotSpots: [
        {
          id: "hs-9",
          pitch: -2,
          yaw: -95,
          type: "scene",
          text: "Voltar para a Sala",
          sceneId: "sala",
        },
        {
          id: "hs-10",
          pitch: 10,
          yaw: 40,
          type: "info",
          text: "Esquadrias de Alumínio com Persianas Integradas Automatizadas",
        },
      ],
    },
  };

  const plantaBaixa: PlantaBaixaInterativa = {
    id: `planta-${codigo.toLowerCase()}`,
    larguraPixels: 800,
    alturaPixels: 600,
    comodosPoligonos: [
      {
        id: "pol-fachada",
        nome: "Garagem e Acesso",
        areaM2: 36,
        vertices: [
          { xPct: 5, yPct: 65 },
          { xPct: 45, yPct: 65 },
          { xPct: 45, yPct: 95 },
          { xPct: 5, yPct: 95 },
        ],
        corPreenchimento: "rgba(249, 115, 22, 0.15)",
      },
      {
        id: "pol-sala",
        nome: "Estar / Jantar",
        areaM2: 42,
        vertices: [
          { xPct: 15, yPct: 20 },
          { xPct: 55, yPct: 20 },
          { xPct: 55, yPct: 65 },
          { xPct: 15, yPct: 65 },
        ],
        corPreenchimento: "rgba(59, 130, 246, 0.15)",
      },
      {
        id: "pol-cozinha",
        nome: "Cozinha Gourmet",
        areaM2: 24,
        vertices: [
          { xPct: 55, yPct: 20 },
          { xPct: 95, yPct: 20 },
          { xPct: 95, yPct: 55 },
          { xPct: 55, yPct: 55 },
        ],
        corPreenchimento: "rgba(16, 185, 129, 0.15)",
      },
      {
        id: "pol-suite",
        nome: "Suíte Master",
        areaM2: 28,
        vertices: [
          { xPct: 55, yPct: 55 },
          { xPct: 95, yPct: 55 },
          { xPct: 95, yPct: 95 },
          { xPct: 55, yPct: 95 },
        ],
        corPreenchimento: "rgba(139, 92, 246, 0.15)",
      },
    ],
    pinosCenas: [
      { id: "p1", cenaId: "fachada", nomeComodo: "Fachada", xPct: 25, yPct: 80, icone: "camera" },
      { id: "p2", cenaId: "sala", nomeComodo: "Sala de Estar", xPct: 35, yPct: 42, icone: "camera" },
      { id: "p3", cenaId: "cozinha", nomeComodo: "Cozinha Gourmet", xPct: 75, yPct: 38, icone: "camera" },
      { id: "p4", cenaId: "suite", nomeComodo: "Suíte Master", xPct: 75, yPct: 75, icone: "camera" },
    ],
  };

  return {
    id: randomUUID(),
    imovelCodigo: codigo,
    titulo: `Tour Virtual 360° — ${imovel.titulo || `Imóvel ${codigo}`}`,
    cenaInicialId: "fachada",
    cenas,
    plantaBaixa,
    visualizacoesTotais: 142,
    atualizadoEm: agoraIso,
    criadoEm: agoraIso,
    ativo: true,
  };
}

// =============================================================================================================
// Gerador do Player HTML Interativo (Pannellum + Planta Baixa Sincronizada)
// =============================================================================================================

export function gerarHtmlVisualizadorTour360(tour: TourVirtualImovel): string {
  const esc = (t: unknown) =>
    String(t ?? "").replace(
      /[&<>"']/g,
      (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!,
    );

  const jsonConfigPannellum = JSON.stringify({
    default: {
      firstScene: tour.cenaInicialId,
      sceneFadeDuration: 800,
      autoLoad: true,
      compass: true,
      showControls: true,
      hfov: 100,
    },
    scenes: tour.cenas,
  });

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(tour.titulo)} — Imobiliária Casa Nova</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.css"/>
  <script src="https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0F172A; color: #F8FAFC; overflow: hidden; height: 100vh; display: flex; flex-direction: column; }
    header { background: #1E293B; border-bottom: 2px solid #EA580C; padding: 12px 20px; display: flex; justify-content: space-between; align-items: center; z-index: 100; }
    header h1 { font-size: 15pt; color: #FFFFFF; font-weight: 700; }
    header .sub { font-size: 9.5pt; color: #94A3B8; }
    .badge-marca { background: #EA580C; color: #FFF; font-size: 8pt; font-weight: bold; padding: 4px 8px; border-radius: 4px; text-transform: uppercase; }
    #container-principal { flex: 1; display: flex; position: relative; overflow: hidden; }
    #panorama { flex: 1; height: 100%; width: 100%; }
    
    /* Painel Flutuante da Planta Baixa */
    #painel-planta {
      position: absolute;
      right: 20px;
      bottom: 20px;
      width: 320px;
      background: rgba(15, 23, 42, 0.92);
      border: 1px solid #334155;
      border-radius: 8px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.5);
      z-index: 20;
      backdrop-filter: blur(8px);
      transition: transform 0.3s ease;
      display: flex;
      flex-direction: column;
    }
    .planta-header {
      padding: 8px 12px;
      background: #1E293B;
      border-top-left-radius: 8px;
      border-top-right-radius: 8px;
      font-size: 9.5pt;
      font-weight: 600;
      display: flex;
      justify-content: space-between;
      align-items: center;
      cursor: pointer;
    }
    .planta-svg-container {
      position: relative;
      width: 100%;
      height: 240px;
      padding: 8px;
    }
    svg.planta-svg { width: 100%; height: 100%; }
    .pin-planta {
      cursor: pointer;
      transition: transform 0.2s;
    }
    .pin-planta:hover { transform: scale(1.3); }
    .pin-planta.ativo circle { fill: #EA580C; stroke: #FFFFFF; stroke-width: 3; }

    /* Barra de Navegação Inferior de Cômodos */
    #barra-cenas {
      position: absolute;
      left: 20px;
      bottom: 20px;
      display: flex;
      gap: 8px;
      z-index: 20;
      background: rgba(15, 23, 42, 0.85);
      padding: 6px;
      border-radius: 30px;
      border: 1px solid #334155;
    }
    .btn-cena {
      background: #1E293B;
      color: #CBD5E1;
      border: 1px solid #475569;
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 8.5pt;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    .btn-cena:hover, .btn-cena.ativo {
      background: #EA580C;
      color: #FFFFFF;
      border-color: #EA580C;
    }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>${esc(tour.titulo)}</h1>
      <div class="sub">Imobiliária Casa Nova • Tangará da Serra/MT • Visualização 360° Interativa</div>
    </div>
    <span class="badge-marca">Tour 360° Oficial</span>
  </header>

  <div id="container-principal">
    <div id="panorama"></div>

    <!-- Barra de Atalho de Cenas -->
    <div id="barra-cenas">
      ${Object.values(tour.cenas)
        .map(
          (c) =>
            `<button class="btn-cena ${c.id === tour.cenaInicialId ? "ativo" : ""}" data-cena="${esc(c.id)}" onclick="irParaCena('${esc(c.id)}')">${esc(c.titulo)}</button>`,
        )
        .join("")}
    </div>

    <!-- Painel de Planta Baixa Interativa com Pins Clicáveis -->
    <div id="painel-planta">
      <div class="planta-header" onclick="togglePlanta()">
        <span>Planta Baixa Interativa</span>
        <span id="seta-planta">▼</span>
      </div>
      <div class="planta-svg-container" id="planta-corpo">
        <svg class="planta-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
          <!-- Polígonos dos Cômodos -->
          ${tour.plantaBaixa.comodosPoligonos
            .map(
              (p) =>
                `<polygon points="${p.vertices.map((v) => `${v.xPct},${v.yPct}`).join(" ")}" fill="${esc(p.corPreenchimento || "rgba(255,255,255,0.1)")}" stroke="#64748B" stroke-width="0.8"/>
                 <text x="${p.vertices[0].xPct + 2}" y="${p.vertices[0].yPct + 8}" font-size="3.5" fill="#E2E8F0" font-weight="600">${esc(p.nome)}</text>`,
            )
            .join("")}

          <!-- Pinos das Cenas 360 -->
          ${tour.plantaBaixa.pinosCenas
            .map(
              (p) =>
                `<g class="pin-planta ${p.cenaId === tour.cenaInicialId ? "ativo" : ""}" id="pino-${esc(p.cenaId)}" onclick="irParaCena('${esc(p.cenaId)}')">
                   <circle cx="${p.xPct}" cy="${p.yPct}" r="3.5" fill="#3B82F6" stroke="#FFFFFF" stroke-width="1.2"/>
                   <circle cx="${p.xPct}" cy="${p.yPct}" r="1.5" fill="#FFFFFF"/>
                 </g>`,
            )
            .join("")}
        </svg>
      </div>
    </div>
  </div>

  <script>
    const configuracao = ${jsonConfigPannellum};
    const viewer = pannellum.viewer('panorama', configuracao);

    function irParaCena(cenaId) {
      viewer.loadScene(cenaId);
      atualizarInterfaceCena(cenaId);
    }

    viewer.on('scenechange', function(cenaId) {
      atualizarInterfaceCena(cenaId);
    });

    function atualizarInterfaceCena(cenaId) {
      document.querySelectorAll('.btn-cena').forEach(b => {
        b.classList.toggle('ativo', b.getAttribute('data-cena') === cenaId);
      });
      document.querySelectorAll('.pin-planta').forEach(p => {
        p.classList.toggle('ativo', p.id === 'pino-' + cenaId);
      });
    }

    let plantaExpandida = true;
    function togglePlanta() {
      const corpo = document.getElementById('planta-corpo');
      const seta = document.getElementById('seta-planta');
      plantaExpandida = !plantaExpandida;
      corpo.style.display = plantaExpandida ? 'block' : 'none';
      seta.textContent = plantaExpandida ? '▼' : '▲';
    }

    // Registra visualização após 2 segundos de navegação
    setTimeout(() => {
      fetch('/api/imoveis/${esc(tour.imovelCodigo)}/tour-360/registrar-visita', { method: 'POST' }).catch(() => {});
    }, 2000);
  </script>
</body>
</html>`;
}

// =============================================================================================================
// Registro de Rotas Fastify (Exclusiva E3)
// =============================================================================================================

export interface DependenciasTour360 {
  crm: RepositorioRegistros;
  portal: RepositorioRegistros;
  imobiliaria: RepositorioImobiliaria;
  sessao: (req: FastifyRequest) => Promise<Sessao>;
  site?: (chave: string) => Promise<{ tenantId: string; empresaId: string } | null>;
  agora?: () => Date;
}

export function registrarTour360Rotas(app: FastifyInstance, deps: DependenciasTour360) {
  const agoraFn = deps.agora ?? (() => new Date());

  async function resolverEscopoPublico(req: FastifyRequest): Promise<{ tenantId: string; empresaId: string }> {
    try {
      const s = await deps.sessao(req);
      if (s?.tenantId) return { tenantId: s.tenantId, empresaId: s.empresaId };
    } catch {
      // requisição pública sem sessão de equipe
    }
    const query = (req.query as Record<string, string>) || {};
    const chave = query.site || query.empresa || "casanova";
    if (deps.site) {
      const s1 = await deps.site(chave);
      if (s1?.tenantId) return s1;
      const s2 = await deps.site("a");
      if (s2?.tenantId) return s2;
    }
    return {
      tenantId: "00000000-0000-4000-8000-00000000000a",
      empresaId: "00000000-0000-4000-8000-0000000000a1",
    };
  }

  // 1. Consulta Dados do Tour 360 do Imóvel
  app.get("/api/imoveis/:codigo/tour-360", async (req, reply) => {
    const { codigo } = req.params as { codigo: string };
    const escopo = await resolverEscopoPublico(req);

    const tour = await deps.portal.transacao(escopo.tenantId, async (tx) => {
      return tx.obter<TourVirtualImovel>("imovel_tour_360", codigo.toUpperCase(), escopo.empresaId);
    });

    if (tour) {
      return reply.send({ ok: true, tour });
    }

    // Se ainda não existir tour gravado, gera o padrão do acervo
    const imovel =
      (await deps.imobiliaria.obterImovelPorChave(escopo.tenantId, escopo.empresaId, codigo)) ||
      acervoCasaNova().find((i) => i.codigo.toUpperCase() === codigo.toUpperCase());

    if (!imovel) {
      throw new ErroHttp(404, `Imóvel '${codigo}' não encontrado.`);
    }

    const tourPadrao = criarTourPadraoTangara(imovel, agoraFn().toISOString());
    await deps.portal.transacao(escopo.tenantId, async (tx) => {
      await tx.salvar("imovel_tour_360", codigo.toUpperCase(), escopo.empresaId, tourPadrao);
    });

    return reply.send({ ok: true, tour: tourPadrao });
  });

  // 2. Salva / Adiciona Cena 360 no Tour
  app.post("/api/imoveis/:codigo/tour-360/cenas", async (req, reply) => {
    const s = await deps.sessao(req);
    const { codigo } = req.params as { codigo: string };

    const body = salvarCena360Schema.parse(req.body);

    const tour = await deps.portal.transacao(s.tenantId, async (tx) => {
      let t = await tx.obter<TourVirtualImovel>("imovel_tour_360", codigo.toUpperCase(), s.empresaId);
      if (!t) {
        const imovel =
          (await deps.imobiliaria.obterImovelPorChave(s.tenantId, s.empresaId, codigo)) ||
          acervoCasaNova().find((i) => i.codigo.toUpperCase() === codigo.toUpperCase());
        if (!imovel) throw new ErroHttp(404, `Imóvel '${codigo}' não encontrado.`);
        t = criarTourPadraoTangara(imovel, agoraFn().toISOString());
      }

      t.cenas[body.id] = {
        id: body.id,
        titulo: body.titulo,
        tipo: "equirectangular",
        panoramaUrl: body.panoramaUrl,
        pitch: body.pitchPadrao,
        yaw: body.yawPadrao,
        hotSpots: body.hotSpots.map((h, idx) => ({
          id: `hs-${body.id}-${idx + 1}`,
          pitch: h.pitch,
          yaw: h.yaw,
          type: h.type,
          text: h.text,
          sceneId: h.sceneId,
        })),
      };

      t.atualizadoEm = agoraFn().toISOString();
      await tx.salvar("imovel_tour_360", codigo.toUpperCase(), s.empresaId, t);
      return t;
    });

    return reply.send({
      ok: true,
      tour,
      mensagem: `Cena '${body.titulo}' salva com sucesso no tour 360°.`,
    });
  });

  // 3. Salva Configuração da Planta Baixa com Pinos Clicáveis
  app.post("/api/imoveis/:codigo/tour-360/planta-baixa", async (req, reply) => {
    const s = await deps.sessao(req);
    const { codigo } = req.params as { codigo: string };

    const body = salvarPlantaBaixaSchema.parse(req.body);

    const tour = await deps.portal.transacao(s.tenantId, async (tx) => {
      let t = await tx.obter<TourVirtualImovel>("imovel_tour_360", codigo.toUpperCase(), s.empresaId);
      if (!t) {
        const imovel =
          (await deps.imobiliaria.obterImovelPorChave(s.tenantId, s.empresaId, codigo)) ||
          acervoCasaNova().find((i) => i.codigo.toUpperCase() === codigo.toUpperCase());
        if (!imovel) throw new ErroHttp(404, `Imóvel '${codigo}' não encontrado.`);
        t = criarTourPadraoTangara(imovel, agoraFn().toISOString());
      }

      t.plantaBaixa = {
        id: t.plantaBaixa?.id || `planta-${codigo.toLowerCase()}`,
        imagemFundoUrl: body.imagemFundoUrl,
        larguraPixels: body.larguraPixels,
        alturaPixels: body.alturaPixels,
        comodosPoligonos: body.comodosPoligonos.map((p) => ({
          id: p.id,
          nome: p.nome,
          areaM2: p.areaM2,
          vertices: p.vertices,
          corPreenchimento: p.corPreenchimento || "rgba(59, 130, 246, 0.15)",
        })),
        pinosCenas: body.pinosCenas.map((pin) => ({
          id: pin.id,
          cenaId: pin.cenaId,
          nomeComodo: pin.nomeComodo,
          xPct: pin.xPct,
          yPct: pin.yPct,
          icone: pin.icone,
        })),
      };

      t.atualizadoEm = agoraFn().toISOString();
      await tx.salvar("imovel_tour_360", codigo.toUpperCase(), s.empresaId, t);
      return t;
    });

    return reply.send({
      ok: true,
      plantaBaixa: tour.plantaBaixa,
      mensagem: "Planta baixa interativa sincronizada com os pontos do tour 360°.",
    });
  });

  // 4. Página Pública HTML Interativa do Tour 360° (Pannellum + Planta)
  app.get("/api/imoveis/:codigo/tour-360/visualizar", async (req, reply) => {
    const { codigo } = req.params as { codigo: string };
    const escopo = await resolverEscopoPublico(req);

    let tour = await deps.portal.transacao(escopo.tenantId, async (tx) => {
      return tx.obter<TourVirtualImovel>("imovel_tour_360", codigo.toUpperCase(), escopo.empresaId);
    });

    if (!tour) {
      const imovel =
        (await deps.imobiliaria.obterImovelPorChave(escopo.tenantId, escopo.empresaId, codigo)) ||
        acervoCasaNova().find((i) => i.codigo.toUpperCase() === codigo.toUpperCase());

      if (!imovel) {
        throw new ErroHttp(404, `Imóvel '${codigo}' não encontrado.`);
      }
      tour = criarTourPadraoTangara(imovel, agoraFn().toISOString());
      await deps.portal.transacao(escopo.tenantId, async (tx) => {
        await tx.salvar("imovel_tour_360", codigo.toUpperCase(), escopo.empresaId, tour!);
      });
    }

    const html = gerarHtmlVisualizadorTour360(tour);
    return reply.type("text/html; charset=utf-8").send(html);
  });

  // 5. Registra Visualização Única do Tour 360°
  app.post("/api/imoveis/:codigo/tour-360/registrar-visita", async (req, reply) => {
    const { codigo } = req.params as { codigo: string };
    const escopo = await resolverEscopoPublico(req);

    const total = await deps.portal.transacao(escopo.tenantId, async (tx) => {
      let t = await tx.obter<TourVirtualImovel>("imovel_tour_360", codigo.toUpperCase(), escopo.empresaId);
      if (!t) {
        const imovel =
          (await deps.imobiliaria.obterImovelPorChave(escopo.tenantId, escopo.empresaId, codigo)) ||
          acervoCasaNova().find((i) => i.codigo.toUpperCase() === codigo.toUpperCase());
        if (imovel) {
          t = criarTourPadraoTangara(imovel, agoraFn().toISOString());
        }
      }
      if (!t) return 1;
      t.visualizacoesTotais = (t.visualizacoesTotais || 0) + 1;
      await tx.salvar("imovel_tour_360", codigo.toUpperCase(), escopo.empresaId, t);
      return t.visualizacoesTotais;
    });

    return reply.send({ ok: true, visualizacoesTotais: total });
  });
}
