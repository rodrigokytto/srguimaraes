import { useEffect, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
export function DistribuicaoAcoes({ empresaId }: { empresaId: string }) {
  const r = useCarregar(() => api.crm.comercial.distribuicao.query({ empresaId }), [empresaId]);
  const [ativa, setAtiva] = useState(false),
    [ids, setIds] = useState<string[]>([]),
    [minutos, setMinutos] = useState(15),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    if (r.dados) {
      setAtiva(r.dados.config?.ativa ?? false);
      setIds(r.dados.config?.participantes ?? []);
      setMinutos(r.dados.config?.minutos ?? 15);
    }
  }, [r.dados]);
  if (!r.dados?.podeConfigurar) return null;
  return (
    <details>
      <summary>Distribuição das ações de primeiro contato</summary>
      <p>
        Quando as fontes forem reavaliadas, ações abertas sem atendimento após o prazo serão atribuídas ao participante
        disponível com menor carga. Isso muda o responsável pela ação comercial; não envia mensagem nem altera
        contratos. Começa desligado.
      </p>
      <label style={{ display: "flex", gap: 8, minHeight: 44, alignItems: "center" }}>
        <input type="checkbox" checked={ativa} onChange={(e) => setAtiva(e.target.checked)} />
        Aplicar distribuição nas próximas reavaliações
      </label>
      <label>
        Prazo em minutos
        <input type="number" min="5" max="1440" value={minutos} onChange={(e) => setMinutos(Number(e.target.value))} />
      </label>
      <fieldset>
        <legend>Participantes disponíveis</legend>
        {r.dados.participantes.map((u) => (
          <label key={u.id} style={{ display: "flex", gap: 8, minHeight: 44, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={ids.includes(u.id)}
              onChange={(e) => setIds((a) => (e.target.checked ? [...a, u.id] : a.filter((id) => id !== u.id)))}
            />
            {u.nome}
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        className="plat-botao sec"
        disabled={ocupado}
        onClick={() => {
          setOcupado(true);
          setErro("");
          void api.crm.comercial.configurarDistribuicao
            .mutate({ empresaId, ativa, participantes: ids, minutos })
            .then(() => r.recarregar())
            .catch((e) => setErro(mensagemErro(e)))
            .finally(() => setOcupado(false));
        }}
      >
        Salvar regra de distribuição
      </button>
      {erro && <p role="alert">{erro}</p>}
    </details>
  );
}
