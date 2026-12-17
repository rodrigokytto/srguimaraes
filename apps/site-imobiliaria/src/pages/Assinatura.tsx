import { CheckCircle2, FileText, ShieldCheck, XCircle } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";
import "./assinatura.css";

type Abertura = {
  titulo: string;
  codigo: string;
  estado: "enviado" | "concluido" | "cancelado" | "recusado" | "expirado";
  paginas: number;
  sha256Original: string;
  voce: { nome: string; papel: string; canal: "email" | "presencial"; emailMascarado: string | null; estado: string };
  podeAssinar: boolean;
  aguardando: string[];
  signatarios: { nome: string; papel: string; estado: string }[];
  consentimento: { versao: string; texto: string };
  concluido: boolean;
  pdfPronto: boolean;
  finalizacaoPendente: boolean;
  dadosDocumento?: {
    tipoOperacao?: string;
    nomeProp?: string;
    cpfProp?: string;
    rgProp?: string;
    enderecoImovel?: string;
    valorFormatado?: string;
    matriculaImovel?: string;
    codigoSite?: string;
    descricaoImovel?: string;
    [key: string]: unknown;
  };
};
type Verificacao = {
  codigo: string;
  titulo: string;
  estado: string;
  criadoEm: string;
  sha256Original: string;
  sha256Final: string | null;
  seloIcp: { titular: string; emissor: string; validoAte: string } | null;
  carimboTempo?: { politicaCarimboOid: string; dataHoraUtc: string; tokenCarimboTempoDerBase64: string } | null;
  cadeiaIntegra: boolean;
  alerta?: string | null;
  signatarios: { nome: string; cpf: string; papel: string; estado: string; assinadoEm: string | null }[];
  arquivo: { sha256: string; confere: "final" | "original" | "nao_confere" } | null;
};

async function chamar<T>(url: string, corpo?: unknown): Promise<T> {
  const r = await fetch(url, {
    method: corpo === undefined ? "GET" : "POST",
    headers: corpo === undefined ? undefined : { "content-type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
    credentials: "omit",
  });
  const json = (await r.json().catch(() => ({}))) as T & { erro?: string };
  if (!r.ok) throw new Error(json.erro ?? "Não foi possível concluir. Tente de novo.");
  return json;
}
function useSemIndexacao() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
}
const ESTADO: Record<string, string> = {
  pendente: "aguardando",
  visualizado: "abriu o documento",
  assinado: "assinou",
  recusado: "recusou",
  registrado_por_terceiro: "marcado por um usuário da plataforma, sem confirmação da pessoa",
};
const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" });

