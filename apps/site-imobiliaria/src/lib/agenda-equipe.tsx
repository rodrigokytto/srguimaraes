import { useState } from "react";
import { temPermissao, useAmbiente } from "./ambiente";
import { lerTokenPainel } from "./api";
import { useCarregar } from "./marca";

export function useEscopoAgenda(habilitada = true) {
  const ambiente = useAmbiente();
  const equipe =
    habilitada && (temPermissao(ambiente, "agenda.equipe.ler") || temPermissao(ambiente, "acesso.gerenciar"));
  const [minhas, setMinhas] = useState(false);
  const pessoas = useCarregar(async (): Promise<{ id: string; nome: string }[]> => {
    if (!equipe) return [];
    const resposta = await fetch("/painel/equipe?agenda=1", {
      headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` },
    });
    if (!resposta.ok) throw Error("Não foi possível consultar os nomes da equipe.");
    return resposta.json();
  }, [equipe]);
  return {
    equipe,
    somenteMinhas: !equipe || minhas,
    setMinhas,
    responsaveis: new Map((pessoas.dados ?? []).map(({ id, nome }) => [id, nome])),
  };
}

export function VisaoAgenda({ equipe, somenteMinhas, setMinhas }: ReturnType<typeof useEscopoAgenda>) {
  return equipe ? (
    <label>
      Visão da agenda
      <select
        value={somenteMinhas ? "minha" : "equipe"}
        onChange={(evento) => setMinhas(evento.target.value === "minha")}
      >
        <option value="equipe">Agenda da equipe</option>
        <option value="minha">Minha agenda</option>
      </select>
    </label>
  ) : (
    <p>Minha agenda · Visitas e ações atribuídas a você.</p>
  );
}

export function nomeNaAgenda(responsaveis: Map<string, string>, id: string | null) {
  return id ? (responsaveis.get(id) ?? "Responsável cadastrado") : "Aguardando atribuição";
}
