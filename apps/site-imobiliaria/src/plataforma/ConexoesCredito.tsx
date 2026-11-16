import type { CatalogosPublicosCredito, credito } from "@plataforma/api/catalogo";
import { useState } from "react";
import { mensagemErroPortal, requisicao } from "../portal/api";
import { canaisOficiais, type ProdutoCanal } from "./canais-oficiais-credito";
import { HomologacaoCredito } from "./HomologacaoCredito";
import { PainelFontesCredito } from "./PainelFontesCredito";

const situacoes = {
  modulo_inativo: "Ative o módulo de Crédito para preparar o envio integrado.",
  homologacao_pendente: "Canal aguarda homologação e habilitação para a empresa.",
  disponivel: "Canal de mensageria ativo e homologado para envio oficial.",
} as const;
const horario = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Cuiaba",
});
type Resumo = {
  moduloCreditoAtivo: boolean;
  catalogosPublicos?: { codigo: string; nome: string }[];
  consultadoEm?: string;
  bancos: (Pick<ReturnType<typeof credito.situacaoBancos>[number], "codigo" | "nome" | "conectado"> & {
    estado?: keyof typeof situacoes;
  })[];
};
export function ConexoesCredito({ abrirTaxas }: { abrirTaxas: () => void }) {
  const [produto, setProduto] = useState<ProdutoCanal>("imobiliario");
  const [dados, setDados] = useState<Resumo | null>(null),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  async function conferir() {
    setOcupado(true);
    setErro("");
    try {
      setDados(await requisicao<Resumo>("/credito/conexoes", undefined, true));
    } catch (e) {
      setErro(mensagemErroPortal(e));
    } finally {
      setOcupado(false);
    }
  }
  const disponiveis = dados?.bancos.filter((b) => b.conectado).length ?? 0;
  return (
    <section className="credito-inteligencia" aria-label="Conexões e automação de crédito">
      <span className="portal-sobrancelha">Integrações financeiras</span>
      <h2>Conexões e automação de crédito</h2>
      <p>
        Confira a disponibilidade de envio pela Mesa. A consulta mostra a situação operacional, sem testar o banco ou
        enviar dados do cliente.
      </p>
      <dl className="credito-canais">
        <div>
          <dt>Taxas de mercado</dt>
          <dd>Referências públicas para simular cenários.</dd>
        </div>
        <div>
          <dt>Registro manual</dt>
          <dd>Protocolos e retornos externos no dossiê.</dd>
        </div>
        <div>
          <dt>Envio integrado</dt>
          <dd>Canal de concessão com adaptador habilitado.</dd>
        </div>
      </dl>
      <section aria-labelledby="credito-canais-oficiais">
        <h3 id="credito-canais-oficiais">Consultas e canais oficiais</h3>
        <p>
          Abra a instituição em outra aba ou consulte as médias do Banco Central. A Mesa não transfere dados do dossiê
          ao abrir um canal.
        </p>
        <div className="credito-filtros">
          <label>
            Modalidade dos canais oficiais
            <select value={produto} onChange={(e) => setProduto(e.target.value as ProdutoCanal)}>
              <option value="imobiliario">Financiamento imobiliário</option>
              <option value="garantia">Crédito com garantia de imóvel</option>
              <option value="pessoal">Empréstimo pessoal</option>
            </select>
          </label>
        </div>
        <ul>
          {canaisOficiais[produto].map(([nome, url]) => (
            <li key={nome}>
              <a href={url} target="_blank" rel="noreferrer">
                {nome} · canal oficial
              </a>
            </li>
          ))}
        </ul>
        <button type="button" className="portal-botao secundario" onClick={abrirTaxas}>
          Abrir taxas do Banco Central
        </button>
      </section>
      <h3>Envio integrado de propostas</h3>
      <button type="button" className="portal-botao secundario" disabled={ocupado} onClick={conferir}>
        {ocupado ? "Conferindo…" : "Conferir conexões de crédito"}
      </button>
      {erro && <p role="alert">{erro}</p>}
      {dados && (
        <div aria-live="polite">
          <p>
            <strong>
              {disponiveis} de {dados.bancos.length} conectores disponíveis para envio.
            </strong>
            {dados.consultadoEm && (
              <>
                {" "}
                · Última consulta de disponibilidade:{" "}
                <time dateTime={dados.consultadoEm}>{horario.format(new Date(dados.consultadoEm))}</time> (Tangará da
                Serra).
              </>
            )}
          </p>
          {!dados.moduloCreditoAtivo && (
            <p>Envio integrado indisponível. O módulo nativo de Crédito está desativado.</p>
          )}
          <div className="credito-tabela">
            <table>
              <caption>Instituições e canais de crédito</caption>
              <thead>
                <tr>
                  <th scope="col">Instituição</th>
                  <th scope="col">Envio integrado</th>
                  <th scope="col">Situação</th>
                </tr>
              </thead>
              <tbody>
                {dados.bancos.map((b) => (
                  <tr key={b.codigo}>
                    <th scope="row">{b.nome}</th>
                    <td>{b.conectado ? "Disponível no adaptador" : "Bloqueado"}</td>
                    <td>
                      {
                        situacoes[
                          b.estado ??
                            (b.conectado
                              ? "disponivel"
                              : dados.moduloCreditoAtivo
                                ? "homologacao_pendente"
                                : "modulo_inativo")
                        ]
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Cada envio exige dossiê elegível, autorização e os controles do produto. A instituição decide a concessão.
          </p>
          <details>
            <summary>Como homologar o envio de propostas</summary>
            <ol>
              <li>Confirme o convênio da empresa e os produtos que ela pode encaminhar.</li>
              <li>Solicite ao banco o contrato da API, o ambiente de testes e as credenciais pelo canal oficial.</li>
              <li>Valide o envio de teste, o protocolo, as pendências e o retorno antes de liberar produção.</li>
            </ol>
            <a
              href="https://developer.santander.com.br/sites/default/files/2024-04/PF_1537_API_Corbans_v4_2_0.pdf"
              target="_blank"
              rel="noreferrer"
            >
              Santander · documentação oficial para correspondentes
            </a>
          </details>
        </div>
      )}

      {/* Envio de proposta ao banco: pelo correspondente (Corban), com o protocolo devolvido pelo banco. */}
      <p className="grupo-ajuda" style={{ marginTop: 24 }}>
        O envio de propostas aos bancos é feito pelo canal de cada banco e registrado no{" "}
        <a href="/plataforma/corban">correspondente bancário</a>, com o protocolo que o banco devolver. A autorização do
        cliente para consulta ao SCR é colhida no dossiê de crédito, com a assinatura dele.
      </p>

      {dados && <HomologacaoCredito bancos={dados.bancos} />}
      {dados && <CatalogosPublicos bancos={dados.catalogosPublicos ?? dados.bancos} />}
      <details>
        <summary>Celcoin e FitBank/EasyCrédito: o que falta para ativar</summary>
        <p>
          A documentação pública permite desenvolver as APIs; ainda não há conector de concessão homologado destes
          parceiros nesta plataforma. Para operação real, são necessários acesso contratado, produtos habilitados,
          credenciais no cofre e validação do ciclo de simulação, proposta, documentos, retorno e assinatura.
        </p>
        <ul>
          <li>
            <a
              href="https://developers.celcoin.com.br/docs/cel-credit-autenticacao-mtls"
              target="_blank"
              rel="noreferrer"
            >
              Celcoin · documentação de crédito
            </a>
            <p>Novas integrações exigem credenciais OAuth 2.0 v5, certificado mTLS e IP fixo autorizado.</p>
          </li>
          <li>
            <a href="https://dev.fitbank.com.br/docs/marketplace-inicio-rapido" target="_blank" rel="noreferrer">
              FitBank/EasyCrédito · marketplace de crédito
            </a>
            <p>Solicite acesso ao marketplace e confirme os produtos e ambientes habilitados com o parceiro.</p>
          </li>
        </ul>
      </details>
      <details>
        <summary>Fluxo esperado da operação automática</summary>
        <ol>
          <li>Consentimentos específicos e conferência do cadastro.</li>
          <li>Documentos privados recebidos, verificados e revisados.</li>
          <li>Simulação e condições individuais pelo canal contratado.</li>
          <li>Autorização de encaminhamento, controle de versão e envio sem duplicidade.</li>
          <li>Protocolo, pendências e decisão recebidos da instituição.</li>
          <li>Comparação de propostas com CET, seguros, indexador, prazo e validade.</li>
          <li>Assinatura pelo titular e liberação confirmada externamente.</li>
        </ol>
        <p>
          A IA organiza e explica as evidências; a aprovação bancária vem da instituição. Open Finance exige
          consentimento e acesso por instituição participante. Asaas e Mercado Pago são conectores de recebimento, não
          de concessão de empréstimos.
        </p>
      </details>
    </section>
  );
}

const nomesCatalogos = {
  financiamentos: "Financiamentos para pessoa física",
  emprestimos: "Empréstimos para pessoa física",
} as const;

const numerosCatalogo = new Intl.NumberFormat("pt-BR");

const tiposPrioritarios: Record<string, string> = {
  FINANCIAMENTO_IMOBILIARIO_SISTEMA_FINANCEIRO_HABITACAO_SFH: "Financiamento imobiliário pelo SFH",
  FINANCIAMENTO_IMOBILIARIO_SISTEMA_FINANCEIRO_HABITACAO_SFI: "Financiamento imobiliário pelo SFI",
  EMPRESTIMO_HOME_EQUITY: "Empréstimo com garantia de imóvel",
  EMPRESTIMO_CREDITO_PESSOAL_SEM_CONSIGNACAO: "Crédito pessoal sem consignação",
  EMPRESTIMO_CREDITO_PESSOAL_CONSIGNADO: "Crédito pessoal consignado",
  FINANCIAMENTO_AQUISICAO_BENS_VEICULOS_AUTOMOTORES: "Financiamento de veículos",
};

function CatalogosPublicos({ bancos }: { bancos: NonNullable<Resumo["catalogosPublicos"]> }) {
  const [banco, setBanco] = useState("");
  const [catalogos, setCatalogos] = useState<CatalogosPublicosCredito | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  async function consultar() {
    if (!banco || ocupado) return;
    setOcupado(true);
    setErro("");
    setCatalogos(null);
    try {
      setCatalogos(
        await requisicao<CatalogosPublicosCredito>(
          `/credito/catalogos-publicos/${encodeURIComponent(banco)}`,
          undefined,
          true,
        ),
      );
    } catch (e) {
      setErro(mensagemErroPortal(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section aria-labelledby="credito-catalogos-publicos">
      <h3 id="credito-catalogos-publicos">Catálogos públicos do Open Finance</h3>
      <p>
        Consulte produtos publicados por {bancos.length} instituições. A consulta usa apenas o código da instituição. As
        condições individuais e o CET vêm da proposta.
      </p>
      <PainelFontesCredito bancos={bancos} />
      <div className="credito-filtros">
        <label>
          Instituição do catálogo público
          <select
            value={banco}
            disabled={ocupado}
            onChange={(e) => {
              setBanco(e.target.value);
              setCatalogos(null);
              setErro("");
            }}
          >
            <option value="">Selecione</option>
            {bancos.map((b) => (
              <option key={b.codigo} value={b.codigo}>
                {b.nome}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="portal-botao secundario" disabled={!banco || ocupado} onClick={consultar}>
          {ocupado ? "Consultando catálogos…" : "Consultar catálogos públicos"}
        </button>
      </div>
      {erro && <p role="alert">{erro}</p>}
      {catalogos && (
        <div aria-live="polite">
          <p>
            Consulta em{" "}
            <time dateTime={catalogos.consultadoEm}>{horario.format(new Date(catalogos.consultadoEm))}</time> (Tangará
            da Serra).
          </p>
          <dl className="credito-canais">
            {(["financiamentos", "emprestimos"] as const).map((tipo) => {
              const r = catalogos[tipo];
              return (
                <div key={tipo}>
                  <dt>{nomesCatalogos[tipo]}</dt>
                  <dd>
                    {r.estado === "consultado" ? (
                      <>
                        <p>
                          {r.total === null
                            ? `${numerosCatalogo.format(r.amostra)} ${r.amostra === 1 ? "registro recebido" : "registros recebidos"} · total informado pela fonte inconsistente${r.totalDeclarado === undefined ? "" : ` (declarado: ${numerosCatalogo.format(r.totalDeclarado)})`}.`
                            : `${numerosCatalogo.format(r.amostra)} de ${numerosCatalogo.format(r.total)} registros consultados${r.amostra < r.total ? " · lista parcial" : ""}.`}
                        </p>
                        {r.tipos.length > 0 && (
                          <ul>
                            {r.tipos.map((t) => (
                              <li key={t}>
                                {tiposPrioritarios[t] ?? t.toLocaleLowerCase("pt-BR").replaceAll("_", " ")}
                              </li>
                            ))}
                          </ul>
                        )}
                      </>
                    ) : (
                      <p>
                        {r.motivo === "acesso_recusado"
                          ? "A instituição recusou a consulta a partir do servidor. Consulte a fonte oficial."
                          : r.estado === "indisponivel"
                            ? "Fonte indisponível no momento."
                            : "Resposta da fonte fora do formato esperado."}
                      </p>
                    )}
                    <a href={r.fonte} target="_blank" rel="noreferrer">
                      Fonte de {tipo === "financiamentos" ? "financiamentos" : "empréstimos"}
                    </a>
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      )}
    </section>
  );
}
