import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { dataObra, rotaObra } from "./obraRotas";

type Assinatura = { nome: string; registro: string | null; assinadoEm: string; sha256: string };
type Fvs = {
  conteudo: {
    id: string;
    servico: string;
    local: string;
    inspecionadoEm: string;
    itens: { descricao: string; resultado: string }[];
  };
  assinatura: Assinatura;
  statusFvs: string | null;
  recebidoEm: string;
};
type Nc = {
  conteudo: {
    id: string;
    titulo: string;
    gravidade: string;
    local: string;
    prazo: string | null;
    acaoCorretiva: string;
  };
  assinatura: Assinatura;
  recebidoEm: string;
};
const STATUS: Record<string, string> = {
  aprovado: "Aprovada",
  reprovado_com_ressalvas: "Reprovada com ressalvas",
  reprovado_critico: "Reprovada (crítica)",
};

/** FVS e não conformidades sincronizadas pelo app de campo, com a assinatura de quem preencheu. */
export function ObraQualidadeFvs({ obraId }: { obraId: string }) {
  const r = useCarregar(
    () => rotaObra<{ fvs: Fvs[]; naoConformidades: Nc[] }>(`/api/construtora/obras/${obraId}/fvs`),
    [obraId],
  );
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Lendo FVS sincronizadas…" />;
  const assinado = (a: Assinatura) =>
    `${a.nome}${a.registro ? ` (${a.registro})` : ""} em ${dataObra(a.assinadoEm)} · SHA-256 ${a.sha256.slice(0, 12)}…`;
  return (
    <div className="otica-grade">
      <div className="grupo-cartao">
        <h2>Fichas de verificação de serviço (PBQP-H)</h2>
        <p className="grupo-ajuda">
          Preencha sem internet no <a href="/campo-offline.html#fvs">app de campo</a>; a ficha aparece aqui depois da
          sincronização, com a assinatura conferida pelo servidor.
        </p>
        {r.dados.fvs.length === 0 ? (
          <p className="otica-vazio">Nenhuma FVS sincronizada nesta obra.</p>
        ) : (
          <ul>
            {r.dados.fvs.map((f) => (
              <li key={f.conteudo.id}>
                <strong>{f.conteudo.servico}</strong> · {f.conteudo.local} · {dataObra(f.conteudo.inspecionadoEm)} ·{" "}
                {STATUS[f.statusFvs ?? ""] ?? "—"} ·{" "}
                {f.conteudo.itens.filter((i) => i.resultado === "nao_conforme").length} item(ns) não conforme(s)
                <br />
                <small>{assinado(f.assinatura)}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="grupo-cartao">
        <h2>Não conformidades</h2>
        {r.dados.naoConformidades.length === 0 ? (
          <p className="otica-vazio">Nenhuma não conformidade registrada.</p>
        ) : (
          <ul>
            {r.dados.naoConformidades.map((n) => (
              <li key={n.conteudo.id}>
                <strong>{n.conteudo.titulo}</strong> · gravidade {n.conteudo.gravidade} · {n.conteudo.local}
                {n.conteudo.prazo ? ` · prazo ${dataObra(n.conteudo.prazo)}` : ""}
                {n.conteudo.acaoCorretiva ? ` · ação: ${n.conteudo.acaoCorretiva}` : ""}
                <br />
                <small>{assinado(n.assinatura)}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
