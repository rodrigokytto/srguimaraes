import { type FormEvent, lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { BASE, EMPRESA, FAIXA, SCORE } from "./cliente360-comum";
import { quando } from "./comum";
import { ResultadoEmpresa } from "./PainelConsultasPublicas";
import { PerfilConsumoOpenFinance } from "./PerfilConsumoOpenFinance";
import { PerfilEntorno } from "./PerfilTerritorial";

const FichaCredito360 = lazy(() => import("./FichaCredito360"));

type Dossie = Awaited<ReturnType<typeof api.integracoes.consultasPublicas.dossieEmpresa.query>>;
type Encontrado = Awaited<ReturnType<typeof api.pessoas.clientes.pesquisar.mutate>>[number];
type Perfil = Awaited<ReturnType<typeof api.pessoas.clientes.perfil.query>>;

const FINALIDADE: Record<string, string> = {
  atendimento: "Atendimento",
  marketing_proprio: "Ofertas da própria empresa",
  compartilhamento_grupo: "Compartilhamento no grupo",
  analise_credito: "Análise de crédito",
  open_finance: "Open Finance para crédito",
  perfil_consumo: "Perfil de consumo (Open Finance)",
};
const SITUACAO: Record<string, string> = { concedido: "Concedido", negado: "Negado", revogado: "Revogado" };
const ROTULO_CAMPO: Record<string, string> = {
  documento: "CPF/CNPJ",
  nome: "Nome",
  nascimento: "Nascimento",
  telefone: "Telefone",
  email: "E-mail",
  cidade: "Cidade",
  uf: "UF",
  bairro: "Bairro",
  logradouro: "Endereço",
  cep: "CEP",
  profissao: "Profissão",
  renda: "Renda informada",
  estadoCivil: "Estado civil",
};

function cpfValido(c: string): boolean {
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  const dv = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(c[i]) * (n + 1 - i);
    return ((s * 10) % 11) % 10;
  };
  return dv(9) === Number(c[9]) && dv(10) === Number(c[10]);
}

function valorCampo(v: unknown): string {
  if (v == null) return "—";
  if (typeof v === "object" && "valor" in (v as Record<string, unknown>))
    return valorCampo((v as { valor: unknown }).valor);
  if (Array.isArray(v)) return v.map(valorCampo).join(", ");
  return String(v);
}

/** Valor textual de um campo do Cliente 360; mascarado ou vazio vira null. */
function campoTexto(v: unknown): string | null {
  const t = valorCampo(v);
  return t === "—" || t.includes("•") ? null : t;
}

