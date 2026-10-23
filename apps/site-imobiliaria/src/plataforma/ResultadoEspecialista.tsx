import { moeda } from "../portal/api";

const rotulos: Record<string, string> = {
  anuncios: "Anúncios com análise",
  referenciasExternas: "Referências externas",
  sinaisParaRevisao: "Sinais para revisar",
  fontesComFalha: "Fontes com falha na última execução",
  semComparaveis: "Anúncios com menos de três comparáveis",
  cobrancasAbertas: "Cobranças com saldo",
  valorAbertoCentavos: "Saldo a receber",
  cobrancasVencidas: "Cobranças vencidas com saldo",
  valorVencidoCentavos: "Saldo vencido",
  dossies: "Dossiês",
  dossiesEmRevisao: "Dossiês em revisão",
  documentosPendentes: "Pendências documentais",
  itensEstoque: "Itens de estoque analisados",
  itensEmFalta: "Itens em falta",
  itensParaRepor: "Itens para reposição",
  itensParados: "Itens parados",
  valorParadoCentavos: "Valor de estoque parado",
  transferenciasSugeridas: "Transferências sugeridas",
  obras: "Obras cadastradas",
  planejadas: "Obras planejadas",
  emAndamento: "Obras em andamento",
  paralisadas: "Obras paralisadas",
  prazosVencidos: "Prazos previstos vencidos",
  concluidas: "Obras concluídas ou entregues",
};
export default function ResultadoEspecialista({ resultado }: { resultado: unknown }) {
  if (
    !resultado ||
    typeof resultado !== "object" ||
    !("tipo" in resultado) ||
    (resultado.tipo !== "analise_especialista" && resultado.tipo !== "diagnostico_especialista")
  )
    return null;
  const r = resultado as Record<string, unknown>;
  if (typeof r.texto !== "string" || typeof r.titulo !== "string") return null;
  const evidencias =
    r.evidencias && typeof r.evidencias === "object"
      ? Object.entries(r.evidencias).filter(
          ([k, v]) => Object.hasOwn(rotulos, k) && typeof v === "number" && Number.isFinite(v),
        )
      : [];
  return (
    <section className="grupo-cartao" aria-label={`Resultado de ${r.titulo}`}>
      <h4>{r.titulo}</h4>
      <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{r.texto}</p>
      <h5>Evidências consultadas</h5>
      <dl>
        {evidencias.map(([k, v]) => (
          <div key={k}>
            <dt>{rotulos[k]}</dt>
            <dd>{k.endsWith("Centavos") ? moeda(v as number) : (v as number).toLocaleString("pt-BR")}</dd>
          </div>
        ))}
      </dl>
      <p className="grupo-ajuda">{typeof r.aviso === "string" ? r.aviso : "Interpretação para revisão humana."}</p>
      <p>
        {r.tipo === "diagnostico_especialista"
          ? "Regras de disponibilidade · modelo não chamado"
          : `Modelo: ${String(r.modelo ?? "não identificado")}`}{" "}
        · {typeof r.analisadoEm === "string" ? new Date(r.analisadoEm).toLocaleString("pt-BR") : "data não disponível"}
      </p>
    </section>
  );
}
