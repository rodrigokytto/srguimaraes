import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { api } from "../lib/api";
import { useSite } from "../lib/marca";
import "./ficha-captacao-impressao.css";

type Ficha = Awaited<ReturnType<typeof api.crm.fichas.prepararFichaCaptacao.mutate>>;
const normalizar = (v: string) =>
  v
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
const ausente = (v: string) => ["a confirmar", "pendente"].includes(normalizar(v));
export default function FichaCaptacaoImpressao({
  ficha: f,
  fechar,
  organizar,
  ocupado,
  erro,
  editarPendencia,
}: {
  ficha: Ficha;
  fechar: () => void;
  organizar?: () => void;
  ocupado: boolean;
  erro: string;
  editarPendencia?: (rotulo: string) => void;
}) {
  const site = useSite(),
    dialog = useRef<HTMLDialogElement>(null);
  const [completa, setCompleta] = useState(false),
    [logoPronto, setLogoPronto] = useState(false),
    [logoFalhou, setLogoFalhou] = useState(false);
  const marcaCorresponde = [site.marca.nome, site.marca.nomeCurto].some((n) => normalizar(n) === normalizar(f.empresa));
  const logo = marcaCorresponde ? site.marca.logoUrl : undefined;
  const campo = (rotulo: string) =>
    f.secoes.flatMap((s) => s.campos).find((c) => c.rotulo === rotulo)?.valor ?? "A confirmar";
  useEffect(() => {
    const atual = dialog.current;
    atual?.showModal();
    return () => atual?.close();
  }, []);
  const imprimir = () => window.print();
  return (
    <>
      {createPortal(
        <style media="print">{`@page { size: A4; margin: 12mm; @top-left { content: "CAPTAÇÃO IMOBILIÁRIA · USO INTERNO"; font: 7pt Arial, sans-serif; color: #536a78; } @bottom-right { content: counter(page) " / " counter(pages); font: 8pt Arial, sans-serif; color: #536a78; } }`}</style>,
        document.head,
      )}
      {createPortal(
        <dialog ref={dialog} className="captacao-minuta fci" aria-labelledby="fci-titulo" onCancel={fechar}>
          <div className="fci-toolbar captacao-nao-imprimir">
            <div>
              <strong>Sua ficha, pronta para apresentar à equipe</strong>
              <p>Confira o conteúdo e escolha quanto detalhar na impressão.</p>
            </div>
            <fieldset className="fci-acoes" aria-label="Opções de impressão da ficha">
              <button type="button" aria-pressed={!completa} onClick={() => setCompleta(false)}>
                Essencial
              </button>
              <button type="button" aria-pressed={completa} onClick={() => setCompleta(true)}>
                Completa
              </button>
              <button
                type="button"
                className="fci-imprimir"
                disabled={!!logo && !logoPronto && !logoFalhou}
                onClick={imprimir}
              >
                Imprimir ficha / salvar PDF
              </button>
              <button type="button" onClick={fechar}>
                Fechar ficha completa
              </button>
            </fieldset>
            <p className="fci-ajuda-pdf">
              Escolha Essencial ou Completa e toque em Imprimir ficha / salvar PDF. No diálogo do aparelho, selecione
              uma impressora ou a opção de salvar/compartilhar PDF disponível.
            </p>
            {organizar && (
              <details className="fci-assistente-acao">
                <summary>Análise assistida</summary>
                <button type="button" disabled={ocupado} onClick={organizar}>
                  {ocupado ? "Organizando…" : "Atualizar análise assistida"}
                </button>
                <span>
                  Ordena as prioridades com o assistente disponível; não envia mensagens nem altera os dados da ficha.
                </span>
              </details>
            )}
            {erro && <p role="alert">{erro}</p>}
            {logoFalhou && <p role="status">O logo não carregou. A identificação da empresa será mantida em texto.</p>}
          </div>

          <article className="fci-folha">
            <header className="fci-cabecalho">
              <div className="fci-marca">
                {logo && !logoFalhou ? (
                  <img
                    src={logo}
                    alt={`Logo ${f.empresa}`}
                    onLoad={() => setLogoPronto(true)}
                    onError={() => setLogoFalhou(true)}
                  />
                ) : (
                  <strong>{f.empresa}</strong>
                )}
              </div>
              <div className="fci-identificacao">
                <span>RELACIONAMENTO & CAPTAÇÃO</span>
                <h1 id="fci-titulo">{f.titulo.includes("VENDA") ? "Captação de venda" : "Captação de locação"}</h1>
                <p>
                  Ficha {f.referencia.toUpperCase()} · revisão {f.versao}
                </p>
              </div>
            </header>
            <div className="fci-apresentacao">
              <div>
                <span className="fci-sobretitulo">O IMÓVEL</span>
                <h2>{campo("Código site") === "A confirmar" ? "Imóvel em captação" : campo("Código site")}</h2>
                <p>
                  {campo("Endereço privado do imóvel")} · {campo("Cidade")}
                </p>
              </div>
              <div className="fci-valor">
                <span>VALOR PRETENDIDO</span>
                <strong>{campo("Valor pretendido")}</strong>
              </div>
            </div>
            <div className="fci-indicadores">
              <div>
                <span>Proprietário</span>
                <strong>{campo("Nome")}</strong>
              </div>
              <div>
                <span>Responsável</span>
                <strong>{campo("Responsável")}</strong>
              </div>
              <div>
                <span>Preenchimento</span>
                <strong>
                  {f.pendencias.length ? `Rascunho · ${f.pendencias.length} campos a completar` : "Dados preenchidos"}
                </strong>
              </div>
            </div>
            <section className="fci-direcao" aria-label="Resumo assistido da captação">
              <div className="fci-secao-topo">
                <h2>O próximo passo está claro</h2>
                <span>{f.analise.origem === "ia" ? "Prioridades com IA" : "Critérios do CRM"}</span>
              </div>
              <p className="fci-proxima">{f.analise.proximaAcao}</p>
              <p className="fci-prazo">Até {campo("Prazo (Cuiabá)")} (Cuiabá)</p>
              {f.analise.encerrada ? (
                <p>Acompanhamento suspenso ou concluído. Revise a situação antes de retomar.</p>
              ) : (
                <ol>
                  {f.analise.prioridades.map((p) => (
                    <li key={p.titulo}>
                      <strong>{p.titulo}</strong>
                      <span>{p.motivo}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
            <p className="fci-modo">
              {completa
                ? "VISÃO COMPLETA · inclui campos a confirmar"
                : "VISÃO ESSENCIAL · informações preenchidas e pendências resumidas"}
            </p>
            <p className="fci-aviso-impressao">
              <strong>{f.empresa} · USO INTERNO.</strong> {f.aviso}
            </p>
            <div className="fci-secoes">
              {f.secoes.map((s, i) => {
                const campos = completa ? s.campos : s.campos.filter((c) => !ausente(c.valor));
                if (!campos.length && !completa) return null;
                return (
                  <section className="fci-secao" key={s.titulo}>
                    <h2>
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      {s.titulo}
                    </h2>
                    <dl className="fci-campos">
                      {campos.map((c) => (
                        <div key={c.rotulo} className={c.valor.length > 110 ? "fci-campo-longo" : undefined}>
                          <dt>{c.rotulo}</dt>
                          <dd className={ausente(c.valor) ? "fci-a-confirmar" : undefined}>{c.valor}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                );
              })}
            </div>
            <section className="fci-pendencias">
              <h2>Pendências desta versão</h2>
              {f.pendencias.length ? (
                <ul>
                  {f.pendencias.map((p) => (
                    <li key={p}>
                      {editarPendencia ? (
                        <>
                          <button
                            type="button"
                            className="fci-pendencia-link captacao-nao-imprimir"
                            aria-label={`Completar campo: ${p}`}
                            onClick={() => editarPendencia(p)}
                          >
                            {p}
                          </button>
                          <span className="fci-pendencia-papel">{p}</span>
                        </>
                      ) : (
                        p
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Campos preenchidos. Os documentos e a autorização continuam sujeitos à conferência.</p>
              )}
            </section>
            <footer className="fci-rodape">
              <strong>{f.empresa} · USO INTERNO</strong>
              <p>{f.aviso}</p>
              <span>
                Ficha {f.referencia.toUpperCase()} · revisão {f.versao} · {completa ? "completa" : "essencial"}
              </span>
            </footer>
          </article>
        </dialog>,
        document.body,
      )}
    </>
  );
}
