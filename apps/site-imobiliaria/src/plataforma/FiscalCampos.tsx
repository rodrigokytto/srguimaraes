import type { api } from "../lib/api";

type Perfil = NonNullable<Awaited<ReturnType<typeof api.fiscal.resumo.query>>["perfil"]>;
export function FiscalCampos({ servico }: { servico?: Perfil["servico"] }) {
  return (
    <>
      <label>
        Inscrição municipal do prestador
        <input name="inscricao" required maxLength={30} defaultValue={servico?.inscricaoMunicipal} />
      </label>
      <label>
        Código IBGE do município (7 dígitos)
        <input
          name="municipio"
          required
          pattern="[0-9]{7}"
          inputMode="numeric"
          defaultValue={servico?.codigoMunicipio}
        />
      </label>
      <label>
        Item da lista de serviços
        <input
          name="item"
          required
          placeholder="Código da contabilidade"
          pattern="[0-9]{1,2}\.[0-9]{2}"
          defaultValue={servico?.itemListaServico}
        />
      </label>
      <label>
        Código tributário municipal
        <input name="codigoServico" required maxLength={30} defaultValue={servico?.codigoTributarioMunicipio} />
      </label>
      <label>
        Alíquota de ISS (%)
        <input name="aliquota" type="number" min="0" max="5" step="0.01" required defaultValue={servico?.aliquotaIss} />
      </label>
      <label>
        Natureza da operação (código da contabilidade)
        <input name="natureza" type="number" min="1" max="6" required defaultValue={servico?.naturezaOperacao} />
      </label>
      <label>
        ISS retido?
        <select name="retido" required defaultValue={servico ? (servico.issRetido ? "sim" : "nao") : ""}>
          <option value="" disabled>
            Selecione
          </option>
          <option value="sim">Sim</option>
          <option value="nao">Não</option>
        </select>
      </label>
      <label>
        Optante pelo Simples Nacional?
        <select name="simples" required defaultValue={servico ? (servico.optanteSimples ? "sim" : "nao") : ""}>
          <option value="" disabled>
            Selecione
          </option>
          <option value="sim">Sim</option>
          <option value="nao">Não</option>
        </select>
      </label>
    </>
  );
}
