import type React from "react";
import { useEffect, useState } from "react";
import { chamar, moeda } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Dados da operação para perguntas e para clientes MCP: números lidos do banco da empresa da sessão, no
 * momento da consulta, somente leitura. Cada chamada pelo MCP fica registrada na auditoria.
 */

interface Ferramenta {
  name: string;
  description: string;
  permission: string;
}
interface Indicadores {
  imoveisAtivos: number;
  vgvAcervo: number;
  leadsEmAtendimentoNaRoleta: number;
  leadsAguardandoAtribuicao: number;
  contratosLocacao: number | null;
  cobrancasEmAtraso: number | null;
  vistorias: number;
  rateiosDeComissao: number;
  consultadoEm: string;
}
export interface RespostaPergunta {
  origem: "ia" | "regra";
  pergunta: string | null;
  resposta: string;
  numerosUsados: Indicadores;
  dadosEstruturados: Indicadores;
  avisos?: string[];
  observacao?: string;
}

const ROTULOS: Record<string, string> = {
  imoveisAtivos: "Imóveis no site",
  vgvAcervo: "VGV do acervo",
  leadsEmAtendimentoNaRoleta: "Leads aguardando resposta",
  leadsAguardandoAtribuicao: "Leads sem corretor",
  contratosLocacao: "Contratos de locação",
  cobrancasEmAtraso: "Cobranças em atraso",
  vistorias: "Vistorias",
  rateiosDeComissao: "Rateios de comissão",
};

/** Resposta à pergunta (pura, para teste): texto, origem (IA ou regra), avisos e os números usados. */
export function RespostaPerguntaDados({ r }: { r: RespostaPergunta }) {
  return (
    <section className="op-cartao" aria-label="Resposta">
      <h2>Resposta</h2>
      <p>
        <span className="op-selo">
          {r.origem === "ia" ? "Origem: IA (conferida contra os indicadores)" : "Origem: regra"}
        </span>
      </p>
      <p style={{ whiteSpace: "pre-wrap" }}>{r.resposta}</p>
      {(r.avisos ?? []).map((a) => (
        <div key={a} className="op-aviso">
          {a}
        </div>
      ))}
      <h3>Números usados</h3>
      <ul>
        {Object.entries(r.numerosUsados)
          .filter(([k]) => k !== "consultadoEm")
          .map(([k, v]) => (
            <li key={k}>
              {ROTULOS[k] ?? k}:{" "}
              <strong>
                {v === null ? "—" : k === "vgvAcervo" ? moeda(Number(v)) : Number(v).toLocaleString("pt-BR")}
              </strong>
            </li>
          ))}
      </ul>
      <div className="op-vazio">
        Consultado em {new Date(r.numerosUsados.consultadoEm).toLocaleString("pt-BR")}.
        {r.observacao ? ` ${r.observacao}` : ""}
      </div>
    </section>
  );
}

export const McpPerguntarDadosIaPage: React.FC = () => {
  const [ferramentas, setFerramentas] = useState<Ferramenta[]>([]);
  const [dados, setDados] = useState<Indicadores | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pergunta, setPergunta] = useState("");
  const [resposta, setResposta] = useState<RespostaPergunta | null>(null);
  const [perguntando, setPerguntando] = useState(false);

  useEffect(() => {
    void chamar<{ tools: Ferramenta[] }>("/api/mcp/manifest").then((r) =>
      r.ok ? setFerramentas(r.dados.tools) : setErro(r.erro),
    );
  }, []);

  const consultar = async () => {
    const r = await chamar<{ dadosEstruturados: Indicadores }>("/api/ia/perguntar-dados", { corpo: {} });
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setDados(r.dados.dadosEstruturados);
  };

  const perguntar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setPerguntando(true);
    const r = await chamar<RespostaPergunta>("/api/ia/perguntar-dados", { corpo: { pergunta: pergunta.trim() } });
    setPerguntando(false);
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setResposta(r.dados);
    setDados(r.dados.dadosEstruturados);
  };

  const n = (v: number | null) => (v === null ? "—" : v.toLocaleString("pt-BR"));

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Dados da operação (MCP)</h1>
          <p>Somente leitura, no escopo da sua empresa. Clientes MCP usam POST /api/mcp/rpc com o token da sessão.</p>
        </div>
        <button type="button" className="op-botao" onClick={() => void consultar()}>
          Consultar agora
        </button>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      <section className="op-cartao">
        <h2>Perguntar aos dados</h2>
        <form onSubmit={perguntar} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <label style={{ flex: "1 1 280px" }}>
            Sua pergunta
            <input
              required
              minLength={3}
              maxLength={500}
              value={pergunta}
              onChange={(e) => setPergunta(e.target.value)}
              placeholder="Quantas cobranças estão em atraso?"
              style={{ display: "block", width: "100%" }}
            />
          </label>
          <button type="submit" className="op-botao" disabled={perguntando || pergunta.trim().length < 3}>
            {perguntando ? "Consultando…" : "Perguntar"}
          </button>
        </form>
        <p className="op-vazio">
          Com IA configurada, o modelo responde só com os indicadores calculados; resposta que cite número fora deles é
          descartada e vale a regra.
        </p>
      </section>
      {resposta && <RespostaPerguntaDados r={resposta} />}
      {dados && (
        <section className="op-cartao">
          <div className="op-grade">
            {(
              [
                ["Imóveis no site", n(dados.imoveisAtivos)],
                ["VGV do acervo", moeda(dados.vgvAcervo)],
                ["Leads aguardando resposta", n(dados.leadsEmAtendimentoNaRoleta)],
                ["Leads sem corretor", n(dados.leadsAguardandoAtribuicao)],
                ["Contratos de locação", n(dados.contratosLocacao)],
                ["Cobranças em atraso", n(dados.cobrancasEmAtraso)],
                ["Vistorias", n(dados.vistorias)],
                ["Rateios de comissão", n(dados.rateiosDeComissao)],
              ] as const
            ).map(([rotulo, valor]) => (
              <div key={rotulo} className="op-indicador">
                <strong>{valor}</strong>
                <span>{rotulo}</span>
              </div>
            ))}
          </div>
          <div className="op-vazio">Consultado em {new Date(dados.consultadoEm).toLocaleString("pt-BR")}.</div>
        </section>
      )}
      <section className="op-cartao">
        <h2>Ferramentas MCP</h2>
        {ferramentas.map((f) => (
          <div key={f.name}>
            <code>{f.name}</code> — {f.description} <span className="op-selo">{f.permission}</span>
          </div>
        ))}
      </section>
    </div>
  );
};

export default McpPerguntarDadosIaPage;
