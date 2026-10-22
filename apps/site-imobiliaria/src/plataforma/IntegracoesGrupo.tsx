import { Plug, RefreshCw } from "lucide-react";
import { useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import "./grupo.css";

const ESTADO = {
  pendente: "Aguardando configuração",
  configurada: "Configurada · falta verificar",
  validada: "Capacidade verificada",
  falha: "Falha na verificação",
};
export default function IntegracoesGrupo() {
  const ambiente = useAmbiente();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const r = useCarregar(() => api.integracoes.listar.query({ site: SITE }), []);
  const verificar = async () => {
    setOcupado(true);
    setErro("");
    try {
      await api.integracoes.verificar.mutate({ site: SITE });
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando capacidades e configurações…" />;
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Conectores e saúde operacional</span>
          <h1>Central de integrações</h1>
          <p>Cada conexão informa o que foi validado, quando e quais etapas faltam para operar.</p>
        </div>
        <button
          type="button"
          className="plat-botao"
          disabled={ocupado || !temPermissao(ambiente, "integracoes.verificar")}
          onClick={verificar}
        >
          <RefreshCw size={16} aria-hidden="true" />
          {ocupado ? "Verificando…" : "Verificar conexões públicas"}
        </button>
      </header>
      <p className="grupo-aviso">
        A verificação consulta IBGE e Banco Central, sem enviar dados de clientes. Configuração de credencial, feed
        gerado ou biblioteca instalada não significa emissão fiscal, atendimento WhatsApp ou publicação em portal
        concluída.
      </p>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      <section className="grupo-integracoes">
        {r.dados.map((i) => (
          <article className="grupo-cartao" key={i.id}>
            <div className="grupo-topo">
              <Plug size={20} aria-hidden="true" />
              <span className={`grupo-status ${i.estado}`}>
                {i.id === "vrsync" && i.estado === "validada" ? "XML local disponível" : ESTADO[i.estado]}
              </span>
            </div>
            <p className="grupo-eyebrow">{i.categoria}</p>
            <h2>{i.nome}</h2>
            <p>{i.capacidade}</p>
            <p className="grupo-ajuda">{i.detalhe}</p>
            {i.verificadaEm && (
              <p className="grupo-ajuda">Última verificação: {new Date(i.verificadaEm).toLocaleString("pt-BR")}</p>
            )}
            {i.pendencias.length > 0 && (
              <ul>
                {i.pendencias.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
