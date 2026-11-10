import { useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { lerTokenPainel } from "../lib/api";
import { useCarregar } from "../lib/marca";

type Estado = {
  configurado: boolean;
  conectado: boolean;
  reconectar: boolean;
  expiraEm: string | null;
  conectadoEm: string | null;
  retorno: string;
};
async function consultar(): Promise<Estado> {
  const r = await fetch("/painel/mercadolivre", {
    headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` },
    cache: "no-store",
  });
  if (!r.ok) throw Error("Não foi possível conferir a conexão Mercado Livre.");
  return r.json();
}
const mensagensRetorno: Record<string, string> = {
  expirada:
    "A tentativa expirou após dez minutos. Inicie novamente e conclua a autorização sem deixar a aba esperando.",
  navegador:
    "O cookie da autorização não chegou ou não confere. Inicie e termine no mesmo navegador e perfil, permitindo os cookies da plataforma.",
  substituida:
    "Uma tentativa mais recente substituiu esta. Volte à tentativa mais recente ou inicie novamente, mantendo apenas uma autorização em andamento.",
  utilizada: "Este retorno já foi utilizado. Confira o estado da conexão antes de iniciar outra tentativa.",
  permissao: "O acesso de administração mudou durante a autorização. Entre novamente com um administrador da empresa.",
  aplicacao:
    "O Mercado Livre recusou as credenciais da aplicação. A equipe técnica precisa conferir o Client ID e a versão da chave no cofre.",
  codigo:
    "O Mercado Livre recusou o código temporário. Ele pode ter expirado ou já ter sido usado; inicie uma nova autorização.",
  provedor:
    "O Mercado Livre não concluiu a autorização. Tente novamente; se persistir, informe a referência abaixo à equipe técnica.",
  invalida: "O retorno não corresponde a uma autorização válida. Inicie a conexão por esta tela.",
  rede: "O servidor não conseguiu completar a comunicação segura com o Mercado Livre. Informe a referência à equipe técnica; nenhum certificado ou proteção foi desativado.",
  resposta:
    "O Mercado Livre retornou uma resposta incompatível para a conexão. Informe a referência à equipe técnica; nenhuma credencial foi aceita nessa tentativa.",
  interna:
    "Não foi possível concluir a conexão no servidor. Informe a referência abaixo à equipe técnica para identificar a etapa que falhou.",
};
export default function MercadoLivreConexao() {
  const r = useCarregar(consultar, []),
    pode = temPermissao(useAmbiente(), "automacao.administrar");
  const [confirmado, setConfirmado] = useState(false),
    [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState("");
  const retorno = new URLSearchParams(window.location.search);
  const motivoRetorno = retorno.get("motivo") ?? "";
  const avisoRetorno =
    retorno.get("mercadolivre") === "erro" && Object.hasOwn(mensagensRetorno, motivoRetorno)
      ? mensagensRetorno[motivoRetorno]
      : undefined;
  const referenciaRetorno = retorno.get("referencia") ?? "";
  const principal = window.location.origin === "https://nossacasa.kytto.com.br";
  async function conectar() {
    setOcupado(true);
    setErro("");
    try {
      const resposta = await fetch("/painel/mercadolivre/iniciar", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${lerTokenPainel() ?? ""}` },
        body: JSON.stringify({ confirmado }),
      });
      const j = await resposta.json();
      if (!resposta.ok) throw Error(j.erro ?? "Conexão indisponível.");
      const destino = new URL(j.url);
      if (destino.origin !== "https://auth.mercadolivre.com.br") throw Error("Destino de autorização inválido.");
      window.location.assign(destino.href);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Conexão indisponível.");
      setOcupado(false);
    }
  }
  async function desconectar() {
    setOcupado(true);
    setErro("");
    try {
      const resposta = await fetch("/painel/mercadolivre/desconectar", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${lerTokenPainel() ?? ""}` },
        body: JSON.stringify({ confirmado }),
      });
      if (!resposta.ok) throw Error("Não foi possível desconectar a conta.");
      setConfirmado(false);
      r.recarregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Conexão indisponível.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section aria-label="Autorização da conta Mercado Livre">
      <h3>Conectar a conta Mercado Livre</h3>
      {avisoRetorno && (
        <div role="alert">
          <p>{avisoRetorno}</p>
          {/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(referenciaRetorno) && (
            <p>Referência para suporte: {referenciaRetorno}</p>
          )}
        </div>
      )}
      {r.erro ? (
        <p role="alert">{r.erro}</p>
      ) : !r.dados ? (
        <p>Conferindo conexão…</p>
      ) : (
        <>
          <p>
            {!r.dados.configurado
              ? "Aplicação ainda não configurada no cofre. O cadastro e o consentimento do responsável precisam ser concluídos."
              : r.dados.reconectar
                ? "A autorização precisa ser renovada pelo responsável."
                : r.dados.conectado
                  ? "Conta conectada a esta empresa. A homologação de itens e frete ainda é uma etapa separada."
                  : "Aplicação configurada. Falta autorizar a conta no Mercado Livre."}
          </p>
          <p>
            O consentimento acontece no Mercado Livre. Senha, Client Secret e tokens não são solicitados nesta tela. A
            conexão não autoriza compra, envio de mensagens ou publicação de anúncios.
          </p>
          {!principal && (
            <p>
              Conecte pelo{" "}
              <a href="https://nossacasa.kytto.com.br/plataforma/construtora/suprimentos?painel=marketplaces">
                endereço de autorização do Mercado Livre
              </a>
              ; o retorno OAuth é fixo para proteger a sessão.
            </p>
          )}
          <label>
            <input
              type="checkbox"
              checked={confirmado}
              onChange={(e) => setConfirmado(e.target.checked)}
              disabled={!pode || !r.dados.configurado || !principal || ocupado}
            />
            Confirmo que quero alterar a conexão desta conta com a empresa atual. Ao autorizar, vou revisar as
            permissões no Mercado Livre.
          </label>
          <button
            type="button"
            onClick={conectar}
            disabled={!pode || !confirmado || !r.dados.configurado || !principal || ocupado}
          >
            {ocupado
              ? "Abrindo autorização…"
              : r.dados.conectado
                ? "Reautorizar no Mercado Livre"
                : "Autorizar no Mercado Livre"}
          </button>
          {r.dados.conectado && (
            <button type="button" onClick={desconectar} disabled={!pode || !confirmado || !principal || ocupado}>
              Desconectar desta empresa
            </button>
          )}
          {r.dados.conectado && (
            <p>
              A desconexão local interrompe o uso dos tokens pela plataforma. Você também pode revogar a autorização nas
              configurações do Mercado Livre.
            </p>
          )}
        </>
      )}
      {erro && <p role="alert">{erro}</p>}
    </section>
  );
}
