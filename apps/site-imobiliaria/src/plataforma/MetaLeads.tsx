import { useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { lerTokenPainel } from "../lib/api";

type Estado = {
  configurado: boolean;
  workerPreparado: boolean;
  conexoes: {
    empresaId: string;
    formularios: {
      paginaId: string;
      formularioId: string;
      ativo: boolean;
      negocio: string;
      empresaNome: string;
      versao: number;
    }[];
  }[];
};
export default function MetaLeads() {
  const pode = temPermissao(useAmbiente(), "automacao.administrar");
  const [dados, setDados] = useState<Estado | null>(null),
    [ocupado, setOcupado] = useState(false);
  const [confirmado, setConfirmado] = useState(false),
    [mensagem, setMensagem] = useState(""),
    [erro, setErro] = useState("");
  async function solicitar(caminho: string, corpo?: object) {
    const r = await fetch(`/painel/meta/leads/${caminho}`, {
      method: corpo ? "POST" : "GET",
      headers: {
        authorization: `Bearer ${lerTokenPainel() ?? ""}`,
        ...(corpo ? { "content-type": "application/json" } : {}),
      },
      ...(corpo ? { body: JSON.stringify(corpo) } : {}),
    });
    if (!r.ok) throw Error("Não foi possível concluir. Confira acesso, configuração e versão atual.");
    return r.json();
  }
  async function conferir() {
    setOcupado(true);
    setErro("");
    try {
      setDados(await solicitar("empresas"));
    } catch {
      setErro("Conferência indisponível. Nenhuma conexão foi ativada.");
    } finally {
      setOcupado(false);
    }
  }
  async function agir(empresaId: string, controle?: { habilitado: boolean; versao: number }) {
    if (!confirmado || ocupado) return;
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      const r = await solicitar(controle ? "controle" : "processar", {
        empresaId,
        ...(controle ? { ...controle, confirmado: true } : {}),
      });
      setDados(await solicitar("empresas"));
      setMensagem(
        controle
          ? "Controle atualizado. O estado das permissões externas permanece separado."
          : `${r.processados} entrada(s) examinada(s). O resultado e as pendências ficam registrados no servidor.`,
      );
      setConfirmado(false);
    } catch {
      setErro("Ação não concluída. Atualize a conferência e verifique a configuração.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section className="grupo-cartao" aria-label="Instagram e Facebook: leads autorizados">
      <h2>Instagram e Facebook</h2>
      <p>
        Formulários autorizados chegam à empresa responsável e ao CRM. Seguidores e comentários não são listas de
        contatos autorizados.
      </p>
      <p>
        Primeira conexão: páginas, formulários e credenciais oficiais da Meta. Mensagens, comentários e métricas
        precisam de habilitações próprias.
      </p>
      <p>
        Na ótica, este fluxo recebe somente nome e contato. Não coleta receita, diagnóstico ou dado de saúde; também não
        autoriza marketing ou compartilhamento com outra empresa.
      </p>
      <a href="https://developers.facebook.com/apps/" target="_blank" rel="noreferrer">
        Abrir aplicativos oficiais da Meta
      </a>
      <p>
        Não cole tokens ou senhas nesta tela. A configuração dos ativos e segredos é feita pelo administrador da
        instalação.
      </p>
      <button type="button" disabled={!pode || ocupado} onClick={conferir}>
        {ocupado ? "Conferindo…" : "Verificar conexões Meta"}
      </button>
      {erro && <p role="alert">{erro}</p>}
      {mensagem && <p role="status">{mensagem}</p>}
      {dados && (
        <>
          {!dados.configurado && (
            <p role="status">
              Conector preparado; páginas, formulários e credenciais ainda não configurados. Nenhuma coleta ativa.
            </p>
          )}
          {dados.configurado && (
            <p>
              Roteamento configurado. A homologação real precisa comprovar recebimento e acesso no provedor.{" "}
              {dados.workerPreparado
                ? "Credencial do processador preparada; confirme o agendamento operacional."
                : "Processamento automático ainda sem credencial do agendador."}
            </p>
          )}
          {!dados.conexoes.length && <p>Nenhuma empresa com página e formulário associados nesta instalação.</p>}
          {!!dados.conexoes.length && (
            <label>
              <input type="checkbox" checked={confirmado} onChange={(e) => setConfirmado(e.target.checked)} /> Confirmo
              alterar a entrada ou reprocessar as pendências da empresa selecionada, sem enviar mensagens.
            </label>
          )}
          {dados.conexoes.map((c) => {
            const habilitado = c.formularios.some((f) => f.ativo),
              primeiro = c.formularios[0];
            return (
              <article key={c.empresaId}>
                <h3>{primeiro?.empresaNome ?? "Empresa com configuração incompleta"}</h3>
                <p>
                  {c.formularios.length} formulário(s) · entrada {habilitado ? "habilitada" : "pausada ou incompleta"}
                </p>
                <button
                  type="button"
                  disabled={!pode || ocupado || !confirmado || !primeiro}
                  onClick={() => agir(c.empresaId, { habilitado: !habilitado, versao: primeiro?.versao ?? 0 })}
                >
                  {habilitado ? "Pausar entrada" : "Retomar entrada"}
                </button>
                <button
                  type="button"
                  disabled={!pode || ocupado || !confirmado || !habilitado}
                  onClick={() => agir(c.empresaId)}
                >
                  Processar pendências
                </button>
              </article>
            );
          })}
        </>
      )}
    </section>
  );
}
