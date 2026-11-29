/**
 * Rede de parcerias (item 38), lado da imobiliária parceira, sem login da plataforma:
 * - `/parcerias/aceitar/:token?site=`: lê o termo de co-corretagem, vê o split e as condições e aceita com o nome
 *   do responsável (assinatura eletrônica simples). O aceite devolve o token de acesso uma única vez.
 * - `/parcerias/area?site=`: catálogo dos imóveis que a imobiliária liberou (sem dados do proprietário nem
 *   endereço) e formulário de indicação de cliente, autenticado pelo cabeçalho `x-acesso-parceira`.
 * O token de acesso fica só na sessão do navegador (sessionStorage) e nunca vai na URL.
 */
import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { TokenMascarado } from "../components/TokenMascarado";
import { SITE } from "../lib/api";

export interface ConvitePublico {
  nomeImobiliaria: string;
  creci: string;
  percentualComissaoPadrao: number;
  splitCaptadorPct: number;
  splitParceiraPct: number;
  validoAte: string;
}
export interface TermoPublico {
  versao: string;
  texto: string;
  hashSha256: string;
}
export interface ImovelParceria {
  codigo: string;
  titulo: string;
  tipo: string;
  bairro: string;
  cidade: string;
  uf: string;
  precoVenda: number | null;
  precoAluguel: number | null;
  quartos: number;
  suites: number;
  vagas: number;
  areaConstruida: number | null;
  caracteristicas: string[];
  fotos: { url: string; legenda?: string }[];
  percentualComissao: number;
  splitCaptadorPct: number;
  splitParceiraPct: number;
}

const CHAVE_ACESSO = "parceria-acesso";
const estilo = { maxWidth: 760, margin: "24px auto", padding: 16, fontFamily: "system-ui, sans-serif" } as const;
const campo = { display: "block", width: "100%", padding: 6, boxSizing: "border-box" } as const;
const dataBr = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");
const reais = (v: number | null) =>
  v === null ? "—" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function lerAcesso(): string {
  try {
    return sessionStorage.getItem(CHAVE_ACESSO) ?? "";
  } catch {
    return "";
  }
}
function gravarAcesso(token: string) {
  try {
    if (token) sessionStorage.setItem(CHAVE_ACESSO, token);
    else sessionStorage.removeItem(CHAVE_ACESSO);
  } catch {
    // navegador sem storage: a parceira cola o token de novo
  }
}

async function json<T>(r: Response): Promise<T & { erro?: string | string[] }> {
  return (await r.json().catch(() => ({}))) as T & { erro?: string | string[] };
}
const textoErro = (e: string | string[] | undefined, padrao: string) =>
  Array.isArray(e) ? e.join("; ") : (e ?? padrao);

/** Resumo das condições do convite (split, comissão e validade): puro, para teste. */
export function CondicoesConvite({ convite }: { convite: ConvitePublico }) {
  return (
    <dl
      aria-label="Condições da parceria"
      style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "4px 12px" }}
    >
      <dt>Imobiliária parceira</dt>
      <dd>
        {convite.nomeImobiliaria} (CRECI {convite.creci})
      </dd>
      <dt>Comissão padrão</dt>
      <dd>{convite.percentualComissaoPadrao}% do valor da transação</dd>
      <dt>Divisão</dt>
      <dd>
        {convite.splitCaptadorPct}% para a imobiliária captadora · {convite.splitParceiraPct}% para a parceira
      </dd>
      <dt>Convite válido até</dt>
      <dd>{dataBr(convite.validoAte)}</dd>
    </dl>
  );
}

