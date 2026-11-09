import { type FormEvent, useEffect, useState } from "react";
import { api, mensagemErro } from "../lib/api";

type Fornecedor = Awaited<ReturnType<typeof api.construtora.compras.fornecedoresRegionais.query>>[number];
export function FornecedoresRegionais({ podeEditar }: { podeEditar: boolean }) {
  const [editando, setEditando] = useState<Fornecedor | null>(null);
  const [lista, setLista] = useState<Fornecedor[]>([]);
  const [mensagem, setMensagem] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  useEffect(() => {
    let ativo = true;
    api.construtora.compras.fornecedoresRegionais
      .query()
      .then((r) => {
        if (ativo) setLista(r);
      })
      .catch((e) => {
        if (ativo) setMensagem(mensagemErro(e));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);
  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const form = evento.currentTarget,
      campos = new FormData(form);
    setSalvando(true);
    setMensagem("");
    try {
      const texto = (nome: string) => String(campos.get(nome) ?? "").trim();
      await api.construtora.compras.salvarFornecedorRegional.mutate({
        nome: texto("nome"),
        documento: texto("documento"),
        cidade: texto("cidade"),
        uf: texto("uf").toUpperCase(),
        email: texto("email"),
        telefone: texto("telefone"),
        categorias: texto("categorias")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        versao: editando?.versao ?? 0,
      });
      setLista(await api.construtora.compras.fornecedoresRegionais.query());
      form.reset();
      setEditando(null);
      setMensagem("Fornecedor cadastrado. Dados aguardam verificação; nenhum convite foi enviado.");
    } catch (e) {
      setMensagem(mensagemErro(e));
    } finally {
      setSalvando(false);
    }
  }
  return (
    <section className="ci-painel-bloco" aria-label="Fornecedores da região">
      <h2>Fornecedores da região</h2>
      <p>
        Cadastre também pequenas empresas. O cadastro não comprova regularidade fiscal, qualidade ou disponibilidade.
      </p>
      {podeEditar && (
        <form key={editando?.id ?? "novo"} onSubmit={salvar}>
          <fieldset disabled={salvando} className="ci-grid-campos">
            <legend>{editando ? "Editar fornecedor" : "Novo fornecedor"}</legend>
            <label className="ci-campo">
              Nome da empresa
              <input defaultValue={editando?.nome} name="nome" required minLength={2} maxLength={160} />
            </label>
            <label className="ci-campo">
              CNPJ
              <input
                defaultValue={editando?.documento}
                readOnly={!!editando}
                name="documento"
                required
                maxLength={18}
                inputMode="numeric"
              />
            </label>
            <label className="ci-campo">
              Cidade
              <input defaultValue={editando?.cidade} name="cidade" required maxLength={100} />
            </label>
            <label className="ci-campo">
              UF
              <input name="uf" required pattern="[A-Za-z]{2}" maxLength={2} defaultValue={editando?.uf ?? "MT"} />
            </label>
            <label className="ci-campo">
              E-mail comercial
              <input defaultValue={editando?.email} name="email" type="email" />
            </label>
            <label className="ci-campo">
              Telefone comercial
              <input defaultValue={editando?.telefone} name="telefone" type="tel" maxLength={30} />
            </label>
            <label className="ci-campo">
              Produtos e serviços, separados por vírgula
              <input defaultValue={editando?.categorias.join(", ")} name="categorias" required maxLength={1600} />
            </label>
            <button className="ci-btn-principal" type="submit">
              {salvando ? "Salvando…" : editando ? "Salvar alterações" : "Cadastrar fornecedor"}
            </button>
            {editando && (
              <button type="button" onClick={() => setEditando(null)}>
                Cancelar edição
              </button>
            )}
          </fieldset>
        </form>
      )}
      <p role="status">{mensagem}</p>
      {carregando ? (
        <p>Carregando fornecedores…</p>
      ) : lista.length === 0 ? (
        <p>Nenhum fornecedor cadastrado nesta empresa.</p>
      ) : (
        <ul>
          {lista.map((f) => (
            <li key={f.id}>
              <strong>{f.nome}</strong> — {f.cidade}/{f.uf} · {f.categorias.join(", ")} · Aguardando verificação
              {podeEditar && (
                <button type="button" onClick={() => setEditando(f)}>
                  Editar {f.nome}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
