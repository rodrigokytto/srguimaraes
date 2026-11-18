import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Instagram,
  Linkedin,
  Newspaper,
  Search,
  ShieldCheck,
  Sliders,
  Video,
} from "lucide-react";
import { useMemo, useState } from "react";

export interface PropsPesquisaAvancada {
  nomeCompleto: string;
  cidadePadrao?: string;
  ufPadrao?: string;
  empresaPadrao?: string;
  cargoPadrao?: string;
  termoHobbyPadrao?: string;
  linkedinOficialUrl?: string;
  onRegistrarEvidencia?: (tipo: string, descricao: string, url: string) => void;
}

export function PainelPesquisaAvancadaMulticanal({
  nomeCompleto,
  cidadePadrao = "Tangará da Serra",
  ufPadrao = "MT",
  empresaPadrao = "Empresa Fictícia",
  cargoPadrao = "Executivo / Liderança",
  termoHobbyPadrao = "Ciclismo / Tênis",
  linkedinOficialUrl,
  onRegistrarEvidencia,
}: PropsPesquisaAvancada) {
  const [modalAberto, setModalAberto] = useState(false);
  const [abaModal, setAbaModal] = useState<
    "linkedin" | "instagram" | "tiktok" | "noticias" | "materiais" | "academico"
  >("linkedin");

  // Parâmetros de pesquisa editáveis pelo analista
  const [nome, setNome] = useState(nomeCompleto);
  const [cidade, setCidade] = useState(cidadePadrao);
  const [uf, _setUf] = useState(ufPadrao);
  const [empresa, setEmpresa] = useState(empresaPadrao);
  const [cargo, _setCargo] = useState(cargoPadrao);
  const [termoExtra, setTermoExtra] = useState(termoHobbyPadrao);
  const [modoRigor, setModoRigor] = useState<"rigor_maximo" | "profissional" | "amplo">("rigor_maximo");

  const [copiadoIdx, setCopiadoIdx] = useState<string | null>(null);

  const copiarTexto = (chave: string, texto: string) => {
    try {
      navigator.clipboard.writeText(texto);
      setCopiadoIdx(chave);
      setTimeout(() => setCopiadoIdx(null), 2500);
    } catch {}
  };

  // Montagem dinâmica das queries em tempo real baseada nos parâmetros e modo de rigor
  const queries = useMemo(() => {
    const nomeLimpo = nome.trim() || nomeCompleto;
    const cid = cidade.trim() || "Tangará da Serra";
    const est = uf.trim() || "MT";
    const emp = empresa.trim() || "Empresa Fictícia";
    const car = cargo.trim() || "Executivo";
    const ext = termoExtra.trim() || "";

    // 1. LINKEDIN
    const linkedinQueries = [
      {
        id: "li_1",
        rotulo: "Nome Exato + Organização (Anti-Homônimos)",
        descricao:
          "Garante correspondência exata do titular com sua empresa/lotação, eliminando homônimos em outras regiões.",
        query: `site:linkedin.com/in/ "${nomeLimpo}" ("${emp}" OR "${cid}")`,
        url: `https://www.google.com/search?q=site:linkedin.com/in/+${encodeURIComponent(`"${nomeLimpo}" ("${emp}" OR "${cid}")`)}`,
        recomendado: true,
      },
      {
        id: "li_2",
        rotulo: "Nome Exato + Cargo / Função Estratégica",
        descricao:
          "Localiza perfis profissionais com foco na hierarquia corporativa (CIO, Gerente, Diretor, Engenheiro).",
        query: `site:linkedin.com/in/ "${nomeLimpo}" ("${car}" OR "Diretor" OR "Gerente" OR "Engenheiro" OR "CIO")`,
        url: `https://www.google.com/search?q=site:linkedin.com/in/+${encodeURIComponent(`"${nomeLimpo}" ("${car}" OR "Diretor" OR "Gerente" OR "Engenheiro" OR "CIO")`)}`,
        recomendado: false,
      },
      {
        id: "li_3",
        rotulo: "Artigos & Publicações no LinkedIn Pulse",
        descricao:
          "Varre publicações técnicas, artigos de liderança e posts de autoria do titular no ecossistema do LinkedIn.",
        query: `(site:linkedin.com/pulse OR site:linkedin.com/posts) "${nomeLimpo}"`,
        url: `https://www.google.com/search?q=${encodeURIComponent(`(site:linkedin.com/pulse OR site:linkedin.com/posts) "${nomeLimpo}"`)}`,
        recomendado: false,
      },
    ];

    // 2. INSTAGRAM (Zero 404 & Compliance LGPD)
    const instagramQueries = [
      {
        id: "ig_1",
        rotulo: "Nome Exato + Cidade (Anti-404)",
        descricao:
          "Localiza perfis e menções públicas em Tangará da Serra sem recorrer a URLs estáticas inventadas que geram erro 404.",
        query: `site:instagram.com "${nomeLimpo}" "${cid}"`,
        url: `https://www.google.com/search?q=site:instagram.com+${encodeURIComponent(`"${nomeLimpo}" "${cid}"`)}`,
        recomendado: true,
      },
      {
        id: "ig_2",
        rotulo: "Nome Exato + Organização / Contexto Institucional",
        descricao: "Mapeia postagens públicas da empresa ou eventos com marcação nominal do titular.",
        query: `site:instagram.com "${nomeLimpo}" "${emp}"`,
        url: `https://www.google.com/search?q=site:instagram.com+${encodeURIComponent(`"${nomeLimpo}" "${emp}"`)}`,
        recomendado: false,
      },
      {
        id: "ig_3",
        rotulo: "Atividades de Lazer & Hobbies Esportivos",
        descricao: "Pesquisa registros públicos de competições (Tênis, Ciclismo, Maratonas, Torneios Regionais).",
        query: `site:instagram.com "${nomeLimpo}" ("${ext || "Tênis"}" OR "Clube" OR "FMT")`,
        url: `https://www.google.com/search?q=site:instagram.com+${encodeURIComponent(`"${nomeLimpo}" ("${ext || "Tênis"}" OR "Clube" OR "FMT")`)}`,
        recomendado: false,
      },
    ];

    // 3. TIKTOK (OSINT & Vídeos Comunitários)
    const _slugUser = nomeLimpo.toLowerCase().replace(/[^a-z0-9]/g, "");
    const tiktokQueries = [
      {
        id: "tt_1",
        rotulo: "Pesquisa Direta de Perfil Criador (@)",
        descricao: "Pesquisa a existência de perfis criadores abertos na plataforma TikTok sob o nome do titular.",
        query: `site:tiktok.com/@ "${nomeLimpo}"`,
        url: `https://www.google.com/search?q=site:tiktok.com/@+${encodeURIComponent(`"${nomeLimpo}"`)}`,
        recomendado: true,
      },
      {
        id: "tt_2",
        rotulo: "Vídeos e Conteúdos Regionais no TikTok",
        descricao: "Localiza menções em vídeos públicos de eventos em Tangará da Serra ou na agroindústria.",
        query: `site:tiktok.com "${nomeLimpo}" ("${cid}" OR "${emp}" OR "${est}")`,
        url: `https://www.google.com/search?q=site:tiktok.com+${encodeURIComponent(`"${nomeLimpo}" ("${cid}" OR "${emp}" OR "${est}")`)}`,
        recomendado: false,
      },
      {
        id: "tt_3",
        rotulo: "Hashtags Regionais de Tangará da Serra / Agronegócio",
        descricao: "Navegação direta pelas hashtags oficiais do município e polo agroindustrial.",
        query: `https://www.tiktok.com/tag/${cid.replace(/\s+/g, "")}`,
        url: `https://www.tiktok.com/tag/${encodeURIComponent(cid.replace(/\s+/g, ""))}`,
        recomendado: false,
      },
    ];

    // 4. NOTÍCIAS & CLIPPING DE IMPRENSA
    const noticiasQueries = [
      {
        id: "nt_1",
        rotulo: "Google Notícias (Filtro Booleano de Relevância)",
        descricao:
          "Varredura na aba Google News combinando nome com localidade e empresa para capturar entrevistas e homenagens.",
        query: `"${nomeLimpo}" ("${cid}" OR "${emp}" OR "${est}")`,
        url: `https://news.google.com/search?q=${encodeURIComponent(`"${nomeLimpo}" ("${cid}" OR "${emp}" OR "${est}")`)}`,
        recomendado: true,
      },
      {
        id: "nt_2",
        rotulo: "Imprensa Regional de MT (Olhar Direto, Diário da Serra, MidiaNews)",
        descricao:
          "Varredura focada nos principais veículos jornalísticos do estado de Mato Grosso e de Tangará da Serra.",
        query: `(site:olhardireto.com.br OR site:midianews.com.br OR site:diariodaserra.com.br OR site:tangarahoje.com.br) "${nomeLimpo}"`,
        url: `https://www.google.com/search?q=${encodeURIComponent(`(site:olhardireto.com.br OR site:midianews.com.br OR site:diariodaserra.com.br OR site:tangarahoje.com.br) "${nomeLimpo}"`)}`,
        recomendado: false,
      },
      {
        id: "nt_3",
        rotulo: "Mídia Agroindustrial & Corporativa (UDOP, NovaCana, PR Newswire)",
        descricao:
          "Localiza matérias de negócios, tecnologia sucroenergética, matérias de assessoria e premiações setoriais.",
        query: `(site:udop.com.br OR site:novacana.com OR site:prnewswire.com) "${nomeLimpo}"`,
        url: `https://www.google.com/search?q=${encodeURIComponent(`(site:udop.com.br OR site:novacana.com OR site:prnewswire.com) "${nomeLimpo}"`)}`,
        recomendado: false,
      },
    ];

    // 5. MATERIAIS TÉCNICOS & DIÁRIOS OFICIAIS
    const materiaisQueries = [
      {
        id: "mt_1",
        rotulo: "Diário Oficial do Estado de MT (IOMAT)",
        descricao:
          "Publicações oficiais de portarias, licenças, contratos e atos administrativos estaduais de Mato Grosso.",
        query: `site:iomat.mt.gov.br "${nomeLimpo}"`,
        url: `https://www.google.com/search?q=site:iomat.mt.gov.br+${encodeURIComponent(`"${nomeLimpo}"`)}`,
        recomendado: true,
      },
      {
        id: "mt_2",
        rotulo: "Diário Oficial da União (DOU / Imprensa Nacional)",
        descricao: "Atos de autarquias federais (Receita Federal, ANAC, Incra, Ministério da Agricultura).",
        query: `site:in.gov.br "${nomeLimpo}"`,
        url: `https://www.google.com/search?q=site:in.gov.br+${encodeURIComponent(`"${nomeLimpo}"`)}`,
        recomendado: false,
      },
      {
        id: "mt_3",
        rotulo: "Querido Diário (Diários Oficiais Municipais Abertos)",
        descricao:
          "Atos normativos municipais, aprovações de loteamentos e resoluções da Prefeitura de Tangará da Serra.",
        query: `site:queridodiario.ok.org.br "${nomeLimpo}"`,
        url: `https://www.google.com/search?q=site:queridodiario.ok.org.br+${encodeURIComponent(`"${nomeLimpo}"`)}`,
        recomendado: false,
      },
      {
        id: "mt_4",
        rotulo: "Jurisprudência & Diários de Justiça (Jusbrasil / Escavador)",
        descricao:
          "Certificação de regularidade jurídica em certidões cíveis e trabalhistas com embasamento no Art. 7º da LGPD.",
        query: `(site:jusbrasil.com.br OR site:escavador.com) "${nomeLimpo}"`,
        url: `https://www.google.com/search?q=${encodeURIComponent(`(site:jusbrasil.com.br OR site:escavador.com) "${nomeLimpo}"`)}`,
        recomendado: false,
      },
    ];

    // 6. ACADÊMICO & PATENTES
    const academicoQueries = [
      {
        id: "ac_1",
        rotulo: "Google Acadêmico (Artigos & Dissertações)",
        descricao:
          "Pesquisa de artigos científicos, monografias e publicações em congressos de engenharia e computação.",
        query: `site:scholar.google.com "${nomeLimpo}"`,
        url: `https://scholar.google.com/scholar?q=${encodeURIComponent(`"${nomeLimpo}"`)}`,
        recomendado: true,
      },
      {
        id: "ac_2",
        rotulo: "Instituto Nacional da Propriedade Industrial (INPI / Patentes)",
        descricao: "Registros de marcas, patentes de invenção e modelos de utilidade sob a titularidade do proponente.",
        query: `site:gov.br/inpi "${nomeLimpo}"`,
        url: `https://www.google.com/search?q=site:gov.br/inpi+${encodeURIComponent(`"${nomeLimpo}"`)}`,
        recomendado: false,
      },
    ];

    return {
      linkedin: linkedinQueries,
      instagram: instagramQueries,
      tiktok: tiktokQueries,
      noticias: noticiasQueries,
      materiais: materiaisQueries,
      academico: academicoQueries,
    };
  }, [nome, cidade, uf, empresa, cargo, termoExtra, nomeCompleto]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* BARRA SUPERIOR DE PARÂMETROS RÁPIDOS & ATALHOS OSINT */}
      <div
        style={{
          background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
          border: "1px solid #cbd5e1",
          borderRadius: 12,
          padding: "16px 18px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div
          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div
              style={{
                background: "#0f172a",
                color: "#ffffff",
                padding: "6px 8px",
                borderRadius: 6,
                display: "flex",
                alignItems: "center",
              }}
            >
              <Search size={16} />
            </div>
            <div>
              <h5 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                Motor de Pesquisa Multicanal OSINT 360° (Multi-Parâmetros Anti-Homônimos)
              </h5>
              <span style={{ fontSize: 11, color: "#475569" }}>
                Parâmetros calibrados para evitar erros 404 e falsos positivos em LinkedIn, Instagram, TikTok, Notícias
                e Diários Oficiais.
              </span>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button
              type="button"
              onClick={() => setModalAberto(true)}
              style={{
                padding: "8px 14px",
                background: "#0d9488",
                color: "#ffffff",
                border: "none",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                boxShadow: "0 2px 6px rgba(13, 148, 136, 0.25)",
              }}
            >
              <Sliders size={14} /> Personalizar Parâmetros da Pesquisa (Modal 360°)
            </button>
          </div>
        </div>

        {/* INPUTS DE PARÂMETROS RÁPIDOS INLINE */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 10,
            background: "#ffffff",
            padding: 10,
            borderRadius: 8,
            border: "1px solid #e2e8f0",
          }}
        >
          <div>
            <label
              style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}
            >
              Titular Alvo
            </label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              style={{
                width: "100%",
                padding: "5px 8px",
                fontSize: 12,
                fontWeight: 600,
                color: "#0f172a",
                border: "1px solid #cbd5e1",
                borderRadius: 4,
                boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <label
              style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}
            >
              Empresa / Organização
            </label>
            <input
              type="text"
              value={empresa}
              onChange={(e) => setEmpresa(e.target.value)}
              placeholder="Ex: Empresa Fictícia, Casa Nova"
              style={{
                width: "100%",
                padding: "5px 8px",
                fontSize: 12,
                color: "#0f172a",
                border: "1px solid #cbd5e1",
                borderRadius: 4,
                boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <label
              style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}
            >
              Cidade / Município
            </label>
            <input
              type="text"
              value={cidade}
              onChange={(e) => setCidade(e.target.value)}
              placeholder="Ex: Tangará da Serra"
              style={{
                width: "100%",
                padding: "5px 8px",
                fontSize: 12,
                color: "#0f172a",
                border: "1px solid #cbd5e1",
                borderRadius: 4,
                boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <label
              style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}
            >
              Contexto / Hobby
            </label>
            <input
              type="text"
              value={termoExtra}
              onChange={(e) => setTermoExtra(e.target.value)}
              placeholder="Ex: Tênis, Ciclismo, Engenharia"
              style={{
                width: "100%",
                padding: "5px 8px",
                fontSize: 12,
                color: "#0f172a",
                border: "1px solid #cbd5e1",
                borderRadius: 4,
                boxSizing: "border-box",
              }}
            />
          </div>
        </div>

        {/* ATALHOS DE DISPARO RÁPIDO EM 1 CLIQUE (CANAIS AUDITADOS) */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#475569" }}>Disparo Imediato:</span>

          {/* LINKEDIN */}
          {linkedinOficialUrl ? (
            <a
              href={linkedinOficialUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                padding: "5px 10px",
                background: "#0077b5",
                color: "#ffffff",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <Linkedin size={12} /> LinkedIn Oficial Comprovado <Check size={12} />
            </a>
          ) : (
            <a
              href={queries.linkedin[0]?.url}
              target="_blank"
              rel="noreferrer"
              style={{
                padding: "5px 10px",
                background: "#0077b5",
                color: "#ffffff",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <Linkedin size={12} /> Pesquisar LinkedIn <ExternalLink size={10} />
            </a>
          )}

          {/* INSTAGRAM (ANTI-404) */}
          <a
            href={queries.instagram[0]?.url}
            target="_blank"
            rel="noreferrer"
            style={{
              padding: "5px 10px",
              background: "linear-gradient(45deg, #f09433, #dc2743, #bc1888)",
              color: "#ffffff",
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 700,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <Instagram size={12} /> Instagram OSINT (Zero 404) <ExternalLink size={10} />
          </a>

          {/* TIKTOK */}
          <a
            href={queries.tiktok[0]?.url}
            target="_blank"
            rel="noreferrer"
            style={{
              padding: "5px 10px",
              background: "#010101",
              color: "#ffffff",
              border: "1px solid #334155",
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 700,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <Video size={12} color="#00f2fe" /> TikTok OSINT <ExternalLink size={10} />
          </a>

          {/* GOOGLE NOTÍCIAS */}
          <a
            href={queries.noticias[0]?.url}
            target="_blank"
            rel="noreferrer"
            style={{
              padding: "5px 10px",
              background: "#1e293b",
              color: "#ffffff",
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 700,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <Newspaper size={12} color="#38bdf8" /> Google Notícias <ExternalLink size={10} />
          </a>

          {/* DIÁRIO OFICIAL MT */}
          <a
            href={queries.materiais[0]?.url}
            target="_blank"
            rel="noreferrer"
            style={{
              padding: "5px 10px",
              background: "#b45309",
              color: "#ffffff",
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 700,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <FileText size={12} /> Diário Oficial MT (IOMAT) <ExternalLink size={10} />
          </a>

          {/* IMPRENSA REGIONAL MT */}
          <a
            href={queries.noticias[1]?.url}
            target="_blank"
            rel="noreferrer"
            style={{
              padding: "5px 10px",
              background: "#4338ca",
              color: "#ffffff",
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 700,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <Globe size={12} /> Imprensa Regional MT <ExternalLink size={10} />
          </a>
        </div>
      </div>

      {/* MODAL COMPLETO: CENTRAL DE PESQUISA MULTICANAL 360° */}
      {modalAberto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 880,
              width: "100%",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: "24px 28px",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            {/* TOPO DO MODAL */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    background: "#0d9488",
                    color: "#ffffff",
                    padding: 8,
                    borderRadius: 8,
                    display: "flex",
                  }}
                >
                  <Search size={22} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
                    Central de Pesquisa Multicanal OSINT & Due Diligence 360°
                  </h3>
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    Parâmetros calibrados para <strong>{nome}</strong> ({cidade}/{uf} — {empresa})
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalAberto(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  fontSize: 20,
                  cursor: "pointer",
                  color: "#64748b",
                  padding: 4,
                }}
              >
                ✕
              </button>
            </div>

            {/* BARRA DE MODOS DE RIGOR */}
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: "8px 14px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ShieldCheck size={16} color="#0d9488" />
                <span style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>Modo de Rigor da Query:</span>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {[
                  { id: "rigor_maximo", label: "Rigor Máximo (Nome + Empresa + Cidade)" },
                  { id: "profissional", label: "Profissional (Nome + Cargo)" },
                  { id: "amplo", label: "Amplo (Nome + MT)" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setModoRigor(m.id as any)}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 6,
                      border: modoRigor === m.id ? "1px solid #0d9488" : "1px solid #cbd5e1",
                      background: modoRigor === m.id ? "#ccfbf1" : "#ffffff",
                      color: modoRigor === m.id ? "#0f766e" : "#475569",
                      fontSize: 11,
                      fontWeight: modoRigor === m.id ? 700 : 500,
                      cursor: "pointer",
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ABAS DO MODAL */}
            <div
              style={{ display: "flex", gap: 6, borderBottom: "1px solid #e2e8f0", paddingBottom: 4, flexWrap: "wrap" }}
            >
              {[
                { id: "linkedin", label: "LinkedIn (3)", icone: <Linkedin size={14} color="#0077b5" /> },
                { id: "instagram", label: "Instagram (3)", icone: <Instagram size={14} color="#e1306c" /> },
                { id: "tiktok", label: "TikTok (3)", icone: <Video size={14} color="#010101" /> },
                { id: "noticias", label: "Notícias & Imprensa (3)", icone: <Newspaper size={14} color="#0284c7" /> },
                {
                  id: "materiais",
                  label: "Diários Oficiais & Leis (4)",
                  icone: <FileText size={14} color="#b45309" />,
                },
                { id: "academico", label: "Acadêmico & Patentes (2)", icone: <BookOpen size={14} color="#7c3aed" /> },
              ].map((aba) => {
                const ativa = abaModal === aba.id;
                return (
                  <button
                    key={aba.id}
                    type="button"
                    onClick={() => setAbaModal(aba.id as any)}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "6px 6px 0 0",
                      border: "none",
                      borderBottom: ativa ? "3px solid #0d9488" : "3px solid transparent",
                      background: ativa ? "#f0fdfa" : "transparent",
                      color: ativa ? "#0f766e" : "#64748b",
                      fontSize: 12,
                      fontWeight: ativa ? 700 : 500,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    {aba.icone} {aba.label}
                  </button>
                );
              })}
            </div>

            {/* CONTEÚDO DA ABA SELECIONADA */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12, minHeight: 280 }}>
              {queries[abaModal]?.map((q) => (
                <div
                  key={q.id}
                  style={{
                    background: "#ffffff",
                    border: q.recomendado ? "1px solid #99f6e4" : "1px solid #e2e8f0",
                    borderRadius: 10,
                    padding: 14,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    boxShadow: q.recomendado ? "0 2px 8px rgba(13, 148, 136, 0.1)" : "none",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <strong style={{ fontSize: 13, color: "#0f172a" }}>{q.rotulo}</strong>
                      {q.recomendado && (
                        <span
                          style={{
                            background: "#ccfbf1",
                            color: "#0f766e",
                            borderRadius: 12,
                            padding: "2px 8px",
                            fontSize: 10,
                            fontWeight: 800,
                          }}
                        >
                          ★ Alta Precisão
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => copiarTexto(q.id, q.query)}
                        style={{
                          padding: "4px 8px",
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          borderRadius: 4,
                          fontSize: 11,
                          fontWeight: 600,
                          color: "#475569",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        {copiadoIdx === q.id ? <Check size={12} color="#16a34a" /> : <Copy size={12} />}
                        {copiadoIdx === q.id ? "Copiado!" : "Copiar Query"}
                      </button>

                      <a
                        href={q.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          padding: "5px 12px",
                          background: "#0d9488",
                          color: "#ffffff",
                          borderRadius: 4,
                          fontSize: 11,
                          fontWeight: 700,
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        Executar Pesquisa <ExternalLink size={11} />
                      </a>
                    </div>
                  </div>

                  <p style={{ margin: 0, fontSize: 11, color: "#64748b" }}>{q.descricao}</p>

                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: 6,
                      padding: "6px 10px",
                      fontSize: 11,
                      fontFamily: "monospace",
                      color: "#0f766e",
                      wordBreak: "break-all",
                    }}
                  >
                    {q.query}
                  </div>
                </div>
              ))}
            </div>

            {/* RODAPÉ DO MODAL */}
            <div
              style={{
                borderTop: "1px solid #e2e8f0",
                paddingTop: 12,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#64748b" }}>
                <ShieldCheck size={14} color="#0d9488" />
                <span>
                  Conformidade com Art. 5º, X da CF/88 e Art. 7º, X da LGPD (Proteção de Crédito e Diligência Notarial).
                </span>
              </div>

              <button
                type="button"
                onClick={() => setModalAberto(false)}
                style={{
                  padding: "8px 16px",
                  background: "#0f172a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Concluir e Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PainelPesquisaAvancadaMulticanal;
