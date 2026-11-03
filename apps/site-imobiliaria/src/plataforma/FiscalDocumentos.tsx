import { useState } from "react";
import { api, SITE } from "../lib/api";
import type { AcaoFiscal, ResumoFiscal } from "./FiscalAutomacao";
import { FiscalContatos, type SelecaoFiscal } from "./FiscalContatos";

export function baixarArquivoFiscal(arquivo: { nome: string; base64: string; tipo?: string }) {
  const bytes = Uint8Array.from(atob(arquivo.base64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: arquivo.tipo ?? "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = arquivo.nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function FiscalDocumentos({
  resumo,
  ocupado,
  acao,
}: {
  resumo: ResumoFiscal;
  ocupado: boolean;
  acao: AcaoFiscal;
}) {
  const [selecao, setSelecao] = useState<SelecaoFiscal | null>(null);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  return (
    <section className="grupo-documentos" aria-label="Outros documentos">
      <div className="grupo-cartao">
        <h2>Enviar outro documento</h2>
        <p>
          Declarações, contratos, cobranças e outros PDFs usam o cadastro e o acompanhamento de e-mail da plataforma.
        </p>
        <form
          key={versao}
          className="grupo-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const f = new FormData(form);
            setErro("");
            try {
              const arquivo = f.get("arquivo") as File;
              if (!arquivo || arquivo.size > 2_000_000 || !selecao)
                throw new Error("Selecione o cadastro e um PDF de até 2 MB.");
              const base64 = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result).split(",")[1]!);
                reader.onerror = () => reject(new Error("Não foi possível ler o PDF."));
                reader.readAsDataURL(arquivo);
              });
              await acao(async () => {
                await api.fiscal.documentos.anexar.mutate({
                  site: SITE,
                  dados: {
                    nome: arquivo.name,
                    base64,
                    assunto: String(f.get("assunto")),
                    descricao: String(f.get("descricao")),
                    categoria: String(f.get("categoria")) as "declaracao" | "cobranca" | "contrato" | "outro",
                    pessoaId: selecao.pessoa.id,
                    contatoId: selecao.contatoId,
                  },
                });
                setVersao((v) => v + 1);
                setSelecao(null);
              }, "Documento registrado e entrega criada.");
            } catch (e) {
              setErro(e instanceof Error ? e.message : "Confira o arquivo.");
            }
          }}
        >
          <FiscalContatos
            aoSelecionar={setSelecao}
            empresaId={resumo.empresa.id}
            disponivel={resumo.cadastroDisponivel}
          />
          <label>
            Categoria
            <select name="categoria">
              <option value="declaracao">Declaração</option>
              <option value="cobranca">Cobrança</option>
              <option value="contrato">Contrato</option>
              <option value="outro">Outro</option>
            </select>
          </label>
          <label>
            Assunto do e-mail
            <input name="assunto" required minLength={5} maxLength={160} />
          </label>
          <label className="inteiro">
            Mensagem
            <textarea name="descricao" required minLength={5} maxLength={2000} rows={3} />
          </label>
          <label>
            Arquivo PDF (até 2 MB)
            <input name="arquivo" type="file" accept="application/pdf,.pdf" required />
          </label>
          <button type="submit" className="plat-botao" disabled={ocupado || !selecao}>
            Registrar documento e envio
          </button>
          {erro && (
            <p role="alert" className="grupo-erro inteiro">
              {erro}
            </p>
          )}
        </form>
      </div>
      {resumo.documentos.map((d) => (
        <article className="grupo-cartao" key={d.id}>
          <h3>{d.assunto}</h3>
          <p>
            {d.destinatario.nome} · {d.categoria}
          </p>
          <p>{d.descricao}</p>
          <button
            type="button"
            className="plat-botao sec"
            disabled={ocupado}
            onClick={() =>
              acao(
                async () => baixarArquivoFiscal(await api.fiscal.documentos.baixar.query({ site: SITE, id: d.id })),
                "PDF preparado.",
              )
            }
          >
            Baixar PDF
          </button>
        </article>
      ))}
    </section>
  );
}