/** Página pública de aceite do termo de parceria. */
export default function AceiteParceria() {
  const { token = "" } = useParams();
  const [busca] = useSearchParams();
  const site = busca.get("site") ?? SITE;
  const q = `?site=${encodeURIComponent(site)}`;
  const base = `/api/publico/parcerias/convites/${encodeURIComponent(token)}`;
  const [dados, setDados] = useState<{ convite: ConvitePublico; termo: TermoPublico } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [form, setForm] = useState({ nome: "", creci: "", documento: "", pix: "", concordo: false });
  const [enviando, setEnviando] = useState(false);
  const [aceite, setAceite] = useState<{ tokenAcesso: string; aceitoEm: string; hash: string } | null>(null);

  useEffect(() => {
    let vivo = true;
    fetch(`${base}${q}`)
      .then(async (r) => {
        const j = await json<{ convite?: ConvitePublico; termo?: TermoPublico }>(r);
        if (!vivo) return;
        if (r.ok && j.convite && j.termo) {
          setDados({ convite: j.convite, termo: j.termo });
          setForm((f) => ({ ...f, creci: f.creci || j.convite!.creci }));
        } else setErro(textoErro(j.erro, "Convite inválido ou expirado."));
      })
      .catch(() => vivo && setErro("Sem conexão com o servidor."));
    return () => {
      vivo = false;
    };
  }, [base, q]);

  const aceitar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dados) return;
    setErro(null);
    setEnviando(true);
    try {
      const r = await fetch(`${base}/aceitar${q}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nomeResponsavel: form.nome,
          creci: form.creci,
          documento: form.documento.trim(),
          ...(form.pix.trim() ? { chavePixRepasse: form.pix.trim() } : {}),
          hashTermo: dados.termo.hashSha256,
          concordo: form.concordo,
        }),
      });
      const j = await json<{ tokenAcesso?: string; aceite?: { aceitoEm: string; hashTermoSha256: string } }>(r);
      if (r.ok && j.tokenAcesso && j.aceite) {
        gravarAcesso(j.tokenAcesso);
        setAceite({ tokenAcesso: j.tokenAcesso, aceitoEm: j.aceite.aceitoEm, hash: j.aceite.hashTermoSha256 });
      } else setErro(textoErro(j.erro, "Não foi possível registrar o aceite."));
    } catch {
      setErro("Sem conexão com o servidor.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main style={estilo}>
      <h1 style={{ fontSize: 22 }}>Convite para a rede de parcerias</h1>
      {erro && (
        <p role="alert" style={{ color: "#b91c1c", fontWeight: 600 }}>
          {erro}
        </p>
      )}
      {aceite ? (
        <section aria-label="Aceite registrado">
          <p style={{ color: "#166534", fontWeight: 600 }}>
            Aceite registrado em {new Date(aceite.aceitoEm).toLocaleString("pt-BR")} (assinatura eletrônica simples).
          </p>
          <p>
            SHA-256 do termo aceito: <code style={{ wordBreak: "break-all" }}>{aceite.hash}</code>
          </p>
          <p>
            <strong>Seu token de acesso</strong> aparece só agora. Guarde em local seguro: ele abre a área da parceira.
          </p>
          <p>
            <TokenMascarado valor={aceite.tokenAcesso} rotulo="token" />
          </p>
          <Link to={`/parcerias/area${q}`}>Abrir a área da parceira</Link>
        </section>
      ) : dados ? (
        <>
          <CondicoesConvite convite={dados.convite} />
          <h2 style={{ fontSize: 18 }}>Termo ({dados.termo.versao})</h2>
          <pre
            style={{ whiteSpace: "pre-wrap", border: "1px solid #cbd5e1", borderRadius: 8, padding: 12, fontSize: 14 }}
          >
            {dados.termo.texto}
          </pre>
          <p>
            <small>
              SHA-256 do termo: <code style={{ wordBreak: "break-all" }}>{dados.termo.hashSha256}</code>
            </small>
          </p>
          <form onSubmit={aceitar} style={{ display: "grid", gap: 8 }}>
            <label>
              Nome do responsável
              <input
                required
                minLength={3}
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                style={campo}
              />
            </label>
            <label>
              CRECI
              <input
                required
                minLength={4}
                value={form.creci}
                onChange={(e) => setForm({ ...form, creci: e.target.value })}
                style={campo}
              />
            </label>
            <label>
              CPF ou CNPJ do responsável
              <input
                inputMode="numeric"
                required
                value={form.documento}
                onChange={(e) => setForm({ ...form, documento: e.target.value })}
                style={campo}
              />
            </label>
            <label>
              Chave Pix para repasse (opcional)
              <input value={form.pix} onChange={(e) => setForm({ ...form, pix: e.target.value })} style={campo} />
            </label>
            <label style={{ display: "flex", gap: 8 }}>
              <input
                type="checkbox"
                checked={form.concordo}
                onChange={(e) => setForm({ ...form, concordo: e.target.checked })}
              />
              Li e concordo com o termo de parceria e co-corretagem.
            </label>
            <button type="submit" disabled={!form.concordo || enviando} style={{ padding: 8 }}>
              {enviando ? "Registrando…" : "Aceitar o termo"}
            </button>
          </form>
        </>
      ) : (
        !erro && <p role="status">Carregando convite…</p>
      )}
    </main>
  );
}

/** Área da parceira: catálogo compartilhado e indicação de cliente. */
export function AreaParceira() {
  const [busca] = useSearchParams();
  const site = busca.get("site") ?? SITE;
  const q = `?site=${encodeURIComponent(site)}`;
  const [acesso, setAcesso] = useState(lerAcesso);
  const [digitado, setDigitado] = useState("");
  const [imoveis, setImoveis] = useState<ImovelParceria[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [form, setForm] = useState({
    nome: "",
    telefone: "",
    email: "",
    codigo: "",
    mensagem: "",
    consentimento: false,
  });

  const carregar = useCallback(async () => {
    if (!acesso) return;
    setErro(null);
    try {
      const r = await fetch(`/api/publico/parcerias/imoveis${q}`, { headers: { "x-acesso-parceira": acesso } });
      const j = await json<{ imoveis?: ImovelParceria[] }>(r);
      if (r.ok && j.imoveis) setImoveis(j.imoveis);
      else {
        setImoveis(null);
        if (r.status === 401) {
          gravarAcesso("");
          setAcesso("");
        }
        setErro(textoErro(j.erro, "Não foi possível carregar os imóveis."));
      }
    } catch {
      setErro("Sem conexão com o servidor.");
    }
  }, [acesso, q]);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const indicar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setOk(null);
    try {
      const r = await fetch(`/api/publico/parcerias/indicacoes${q}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-acesso-parceira": acesso },
        body: JSON.stringify({
          nomeCliente: form.nome,
          telefoneCliente: form.telefone,
          ...(form.email.trim() ? { emailCliente: form.email.trim() } : {}),
          ...(form.codigo ? { imovelCodigo: form.codigo } : {}),
          ...(form.mensagem.trim() ? { mensagem: form.mensagem.trim() } : {}),
          consentimentoCliente: form.consentimento,
        }),
      });
      const j = await json<{
        protocolo?: string;
        split?: { splitCaptadorPct: number; splitParceiraPct: number; percentualComissao: number };
      }>(r);
      if (r.ok && j.protocolo && j.split) {
        setOk(
          `Indicação registrada. Protocolo ${j.protocolo}. Split ${j.split.splitCaptadorPct}/${j.split.splitParceiraPct} sobre ${j.split.percentualComissao}%.`,
        );
        setForm({ nome: "", telefone: "", email: "", codigo: "", mensagem: "", consentimento: false });
      } else setErro(textoErro(j.erro, "Não foi possível registrar a indicação."));
    } catch {
      setErro("Sem conexão com o servidor.");
    }
  };

  if (!acesso)
    return (
      <main style={estilo}>
        <h1 style={{ fontSize: 22 }}>Área da imobiliária parceira</h1>
        {erro && (
          <p role="alert" style={{ color: "#b91c1c", fontWeight: 600 }}>
            {erro}
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            gravarAcesso(digitado.trim());
            setAcesso(digitado.trim());
          }}
          style={{ display: "grid", gap: 8 }}
        >
          <label>
            Token de acesso recebido no aceite
            <input
              required
              type="password"
              autoComplete="off"
              value={digitado}
              onChange={(e) => setDigitado(e.target.value)}
              style={campo}
            />
          </label>
          <button type="submit" style={{ padding: 8 }}>
            Entrar
          </button>
        </form>
      </main>
    );

  return (
    <main style={estilo}>
      <h1 style={{ fontSize: 22 }}>Área da imobiliária parceira</h1>
      <p>
        <small>Você vê só os imóveis liberados para parceria, sem dados do proprietário nem endereço.</small>{" "}
        <button
          type="button"
          onClick={() => {
            gravarAcesso("");
            setAcesso("");
            setImoveis(null);
          }}
        >
          Sair
        </button>
      </p>
      {erro && (
        <p role="alert" style={{ color: "#b91c1c", fontWeight: 600 }}>
          {erro}
        </p>
      )}
      {ok && <p style={{ color: "#166534", fontWeight: 600 }}>{ok}</p>}
      <h2 style={{ fontSize: 18 }}>Imóveis compartilhados</h2>
      {imoveis === null ? (
        !erro && <p role="status">Carregando imóveis…</p>
      ) : imoveis.length === 0 ? (
        <p>Nenhum imóvel liberado para parceria no momento.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {imoveis.map((i) => (
            <li key={i.codigo} style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 12, marginBottom: 8 }}>
              {i.fotos[0] && (
                <img src={i.fotos[0].url} alt={i.fotos[0].legenda ?? ""} style={{ maxWidth: "100%", height: "auto" }} />
              )}
              <strong>
                {i.codigo} · {i.titulo}
              </strong>
              <br />
              {i.bairro}, {i.cidade}/{i.uf} · {i.quartos} quartos · {i.suites} suítes · {i.vagas} vagas
              {i.areaConstruida ? ` · ${i.areaConstruida} m²` : ""}
              <br />
              {i.precoVenda !== null && <>Venda {reais(i.precoVenda)} </>}
              {i.precoAluguel !== null && <>Aluguel {reais(i.precoAluguel)} </>}· Comissão {i.percentualComissao}% (
              {i.splitCaptadorPct}/{i.splitParceiraPct})
            </li>
          ))}
        </ul>
      )}

      <h2 style={{ fontSize: 18 }}>Indicar cliente</h2>
      <form onSubmit={indicar} style={{ display: "grid", gap: 8 }}>
        <label>
          Nome do cliente
          <input
            required
            minLength={3}
            value={form.nome}
            onChange={(e) => setForm({ ...form, nome: e.target.value })}
            style={campo}
          />
        </label>
        <label>
          Telefone do cliente com DDD
          <input
            required
            inputMode="tel"
            minLength={10}
            value={form.telefone}
            onChange={(e) => setForm({ ...form, telefone: e.target.value })}
            style={campo}
          />
        </label>
        <label>
          E-mail do cliente (opcional)
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            style={campo}
          />
        </label>
        <label>
          Imóvel de interesse (opcional)
          <select value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} style={campo}>
            <option value="">Sem imóvel específico</option>
            {(imoveis ?? []).map((i) => (
              <option key={i.codigo} value={i.codigo}>
                {i.codigo} · {i.titulo}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mensagem (opcional)
          <textarea
            value={form.mensagem}
            maxLength={1000}
            onChange={(e) => setForm({ ...form, mensagem: e.target.value })}
            style={campo}
          />
        </label>
        <label style={{ display: "flex", gap: 8 }}>
          <input
            type="checkbox"
            checked={form.consentimento}
            onChange={(e) => setForm({ ...form, consentimento: e.target.checked })}
          />
          O cliente autorizou o contato da imobiliária.
        </label>
        <button type="submit" disabled={!form.consentimento} style={{ padding: 8 }}>
          Enviar indicação
        </button>
      </form>
    </main>
  );
}
