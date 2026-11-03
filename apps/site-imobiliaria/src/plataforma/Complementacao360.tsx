import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

const ROTULOS: Record<string, string> = {
  documento: "Documento válido",
  nascimento: "Nascimento",
  telefone: "Telefone",
  email: "E-mail",
  logradouro: "Logradouro",
  bairro: "Bairro",
  municipio: "Município e UF",
  cep: "CEP com formato válido",
};

export default function Complementacao360({ pessoaId }: { pessoaId?: string }) {
  return pessoaId ? <Individual pessoaId={pessoaId} /> : <Diagnostico />;
}

function Diagnostico() {
  const consulta = useCarregar(() => api.pessoas.clientes.complementacao.diagnostico.query(), []);
  if (consulta.erro) return <Erro mensagem={consulta.erro} tentar={consulta.recarregar} />;
  if (!consulta.dados) return <Carregando texto="Conferindo lacunas dos cadastros…" />;
  const d = consulta.dados;
  return (
    <section className="grupo-cartao" aria-label="Diagnóstico de complementação cadastral">
      <h2>Completar perfis com evidências</h2>
      <p>
        {d.pessoas.toLocaleString("pt-BR")} pessoas · {d.cadastros.toLocaleString("pt-BR")} cadastros de origem
      </p>
      <p>
        <strong>{d.comLacunas.toLocaleString("pt-BR")}</strong> pessoas com dados faltantes ·{" "}
        <strong>{d.comConflitos.toLocaleString("pt-BR")}</strong> com divergências de documento ou nascimento.
      </p>
      <p className="c360-nota">
        Dados presentes ainda precisam de confirmação. Nenhum contato ou dado pessoal é enviado a buscadores.
      </p>
      {d.pessoas === 0 ? (
        <p>Nenhum perfil ativo com cadastro de origem neste ambiente.</p>
      ) : (
        <ul className="c360-lista">
          {d.lacunas.map((l) => (
            <li key={l.campo}>
              <strong>{l.rotulo}</strong>: {l.pessoas.toLocaleString("pt-BR")} pessoas sem esse dado, de{" "}
              {l.aplicaveis.toLocaleString("pt-BR")} aplicáveis.
              <p className="c360-origem">Próxima fonte: {l.fonte}.</p>
            </li>
          ))}
        </ul>
      )}
      {d.operacionaisUisa > 0 && (
        <p className="grupo-aviso">
          {d.operacionaisUisa.toLocaleString("pt-BR")} perfis têm origem operacional UISA. A importação não autoriza
          ofertas nem compartilhamento comercial.
        </p>
      )}
      <h3>Fontes e próximos passos</h3>
      <ul className="c360-lista">
        <li>
          <strong>IBGE · municípios MT</strong> — abra a conferência de um perfil para comparar a cidade e a UF
          existentes com a referência oficial. Sem cadastro alterado ou comprovação de residência.
          <p>
            <a href="https://servicodados.ibge.gov.br/api/docs/localidades" target="_blank" rel="noreferrer">
              Documentação da fonte pública
            </a>
          </p>
        </li>
        <li>
          <strong>Contato e documentos</strong> — complementar com exportação de um sistema autorizado ou confirmação do
          titular. Nenhum telefone ou e-mail é deduzido.
        </li>
        <li>
          <strong>ViaCEP</strong> — indicado para preenchimento durante o atendimento. A fonte restringe validação
          massiva de bases; essa coleta em lote permanece desativada.
        </li>
      </ul>
      <p className="c360-origem">Diagnóstico de {new Date(d.calculadoEm).toLocaleString("pt-BR")}. Somente leitura.</p>
      <button type="button" className="plat-botao" disabled={consulta.carregando} onClick={consulta.recarregar}>
        Atualizar diagnóstico
      </button>
    </section>
  );
}

function Individual({ pessoaId }: { pessoaId: string }) {
  const consulta = useCarregar(() => api.pessoas.clientes.complementacao.perfil.query({ pessoaId }), [pessoaId]);
  if (consulta.erro) return <Erro mensagem={consulta.erro} tentar={consulta.recarregar} />;
  if (!consulta.dados) return <Carregando texto="Conferindo dados e referência geográfica…" />;
  const p = consulta.dados;
  return (
    <section aria-label="Conferência de complemento do perfil">
      <p>
        <strong>Dados faltantes:</strong>{" "}
        {p.ausentes.length ? p.ausentes.map((c) => ROTULOS[c]).join(", ") : "Nenhuma lacuna nos campos avaliados."}
      </p>
      {p.conflitos.length > 0 && (
        <p role="note" className="grupo-aviso">
          Divergências entre fontes: {p.conflitos.map((c) => ROTULOS[c]).join(", ")}. Confira com o titular; nenhum
          valor foi escolhido automaticamente.
        </p>
      )}
      {p.operacionalUisa && (
        <p className="c360-nota">
          Origem operacional UISA. Não usar esta conferência para autorizar contato comercial.
        </p>
      )}
      {p.estadoFonte === "indisponivel" ? (
        <p role="status">
          Catálogo IBGE indisponível. Os dados do perfil foram preservados; nenhuma consulta por nome ou CPF foi
          realizada.
        </p>
      ) : (
        <>
          <h4>Referência geográfica oficial</h4>
          {p.sugestoes.length ? (
            <ul className="c360-lista">
              {p.sugestoes.map((s) => (
                <li key={s.registroId}>
                  {s.municipio}/{s.uf} · código IBGE {s.municipioId}.
                  <p className="c360-origem">
                    Correspondência com o município já informado em um cadastro de origem. Confirme o endereço com o
                    titular antes de aplicar qualquer mudança.
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              Sem correspondência exata na referência de Mato Grosso. Não inferimos a UF nem aproximamos cidades pelo
              nome.
            </p>
          )}
          {p.fonte && (
            <p className="c360-origem">
              <a href={p.fonte.url} target="_blank" rel="noreferrer">
                {p.fonte.nome}
              </a>{" "}
              · leitura em {new Date(p.fonte.coletadoEm).toLocaleString("pt-BR")}.
            </p>
          )}
        </>
      )}
      <p>
        Telefone, e-mail, documentos e endereço completo dependem de fonte autorizada ou confirmação do titular. Nenhuma
        alteração é feita por esta conferência.
      </p>
      <button type="button" className="plat-botao" disabled={consulta.carregando} onClick={consulta.recarregar}>
        Conferir novamente
      </button>
    </section>
  );
}
