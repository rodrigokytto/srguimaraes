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
        {d.pessoas.toLocaleString("pt-BR")} pessoas · {d.cadastros.toLocaleString("pt-BR")} registros cadastrais
      </p>
      <p>
        <strong>{d.comLacunas.toLocaleString("pt-BR")}</strong> pessoas com dados faltantes ·{" "}
        <strong>{d.comConflitos.toLocaleString("pt-BR")}</strong> com divergências de documento ou nascimento.
      </p>
      <p className="c360-nota">
        Dados presentes ainda precisam de confirmação. Nenhum contato ou dado pessoal é enviado a buscadores.
      </p>
      {d.pessoas === 0 ? (
        <p>Nenhum perfil ativo com cadastro neste ambiente.</p>
      ) : (
        <ul className="c360-lista">
          {d.lacunas.map((l) => (
            <li key={l.campo}>
              <strong>{l.rotulo}</strong>: {l.pessoas.toLocaleString("pt-BR")} pessoas sem esse dado, de{" "}
              {l.aplicaveis.toLocaleString("pt-BR")} aplicáveis.
            </li>
          ))}
        </ul>
      )}
      <h3>Próximos passos</h3>
      <p>
        Confira os dados faltantes com o titular. Contato e documentos dependem de confirmação; nenhum telefone ou
        e-mail é deduzido.
      </p>
      <p className="c360-nota">
        O cadastro não autoriza ofertas nem compartilhamento comercial. Confira os consentimentos antes de iniciar
        contato.
      </p>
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
          Dados divergentes: {p.conflitos.map((c) => ROTULOS[c]).join(", ")}. Confira com o titular; nenhum valor foi
          escolhido automaticamente.
        </p>
      )}
      {p.estadoFonte === "indisponivel" ? (
        <p role="status">
          Conferência geográfica indisponível. Os dados do perfil foram preservados; nenhuma consulta por nome ou CPF
          foi realizada.
        </p>
      ) : (
        <>
          <h4>Referência geográfica oficial</h4>
          {p.sugestoes.length ? (
            <ul className="c360-lista">
              {p.sugestoes.map((s) => (
                <li key={s.registroId}>
                  {s.municipio}/{s.uf}.
                  <p className="c360-origem">
                    Município já informado no cadastro. Confirme o endereço com o titular antes de aplicar qualquer
                    mudança.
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
        </>
      )}
      <p>
        Telefone, e-mail, documentos e endereço completo dependem de confirmação do titular. Nenhuma alteração é feita
        por esta conferência.
      </p>
      <button type="button" className="plat-botao" disabled={consulta.carregando} onClick={consulta.recarregar}>
        Conferir novamente
      </button>
    </section>
  );
}