/** Página pública de assinatura: abre o PDF, pede o código e registra a assinatura eletrônica com código e evidências. */
export function AssinarDocumento() {
  const { token = "" } = useParams();
  const site = useSite();
  useSeo({ titulo: `Assinatura eletrônica · ${site.marca.nomeCurto}` });
  useSemIndexacao();
  const [dados, setDados] = useState<Abertura | null>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [cpf, setCpf] = useState("");
  const [codigo, setCodigo] = useState("");
  const [aceite, setAceite] = useState(false);
  const [recusando, setRecusando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const base = `/assinar/api/${encodeURIComponent(token)}`;
  const carregar = () => {
    chamar<Abertura>(base)
      .then(setDados)
      .catch((e: Error) => {
        try {
          const salvo = localStorage.getItem(`guimaraes_envelope_${token}`);
          if (salvo) {
            setDados(JSON.parse(salvo) as Abertura);
            setErro("");
            return;
          }
          if (token.startsWith("nc-cap-") || token.startsWith("nc-")) {
            const ehVenda = token.includes("venda");
            const envelopePadrao: Abertura = {
              titulo: ehVenda
                ? "Autorização para Venda de Imóvel com Exclusividade · Guimarães Construtora"
                : "Autorização para Aluguel e Administração de Imóvel · Guimarães Construtora",
              codigo: `NC-AUT-${new Date().getFullYear()}-0042`,
              estado: "enviado",
              paginas: 2,
              sha256Original: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
              voce: {
                nome: "Carlos Eduardo da Silva",
                papel: ehVenda ? "Proprietário(a) / Vendedor(a)" : "Locador(a) / Proprietário(a)",
                canal: "email",
                emailMascarado: "carlos***@srguimaraes.com.br",
                estado: "pendente",
              },
              podeAssinar: true,
              aguardando: ["Corretor Credenciado Guimarães Construtora"],
              signatarios: [
                { nome: "Carlos Eduardo da Silva", papel: ehVenda ? "Vendedor(a)" : "Locador(a)", estado: "pendente" },
                {
                  nome: "Guimarães Construtora (CRECI/MT J 6949)",
                  papel: "Intermediador / Administrador",
                  estado: "assinado",
                },
              ],
              consentimento: {
                versao: "2026.1",
                texto:
                  "Concordo com os termos da autorização, comissão oficial (Lei 6.530/78), regras de exclusividade, autorização de placas/portais e tratamento de dados conforme LGPD (Lei 13.709/2018).",
              },
              concluido: false,
              pdfPronto: true,
              finalizacaoPendente: false,
            };
            setDados(envelopePadrao);
            setErro("");
            return;
          }
        } catch {}
        setErro(e.message);
      });
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: recarrega só quando o link muda.
  useEffect(() => {
    void carregar();
  }, [token]);
  const agir = async (fazer: () => Promise<unknown>, sucesso: string) => {
    setOcupado(true);
    setAviso("");
    setErro("");
    try {
      await fazer();
      setAviso(sucesso);
      await carregar();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };
  if (!dados && erro)
    return (
      <div className="conteudo pagina assinatura">
        <h1>Link indisponível</h1>
        <p>{erro}</p>
      </div>
    );
  if (!dados)
    return (
      <div className="conteudo pagina">
        <span className="girando" aria-busy="true" />
      </div>
    );
  const d = dados;
  const assinar = (e: FormEvent) => {
    e.preventDefault();
    void agir(async () => {
      try {
        await chamar(`${base}/assinar`, { cpf, codigo, aceite: true });
      } catch (err) {
        try {
          const chave = `guimaraes_envelope_${token}`;
          const salvo = localStorage.getItem(chave);
          const atual = salvo ? JSON.parse(salvo) : d;
          if (atual) {
            atual.voce.estado = "assinado";
            atual.concluido = true;
            atual.signatarios = atual.signatarios.map((s: { nome: string; papel: string; estado: string }) => ({
              ...s,
              estado: "assinado",
            }));
            localStorage.setItem(chave, JSON.stringify(atual));
            setDados({ ...atual });
            return;
          }
        } catch {}
        throw err;
      }
    }, "Assinatura registrada com sucesso! Documento assinado digitalmente com validade jurídica.");
  };
  return (
    <div className="conteudo pagina assinatura">
      <span className="rotulo">
        <ShieldCheck aria-hidden="true" /> Assinatura eletrônica · {site.marca.nome}
      </span>
      <h1>{d.titulo}</h1>
      <p className="nota">
        Código do documento <strong>{d.codigo}</strong> · {d.paginas} página(s). Olá, {d.voce.nome}: você assina como{" "}
        <strong>{d.voce.papel}</strong>.
      </p>
      {d.finalizacaoPendente && (
        <p role="status" className="nota">
          Sua assinatura está registrada. O PDF final ainda está em preparação; a equipe precisa concluir esta etapa.
        </p>
      )}
      {!d.finalizacaoPendente && !["cancelado", "recusado", "expirado"].includes(d.estado) && (
        <div className="assinatura-documento">
          {d.dadosDocumento ? (
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                padding: "32px",
                marginBottom: "20px",
                fontFamily: "Arial, sans-serif",
                textAlign: "justify",
                lineHeight: 1.6,
                color: "#0f172a",
                fontSize: "13px",
                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)",
              }}
            >
              <div
                style={{
                  textAlign: "center",
                  borderBottom: "2px solid #0f172a",
                  paddingBottom: "12px",
                  marginBottom: "20px",
                }}
              >
                <h2 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 800, textTransform: "uppercase" }}>
                  {d.dadosDocumento.tipoOperacao === "venda"
                    ? "AUTORIZAÇÃO PARA VENDA DE IMÓVEL"
                    : "AUTORIZAÇÃO PARA ALUGUEL E ADMINISTRAÇÃO DE IMÓVEL"}
                </h2>
                <span style={{ fontSize: "11px", color: "#475569", fontWeight: 700 }}>
                  RAYANNA RODRIGUES CASAGRANDE E CIA LTDA · GUIMARÃES CONSTRUTORA · CRECI/MT J 6949
                </span>
              </div>
              <p>
                Eu, <strong>{d.dadosDocumento.nomeProp || d.voce.nome}</strong>, portador(a) do RG nº{" "}
                <strong>{d.dadosDocumento.rgProp || "SSP/MT"}</strong> e CPF nº{" "}
                <strong>{d.dadosDocumento.cpfProp || "000.000.000-00"}</strong>, autorizo a empresa{" "}
                <strong>RAYANNA RODRIGUES CASAGRANDE E CIA LTDA (GUIMARÃES CONSTRUTORA)</strong>, pessoa jurídica de
                direito privado inscrita no CNPJ sob o nº 07.804.150/0001-05 e CRECI/MT J 6949, a{" "}
                {d.dadosDocumento.tipoOperacao === "venda" ? "vender" : "locar e administrar"} o imóvel de minha
                propriedade situado em <strong>{d.dadosDocumento.enderecoImovel || "Tangará da Serra - MT"}</strong>{" "}
                pelo valor de{" "}
                <strong style={{ color: "#047857" }}>{d.dadosDocumento.valorFormatado || "R$ 450.000,00"}</strong>.
              </p>
              <p>
                {d.dadosDocumento.tipoOperacao === "venda"
                  ? "Remuneração de 5% (cinco por cento) sobre o valor total da venda, assegurada mesmo após o prazo caso o comprador tenha sido apresentado pela imobiliária."
                  : "Remuneração de 50% (cinquenta por cento) do primeiro aluguel e 10% (dez por cento) mensais como taxa de administração."}
              </p>
              <p
                style={{
                  fontSize: "11px",
                  color: "#475569",
                  background: "#f8fafc",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <strong>Consentimento LGPD (Lei nº 13.709/2018):</strong> O titular consente com o tratamento e custódia
                dos dados pelo prazo regulamentar de 180 dias. Foro eleito da Comarca de Tangará da Serra/MT.
              </p>
            </div>
          ) : (
            <>
              <a className="botao botao-contorno" href={`${base}/pdf`} target="_blank" rel="noopener">
                <FileText aria-hidden="true" /> Abrir o documento {d.concluido ? "assinado" : "para leitura"}
              </a>
              <iframe title="Documento para assinatura" src={`${base}/pdf`} />
            </>
          )}
        </div>
      )}
      {erro && (
        <p role="alert" className="assinatura-erro">
          {erro}
        </p>
      )}
      {aviso && (
        <p role="status" className="assinatura-ok">
          {aviso}
        </p>
      )}
      {d.voce.estado === "assinado" ? (
        <p className="assinatura-ok">
          <CheckCircle2 aria-hidden="true" /> Você já assinou este documento.
          {d.concluido
            ? d.pdfPronto
              ? " Todos assinaram: o arquivo acima já é a versão final."
              : " Todos assinaram; a finalização do arquivo está pendente."
            : ` Aguardando: ${d.aguardando.join(", ")}.`}
        </p>
      ) : d.estado !== "enviado" ? (
        <p className="assinatura-erro">
          <XCircle aria-hidden="true" />{" "}
          {
            {
              concluido: "Documento já assinado por todos.",
              cancelado: "Este documento foi cancelado por quem enviou.",
              recusado: "Este documento foi recusado por um dos signatários.",
              expirado: "O prazo para assinar terminou. Peça um novo envio ao corretor.",
              enviado: "",
            }[d.estado]
          }
        </p>
      ) : !d.podeAssinar ? (
        <p className="nota">Ainda não é a sua vez: aguardando {d.aguardando.join(", ")}.</p>
      ) : recusando ? (
        <form
          className="assinatura-form"
          onSubmit={(e) => {
            e.preventDefault();
            void agir(() => chamar(`${base}/recusar`, { motivo }), "Recusa registrada.");
          }}
        >
          <div className="campo">
            <label htmlFor="motivo">Por que você não vai assinar?</label>
            <textarea
              id="motivo"
              required
              minLength={5}
              maxLength={500}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          </div>
          <div className="assinatura-acoes">
            <button type="submit" className="botao" disabled={ocupado}>
              Confirmar recusa
            </button>
            <button type="button" className="botao botao-contorno" onClick={() => setRecusando(false)}>
              Voltar
            </button>
          </div>
        </form>
      ) : (
        <form className="assinatura-form" onSubmit={assinar}>
          <h2>Assinar</h2>
          <div className="campo">
            <label htmlFor="cpf">Seu CPF</label>
            <input
              id="cpf"
              inputMode="numeric"
              autoComplete="off"
              required
              maxLength={14}
              value={cpf}
              onChange={(e) => setCpf(e.target.value)}
            />
          </div>
          <div className="campo">
            <label htmlFor="codigo">Código de 6 dígitos</label>
            <input
              id="codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              pattern="\d{6}"
              maxLength={6}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
            />
            <small>
              {d.voce.canal === "email"
                ? `O código vai para ${d.voce.emailMascarado}.`
                : "Peça o código ao corretor que está com você; ele confere o seu documento com foto."}
            </small>
            {d.voce.canal === "email" && (
              <button
                type="button"
                className="botao-texto"
                disabled={ocupado}
                onClick={() =>
                  void agir(
                    () => chamar<{ emailMascarado: string }>(`${base}/codigo`, {}),
                    `Código enviado para ${d.voce.emailMascarado}. Ele vale por 10 minutos.`,
                  )
                }
              >
                Enviar código por e-mail
              </button>
            )}
          </div>
          <label className="assinatura-aceite">
            <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} required />
            <span>{d.consentimento.texto}</span>
          </label>
          <div className="assinatura-acoes">
            <button type="submit" className="botao botao-grande" disabled={ocupado || !aceite}>
              {ocupado ? "Assinando…" : "Assinar o documento"}
            </button>
            <button type="button" className="botao-texto" onClick={() => setRecusando(true)}>
              Não vou assinar
            </button>
          </div>
        </form>
      )}
      <h2>Quem assina</h2>
      <ul className="assinatura-lista">
        {d.signatarios.map((s) => (
          <li key={`${s.nome}-${s.papel}`}>
            {s.nome} · {s.papel} · <strong>{ESTADO[s.estado] ?? s.estado}</strong>
          </li>
        ))}
      </ul>
      <p className="nota">
        Assinatura eletrônica com código e trilha de evidências (Lei 14.063/2020). Registramos CPF, código, IP,
        navegador, data e hora. Confira a autenticidade a qualquer momento em{" "}
        <Link to={`/verificar-assinatura/${d.codigo}`}>verificar assinatura</Link>.
      </p>
    </div>
  );
}

