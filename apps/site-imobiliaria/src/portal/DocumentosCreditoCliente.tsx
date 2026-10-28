import type { PainelDocumentosCreditoCliente, ResultadoEnvioDocumentoCliente } from "@plataforma/api/catalogo";
import { type FormEvent, useId, useRef, useState } from "react";
import { requisicao } from "./api";

const TIPOS = [
  ["rg", "RG"],
  ["cnh", "CNH"],
  ["cin", "Carteira de identidade nacional"],
  ["comprovante_renda", "Comprovante de renda"],
  ["extrato_bancario", "Extrato bancário"],
  ["comprovante_residencia", "Comprovante de residência"],
  ["certidao", "Certidão de estado civil ou outra certidão"],
  ["matricula_imovel", "Matrícula do imóvel"],
  ["contrato", "Contrato"],
  ["outros", "Complemento solicitado pela equipe"],
] as const;
const ESTADOS: Record<string, string> = {
  recebido: "Recebido · conferência pendente",
  verificado: "Arquivo verificado · revisão pendente",
  extraido: "Campos lidos · revisão pendente",
  aprovado: "Documentação conferida",
  rejeitado: "Documento recusado · consulte a orientação",
  descartado: "Arquivo descartado conforme retenção",
};
const LEITURAS: Record<string, string> = {
  nao_configurada: "Arquivo recebido. Aguarde a conferência da equipe.",
  falha: "Arquivo recebido, mas não foi possível ler todos os dados. A equipe precisa conferir o documento.",
  sem_campos: "Arquivo recebido sem campos reconhecidos. A equipe precisa conferir a legibilidade e o conteúdo.",
  aguardando_revisao: "Arquivo recebido e encaminhado para revisão dos campos extraídos.",
  recusado: "O conteúdo foi recusado na conferência automática. Consulte a orientação do documento.",
  ja_recebido: "Este arquivo já foi recebido neste dossiê; consulte sua situação abaixo.",
  pendente: "Recebido. A leitura depende da verificação do arquivo; a equipe acompanhará a pendência.",
};
const MIMES = new Set(["application/pdf", "image/jpeg", "image/png"]);
function base64(arquivo: File) {
  return new Promise<string>((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error("Não foi possível ler o arquivo neste aparelho."));
    leitor.onload = () => {
      const resultado = String(leitor.result ?? "");
      const inicio = resultado.indexOf(",");
      if (inicio < 0) reject(new Error("Arquivo inválido."));
      else resolve(resultado.slice(inicio + 1));
    };
    leitor.readAsDataURL(arquivo);
  });
}
export function DocumentosCreditoCliente({ dossie }: { dossie: string }) {
  const id = useId();
  const [painel, setPainel] = useState<PainelDocumentosCreditoCliente | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [tipo, setTipo] = useState<string>("rg");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [aceite, setAceite] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const caminho = `/credito/${encodeURIComponent(dossie)}/anexos`;
  async function atualizar() {
    setOcupado(true);
    setErro("");
    try {
      setPainel(await requisicao<PainelDocumentosCreditoCliente>(caminho));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível consultar seus documentos.");
    } finally {
      setOcupado(false);
    }
  }
  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setAviso("");
    if (!arquivo || !aceite || !painel?.envioLiberado) {
      setErro("Selecione o arquivo e autorize sua conferência.");
      return;
    }
    if (!MIMES.has(arquivo.type) || arquivo.size <= 0 || arquivo.size > painel.limiteBytes) {
      setErro("Envie PDF, JPG ou PNG dentro do tamanho indicado.");
      return;
    }
    setOcupado(true);
    try {
      const resultado = await requisicao<ResultadoEnvioDocumentoCliente>(caminho, {
        tipo,
        nomeArquivo: arquivo.name,
        mime: arquivo.type,
        conteudoBase64: await base64(arquivo),
        consentimentoConferencia: true,
      });
      setAviso(LEITURAS[resultado.leitura] ?? "Arquivo recebido. Aguarde a conferência da equipe.");
      setArquivo(null);
      setAceite(false);
      if (input.current) input.current.value = "";
      try {
        setPainel(await requisicao<PainelDocumentosCreditoCliente>(caminho));
      } catch {
        setAviso(
          `${LEITURAS[resultado.leitura] ?? "Arquivo recebido."} Não foi possível atualizar a lista; consulte novamente.`,
        );
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível enviar o documento.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section className="portal-anexos-credito" aria-labelledby={`${id}-titulo`}>
      <h4 id={`${id}-titulo`}>Documentos deste processo</h4>
      <p>
        Envie seus arquivos pelo canal privado. O recebimento e a conferência documental não representam aprovação
        bancária.
      </p>
      <button type="button" className="portal-botao secundario" disabled={ocupado} onClick={atualizar}>
        {ocupado ? "Consultando…" : painel ? "Atualizar documentos" : "Abrir canal de documentos"}
      </button>
      {erro && (
        <p role="alert" className="portal-erro">
          {erro}
        </p>
      )}
      {aviso && <p role="status">{aviso}</p>}
      {painel && (
        <>
          {!painel.antivirus && (
            <p>
              Os arquivos aguardam verificação de segurança. A equipe precisa concluir essa etapa antes de utilizá-los.
            </p>
          )}
          {!painel.extrator && <p>A conferência dos dados será feita pela equipe.</p>}
          <ul>
            {painel.documentos.map((d) => (
              <li key={d.id}>
                <strong>{TIPOS.find(([t]) => t === d.tipo)?.[1] ?? "Documento"}</strong> ·{" "}
                {ESTADOS[d.estado] ?? "Conferência pendente"}
                {d.motivo && d.estado === "rejeitado" && <p>{d.motivo}</p>}
              </li>
            ))}
          </ul>
          {!painel.documentos.length && <p>Nenhum arquivo recebido neste processo.</p>}
          {painel.envioLiberado ? (
            <form className="portal-form" onSubmit={enviar} aria-label="Enviar documento de crédito">
              <div className="portal-campo">
                <label htmlFor={`${id}-tipo`}>Tipo de documento</label>
                <select
                  id={`${id}-tipo`}
                  value={tipo}
                  disabled={ocupado}
                  onChange={(e) => {
                    setTipo(e.target.value);
                    setAceite(false);
                  }}
                >
                  {TIPOS.map(([t, nome]) => (
                    <option key={t} value={t}>
                      {nome}
                    </option>
                  ))}
                </select>
              </div>
              <div className="portal-campo">
                <label htmlFor={`${id}-arquivo`}>Arquivo PDF, JPG ou PNG</label>
                <input
                  id={`${id}-arquivo`}
                  ref={input}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  required
                  disabled={ocupado}
                  onChange={(e) => {
                    setArquivo(e.target.files?.[0] ?? null);
                    setAceite(false);
                  }}
                />
                <small>
                  Até {Math.floor(painel.limiteBytes / 1024 / 1024)} MB por arquivo. Envie uma página ou arquivo por
                  vez, com todas as informações legíveis.
                </small>
              </div>
              <label className="portal-marcar">
                <input
                  type="checkbox"
                  required
                  checked={aceite}
                  disabled={ocupado}
                  onChange={(e) => setAceite(e.target.checked)}
                />
                Confirmo que posso fornecer este documento e solicito sua conferência para este processo. Este envio não
                autoriza o compartilhamento com bancos.
              </label>
              <button type="submit" className="portal-botao" disabled={ocupado || !aceite || !arquivo}>
                {ocupado ? "Enviando…" : "Enviar pelo canal privado"}
              </button>
            </form>
          ) : (
            <p>O envio está encerrado nesta etapa. Para incluir novos arquivos, solicite orientação à equipe.</p>
          )}
          <details>
            <summary>Como preparar os documentos</summary>
            <p>
              Identificação, estado civil, residência e comprovantes de renda são a base da conferência. Para
              assalariados, separe os comprovantes recentes; para autônomos, siga a orientação da equipe sobre IR e
              extratos. FGTS, matrícula, documentos do vendedor e complementos variam por instituição e produto.
            </p>
            <p>
              Não envie receitas médicas, senhas, tokens ou códigos bancários. Documentos de cônjuge ou coobrigado
              exigem vínculo e orientação da equipe. A lista final será confirmada para sua operação.
            </p>
          </details>
        </>
      )}
    </section>
  );
}
