import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";

const fontes = [
  {
    id: "mercadolivre",
    nome: "Mercado Livre",
    url: "https://developers.mercadolivre.com.br/pt_br/envio-de-produto/suporte-para-integradores",
    acao: "Abrir orientações do suporte ML",
    texto:
      "Confirmar elegibilidade para anúncios de terceiros. Conexão OAuth não comprova leitura de anúncios, preço ou frete. Não ampliar escopos como tentativa de resolver uma recusa.",
    passos: [
      "Confirmar aplicação, conta, permissão funcional e eventual restrição de rede.",
      "Comprovar leitura do anúncio, preço atual e estimativa para o CEP.",
      "Conferir renovação da credencial, limites e falhas antes de habilitar rotina.",
    ],
  },
  {
    id: "magalu",
    nome: "Magalu Empresas",
    url: "https://institucional.magaluempresas.com.br/api-gateway-externo",
    acao: "Conferir habilitação comercial Magalu",
    texto:
      "O modelo público é de catálogo para parceiros de e-commerce. Confirmar se o uso interno da construtora é aceito, obter campanha e credenciais de homologação. Conta comum de comprador ou API seller não substitui esse acesso.",
    passos: [
      "Solicitar enquadramento comercial e campanha de integração.",
      "Guardar credenciais no cofre e usar o ambiente autorizado de homologação.",
      "Conferir catálogo, preço/disponibilidade e frete por produto e CEP; homologar quantidade do lote.",
    ],
  },
  {
    id: "amazon",
    nome: "Amazon",
    url: "https://affiliate-program.amazon.com/creatorsapi/docs/en-us/introduction",
    acao: "Conferir elegibilidade Amazon",
    texto:
      "Creators API é vinculada ao programa de afiliados e suas regras de acesso, exibição e atualização. Avaliar elegibilidade e adequação ao comparador interno antes de implementar credenciais.",
    passos: [
      "Confirmar enquadramento e condições de uso da integração.",
      "Obter credenciais próprias somente após aceitação no programa.",
      "Homologar ofertas e disponibilidade; não presumir frete ou prazo para a obra.",
    ],
  },
  {
    id: "fornecedores",
    nome: "Fornecedores locais e distribuidores",
    url: null,
    acao: "Abrir caderno de propostas",
    texto:
      "Priorizar propostas reais de TGA, região e Cuiabá. Importação de JSON/CSV já disponível. API e feed automáticos dependem de contrato técnico e acesso autorizado de cada fornecedor.",
    passos: [
      "Definir referência técnica, embalagem, quantidade e CEP da demanda.",
      "Receber proposta com preço, validade, estoque, frete, descarga e data de entrega do lote.",
      "Importar, conferir as condições e comparar custo entregue; registrar pendências.",
    ],
  },
] as const;
export default function HabilitacaoCompras() {
  const ambiente = useAmbiente(),
    pode = temPermissao(ambiente, "automacao.administrar");
  const r = useCarregar(() => api.construtora.compras.habilitacoes.query(), []),
    estado = useCarregar(() => api.construtora.compras.estadoLojas.query(), []);
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [aviso, setAviso] = useState("");
  async function salvar(e: FormEvent<HTMLFormElement>, provedor: (typeof fontes)[number]["id"], versao: number) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      await api.construtora.compras.registrarHabilitacao.mutate({
        provedor,
        versao,
        etapa: String(f.get("etapa")) as "pendente" | "solicitado" | "homologacao",
        evidencia: String(f.get("evidencia") ?? ""),
        confirmado: true,
      });
      setAviso("Andamento registrado. Nenhuma conexão ou coleta foi ativada por esta ação.");
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section className="grupo-cartao" aria-label="Habilitação de fontes para compras">
      <h2>Conectar novas fontes para compras</h2>
      <p>
        Acompanhe a habilitação por empresa. Este checklist não salva credenciais e não libera coleta. Não cole tokens,
        senhas, códigos, dados pessoais ou contratos no campo de referência.
      </p>
      <p>
        <Link to="/plataforma/construtora/suprimentos">Abrir propostas, diagnóstico e comparação de materiais</Link>
      </p>
      {erro && <p role="alert">{erro}</p>}
      {aviso && <p role="status">{aviso}</p>}
      {r.erro && <p role="alert">{r.erro}</p>}
      {estado.erro && <p role="alert">{estado.erro}</p>}
      {fontes.map((f) => {
        const a = r.dados?.find((x) => x.provedor === f.id);
        return (
          <details key={f.id}>
            <summary>
              {f.nome} ·{" "}
              {a?.etapa === "solicitado"
                ? "Solicitação registrada"
                : a?.etapa === "homologacao"
                  ? "Em homologação"
                  : "Pendente de preparação"}
            </summary>
            <p>{f.texto}</p>
            <ol>
              {f.passos.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
            {f.id === "mercadolivre" && estado.dados && (
              <p>
                Capacidade indicada pelo servidor:{" "}
                {estado.dados.mercadolivre
                  ? "coleta homologada na configuração; confira a última execução na Central"
                  : "coleta ainda não homologada"}
                . O teste de anúncio/frete permanece obrigatório.
              </p>
            )}
            {f.id === "magalu" && <p>Coleta automática Magalu ainda indisponível nesta instalação.</p>}
            {f.url ? (
              <p>
                <a href={f.url} target="_blank" rel="noreferrer">
                  {f.acao}
                </a>
              </p>
            ) : (
              <p>
                <Link to="/plataforma/construtora/suprimentos?painel=caderno">{f.acao}</Link>
              </p>
            )}
            <form
              key={`${f.id}:${a?.versao ?? 0}`}
              onSubmit={(e) => salvar(e, f.id, a?.versao ?? 0)}
              aria-label={`Andamento ${f.nome}`}
            >
              <fieldset disabled={ocupado || !pode || !r.dados}>
                <label>
                  Etapa declarada pela equipe
                  <select name="etapa" defaultValue={a?.etapa ?? "pendente"}>
                    <option value="pendente">Pendente de preparação</option>
                    <option value="solicitado">Solicitação enviada ao provedor</option>
                    <option value="homologacao">Em homologação</option>
                  </select>
                </label>
                <label>
                  Referência do andamento (sem credenciais)
                  <input name="evidencia" minLength={5} maxLength={160} required defaultValue={a?.evidencia ?? ""} />
                </label>
                <label>
                  <input type="checkbox" required /> Confirmo o registro do andamento. Esta ação não ativa a integração.
                </label>
                <button type="submit">Registrar andamento de {f.nome}</button>
              </fieldset>
            </form>
            {a && (
              <p>
                Registro atualizado em {new Date(a.alteradoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}.
              </p>
            )}
          </details>
        );
      })}
      <p>
        Hiperliga e Telhanorte continuam nos controles de coleta abaixo. Para cotações de lote, frete, estoque e prazo
        precisam de confirmação específica. CATMAT e SINAPI são referências técnicas/orçamentárias, sem oferta
        executável.
      </p>
    </section>
  );
}
