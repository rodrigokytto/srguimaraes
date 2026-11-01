import { useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

type Entrada = Parameters<typeof api.fiscal.implantacao.salvar.mutate>[0];
export default function FiscalImplantacao() {
  const r = useCarregar(() => api.fiscal.implantacao.obter.query({ site: SITE }), []);
  const pode = temPermissao(useAmbiente(), "fiscal.configurar");
  const [ocupado, setOcupado] = useState(false),
    [mensagem, setMensagem] = useState("");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (r.carregando) return <Carregando texto="Consultando cadastro de implantação…" />;
  const d = r.dados;
  return (
    <section className="grupo-cartao" aria-label="Cadastro de implantação fiscal">
      <h2>Implantação fiscal do estabelecimento</h2>
      <p>
        Informações declaradas pela equipe. Não habilitam emissão nem comprovam certificado, credenciamento ou conexão.
        CNPJ do emitente continua no perfil fiscal existente. Não informe senha, CSC ou conteúdo de certificado aqui.
      </p>
      {mensagem && <p role="status">{mensagem}</p>}
      <form
        key={d?.revisao ?? 0}
        onSubmit={async (e) => {
          e.preventDefault();
          setOcupado(true);
          setMensagem("");
          const dados = Object.fromEntries(new FormData(e.currentTarget)) as Entrada["dados"];
          try {
            await api.fiscal.implantacao.salvar.mutate({ site: SITE, revisao: d?.revisao ?? 0, dados });
            setMensagem("Cadastro de implantação salvo. Emissão fiscal permanece sujeita à homologação.");
            r.recarregar();
          } catch (erro) {
            setMensagem(mensagemErro(erro));
          } finally {
            setOcupado(false);
          }
        }}
      >
        <fieldset disabled={!pode || ocupado}>
          <legend>Dados para conferência fiscal</legend>
          <label>
            Regime declarado
            <select name="regime" defaultValue={d?.dados.regime ?? "nao_informado"}>
              <option value="nao_informado">Não informado</option>
              <option value="simples">Simples Nacional</option>
              <option value="normal">Regime normal</option>
              <option value="mei">MEI</option>
            </select>
          </label>
          <label>
            UF
            <select name="uf" defaultValue={d?.dados.uf ?? "MT"}>
              {"AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO"
                .split(" ")
                .map((uf) => (
                  <option key={uf}>{uf}</option>
                ))}
            </select>
          </label>
          <label>
            Código IBGE do município
            <input
              name="municipioIbge"
              inputMode="numeric"
              pattern="[0-9]{7}"
              required
              defaultValue={d?.dados.municipioIbge ?? ""}
            />
          </label>
          <label>
            Inscrição estadual (vazio se não informada)
            <input name="inscricaoEstadual" maxLength={30} defaultValue={d?.dados.inscricaoEstadual ?? ""} />
          </label>
          <label>
            Inscrição municipal (vazio se não informada)
            <input name="inscricaoMunicipal" maxLength={30} defaultValue={d?.dados.inscricaoMunicipal ?? ""} />
          </label>
          {(
            [
              ["certificado", "Certificado digital"],
              ["credenciamento", "Credenciamento na SEFAZ"],
              ["csc", "CSC para NFC-e"],
            ] as const
          ).map(([campo, rotulo]) => (
            <label key={campo}>
              {rotulo}
              <select name={campo} defaultValue={d?.dados[campo] ?? "nao_verificado"}>
                <option value="nao_verificado">Não verificado</option>
                <option value="pendente">Pendente</option>
                <option value="declarado_disponivel">Disponível segundo a equipe; verificar</option>
              </select>
            </label>
          ))}
          <button className="plat-botao" type="submit">
            {ocupado ? "Salvando…" : "Salvar cadastro de implantação"}
          </button>
        </fieldset>
      </form>
      {d && (
        <p>
          Revisão {d.revisao} · atualização {new Date(d.atualizadoEm).toLocaleString("pt-BR")}. Alterações são
          preservadas no histórico.
        </p>
      )}
    </section>
  );
}
