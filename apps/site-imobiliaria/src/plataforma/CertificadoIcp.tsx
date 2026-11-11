import { AlertTriangle, FileKey2, RefreshCw, ShieldCheck, Trash2, Upload } from "lucide-react";
import { type FormEvent, useState } from "react";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { dataHora, useAcao, Vazio } from "./credito-comum";
import "./dossie.css";

type Situacao = Awaited<ReturnType<typeof api.documentos.certificado.situacao.query>>;

/** Id interno do usuário não ajuda a tela: mostra "equipe" no lugar. */
const quem = (v: string | null | undefined) => (!v ? "" : /^[0-9a-f-]{36}$/i.test(v) ? "usuário da equipe" : v);
const data = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");
const ROTULO: Record<Situacao["situacao"], [string, string]> = {
  valido: ["Válido", "ok"],
  vencendo: ["Vence em breve", "atencao"],
  vencido: ["Vencido", "ruim"],
  ausente: ["Não enviado", "ruim"],
};

/**
 * Certificado e-CNPJ A1 (ICP-Brasil) da imobiliária, enviado e trocado pela própria plataforma.
 * O arquivo e a senha vão cifrados para o banco e nunca voltam para a tela.
 */
export default function CertificadoIcp({ podeAdministrar }: { podeAdministrar: boolean }) {
  const r = useCarregar(async () => api.documentos.certificado.situacao.query(), []);
  const acao = useAcao();
  const [trocando, setTrocando] = useState(false);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Carregando o certificado…" />;
  const s = r.dados;
  const c = s.certificado;
  const [rotulo, classe] =
    "utilizavel" in s && s.certificado && !s.utilizavel ? ["Indisponível para assinar", "ruim"] : ROTULO[s.situacao];

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const arquivo = f.get("arquivo");
    const senha = String(f.get("senha") ?? "");
    const ok = await acao.executar(async () => {
      if (!(arquivo instanceof File) || !arquivo.size) throw new Error("Escolha o arquivo .pfx ou .p12.");
      if (arquivo.size > 64 * 1024) throw new Error("Arquivo grande demais para um certificado A1.");
      const base64 = await new Promise<string>((ok2, falha) => {
        const l = new FileReader();
        l.onload = () => ok2(String(l.result).split(",")[1] ?? "");
        l.onerror = () => falha(new Error("Não foi possível ler o arquivo."));
        l.readAsDataURL(arquivo);
      });
      await api.documentos.certificado.enviar.mutate({ nomeArquivo: arquivo.name, conteudoBase64: base64, senha });
      form.reset();
    }, "Certificado conferido e guardado. As próximas assinaturas já saem com o selo ICP-Brasil.");
    if (ok) {
      setTrocando(false);
      r.recarregar();
    }
  };
  const remover = () => {
    const motivo = window.prompt("Motivo da remoção do certificado (ex.: revogado, troca de empresa):");
    if (motivo === null) return;
    void acao
      .executar(() => api.documentos.certificado.remover.mutate({ motivo }), "Certificado removido.")
      .then((ok) => ok && r.recarregar());
  };

  return (
    <div className="cred-painel">
      <div className="grupo-cartao">
        <div className="grupo-topo">
          <h2>
            <FileKey2 aria-hidden="true" /> Certificado ICP-Brasil da empresa
          </h2>
          <div className="grupo-acoes">
            <span className={`cred-selo ${classe}`}>{rotulo}</span>
            <button type="button" className="plat-botao sec peq" onClick={r.recarregar}>
              <RefreshCw aria-hidden="true" /> Atualizar
            </button>
          </div>
        </div>
        <p className="grupo-ajuda">
          O e-CNPJ A1 da imobiliária sela os PDFs assinados pela plataforma (PAdES, conferível em validar.iti.gov.br). O
          arquivo e a senha ficam cifrados no banco e nunca voltam para a tela. O A1 vale um ano: quando renovar, envie
          o novo aqui; o anterior sai e fica só no histórico.
        </p>
        {acao.avisos}
        {c && "utilizavel" in s && !s.utilizavel && (
          <p className="grupo-aviso" role="alert">
            O certificado está registrado, mas não está disponível para assinar. Confira a chave do cofre, o prazo e a
            cadeia antes de usar.
          </p>
        )}
        {(!s.ligado || !("cofreDisponivel" in s && s.cofreDisponivel)) && (
          <p className="grupo-aviso" role="note">
            <AlertTriangle size={16} aria-hidden="true" /> Cofre de certificados não configurado neste servidor.
          </p>
        )}
        {(s.situacao === "vencendo" || s.situacao === "vencido") && (
          <p className="grupo-aviso" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />{" "}
            {s.situacao === "vencido"
              ? "O certificado venceu: as assinaturas saem sem selo até um novo ser enviado."
              : `O certificado vence em ${c?.diasParaVencer} dia(s). Providencie a renovação e envie o novo aqui.`}
          </p>
        )}
        {c ? (
          <dl className="dossie-certificado">
            <dt>Titular</dt>
            <dd>{c.titular}</dd>
            <dt>CNPJ / CPF do titular</dt>
            <dd>{c.documentoTitular ?? "não identificado no certificado"}</dd>
            <dt>Emitido por</dt>
            <dd>{c.emissor}</dd>
            <dt>Validade</dt>
            <dd>
              {data(c.validoDe)} a {data(c.validoAte)} ({c.diasParaVencer} dia(s) restantes)
            </dd>
            <dt>Cadeia</dt>
            <dd>
              {"cadeiaIcpVerificada" in s && s.cadeiaIcpVerificada
                ? "Cadeia até raiz ICP-Brasil conferida; revogação ainda não consultada"
                : "Cadeia ICP-Brasil não verificada"}
            </dd>
            <dt>Origem</dt>
            <dd>
              {s.origem === "plataforma"
                ? `enviado pela plataforma${"enviadoPor" in s && s.enviadoPor ? ` por ${quem(s.enviadoPor)}` : ""}${"enviadoEm" in s && s.enviadoEm ? ` em ${dataHora(s.enviadoEm)}` : ""}`
                : "configuração do servidor"}
            </dd>
          </dl>
        ) : (
          <Vazio>Nenhum certificado: as assinaturas saem com manifesto e trilha, sem o selo ICP-Brasil.</Vazio>
        )}
        {podeAdministrar && s.ligado && (
          <div className="grupo-acoes">
            {!trocando && (
              <button
                type="button"
                className="plat-botao peq"
                disabled={!("cofreDisponivel" in s && s.cofreDisponivel)}
                onClick={() => setTrocando(true)}
              >
                <Upload aria-hidden="true" /> {c ? "Trocar certificado" : "Enviar certificado"}
              </button>
            )}
            {c && s.origem === "plataforma" && !trocando && (
              <button type="button" className="plat-botao sec peq perigo" onClick={remover} disabled={acao.ocupado}>
                <Trash2 aria-hidden="true" /> Remover
              </button>
            )}
          </div>
        )}
        {trocando && (
          <form className="grupo-form dossie-certificado-form" onSubmit={(e) => void enviar(e)} autoComplete="off">
            <label className="inteiro">
              Arquivo do certificado A1 (.pfx ou .p12)
              <input name="arquivo" type="file" accept=".pfx,.p12,application/x-pkcs12" required />
            </label>
            <label className="inteiro">
              Senha do certificado
              <input name="senha" type="password" required maxLength={200} autoComplete="new-password" />
            </label>
            <div className="inteiro grupo-acoes">
              <button type="submit" className="plat-botao" disabled={acao.ocupado}>
                <ShieldCheck aria-hidden="true" /> {acao.ocupado ? "Conferindo…" : "Conferir e guardar"}
              </button>
              <button type="button" className="plat-botao sec" onClick={() => setTrocando(false)}>
                Cancelar
              </button>
            </div>
          </form>
        )}
        {s.historico.length > 0 && (
          <>
            <h3>Histórico</h3>
            <ol className="cred-lista-simples">
              {s.historico.map((h) => (
                <li key={`${h.em}-${h.acao}-${h.sequencia ?? 0}`}>
                  {dataHora(h.em)} · {quem(h.por)} · {h.acao} · {h.titular} (válido até {data(h.validoAte)})
                  {h.motivo ? ` · ${h.motivo}` : ""}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