function PerfilPessoa({ pessoaId }: { pessoaId: string }) {
  const ambiente = useAmbiente();
  const r = useCarregar(() => api.pessoas.clientes.perfil.query({ pessoaId }), [pessoaId]);
  if (r.erro) return <p className="grupo-erro">{r.erro}</p>;
  if (!r.dados) return <p>Abrindo o Cliente 360…</p>;
  const p: Perfil = r.dados;
  const campos = Object.entries(p.pessoa.campos ?? {}).filter(([, v]) => valorCampo(v) !== "—");
  return (
    <div className="consulta-resultado">
      <div className="consulta-cabecalho">
        <h3>{p.pessoa.nome}</h3>
        <span className="consulta-selo consulta-selo-ok">
          Cliente do grupo · qualidade {Math.round(p.pessoa.qualidade)}
        </span>
      </div>
      {!p.dadosCompletos && (
        <p className="grupo-ajuda">
          Documento e contatos aparecem mascarados: seu perfil não tem “ver dados completos”.
        </p>
      )}

      <h4>Cadastro consolidado</h4>
      <dl className="consulta-campos">
        {campos.map(([chave, v]) => (
          <div key={chave}>
            <dt>{ROTULO_CAMPO[chave] ?? chave}</dt>
            <dd>{valorCampo(v)}</dd>
          </div>
        ))}
        <div>
          <dt>Tipo</dt>
          <dd>{p.pessoa.tipo === "PJ" ? "Pessoa jurídica" : "Pessoa física"}</dd>
        </div>
        <div>
          <dt>Atualizado</dt>
          <dd>{quando(p.pessoa.atualizadoEm)}</dd>
        </div>
      </dl>
      {p.pessoa.pendencias.length > 0 && (
        <p className="grupo-ajuda">Pendências de cadastro: {p.pessoa.pendencias.join("; ")}</p>
      )}

      <PerfilEntorno
        bairro={campoTexto(p.pessoa.campos?.bairro)}
        cidade={campoTexto(p.pessoa.campos?.cidade)}
        uf={campoTexto(p.pessoa.campos?.uf)}
        titulo="Perfil do bairro do cadastro (Censo 2022)"
      />
      {p.pessoa.tipo !== "PJ" && <PerfilConsumoOpenFinance pessoaId={pessoaId} />}

      <h4>Empresas do grupo onde tem cadastro ({p.cadastros.length})</h4>
      <table className="consulta-tabela">
        <thead>
          <tr>
            <th>Empresa</th>
            <th>Área</th>
            <th>Sistema de origem</th>
            <th>Recebido</th>
          </tr>
        </thead>
        <tbody>
          {p.cadastros.map((c) => (
            <tr key={c.id}>
              <td>{c.empresaNome}</td>
              <td>{EMPRESA[c.empresaTipo] ?? c.empresaTipo}</td>
              <td>{c.sistema}</td>
              <td>{quando(c.recebidoEm)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h4>Consentimentos LGPD</h4>
      {p.consentimentos.length === 0 ? (
        <p>Nenhum consentimento registrado.</p>
      ) : (
        <table className="consulta-tabela">
          <thead>
            <tr>
              <th>Finalidade</th>
              <th>Situação</th>
              <th>Desde</th>
            </tr>
          </thead>
          <tbody>
            {p.consentimentos.map((c) => (
              <tr key={`${c.empresaId}-${c.finalidade}`}>
                <td>{FINALIDADE[c.finalidade] ?? c.finalidade}</td>
                <td>{SITUACAO[c.situacao] ?? c.situacao}</td>
                <td>{quando(c.em)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {p.scores.length > 0 && (
        <>
          <h4>Scores do grupo</h4>
          <dl className="consulta-campos">
            {p.scores.map((s) => (
              <div key={`${s.tipo}-${s.escopo}`}>
                <dt>{SCORE[s.tipo] ?? s.tipo}</dt>
                <dd>
                  {Math.round(s.valor)} · {FAIXA[s.faixa] ?? s.faixa}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}

      {p.proximasAcoes.length > 0 && (
        <>
          <h4>Próximas ações sugeridas</h4>
          <ul>
            {p.proximasAcoes.map((a) => (
              <li key={a.titulo}>
                <strong>{a.titulo}</strong> — {a.motivos.join("; ")}
              </li>
            ))}
          </ul>
        </>
      )}

      <h4>Linha do tempo ({p.linhaDoTempo.length})</h4>
      {p.linhaDoTempo.length === 0 ? (
        <p>Sem eventos registrados.</p>
      ) : (
        <table className="consulta-tabela">
          <thead>
            <tr>
              <th>Quando</th>
              <th>Empresa</th>
              <th>Evento</th>
              <th>Resumo</th>
              <th>Valor</th>
            </tr>
          </thead>
          <tbody>
            {p.linhaDoTempo.slice(0, 15).map((e) => (
              <tr key={e.id}>
                <td>{quando(e.ocorridoEm)}</td>
                <td>{e.empresaNome}</td>
                <td>{e.tipo}</td>
                <td>{e.resumo ?? "—"}</td>
                <td>
                  {e.valorCentavos == null
                    ? "—"
                    : (e.valorCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {p.familia.length > 0 && <p>Família/relacionados no cadastro: {p.familia.length}.</p>}

      {temPermissao(ambiente, "credito.analisar") ? (
        <>
          <h4>Ficha de crédito 360 (fontes consultadas com consentimento)</h4>
          <Suspense fallback={<p>Abrindo a ficha de crédito…</p>}>
            <FichaCredito360 pessoaId={p.pessoa.id} />
          </Suspense>
        </>
      ) : (
        <p className="grupo-ajuda">A ficha de crédito exige a permissão “analisar crédito”.</p>
      )}

      <p>
        <Link className="plat-botao" to={`${BASE}/${p.pessoa.id}`}>
          Abrir o Cliente 360 completo
        </Link>{" "}
        <Link className="plat-botao" to="/plataforma/analise-credito">
          Abrir dossiê de crédito
        </Link>
      </p>
    </div>
  );
}

/**
 * Consulta por CPF ou CNPJ com dados reais:
 * - CNPJ: Receita, sanções da CGU e diários oficiais (fontes públicas) + cadastro no Cliente 360, se houver.
 * - CPF: só o que o grupo já tem (Cliente 360 e ficha de crédito com consentimento). Fonte externa de pessoa
 *   física só pelo dossiê de crédito, com consentimento do titular (LGPD, decisão do DPO de 17/11/2026).
 */
export default function ConsultaDocumentoReal() {
  const ambiente = useAmbiente();
  const [documento, setDocumento] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [tipo, setTipo] = useState<"cpf" | "cnpj" | null>(null);
  const [dossie, setDossie] = useState<Dossie | null>(null);
  const [pessoas, setPessoas] = useState<Encontrado[] | null>(null);
  const [escolhida, setEscolhida] = useState<string | null>(null);

  const digitos = documento.toUpperCase().replace(/[^0-9A-Z]/g, "");
  const consultar = async (ev: FormEvent) => {
    ev.preventDefault();
    setErro("");
    setDossie(null);
    setPessoas(null);
    setEscolhida(null);
    const ehCnpj = digitos.length === 14;
    if (!ehCnpj && !(digitos.length === 11 && cpfValido(digitos))) {
      setErro("Informe um CPF (11 dígitos) ou CNPJ (14 posições) válido.");
      return;
    }
    setTipo(ehCnpj ? "cnpj" : "cpf");
    setOcupado(true);
    try {
      const podePessoas = temPermissao(ambiente, "pessoas.ler");
      const [d, lista] = await Promise.all([
        ehCnpj ? api.integracoes.consultasPublicas.dossieEmpresa.query({ site: SITE, cnpj: digitos }) : null,
        podePessoas ? api.pessoas.clientes.pesquisar.mutate({ termo: digitos, limite: 10 }) : Promise.resolve([]),
      ]);
      setDossie(d);
      setPessoas(lista);
      if (lista.length === 1 && lista[0]) setEscolhida(lista[0].id);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <section className="grupo-cartao consulta-painel" aria-labelledby="titulo-consulta-documento">
      <h2 id="titulo-consulta-documento">Consulta por CPF ou CNPJ — dados reais</h2>
      <p>
        <strong>CNPJ:</strong> Receita Federal, sanções da CGU e diários oficiais, consultados na hora, e o cadastro da
        empresa no Cliente 360. <strong>CPF:</strong> tudo o que o grupo já tem da pessoa (cadastros, consentimentos,
        linha do tempo, scores e ficha de crédito). Consulta externa de pessoa física só pelo dossiê de crédito, com
        consentimento.
      </p>
      <form className="grupo-form" onSubmit={consultar}>
        <label>
          CPF ou CNPJ
          <input
            value={documento}
            maxLength={20}
            placeholder="000.000.000-00 ou 00.000.000/0000-00"
            onChange={(e) => setDocumento(e.target.value)}
          />
        </label>
        <button
          type="submit"
          className="plat-botao"
          disabled={ocupado || (digitos.length !== 11 && digitos.length !== 14)}
        >
          {ocupado ? "Consultando…" : "Consultar"}
        </button>
      </form>
      {erro && <p className="grupo-erro">{erro}</p>}

      {dossie && <ResultadoEmpresa d={dossie} />}

      {pessoas && (
        <div className="consulta-resultado">
          <h3>No Cliente 360 do grupo</h3>
          {pessoas.length === 0 ? (
            <p>
              {tipo === "cpf"
                ? "Este CPF não tem cadastro em nenhuma empresa do grupo. Para consultar fontes externas (Receita/SERPRO, PEP, sanções, protestos), abra um dossiê de crédito com o consentimento do titular."
                : "Esta empresa não tem cadastro no Cliente 360."}{" "}
              <Link className="grupo-link" to="/plataforma/analise-credito">
                Abrir análise de crédito
              </Link>
            </p>
          ) : (
            pessoas.length > 1 && (
              <ul>
                {pessoas.map((p) => (
                  <li key={p.id}>
                    <button type="button" className="plat-botao" onClick={() => setEscolhida(p.id)}>
                      {p.nome} · {p.cidade ?? "sem cidade"} · {p.empresas.map((e) => EMPRESA[e] ?? e).join(", ")}
                    </button>
                  </li>
                ))}
              </ul>
            )
          )}
          {escolhida && <PerfilPessoa key={escolhida} pessoaId={escolhida} />}
        </div>
      )}
    </section>
  );
}
