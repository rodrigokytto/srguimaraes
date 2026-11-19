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

export const McpPerguntarDadosIaPage: React.FC = () => {
  const [ferramentas, setFerramentas] = useState<Ferramenta[]>([]);
  const [dados, setDados] = useState<Indicadores | null>(null);
  const [erro, setErro] = useState<string | null>(null);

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
