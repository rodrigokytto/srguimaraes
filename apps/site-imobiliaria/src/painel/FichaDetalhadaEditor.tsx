import { useState } from "react";
import type { DadosImovel } from "../lib/api";

type Ficha = NonNullable<DadosImovel["fichaDetalhada"]>;
const OPCOES_FICHA = {
  condicao: {
    nome: "Condição",
    valores: { novo: "Novo", usado: "Usado", em_construcao: "Em construção", na_planta: "Na planta" },
  },
  conservacao: {
    nome: "Conservação",
    valores: { excelente: "Excelente", boa: "Boa", requer_reforma: "Requer reforma" },
  },
  mobiliado: { nome: "Mobiliado", valores: { sim: "Sim", parcial: "Parcialmente", nao: "Não" } },
  acessibilidade: { nome: "Acessibilidade", valores: { sim: "Sim", parcial: "Parcial", nao: "Não" } },
  orientacaoSolar: {
    nome: "Orientação solar",
    valores: {
      norte: "Norte",
      sul: "Sul",
      leste: "Leste",
      oeste: "Oeste",
      nordeste: "Nordeste",
      noroeste: "Noroeste",
      sudeste: "Sudeste",
      sudoeste: "Sudoeste",
    },
  },
} as const;
export function FichaDetalhadaEditor({ valor, onChange }: { valor?: Ficha; onChange: (f: Ficha) => void }) {
  const f = valor ?? { ambientes: [] };
  const [nome, setNome] = useState("");
  const [area, setArea] = useState("");
  const [descricao, setDescricao] = useState("");
  const [erro, setErro] = useState("");
  return (
    <section className="painel-bloco">
      <h2>Ficha detalhada e ambientes</h2>
      <p className="nota">
        Registre somente informações conferidas. “Não informado” não significa que o imóvel não possui o item. Estes
        dados aparecem no anúncio.
      </p>
      <div className="campos-dupla">
        {Object.entries(OPCOES_FICHA).map(([k, o]) => (
          <div className="campo" key={k}>
            <label htmlFor={`ficha-${k}`}>{o.nome}</label>
            <select
              id={`ficha-${k}`}
              value={String(f[k as keyof Ficha] ?? "")}
              onChange={(e) => onChange({ ...f, [k]: e.target.value || undefined })}
            >
              <option value="">Não informado</option>
              {Object.entries(o.valores).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        ))}
        <div className="campo">
          <label htmlFor="ficha-ano">Ano de construção</label>
          <input
            id="ficha-ano"
            type="number"
            min={1800}
            max={2200}
            value={f.anoConstrucao ?? ""}
            onChange={(e) => onChange({ ...f, anoConstrucao: e.target.value ? Number(e.target.value) : undefined })}
          />
        </div>
        <div className="campo">
          <label htmlFor="ficha-andar">Andar (0 para térreo)</label>
          <input
            id="ficha-andar"
            type="number"
            min={-5}
            max={200}
            value={f.andar ?? ""}
            onChange={(e) => onChange({ ...f, andar: e.target.value ? Number(e.target.value) : undefined })}
          />
        </div>
        <div className="campo">
          <label htmlFor="ficha-elevador">Elevador</label>
          <select
            id="ficha-elevador"
            value={f.elevador === undefined ? "" : String(f.elevador)}
            onChange={(e) =>
              onChange({ ...f, elevador: e.target.value === "" ? undefined : e.target.value === "true" })
            }
          >
            <option value="">Não informado</option>
            <option value="true">Sim</option>
            <option value="false">Não</option>
          </select>
        </div>
      </div>
      <h3>Ambientes e medidas</h3>
      <div className="campo">
        <label htmlFor="ambiente-nome">Nome do ambiente</label>
        <input
          id="ambiente-nome"
          maxLength={80}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Sala integrada, suíte, varanda…"
        />
      </div>
      <div className="campo">
        <label htmlFor="ambiente-area">Área do ambiente em m² (opcional)</label>
        <input
          id="ambiente-area"
          type="number"
          step="0.01"
          min="0.01"
          max={100000}
          value={area}
          onChange={(e) => setArea(e.target.value)}
        />
      </div>
      <div className="campo">
        <label htmlFor="ambiente-descricao">Detalhes do ambiente</label>
        <textarea
          id="ambiente-descricao"
          maxLength={500}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
        />
      </div>
      <button
        type="button"
        className="botao botao-contorno"
        disabled={(f.ambientes?.length ?? 0) >= 40}
        onClick={() => {
          if (nome.trim().length < 2 || (area !== "" && !(Number(area) > 0 && Number(area) <= 100000))) {
            setErro("Informe o nome e uma área positiva, quando conhecida.");
            return;
          }
          onChange({
            ...f,
            ambientes: [
              ...(f.ambientes ?? []),
              { nome: nome.trim(), area: area ? Number(area) : undefined, descricao: descricao.trim() },
            ],
          });
          setNome("");
          setArea("");
          setDescricao("");
          setErro("");
        }}
      >
        Incluir ambiente
      </button>
      {erro && <p role="status">{erro}</p>}
      <ul>
        {f.ambientes?.map((a, n) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: itens não mantêm estado local; os dados ficam no formulário pai.
          <li key={`${a.nome}-${n}`}>
            <strong>{a.nome}</strong>
            {a.area ? ` · ${a.area} m²` : ""}
            {a.descricao && <p>{a.descricao}</p>}
            <button
              type="button"
              onClick={() => onChange({ ...f, ambientes: f.ambientes?.filter((_, k) => k !== n) })}
              aria-label={`Remover ambiente ${a.nome}`}
            >
              Remover
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
