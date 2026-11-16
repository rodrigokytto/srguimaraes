/**
 * Envio da minuta para assinatura pelo módulo Documentos, com o selo do certificado ICP-Brasil A1 da empresa
 * no PDF final. Cada signatário assina pelo próprio link e confirma com código; a plataforma não assina por ninguém.
 * A tela mostra a situação real do certificado e da ACT, sem prometer o que não está configurado.
 */
import { useEffect, useState } from "react";
import { api, mensagemErro } from "../lib/api";

type Situacao = Awaited<ReturnType<typeof api.construtora.compras.situacaoSeloIcp.query>>;
type Envio = Awaited<ReturnType<typeof api.construtora.compras.enviarContratoAssinaturaIcp.mutate>>;
type Resumo = Awaited<ReturnType<typeof api.construtora.compras.consultarAssinaturaIcp.query>>;
interface Linha {
  id: string;
  nome: string;
  cpf: string;
  papel: string;
  canal: "email" | "presencial";
  email: string;
}

const novaLinha = (papel: string): Linha => ({
  id: crypto.randomUUID(),
  nome: "",
  cpf: "",
  papel,
  canal: "presencial",
  email: "",
});
const caixa = { background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 } as const;
const campo = { fontSize: 12, padding: "4px 6px", borderRadius: 4, border: "1px solid #cbd5e1" } as const;

function textoSituacao(s: Situacao): string {
  if (!s.assinaturaDisponivel) return "Assinatura eletrônica não está ligada no servidor.";
  if (!s.certificadoConfigurado)
    return "Sem certificado A1 da empresa: o documento sai como assinatura eletrônica avançada, sem selo ICP-Brasil. Envie o .pfx em Documentos → Certificado ICP.";
  const cadeia = s.cadeiaIcpBrasilVerificada
    ? "cadeia ICP-Brasil conferida"
    : "cadeia ICP-Brasil NÃO conferida (o selo sai, mas não vale como ICP-Brasil)";
  const validade = s.validoAte ? new Date(s.validoAte).toLocaleDateString("pt-BR") : "—";
  return `Selo com o A1 de ${s.titular ?? "—"} (${s.emissor ?? "—"}), válido até ${validade}; ${cadeia}.`;
}

