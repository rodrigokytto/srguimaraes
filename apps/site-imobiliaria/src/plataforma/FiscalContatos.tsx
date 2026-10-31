import { useRef, useState } from "react";
import { api, mensagemErro, SITE } from "../lib/api";

export type CadastroFiscal = Awaited<ReturnType<typeof api.fiscal.cadastros.buscar.mutate>>[number];
export type SelecaoFiscal = { pessoa: CadastroFiscal; contatoId?: string };
export function FiscalContatos({
  aoSelecionar,
  empresaId,
  disponivel = true,
}: {
  aoSelecionar: (s: SelecaoFiscal | null) => void;
  empresaId: string;
  disponivel?: boolean;
}) {
  const pesquisa = useRef(0);
  const [termo, setTermo] = useState("");
  const [lista, setLista] = useState<CadastroFiscal[]>([]);
  const [pessoa, setPessoa] = useState<CadastroFiscal | null>(null);
  const [contato, setContato] = useState("");
  const [erro, setErro] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [pesquisado, setPesquisado] = useState(false);
  const [novo, setNovo] = useState(false);
  const selecionar = (p: CadastroFiscal | null, id?: string) => {
    setPessoa(p);
    setContato(id ?? "");
    aoSelecionar(p ? { pessoa: p, contatoId: id } : null);
  };
  const buscar = async () => {
    const vez = ++pesquisa.current;
    setErro("");
    setBuscando(true);
    try {
      const encontrados = await api.fiscal.cadastros.buscar.mutate({ site: SITE, termo });
      if (vez !== pesquisa.current) return;
      setLista(encontrados);
      setPesquisado(true);
    } catch (e) {
      if (vez === pesquisa.current) setErro(mensagemErro(e));
    } finally {
      if (vez === pesquisa.current) setBuscando(false);
    }
  };
  if (!disponivel)
    return (
      <p className="grupo-ajuda">
        A busca de pessoas depende do cadastro único conectado ao banco. O preenchimento manual continua disponível.
      </p>
    );
  return (
    <div className="fiscal-cadastro inteiro">
      <div className="grupo-acoes">
        <label>
          Buscar cadastro por nome ou CPF/CNPJ
          <input
            value={termo}
            onChange={(e) => {
              pesquisa.current++;
              setTermo(e.target.value);
              setLista([]);
              setPesquisado(false);
              setBuscando(false);
              selecionar(null);
            }}
            minLength={2}
            maxLength={160}
          />
        </label>
        <button
          type="button"
          className="plat-botao sec"
          disabled={buscando || termo.trim().length < 2}
          onClick={buscar}
        >
          {buscando ? "Buscando…" : "Buscar cadastro"}
        </button>
        <button type="button" className="grupo-link" onClick={() => setNovo(!novo)}>
          {novo ? "Fechar cadastro" : "Cadastrar pessoa"}
        </button>
      </div>
      {lista.length > 0 && (
        <ul className="fiscal-resultados" aria-label="Cadastros encontrados">
          {lista.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="plat-botao sec"
                aria-pressed={pessoa?.id === p.id}
                onClick={() => selecionar(p, p.emails.length === 1 ? p.emails[0]!.id : undefined)}
              >
                {p.nome} · {p.papeis.join(", ").replaceAll("_", " ")}
                {p.documento ? ` · documento final ${p.documento.slice(-4)}` : " · documento pendente"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {pesquisado && !lista.length && <p role="status">Nenhum cadastro vinculado a esta empresa foi encontrado.</p>}
      {pessoa && (
        <div className="grupo-acoes">
          <strong>{pessoa.nome}</strong>
          <label>
            E-mail do cadastro
            <select value={contato} onChange={(e) => selecionar(pessoa, e.target.value || undefined)}>
              <option value="">{pessoa.emails.length ? "Selecione o contato fiscal" : "Sem e-mail cadastrado"}</option>
              {pessoa.emails.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.valor}
                </option>
              ))}
            </select>
          </label>
          {contato && (
            <button
              type="button"
              className="grupo-link"
              onClick={async () => {
                try {
                  await api.fiscal.cadastros.contatoPrincipal.mutate({
                    site: SITE,
                    pessoaId: pessoa.id,
                    contatoId: contato,
                  });
                  setErro("Contato fiscal principal salvo para os próximos documentos.");
                } catch (e) {
                  setErro(mensagemErro(e));
                }
              }}
            >
              Usar como contato principal
            </button>
          )}
          <button type="button" className="grupo-link" onClick={() => selecionar(null)}>
            Limpar seleção
          </button>
          {!contato && <p className="grupo-ajuda">Sem contato escolhido, a entrega ficará pendente de cadastro.</p>}
        </div>
      )}
      {novo && (
        <fieldset className="grupo-form fiscal-novo-cadastro">
          <legend>Novo cadastro único</legend>
          <label>
            Nome / razão social
            <input name="fiscal-cadastro-nome" maxLength={160} />
          </label>
          <label>
            CPF/CNPJ
            <input name="fiscal-cadastro-documento" maxLength={20} />
          </label>
          <label>
            E-mail
            <input name="fiscal-cadastro-email" type="email" maxLength={160} />
          </label>
          <label>
            Vínculo
            <select name="fiscal-cadastro-papel" defaultValue="cliente">
              <option value="cliente">Cliente</option>
              <option value="fornecedor">Fornecedor</option>
              <option value="proprietario">Proprietário</option>
              <option value="inquilino">Inquilino</option>
              <option value="corretor_parceiro">Corretor parceiro</option>
              <option value="empreiteiro">Empreiteiro</option>
            </select>
          </label>
          <button
            type="button"
            className="plat-botao"
            disabled={buscando}
            onClick={async (e) => {
              const area = e.currentTarget.closest("fieldset")!;
              const valor = (id: string) => (area.querySelector(`[name="${id}"]`) as HTMLInputElement).value.trim();
              setBuscando(true);
              setErro("");
              try {
                const nome = valor("fiscal-cadastro-nome"),
                  documento = valor("fiscal-cadastro-documento"),
                  email = valor("fiscal-cadastro-email");
                if (!nome || !documento || !email) throw new Error("Preencha nome, CPF/CNPJ e e-mail.");
                await api.pessoas.criar.mutate({
                  nome,
                  documento,
                  contatos: [{ tipo: "email", valor: email }],
                  vinculo: {
                    empresaId,
                    papel: valor("fiscal-cadastro-papel") as
                      | "cliente"
                      | "fornecedor"
                      | "proprietario"
                      | "inquilino"
                      | "corretor_parceiro"
                      | "empreiteiro",
                  },
                });
                const pessoas = await api.fiscal.cadastros.buscar.mutate({ site: SITE, termo: documento });
                setLista(pessoas);
                setNovo(false);
                if (pessoas[0])
                  selecionar(pessoas[0], pessoas[0].emails.length === 1 ? pessoas[0].emails[0]!.id : undefined);
              } catch (erro) {
                setErro(erro instanceof Error ? erro.message : mensagemErro(erro));
              } finally {
                setBuscando(false);
              }
            }}
          >
            Salvar cadastro
          </button>
        </fieldset>
      )}
      {erro && (
        <p role="status" className="grupo-ajuda">
          {erro}
        </p>
      )}
    </div>
  );
}
