import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import { conferirArquivoColeta, type ColetaDocumento as DadosColeta } from "../lib/coleta-documento";
import { useCarregar } from "../lib/marca";
import ColetaDocumento from "./ColetaDocumento";
import { Carregando, Erro } from "./comum";
import FichaCaptacaoImpressao from "./FichaCaptacaoImpressao";

type Ficha = Awaited<ReturnType<typeof api.crm.fichas.painel.query>>["fichas"][number];
type Minuta = Awaited<ReturnType<typeof api.crm.fichas.prepararAutorizacao.mutate>>;
type CopiaFicha = Awaited<ReturnType<typeof api.crm.fichas.prepararFichaCaptacao.mutate>>;
const tipos = [
  ["rg", "Identificação do proprietário ou cônjuge"],
  ["comprovante_residencia", "Comprovante de residência"],
  ["matricula_imovel", "Matrícula / escritura / título"],
  ["foto_imovel", "Foto do imóvel"],
  ["foto_medidor", "Foto do medidor"],
  ["comprovante_bancario", "Dados bancários para repasse de aluguel"],
  ["contrato", "Autorização / contrato"],
] as const;
export default function DocumentosCaptacao({
  ficha: f,
  empresaId,
  pessoaId,
  podeGravar,
  editarPendencia,
}: {
  ficha: Ficha;
  empresaId: string;
  pessoaId: string;
  podeGravar: boolean;
  editarPendencia?: (rotulo: string) => void;
}) {
  const ambiente = useAmbiente();
  const [copia, setCopia] = useState<CopiaFicha | null>(null);
  const [aberto, setAberto] = useState(false),
    [minuta, setMinuta] = useState<Minuta | null>(null),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  async function gerar() {
    setOcupado(true);
    setErro("");
    setCopia(null);
    try {
      setMinuta(await api.crm.fichas.prepararAutorizacao.mutate({ empresaId, pessoaId, id: f.id, versao: f.versao }));
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  async function prepararCopia(organizar = false) {
    setOcupado(true);
    setErro("");
    try {
      setMinuta(null);
      if (organizar) await api.crm.fichas.organizar.mutate({ empresaId, pessoaId });
      setCopia(await api.crm.fichas.prepararFichaCaptacao.mutate({ empresaId, pessoaId, id: f.id, versao: f.versao }));
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section className="captacao-documentos" aria-label="Conferência da captação">
      <h4>Conferência do modelo de {f.dados.objetivo === "vender" ? "venda" : "locação"}</h4>
      <p>
        {f.checklistCaptacao.faltantes.length
          ? `${f.checklistCaptacao.faltantes.length} informações precisam ser completadas ou confirmadas.`
          : "Campos do checklist preenchidos. A conferência dos documentos continua necessária."}
      </p>
      {!!f.checklistCaptacao.faltantes.length && (
        <details>
          <summary>Ver campos pendentes</summary>
          <ul>
            {f.checklistCaptacao.faltantes.map((x) => (
              <li key={x}>
                {podeGravar && editarPendencia ? (
                  <button
                    type="button"
                    className="c360-pendencia"
                    onClick={() => editarPendencia(x)}
                    aria-label={`Completar campo: ${x}`}
                  >
                    {x}
                  </button>
                ) : (
                  x
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
      <p>Preencher a ficha ou gerar a minuta não comprova autorização assinada.</p>
      <button type="button" className="plat-botao sec" disabled={ocupado} onClick={() => void prepararCopia()}>
        Conferir / imprimir ficha completa
      </button>
      {podeGravar && (
        <button
          type="button"
          className="plat-botao sec"
          disabled={ocupado || !!f.checklistCaptacao.minutaFaltantes.length}
          onClick={() => void gerar()}
        >
          Preparar autorização preenchida
        </button>
      )}
      {!!f.checklistCaptacao.minutaFaltantes.length && (
        <p>Para gerar: {f.checklistCaptacao.minutaFaltantes.join("; ")}.</p>
      )}
      {erro && <p role="alert">{erro}</p>}
      {copia && (
        <FichaCaptacaoImpressao
          ficha={copia}
          fechar={() => setCopia(null)}
          ocupado={ocupado}
          erro={erro}
          organizar={podeGravar ? () => void prepararCopia(true) : undefined}
          editarPendencia={
            podeGravar && editarPendencia
              ? (rotulo) => {
                  setCopia(null);
                  editarPendencia(rotulo);
                }
              : undefined
          }
        />
      )}
      <details onToggle={(e) => setAberto(e.currentTarget.open)}>
        <summary>Documentos desta captação</summary>
        {aberto && !ambiente && <Carregando texto="Conferindo módulos disponíveis…" />}
        {aberto && ambiente && !ambiente.modulos.includes("documentos") && (
          <p role="note">
            Documentos indisponíveis nesta instalação. A ficha e a minuta foram preservadas; o armazenamento privado
            precisa ser habilitado antes dos anexos e da assinatura.
          </p>
        )}
        {aberto && ambiente?.modulos.includes("documentos") && (
          <Anexos
            key={`${f.id}:${f.versao}`}
            ficha={f}
            empresaId={empresaId}
            pessoaId={pessoaId}
            podeGravar={podeGravar}
          />
        )}
      </details>
      {minuta && (
        <dialog open className="captacao-minuta" aria-labelledby={`minuta-${f.id}`}>
          <div className="captacao-nao-imprimir">
            <button type="button" className="plat-botao sec" onClick={() => setMinuta(null)}>
              Fechar minuta
            </button>
            <button type="button" className="plat-botao" onClick={() => window.print()}>
              Imprimir / salvar PDF
            </button>
            <p>
              Confira o conteúdo antes de salvar. O PDF salvo poderá ser anexado à captação e revisado para assinatura.
            </p>
          </div>
          <h2 id={`minuta-${f.id}`}>{minuta.titulo}</h2>
          {minuta.paragrafos.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </dialog>
      )}
    </section>
  );
}
function Anexos({
  ficha: f,
  empresaId,
  pessoaId,
  podeGravar,
}: {
  ficha: Ficha;
  empresaId: string;
  pessoaId: string;
  podeGravar: boolean;
}) {
  const r = useCarregar(async () => {
    const [resumo, lista] = await Promise.all([
      api.documentos.resumo.query(),
      api.documentos.listar.query({ pessoaId, processoId: f.id }),
    ]);
    return {
      resumo,
      lista: lista.filter(
        (x) =>
          x.empresaId === empresaId &&
          x.processo?.id === f.id &&
          x.processo.tipo === (f.dados.objetivo === "vender" ? "venda" : "locacao"),
      ),
    };
  }, [pessoaId, empresaId, f.id]);
  const [arquivoSelecionado, setArquivoSelecionado] = useState<{ arquivo: File; coleta?: DadosColeta } | null>(null);
  const [erro, setErro] = useState(""),
    [aviso, setAviso] = useState(""),
    [ocupado, setOcupado] = useState(false);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ocupado) return;
    const form = e.currentTarget,
      dados = new FormData(form),
      arquivo = arquivoSelecionado?.arquivo;
    setErro("");
    setAviso("");
    setOcupado(true);
    try {
      if (!arquivo?.size || arquivo.size > (r.dados?.resumo.limiteBytes ?? 0))
        throw Error("Arquivo vazio ou acima do limite de 8 MB.");
      const bytes = new Uint8Array(await arquivo.arrayBuffer());
      let bin = "";
      for (const b of bytes) bin += String.fromCharCode(b);
      const tipo = dados.get("tipo") as (typeof tipos)[number][0];
      if (!tipos.some((x) => x[0] === tipo)) throw Error("Tipo de documento inválido.");
      if (!arquivoSelecionado) throw Error("Selecione o arquivo e confira a origem informada.");
      await api.documentos.enviar.mutate({
        coleta: arquivoSelecionado.coleta,
        pessoaId,
        empresaId,
        processo: { tipo: f.dados.objetivo === "vender" ? "venda" : "locacao", id: f.id },
        tipo,
        descricao: String(dados.get("descricao") ?? ""),
        nomeArquivo: arquivo.name,
        mime: arquivo.type as "application/pdf" | "image/jpeg" | "image/png",
        conteudoBase64: btoa(bin),
      });
      setAviso("Arquivo vinculado à ficha. Recebimento não significa aprovação ou assinatura.");
      form.reset();
      setArquivoSelecionado(null);
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  async function assinatura(id: string) {
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      const pedido = await api.documentos.assinaturas.solicitar.mutate({
        id,
        modalidade: "avancada",
        paraRegistro: false,
        signatarios: [{ papel: "proprietario", pessoaId }],
      });
      setAviso(`Pedido registrado: ${pedido.estado.replaceAll("_", " ")}. Nenhum documento foi considerado assinado.`);
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Conferindo documentos privados da ficha…" />;
  const { resumo, lista } = r.dados;
  return (
    <div>
      <p>
        Fotos, matrícula, comprovantes e autorização são vinculados à empresa e a esta ficha. Dados bancários têm acesso
        financeiro próprio. Não envie dados de saúde.
      </p>
      <ul>
        {tipos
          .filter(([t]) => f.dados.objetivo === "locar" || !["foto_medidor", "comprovante_bancario"].includes(t))
          .map(([tipo, rotulo]) => {
            const docs = lista.filter((x) => x.tipo === tipo && x.estado !== "descartado");
            return (
              <li key={tipo}>
                <strong>{rotulo}</strong>:{" "}
                {docs.length
                  ? `${docs.length} recebido(s), ${docs.filter((x) => x.aptoUsoDecisivo).length} aprovado(s) para uso decisivo`
                  : "nenhum arquivo vinculado"}
                <ul>
                  {docs.map((x) => (
                    <li key={x.id}>
                      <Link to={`/plataforma/documentos?documento=${x.id}`}>Abrir conferência · {x.estado}</Link>
                      <p>
                        {x.coletaRegistrada
                          ? "Coleta com localização registrada."
                          : "Registro histórico sem localização."}{" "}
                        Autenticidade: não verificada.
                      </p>
                      {tipo === "contrato" && x.aptoUsoDecisivo && resumo.permissoes.revisar && (
                        <button
                          type="button"
                          disabled={ocupado || x.assinaturasPendentes > 0}
                          onClick={() => void assinatura(x.id)}
                        >
                          {x.assinaturasPendentes
                            ? "Aguardando provedor de assinatura"
                            : "Solicitar assinatura do proprietário"}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
      </ul>
      {podeGravar && resumo.permissoes.enviar && (
        <form onSubmit={(e) => void enviar(e)} className="captacao-upload">
          <label>
            Tipo do anexo da captação
            <select name="tipo">
              {tipos
                .filter(
                  ([t]) =>
                    (f.dados.objetivo === "locar" || !["foto_medidor", "comprovante_bancario"].includes(t)) &&
                    (t !== "comprovante_bancario" || resumo.permissoes.financeiro),
                )
                .map(([t, n]) => (
                  <option key={t} value={t}>
                    {n}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Referência do anexo (proprietário, cônjuge ou imóvel)
            <input name="descricao" maxLength={200} />
          </label>
          <ColetaDocumento
            ocupado={ocupado}
            rotuloArquivo="Arquivo desta captação"
            rotuloCamera="Fotografar documento desta captação"
            aoSelecionar={(arquivo, coleta) => setArquivoSelecionado({ arquivo, coleta })}
          />

          <details>
            <summary>Importar arquivo sem localização neste aparelho</summary>
            <p>
              Use para documento já existente quando não puder registrar o local. A origem ficará sem evidência de
              localização; o arquivo continua sujeito às permissões, conferências e revisão documental.
            </p>
            <label>
              Arquivo existente sem localização
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                disabled={ocupado}
                onChange={(e) => {
                  const arquivo = e.target.files?.[0];
                  e.target.value = "";
                  if (!arquivo) return;
                  setErro("");
                  void conferirArquivoColeta(arquivo)
                    .then(() => {
                      setArquivoSelecionado({ arquivo });
                      setAviso(
                        "Arquivo selecionado sem evidência de localização. Confira o tipo e a referência antes de enviar.",
                      );
                    })
                    .catch((e) => setErro(mensagemErro(e)));
                }}
              />
            </label>
          </details>
          <button type="submit" className="plat-botao" disabled={ocupado}>
            {ocupado ? "Processando…" : "Enviar anexo da captação"}
          </button>
        </form>
      )}
      <p role="status">{aviso}</p>
      {erro && <p role="alert">{erro}</p>}
    </div>
  );
}