/** Sem minuta e número vindos da tela de origem, o usuário informa número, título e texto do contrato. */
export function AssinaturaIcpContrato(props: {
  numeroContrato?: string;
  tituloContrato?: string;
  conteudoMinuta?: string;
}) {
  const manual = props.conteudoMinuta === undefined && props.numeroContrato === undefined;
  const [numero, setNumero] = useState(props.numeroContrato ?? "");
  const [titulo, setTitulo] = useState(props.tituloContrato ?? "");
  const [texto, setTexto] = useState(props.conteudoMinuta ?? "");
  const conteudo = manual ? texto : props.conteudoMinuta;
  const numeroContrato = manual ? numero : (props.numeroContrato ?? "");
  const tituloContrato = manual ? titulo : (props.tituloContrato ?? "");
  const [situacao, setSituacao] = useState<Situacao | null>(null);
  const [linhas, setLinhas] = useState<Linha[]>([novaLinha("Contratante"), novaLinha("Contratada")]);
  const [enviando, setEnviando] = useState(false);
  const [envio, setEnvio] = useState<Envio | null>(null);
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    api.construtora.compras.situacaoSeloIcp
      .query()
      .then(setSituacao)
      .catch((e) => setErro(mensagemErro(e)));
  }, []);

  const mudar = (i: number, parte: Partial<Linha>) =>
    setLinhas((l) => l.map((x, j) => (j === i ? { ...x, ...parte } : x)));

  const enviar = async () => {
    setErro("");
    if (!conteudo || conteudo.trim().length < 50) {
      setErro(
        manual
          ? "Cole o texto completo do contrato (ao menos 50 caracteres)."
          : "Gere a minuta na auditoria jurídica antes de enviar para assinatura.",
      );
      return;
    }
    if (!numeroContrato.trim() || tituloContrato.trim().length < 3) {
      setErro("Informe o número e o título do contrato.");
      return;
    }
    setEnviando(true);
    try {
      const r = await api.construtora.compras.enviarContratoAssinaturaIcp.mutate({
        numeroContrato: numeroContrato.trim().slice(0, 60),
        tituloContrato: tituloContrato.trim().slice(0, 120),
        conteudoMinuta: conteudo.slice(0, 240_000),
        signatarios: linhas.map((l) => ({
          nome: l.nome.trim(),
          cpf: l.cpf.replace(/\D/g, ""),
          papel: l.papel.trim(),
          canal: l.canal,
          email: l.canal === "email" ? l.email.trim() : null,
        })),
      });
      setEnvio(r);
      setResumo(await api.construtora.compras.consultarAssinaturaIcp.query({ id: r.id }));
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setEnviando(false);
    }
  };

  const atualizar = async () => {
    if (!envio) return;
    try {
      setResumo(await api.construtora.compras.consultarAssinaturaIcp.query({ id: envio.id }));
    } catch (e) {
      setErro(mensagemErro(e));
    }
  };
  const carimbar = async () => {
    if (!envio) return;
    try {
      setResumo(await api.construtora.compras.carimbarAssinaturaIcp.mutate({ id: envio.id }));
    } catch (e) {
      setErro(mensagemErro(e));
    }
  };

  return (
    <section aria-label="Assinatura com selo ICP-Brasil" style={{ ...caixa, marginTop: 14, borderColor: "#bbf7d0" }}>
      <h4 style={{ margin: "0 0 6px 0", fontSize: 14, color: "#0f172a" }}>
        Assinatura com o certificado A1 da empresa (ICP-Brasil)
      </h4>
      <p style={{ margin: "0 0 10px 0", fontSize: 12, color: "#475569" }}>
        Cada signatário recebe um link próprio e confirma com código. Ao final, o PDF recebe o selo do certificado da
        empresa e, se a ACT estiver contratada, o carimbo do tempo.
      </p>
      <p role="status" style={{ margin: "0 0 10px 0", fontSize: 12, color: "#0f172a" }}>
        {situacao ? textoSituacao(situacao) : "Consultando a situação do certificado…"}
        {situacao && (
          <>
            {" "}
            {situacao.carimboTempoConfigurado
              ? "Carimbo do tempo: ACT configurada."
              : "Carimbo do tempo: nenhuma ACT contratada (sem carimbo ICP-Brasil)."}
          </>
        )}
      </p>

      {!envio && (
        <>
          {manual && (
            <div style={{ display: "grid", gap: 6, marginBottom: 10 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                <input
                  aria-label="Número do contrato"
                  placeholder="Número do contrato"
                  value={numero}
                  onChange={(e) => setNumero(e.target.value)}
                  style={{ ...campo, flex: "1 1 140px" }}
                />
                <input
                  aria-label="Título do contrato"
                  placeholder="Título do contrato"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  style={{ ...campo, flex: "3 1 260px" }}
                />
              </div>
              <textarea
                aria-label="Texto do contrato"
                placeholder="Cole aqui o texto completo do contrato que será assinado"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={8}
                style={{ ...campo, width: "100%", fontFamily: "inherit" }}
              />
            </div>
          )}
          {linhas.map((l, i) => (
            <div key={l.id} style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
              <input
                aria-label={`Nome do signatário ${i + 1}`}
                placeholder="Nome completo"
                value={l.nome}
                onChange={(e) => mudar(i, { nome: e.target.value })}
                style={{ ...campo, flex: "2 1 160px" }}
              />
              <input
                aria-label={`CPF do signatário ${i + 1}`}
                placeholder="CPF"
                inputMode="numeric"
                value={l.cpf}
                onChange={(e) => mudar(i, { cpf: e.target.value })}
                style={{ ...campo, flex: "1 1 110px" }}
              />
              <input
                aria-label={`Papel do signatário ${i + 1}`}
                value={l.papel}
                onChange={(e) => mudar(i, { papel: e.target.value })}
                style={{ ...campo, flex: "1 1 110px" }}
              />
              <select
                aria-label={`Canal do código do signatário ${i + 1}`}
                value={l.canal}
                onChange={(e) => mudar(i, { canal: e.target.value as Linha["canal"] })}
                style={campo}
              >
                <option value="presencial">Código presencial</option>
                <option value="email">Código por e-mail</option>
              </select>
              {l.canal === "email" && (
                <input
                  aria-label={`E-mail do signatário ${i + 1}`}
                  type="email"
                  placeholder="e-mail"
                  value={l.email}
                  onChange={(e) => mudar(i, { email: e.target.value })}
                  style={{ ...campo, flex: "1 1 160px" }}
                />
              )}
              {linhas.length > 1 && (
                <button
                  type="button"
                  className="ci-btn-secundario"
                  onClick={() => setLinhas((x) => x.filter((_, j) => j !== i))}
                >
                  Remover
                </button>
              )}
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            {linhas.length < 10 && (
              <button
                type="button"
                className="ci-btn-secundario"
                onClick={() => setLinhas((l) => [...l, novaLinha("Testemunha")])}
              >
                Incluir signatário
              </button>
            )}
            <button
              type="button"
              className="ci-btn-principal"
              disabled={enviando || !situacao?.assinaturaDisponivel}
              onClick={() => void enviar()}
            >
              {enviando ? "Enviando…" : "Enviar para assinatura"}
            </button>
          </div>
        </>
      )}

      {envio && (
        <div style={{ display: "grid", gap: 8 }}>
          <p style={{ margin: 0, fontSize: 12 }}>
            Envelope <strong>{envio.codigo}</strong> criado. Os links valem uma vez e não voltam a ser exibidos:
            entregue a cada pessoa só o seu.
          </p>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12 }}>
            {envio.links.map((l) => (
              <li key={l.link}>
                {l.nome}: <code style={{ wordBreak: "break-all" }}>{l.link}</code>
              </li>
            ))}
          </ul>
          <a href={envio.urlVerificacao} target="_blank" rel="noreferrer" style={{ fontSize: 12 }}>
            Conferência pública do documento ↗
          </a>
          {resumo && (
            <p style={{ margin: 0, fontSize: 12 }}>
              Situação: <strong>{resumo.estado}</strong> ·{" "}
              {resumo.signatarios.filter((s) => s.estado === "assinado").length}/{resumo.signatarios.length} assinaram
              {resumo.pdfPronto &&
                ` · PDF final ${resumo.seloIcp ? `selado por ${resumo.seloIcp.titular}` : "sem selo ICP-Brasil"}`}
              {resumo.carimboTempoEm &&
                ` · carimbo do tempo em ${new Date(resumo.carimboTempoEm).toLocaleString("pt-BR")}`}
            </p>
          )}
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="ci-btn-secundario" onClick={() => void atualizar()}>
              Atualizar situação
            </button>
            {resumo?.pdfPronto && !resumo.carimboTempoEm && situacao?.carimboTempoConfigurado && (
              <button type="button" className="ci-btn-secundario" onClick={() => void carimbar()}>
                Pedir carimbo do tempo à ACT
              </button>
            )}
          </div>
        </div>
      )}
      {erro && (
        <p role="alert" style={{ margin: "8px 0 0 0", fontSize: 12, color: "#b91c1c" }}>
          {erro}
        </p>
      )}
    </section>
  );
}
