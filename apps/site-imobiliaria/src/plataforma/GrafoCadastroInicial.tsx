import { useMemo, useState } from "react";
import type { api } from "../lib/api";
import TelaGrafo, { type NoInterativo } from "./TelaGrafo";

type Registros = Awaited<ReturnType<typeof api.leiloes.mercado.cadastroInicial.listar.query>>["registros"];
const categorias = {
  empresa: { nome: "Empresas pesquisadas", cor: "#0E6B57" },
  cidade: { nome: "Cidades", cor: "#2F6FDB" },
  fonte: { nome: "Evidências", cor: "#7A5AF0" },
};
export default function GrafoCadastroInicial({ registros }: { registros: Registros }) {
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const visiveis = useMemo(() => new Set(Object.keys(categorias)), []);
  const dados = useMemo(() => {
    const nos = new Map<string, NoInterativo>();
    const arestas: { de: string; para: string; tipo: string }[] = [];
    for (const r of registros) {
      const empresa = `empresa:${r.id}`,
        cidade = `cidade:${r.cidade}`,
        fonte = `fonte:${r.id}`;
      nos.set(empresa, {
        id: empresa,
        tipo: "empresa",
        rotulo: r.nome,
        peso: 4,
        detalhe: `Papel pesquisado: ${r.papelPesquisado}, a confirmar. ${r.pendencias.join("; ")}`,
        link: r.fonteUrl,
      });
      nos.set(cidade, {
        id: cidade,
        tipo: "cidade",
        rotulo: r.cidade,
        peso: 4,
        detalhe: "Município do evento publicado; não comprova sede ou residência.",
      });
      nos.set(fonte, {
        id: fonte,
        tipo: "fonte",
        rotulo: `Evidência ${r.dataEvidencia}`,
        peso: 4,
        detalhe: r.evidencia,
        link: r.fonteUrl,
      });
      arestas.push(
        { de: empresa, para: cidade, tipo: "evento observado em" },
        { de: empresa, para: fonte, tipo: "pesquisa documentada por" },
      );
    }
    return { nos: [...nos.values()], arestas };
  }, [registros]);
  if (!registros.length) return <p>Importe registros com evidências para formar o grafo do cadastro inicial.</p>;
  return (
    <>
      <label>
        Buscar no grafo dos cadastros
        <input className="plat-campo" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </label>
      <TelaGrafo
        dados={dados}
        categorias={categorias}
        visiveis={visiveis}
        busca={busca}
        selecionado={dados.nos.some((n) => n.id === selecionado) ? selecionado : null}
        aoSelecionar={setSelecionado}
        orientacao={
          <p>
            Empresas pesquisadas, cidades e evidências. As ligações representam a pesquisa; não comprovam compra,
            propriedade, conclusão de obra ou vínculo com o grupo.
          </p>
        }
      />
    </>
  );
}
