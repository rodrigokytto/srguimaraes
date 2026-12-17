/**
 * Página do link "Guimarães, vida nova": o cliente vê o checklist da mudança, marca o que já fez, consulta os
 * lembretes de manutenção e, só se consentiu o compartilhamento no grupo, pede um serviço da Resolve.
 * Sem login: o token do link identifica o checklist (o servidor guarda só o hash).
 */
import { useCallback, useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { SITE } from "../lib/api";

interface Item {
  id: string;
  grupo: string;
  titulo: string;
  instrucao: string;
  prazoSugerido: string | null;
  link: string | null;
  feito: boolean;
}
interface Servico {
  codigo: string;
  nome: string;
  categoria: string;
  precoCentavos: number | null;
}
interface Visao {
  imovel: { titulo: string; bairro: string; cidade: string };
  tipoNegocio: "venda" | "locacao";
  entregaEm: string;
  itens: Item[];
  lembretes: { id: string; titulo: string; texto: string; data: string }[];
  pedidosResolve: { protocolo: string; em: string }[];
  ofertaResolve: { servicos: Servico[] } | null;
  aviso: string;
}
const diaBr = (d: string | null) => (d ? d.split("-").reverse().join("/") : "—");
const reais = (c: number | null) =>
  c === null ? "a orçar" : (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function GuimaraesPublica() {
  const { token = "" } = useParams();
  const [busca] = useSearchParams();
  const site = busca.get("site") ?? SITE;
  const [v, setV] = useState<Visao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvandoItem, setSalvandoItem] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [pedido, setPedido] = useState({ nome: "", telefone: "", endereco: "", codigo: "", consentimento: false });
  const base = `/api/publico/pos-chave/${encodeURIComponent(token)}`;
  const q = `?site=${encodeURIComponent(site)}`;

  const carregar = useCallback(async () => {
    const r = await fetch(`${base}${q}`);
    const j = (await r.json().catch(() => ({}))) as { checklist?: Visao; erro?: string };
    if (r.ok && j.checklist) setV(j.checklist);
    else setErro(j.erro ?? "Link inválido ou expirado.");
  }, [base, q]);
  useEffect(() => {
    carregar();
  }, [carregar]);

  const marcar = async (item: Item) => {
    setSalvandoItem(true);
    setErro(null);
    try {
      const r = await fetch(`${base}/itens/${encodeURIComponent(item.id)}${q}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feito: !item.feito }),
      });
      const j = (await r.json().catch(() => ({}))) as { checklist?: Visao; erro?: string };
      if (r.ok && j.checklist) setV(j.checklist);
      else setErro(j.erro ?? "Não foi possível salvar.");
    } catch {
      setErro("Não foi possível salvar. Confira sua conexão e tente novamente.");
    } finally {
      setSalvandoItem(false);
    }
  };

  const pedir = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setOk(null);
    const r = await fetch(`${base}/resolve${q}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome: pedido.nome,
        telefone: pedido.telefone,
        endereco: pedido.endereco,
        servicos: [{ codigo: pedido.codigo, quantidade: 1 }],
        consentimento: pedido.consentimento,
      }),
    });
    const j = (await r.json().catch(() => ({}))) as { protocolo?: string; erro?: string };
    if (r.ok && j.protocolo) {
      setOk(`Pedido enviado à Resolve. Protocolo ${j.protocolo}. A equipe entra em contato para agendar.`);
      carregar();
    } else setErro(j.erro ?? "Não foi possível enviar o pedido.");
  };

  const feitos = v?.itens.filter((i) => i.feito).length ?? 0;
  return (
    <main
      style={{ maxWidth: 720, margin: "24px auto", padding: 16, fontFamily: "system-ui, sans-serif", color: "#0f172a" }}
    >
      <h1 style={{ fontSize: 22 }}>Guimarães, vida nova</h1>
      {erro && <p style={{ color: "#b91c1c", fontWeight: 600 }}>{erro}</p>}
      {ok && <p style={{ color: "#166534", fontWeight: 600 }}>{ok}</p>}
      {v && (
        <>
          <p>
            <strong>{v.imovel.titulo}</strong> · {v.imovel.bairro} · {v.imovel.cidade}
            <br />
            Entrega das chaves em {diaBr(v.entregaEm)} · {feitos} de {v.itens.length} itens feitos
          </p>
          <h2 style={{ fontSize: 18 }}>Checklist da mudança</h2>
          <ul style={{ listStyle: "none", padding: 0 }}>
            {v.itens.map((i) => (
              <li key={i.id} style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 12, marginBottom: 8 }}>
                <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontWeight: 600 }}>
                  <input type="checkbox" checked={i.feito} disabled={salvandoItem} onChange={() => marcar(i)} />
                  <span style={{ textDecoration: i.feito ? "line-through" : "none" }}>{i.titulo}</span>
                </label>
                <p style={{ margin: "6px 0 0 24px" }}>{i.instrucao}</p>
                <small style={{ marginLeft: 24, color: "#475569" }}>
                  Prazo sugerido: {diaBr(i.prazoSugerido)}
                  {i.link?.startsWith("https://") && (
                    <>
                      {" · "}
                      <a href={i.link} target="_blank" rel="noopener noreferrer">
                        abrir
                      </a>
                    </>
                  )}
                </small>
              </li>
            ))}
          </ul>
          <p>
            <small style={{ color: "#475569" }}>{v.aviso}</small>
          </p>

          <h2 style={{ fontSize: 18 }}>Lembretes de manutenção</h2>
          <ul>
            {v.lembretes.map((l) => (
              <li key={l.id} style={{ marginBottom: 6 }}>
                <strong>{diaBr(l.data)}</strong> · {l.titulo}: {l.texto}
              </li>
            ))}
          </ul>

          {v.ofertaResolve && v.ofertaResolve.servicos.length > 0 && (
            <section style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 16, background: "#f8fafc" }}>
              <h2 style={{ fontSize: 18, marginTop: 0 }}>Precisa de ajuda? Serviços da Resolve</h2>
              <form onSubmit={pedir} style={{ display: "grid", gap: 8 }}>
                <label>
                  Serviço
                  <select
                    required
                    value={pedido.codigo}
                    onChange={(e) => setPedido({ ...pedido, codigo: e.target.value })}
                    style={{ display: "block", width: "100%", padding: 6 }}
                  >
                    <option value="">Escolha…</option>
                    {v.ofertaResolve.servicos.map((s) => (
                      <option key={s.codigo} value={s.codigo}>
                        {s.nome} · {reais(s.precoCentavos)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Seu nome
                  <input
                    required
                    value={pedido.nome}
                    onChange={(e) => setPedido({ ...pedido, nome: e.target.value })}
                    style={{ display: "block", width: "100%", padding: 6 }}
                  />
                </label>
                <label>
                  Telefone com DDD
                  <input
                    required
                    inputMode="tel"
                    value={pedido.telefone}
                    onChange={(e) => setPedido({ ...pedido, telefone: e.target.value })}
                    style={{ display: "block", width: "100%", padding: 6 }}
                  />
                </label>
                <label>
                  Endereço do imóvel
                  <input
                    required
                    value={pedido.endereco}
                    onChange={(e) => setPedido({ ...pedido, endereco: e.target.value })}
                    style={{ display: "block", width: "100%", padding: 6 }}
                  />
                </label>
                <label style={{ display: "flex", gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={pedido.consentimento}
                    onChange={(e) => setPedido({ ...pedido, consentimento: e.target.checked })}
                  />
                  Autorizo a Resolve a usar estes dados para me contatar sobre este pedido.
                </label>
                <button type="submit" disabled={!pedido.consentimento || !pedido.codigo} style={{ padding: 8 }}>
                  Pedir serviço
                </button>
              </form>
              {v.pedidosResolve.length > 0 && (
                <p>
                  <small>Pedidos já feitos: {v.pedidosResolve.map((p) => p.protocolo).join(", ")}</small>
                </p>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}