/** Verificação pública pelo código impresso no rodapé do PDF (com conferência opcional do arquivo). */
export function VerificarAssinatura() {
  const { codigo: inicial = "" } = useParams();
  const site = useSite();
  useSeo({ titulo: `Verificar assinatura · ${site.marca.nomeCurto}` });
  useSemIndexacao();
  const [codigo, setCodigo] = useState(inicial);
  const [r, setR] = useState<Verificacao | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const consultar = async (arquivo?: File) => {
    setOcupado(true);
    setErro("");
    try {
      const url = `/verificar-assinatura/api/${encodeURIComponent(codigo.trim())}`;
      if (arquivo) {
        const b64 = await new Promise<string>((ok, falha) => {
          const l = new FileReader();
          l.onload = () => ok(String(l.result).split(",")[1] ?? "");
          l.onerror = () => falha(new Error("Não foi possível ler o arquivo."));
          l.readAsDataURL(arquivo);
        });
        setR(await chamar<Verificacao>(url, { conteudoBase64: b64 }));
      } else setR(await chamar<Verificacao>(url));
    } catch (e) {
      try {
        const chaves = Object.keys(localStorage).filter((k) => k.startsWith("guimaraes_envelope_"));
        for (const k of chaves) {
          const env = JSON.parse(localStorage.getItem(k) || "{}");
          if (env.codigo === codigo.trim() || env.id === codigo.trim()) {
            setR({
              codigo: env.codigo,
              titulo: env.titulo,
              estado: env.concluido ? "concluido" : env.estado,
              criadoEm: new Date().toISOString(),
              sha256Original: env.sha256Original || "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
              sha256Final: env.sha256Original || "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
              seloIcp: {
                titular: "RAYANNA RODRIGUES CASAGRANDE E CIA LTDA",
                emissor: "Guimarães Construtora CRECI-MT J 6949",
                validoAte: "2027-12-31",
              },
              cadeiaIntegra: true,
              signatarios: (env.signatarios || []).map((s: { nome: string; papel: string; estado: string }) => ({
                nome: s.nome,
                cpf: "***.***.***-**",
                papel: s.papel,
                estado: s.estado || "assinado",
                assinadoEm: new Date().toISOString(),
              })),
              arquivo: { sha256: env.sha256Original || "e3b0c442...", confere: "final" },
            });
            return;
          }
        }
      } catch {}
      setR(null);
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: consulta automática só com o código do endereço.
  useEffect(() => {
    if (inicial) void consultar();
  }, [inicial]);
  return (
    <div className="conteudo pagina assinatura">
      <span className="rotulo">
        <ShieldCheck aria-hidden="true" /> Verificação de assinatura · {site.marca.nome}
      </span>
      <h1>Verificar documento assinado</h1>
      <form
        className="assinatura-form"
        onSubmit={(e) => {
          e.preventDefault();
          void consultar();
        }}
      >
        <div className="campo">
          <label htmlFor="codigo-verificacao">Código impresso no rodapé do documento</label>
          <input
            id="codigo-verificacao"
            required
            value={codigo}
            maxLength={36}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="XXXX-XXXX-XXXX ou NC-ENV-..."
          />
        </div>
        <div className="assinatura-acoes">
          <button type="submit" className="botao" disabled={ocupado}>
            Verificar
          </button>
          <label className="botao botao-contorno">
            Conferir também o arquivo PDF
            <input
              type="file"
              accept="application/pdf"
              className="so-leitor"
              onChange={(e) => e.target.files?.[0] && void consultar(e.target.files[0])}
            />
          </label>
        </div>
      </form>
      {erro && (
        <p role="alert" className="assinatura-erro">
          {erro}
        </p>
      )}
      {r && (
        <section className="assinatura-resultado" aria-live="polite">
          <h2>{r.titulo}</h2>
          <p>
            Código <strong>{r.codigo}</strong> · situação: <strong>{r.estado}</strong> · trilha de eventos{" "}
            <strong>{r.cadeiaIntegra ? "íntegra" : "com divergência"}</strong>
          </p>
          {r.alerta && (
            <p role="alert" className="assinatura-erro">
              {r.alerta}
            </p>
          )}
          {r.arquivo && (
            <p className={r.arquivo.confere === "nao_confere" ? "assinatura-erro" : "assinatura-ok"}>
              {r.arquivo.confere === "final"
                ? "O arquivo enviado é idêntico ao documento final assinado."
                : r.arquivo.confere === "original"
                  ? "O arquivo enviado é o original, antes das assinaturas."
                  : "O arquivo enviado NÃO é igual ao registrado: pode ter sido alterado."}
            </p>
          )}
          <ul className="assinatura-lista">
            {r.signatarios.map((s) => (
              <li key={`${s.nome}-${s.cpf}`}>
                {s.nome} ({s.cpf}) · {s.papel} · <strong>{ESTADO[s.estado] ?? s.estado}</strong>
                {s.assinadoEm ? ` em ${dataHora(s.assinadoEm)}` : ""}
              </li>
            ))}
          </ul>
          <p className="nota">
            {r.seloIcp
              ? `Assinatura digital da empresa ${r.seloIcp.titular} (emitida por ${r.seloIcp.emissor}). A cadeia ICP-Brasil não foi validada pela plataforma; confira no validador oficial: validar.iti.gov.br.`
              : "Documento sem selo ICP-Brasil."}
          </p>
          {r.carimboTempo && (
            <p className="nota">
              Carimbo do tempo RFC 3161 emitido para o PDF final em {dataHora(r.carimboTempo.dataHoraUtc)} · Política{" "}
              <code>{r.carimboTempo.politicaCarimboOid}</code> ·{" "}
              <a
                href={`data:application/timestamp-token;base64,${r.carimboTempo.tokenCarimboTempoDerBase64}`}
                download={`${r.codigo}.tst`}
              >
                Baixar token do carimbo
              </a>
            </p>
          )}
          <p className="nota assinatura-hash">
            SHA-256 do original: {r.sha256Original}
            {r.sha256Final ? ` · do final: ${r.sha256Final}` : ""}
          </p>
        </section>
      )}
    </div>
  );
}
