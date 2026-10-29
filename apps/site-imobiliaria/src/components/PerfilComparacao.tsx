import { useState } from "react";
import type { PerfilComparacao as Perfil } from "../lib/perfil-comparacao";
import { formatarReais, lerReais } from "../portal/moeda";

export function PerfilComparacao({ valor, onChange }: { valor: Perfil; onChange: (perfil: Perfil) => void }) {
  const [orcamento, setOrcamento] = useState("");
  const [erro, setErro] = useState("");
  return (
    <section className="perfil-comparacao" aria-labelledby="perfil-comparacao-titulo">
      <h2 id="perfil-comparacao-titulo">Compare pelo que importa para você</h2>
      <p>
        As colunas se reorganizam pelas informações do anúncio: primeiro menos incompatibilidades, depois menos dados a
        confirmar. Seus critérios ficam somente nesta tela.
      </p>
      <div className="campos-dupla">
        <div className="campo">
          <label htmlFor="perfil-finalidade">O que você procura</label>
          <select
            id="perfil-finalidade"
            value={valor.finalidade}
            onChange={(e) => {
              setOrcamento("");
              setErro("");
              onChange({ ...valor, finalidade: e.target.value as Perfil["finalidade"], orcamento: undefined });
            }}
          >
            <option value="venda">Comprar</option>
            <option value="aluguel">Alugar</option>
          </select>
        </div>
        <div className="campo">
          <label htmlFor="perfil-orcamento">
            {valor.finalidade === "venda" ? "Limite para compra" : "Limite mensal com condomínio e IPTU"}
          </label>
          <input
            id="perfil-orcamento"
            inputMode="decimal"
            placeholder="Sem limite informado"
            value={orcamento}
            aria-invalid={!!erro}
            aria-describedby={erro ? "perfil-orcamento-erro" : undefined}
            onChange={(e) => {
              setOrcamento(e.target.value);
              try {
                const n = e.target.value.trim() ? lerReais(e.target.value) : undefined;
                if (n !== undefined && n <= 0) throw Error();
                onChange({ ...valor, orcamento: n === undefined ? undefined : n / 100 });
                setErro("");
              } catch {
                onChange({ ...valor, orcamento: undefined });
                setErro("Orçamento não aplicado. Informe um valor positivo para incluir esse critério.");
              }
            }}
            onBlur={() => {
              if (!erro && orcamento.trim()) setOrcamento(formatarReais(lerReais(orcamento)));
            }}
          />
          {erro && (
            <p id="perfil-orcamento-erro" role="alert">
              {erro}
            </p>
          )}
        </div>
        {(
          [
            ["quartosMin", "Quartos desejados"],
            ["vagasMin", "Vagas desejadas"],
          ] as const
        ).map(([k, nome]) => (
          <div className="campo" key={k}>
            <label htmlFor={`perfil-${k}`}>{nome}</label>
            <select
              id={`perfil-${k}`}
              value={valor[k] ?? 0}
              onChange={(e) => onChange({ ...valor, [k]: Number(e.target.value) || undefined })}
            >
              <option value={0}>Sem mínimo</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} ou mais
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      <fieldset>
        <legend>Também preciso</legend>
        {(
          [
            ["acessibilidade", "Acessibilidade informada como completa"],
            ["elevador", "Elevador"],
            ["video", "Vídeo para conhecer o imóvel"],
          ] as const
        ).map(([k, nome]) => (
          <label key={k} className="marcar">
            <input
              type="checkbox"
              checked={!!valor[k]}
              onChange={(e) => onChange({ ...valor, [k]: e.target.checked })}
            />
            {nome}
          </label>
        ))}
      </fieldset>
      <p className="nota">
        Dados ausentes continuam pendentes. Quantidade zero sem confirmação exige consulta à equipe. Os critérios não
        são laudo, aprovação de crédito ou garantia de disponibilidade.
      </p>
    </section>
  );
}
