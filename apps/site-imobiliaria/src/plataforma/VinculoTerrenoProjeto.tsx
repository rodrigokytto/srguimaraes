import { useState } from "react";
import BuscaCadastro from "../componentes/BuscaCadastro";
import { api, SITE } from "../lib/api";

type Dados = Awaited<ReturnType<typeof api.construtora.inteligencia.query>>;
type Projeto = Dados["projetosPrivados"][number];
export default function VinculoTerrenoProjeto({
  projeto: p,
  terrenos,
  planejar,
  ocupado,
  agir,
}: {
  projeto: Projeto;
  terrenos: Dados["terrenos"];
  planejar: boolean;
  ocupado: boolean;
  agir: (fn: () => Promise<unknown>) => Promise<void>;
}) {
  const [historico, setHistorico] = useState<Awaited<
    ReturnType<typeof api.construtora.projetosPrivados.historicoTerreno.query>
  > | null>(null);
  const [erro, setErro] = useState("");
  const vinculo = p.terrenoVinculo,
    referencia = vinculo?.terreno,
    atual = terrenos.find((t) => t.id === referencia?.id && t.site === referencia.site) ?? referencia;
  return (
    <section aria-label={`Terreno do projeto ${p.nome}`}>
      <h4>Terreno vinculado</h4>
      <p>
        {atual ? `${atual.codigo} · ${atual.titulo}` : "Sem terreno vinculado"}. Vínculo declarado pela equipe, sem
        comprovar propriedade, aquisição ou aprovação.
      </p>
      {atual && !terrenos.some((t) => t.id === atual.id && t.site === atual.site) && (
        <p role="note">
          Referência histórica do vínculo sem cadastro atual conferido nesta consulta. Confira com a equipe antes de
          decidir.
        </p>
      )}
      {vinculo && (
        <p>
          Justificativa: {vinculo.justificativa} · registrado em {new Date(vinculo.em).toLocaleString("pt-BR")} ·
          revisão {vinculo.revisao} · responsável {vinculo.autor}.
        </p>
      )}
      {planejar && (
        <form
          className="ict-formulario-privado"
          key={p.revisao}
          aria-label={`Vincular terreno a ${p.nome}`}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void agir(() =>
              api.construtora.projetosPrivados.vincularTerreno.mutate({
                site: SITE,
                projetoId: p.id,
                revisao: p.revisao,
                terrenoId: String(f.get("terrenoId") ?? "") || null,
                justificativa: String(f.get("justificativa") ?? ""),
              }),
            );
          }}
        >
          <BuscaCadastro
            nome="terrenoId"
            rotulo="Terreno do acervo público"
            padrao={atual?.id ?? ""}
            vazio="Sem vínculo / remover vínculo"
            dicaBusca="Código, título, cidade ou bairro"
            opcoes={[
              ...terrenos.map((t) => ({
                valor: t.id,
                rotulo: [t.codigo, t.titulo, t.cidade, t.bairro].join(" · "),
              })),
              ...(atual && !terrenos.some((t) => t.id === atual.id)
                ? [{ valor: atual.id, rotulo: "Vínculo atual fora do recorte" }]
                : []),
            ]}
          />
          <label>
            Justificativa do vínculo ou remoção
            <textarea name="justificativa" minLength={10} maxLength={1000} required />
          </label>
          <p>
            Escolha explícita para estudo. Não inclua dados pessoais. A alteração será registrada no histórico; se o
            projeto mudou, atualize a visão antes de tentar novamente.
          </p>
          <button type="submit" disabled={ocupado}>
            Registrar vínculo do terreno
          </button>
        </form>
      )}
      <button
        type="button"
        disabled={ocupado}
        onClick={() => {
          setErro("");
          void api.construtora.projetosPrivados.historicoTerreno
            .query({ projetoId: p.id })
            .then(setHistorico)
            .catch(() => setErro("Não foi possível consultar o histórico. Tente novamente."));
        }}
      >
        Consultar histórico do vínculo
      </button>
      {erro && <p role="alert">{erro}</p>}
      {historico && (
        <>
          <p>{historico.length} alterações registradas.</p>
          <ol>
            {historico.map((h) => (
              <li key={h.revisao}>
                Revisão {h.revisao} · {h.terreno?.codigo ?? "Vínculo removido"} · {h.justificativa} ·{" "}
                {new Date(h.em).toLocaleString("pt-BR")} · responsável {h.autor}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
