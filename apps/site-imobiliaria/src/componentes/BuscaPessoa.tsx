import { api } from "../lib/api";
import BuscaCadastro, { type OpcaoCadastro } from "./BuscaCadastro";

const carregar = async (termo: string): Promise<OpcaoCadastro[]> =>
  (await api.pessoas.clientes.opcoes.mutate({ termo })).map((p) => ({
    valor: p.id,
    rotulo: [p.nome, p.tipo, p.cidade].filter(Boolean).join(" · "),
  }));
const resolver = async (id: string): Promise<OpcaoCadastro | null> => {
  const p = await api.pessoas.clientes.referencia.query({ pessoaId: id });
  return p ? { valor: p.id, rotulo: `${p.nome} · ${p.tipo}` } : null;
};

export default function BuscaPessoa(p: {
  nome: string;
  rotulo: string;
  obrigatorio?: boolean;
  valor?: string;
  padrao?: string;
  id?: string;
  aoMudar?: (id: string) => void;
  desabilitado?: boolean;
}) {
  return (
    <BuscaCadastro
      {...p}
      carregar={carregar}
      resolver={resolver}
      conferir={(id) => `/plataforma/cliente-360/${encodeURIComponent(id)}`}
    />
  );
}
