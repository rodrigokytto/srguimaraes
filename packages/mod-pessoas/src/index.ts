import { type Banco, comTenant } from "@plataforma/db";
import { definirModulo } from "@plataforma/modulo-sdk";
import { eq } from "drizzle-orm";
import { ferramentaBuscarCliente, pessoasRouterLegado } from "./legado.ts";
import { vinculos } from "./schema.ts";
import { NOME_SERVICO_VINCULOS, type ServicoVinculos } from "./tipos.ts";

export * from "./agrupamento.ts";
export * from "./apoio-venda.ts";
export * from "./armazem.ts";
export * from "./cliente360.ts";
export * from "./comparacao.ts";
export * from "./complementacao.ts";
export * from "./contatos.ts";
export * from "./documentos.ts";
export * from "./endereco.ts";
export * from "./fonetica.ts";
export * from "./grafo-relacionamento.ts";
export * from "./jsonlogic.ts";
export { ferramentaBuscarCliente, pessoasRouterLegado } from "./legado.ts";
export * from "./lgpd.ts";
export * from "./modulo.ts";
export * from "./perfil-busca.ts";
export * from "./perfis-sociais.ts";
export * from "./pontuacao.ts";
export * as schemaPessoas from "./schema.ts";
export * from "./scores.ts";
export * from "./texto.ts";
export * from "./tipos.ts";
export * from "./unificacao.ts";

const pessoasRouter = pessoasRouterLegado;

export const moduloPessoas = definirModulo({
  nome: "pessoas",
  versao: "0.1.0",
  descricao: "Cadastro único de clientes, fornecedores e parceiros do grupo (Cliente 360)",
  dependeDe: ["core"],
  permissoes: ["pessoas.ler", "pessoas.gravar"],
  eventosPublicados: ["pessoas.pessoa.criada", "pessoas.vinculo.criado"],
  router: pessoasRouter,
  ferramentas: [ferramentaBuscarCliente],
  iniciar({ db, servicos }) {
    const servico: ServicoVinculos = {
      async empresasDaPessoa(tenantId, pessoaId) {
        const linhas = await comTenant(db as Banco, tenantId, (tx) =>
          tx.selectDistinct({ empresaId: vinculos.empresaId }).from(vinculos).where(eq(vinculos.pessoaId, pessoaId)),
        );
        return linhas.map((l) => l.empresaId);
      },
    };
    servicos.registrar(NOME_SERVICO_VINCULOS, servico);
  },
});

export * from "./cadastro-fiscal.ts";
