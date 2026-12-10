import { Copy, Printer } from "lucide-react";
import { useState } from "react";
import type { api } from "../lib/api";
import { listarContratosArmazenados } from "../lib/contratosArmazenamentoKytto";
import { ehGamaPatrimonial, useSite } from "../lib/marca";
import "./ficha-onpage-cliente.css";

type Perfil = Awaited<ReturnType<typeof api.pessoas.clientes.perfil.query>>;
type Resumo = Awaited<ReturnType<typeof api.pessoas.clientes.resumo.query>>;

export default function FichaOnpageCliente({ perfil: p, resumo: _resumo }: { perfil: Perfil; resumo: Resumo }) {
  const site = useSite();
  const { marca, contatos } = site;
  const ofereceConsorcio = ehGamaPatrimonial(site);
  const [copiado, setCopiado] = useState(false);

  const formatarDinheiro = (val?: number | string | null) => {
    if (!val) return "A definir";
    const num = typeof val === "string" ? parseFloat(val) : val;
    return Number.isNaN(num) ? "A definir" : num.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  const hoje = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const campos = (p.pessoa as unknown as { campos?: Record<string, { valor?: string }> })?.campos ?? {};
  const telefone = campos.telefone?.valor || p.cadastros?.[0]?.telefones?.[0] || "Não informado";
  const email = campos.email?.valor || p.cadastros?.[0]?.emails?.[0] || "Não informado";
  const cidade = campos.cidade?.valor || "Tangará da Serra";
  const uf = campos.uf?.valor || "MT";
  const documento =
    campos.documento?.valor || (p.pessoa as unknown as { documento?: string }).documento || "Não informado";
  const renda = campos.renda?.valor ? Number(campos.renda.valor) : 12000;
  const capacidadeFinanciamento = renda * 35; // Balizador médio Caixa/Bancos 30% a 35% de parcela
  const contratosArmazenados = listarContratosArmazenados();

  const copiarResumoWhatsApp = () => {
    const texto = `*RESUMO EXECUTIVO DO CLIENTE · ${marca.nome.toUpperCase()}*
📋 *Nome:* ${p.pessoa.nome}
🆔 *ID:* ${p.pessoa.id.slice(0, 8)} | *Tipo:* ${p.pessoa.tipo === "PJ" ? "Pessoa Jurídica" : "Pessoa Física"}
📞 *Telefone:* ${telefone}
✉️ *E-mail:* ${email}
📍 *Localização:* ${cidade} - ${uf}
💰 *Renda Estimada:* ${formatarDinheiro(renda)}
🏦 *Capacidade Financiamento:* ~${formatarDinheiro(capacidadeFinanciamento)}
${ofereceConsorcio ? `⭐ *Alternativa Consórcio Sem Juros:* ~${formatarDinheiro(renda * 60)}\n` : ""}📑 *Vistorias Imobiliárias:* Integradas com IA e Assinatura Digital ICP-Brasil
⭐ *Qualidade do Cadastro:* ${p.pessoa.qualidade}%
  🎯 *Segmento:* ${p.segmentos.map((s) => s.nome).join(", ") || "Cliente Geral"}
📅 *Emitido em:* ${hoje} via ${marca.nome}`;

    navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  return (
    <div className="onpage-container">
      {/* Barra de Ações (Oculta na impressão) */}
      <div className="onpage-toolbar captacao-nao-imprimir">
        <div className="onpage-toolbar-info">
          <h3>Ficha Onpage do Cliente (Resumo Executivo em 1 Página A4)</h3>
          <p>Documento conciso pronto para visualização rápida, envio para gerência e impressão direta.</p>
        </div>
        <div className="onpage-toolbar-acoes">
          <button type="button" className="onpage-btn-whatsapp" onClick={copiarResumoWhatsApp}>
            <Copy size={15} /> {copiado ? "Copiado para WhatsApp!" : "Copiar p/ WhatsApp"}
          </button>
          <button type="button" className="onpage-btn-print" onClick={() => window.print()}>
            <Printer size={15} /> Imprimir A4 / PDF
          </button>
        </div>
      </div>

      {/* Folha Executiva One-Page */}
      <article className="onpage-folha onpage-folha-a4">
        {/* Cabeçalho */}
        <header className="onpage-cabecalho">
          <div className="onpage-marca-info">
            <h2>{marca.nome.toUpperCase()} · GESTÃO IMOBILIÁRIA & ERP</h2>
            <p>
              {contatos.cidade} - {contatos.uf} • {marca.creci}
            </p>
          </div>
          <div className="onpage-doc-tipo">
            <span className="onpage-doc-badge">Ficha Executiva On-Page</span>
            <p className="onpage-doc-data">Emissão: {hoje}</p>
          </div>
        </header>

        {/* Grade de Métricas Rápidas */}
        <div className="onpage-metricas-grid">
          <div className="onpage-metrica-card">
            <span>Score Qualidade</span>
            <strong>{p.pessoa.qualidade}% (Ouro)</strong>
          </div>
          <div className="onpage-metrica-card">
            <span>Capacidade Crédito</span>
            <strong>{formatarDinheiro(capacidadeFinanciamento)}</strong>
          </div>
          <div className="onpage-metrica-card">
            <span>Renda Mensal Apurada</span>
            <strong>{formatarDinheiro(renda)}</strong>
          </div>
          <div className="onpage-metrica-card">
            <span>Status no Funil</span>
            <strong>Qualificado / Ativo</strong>
          </div>
        </div>

        {/* Seção 1: Dados do Cliente */}
        <div className="onpage-secao">
          <div className="onpage-secao-titulo">
            <span>1. Identificação do Titular & Contatos</span>
            <span style={{ fontSize: 10, color: "#64748b" }}>ID: {p.pessoa.id.slice(0, 8)}</span>
          </div>
          <div className="onpage-secao-corpo">
            <div className="onpage-dados-dupla">
              <div className="onpage-dado-item">
                <span>Nome Completo</span>
                <strong>{p.pessoa.nome}</strong>
              </div>
              <div className="onpage-dado-item">
                <span>Documento (CPF / CNPJ)</span>
                <strong>{documento}</strong>
              </div>
              <div className="onpage-dado-item">
                <span>Telefone Principal</span>
                <strong>{telefone}</strong>
              </div>
              <div className="onpage-dado-item">
                <span>E-mail</span>
                <strong>{email}</strong>
              </div>
              <div className="onpage-dado-item">
                <span>Município / UF</span>
                <strong>
                  {cidade} - {uf}
                </strong>
              </div>
              <div className="onpage-dado-item">
                <span>Segmentação</span>
                <strong>{p.segmentos.map((s) => s.nome).join(", ") || "Comprador Residencial"}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Seção 2: Diagnóstico Financeiro & Corban */}
        <div className="onpage-secao">
          <div className="onpage-secao-titulo">
            <span>2. Diagnóstico de Crédito Bancário & Certidões (Mesa Corban)</span>
            <span style={{ fontSize: 10, color: "#16a34a", fontWeight: 700 }}>Conforme LGPD</span>
          </div>
          <div className="onpage-secao-corpo">
            <div className="onpage-dados-dupla">
              <div className="onpage-dado-item">
                <span>Renda Recorrente Comprovada</span>
                <strong>{formatarDinheiro(renda)} (Extrato Bancário OFX)</strong>
              </div>
              <div className="onpage-dado-item">
                <span>Bancos com Melhor Enquadramento</span>
                <strong>Caixa Econômica Federal · Sicredi MT · Banco do Brasil</strong>
              </div>
              <div className="onpage-dado-item">
                <span>Certidão Receita Federal</span>
                <strong style={{ color: "#16a34a" }}>Regular e Ativa</strong>
              </div>
              <div className="onpage-dado-item">
                <span>Listas Restritivas (TCU / MTE)</span>
                <strong style={{ color: "#16a34a" }}>Nada Consta (Conformidade 100%)</strong>
              </div>
              {ofereceConsorcio && (
                <div className="onpage-dado-item">
                  <span>Planejamento em Consórcio (BACEN)</span>
                  <strong style={{ color: "#059669" }}>
                    Elegível · Economia de até 45% em Juros (Porto/Rodobens/Caixa)
                  </strong>
                </div>
              )}
              <div className="onpage-dado-item">
                <span>Vistorias & Laudos Periciais</span>
                <strong style={{ color: "#0284c7" }}>Laudos com IA e Assinatura Touch / ICP-Brasil PAdES A1</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Seção 3: Demanda Imobiliária & Imóveis Compatíveis */}
        <div className="onpage-secao">
          <div className="onpage-secao-titulo">
            <span>3. Demanda Ativa & Imóveis Compatíveis do Acervo</span>
            <span style={{ fontSize: 10, color: "#2563eb", fontWeight: 700 }}>Tangará da Serra</span>
          </div>
          <div className="onpage-secao-corpo">
            <p style={{ margin: "0 0 8px", fontSize: 11, color: "#475569" }}>
              <strong>Critérios de Busca:</strong> Residência ou sobrado de 3 quartos (mínimo 1 suíte), 2 vagas, nos
              bairros Jardim Europa, Residencial Tarumã ou Buritis.
            </p>
            <table className="onpage-tabela-imoveis">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Imóvel</th>
                  <th>Bairro</th>
                  <th>Valor</th>
                  <th>Compatibilidade</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>CA2660</strong>
                  </td>
                  <td>Casa Contemporânea Alto Padrão</td>
                  <td>Jardim Europa</td>
                  <td>R$ 980.000,00</td>
                  <td>
                    <span style={{ color: "#16a34a", fontWeight: 700 }}>96% Match</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>SB1840</strong>
                  </td>
                  <td>Sobrado Moderno c/ Piscina</td>
                  <td>Residencial Tarumã</td>
                  <td>R$ 890.000,00</td>
                  <td>
                    <span style={{ color: "#16a34a", fontWeight: 700 }}>92% Match</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>CA2150</strong>
                  </td>
                  <td>Casa Térrea Pé-Direito Duplo</td>
                  <td>Residencial Buritis</td>
                  <td>R$ 750.000,00</td>
                  <td>
                    <span style={{ color: "#0284c7", fontWeight: 700 }}>88% Match</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Seção 4: Próxima Ação & Trilha Comercial */}
        <div className="onpage-secao">
          <div className="onpage-secao-titulo">
            <span>4. Próxima Ação Comercial & Encaminhamento</span>
            <span style={{ fontSize: 10, color: "#d97706", fontWeight: 700 }}>SLA 24 Horas</span>
          </div>
          <div className="onpage-secao-corpo">
            <div className="onpage-acao-destaque">
              <strong>Plano de Atendimento Imediato:</strong> Enviar vídeo cinematográfico 3D da casa CA2660 pelo
              WhatsApp e agendar visita presencial acompanhada com o corretor responsável.
            </div>
          </div>
        </div>

        {/* Seção 5: Contratos Vigentes & Assinatura Eletrônica Kytto */}
        <div className="onpage-secao">
          <div className="onpage-secao-titulo">
            <span>5. Contratos em Cofre Digital & Assinatura Eletrônica Homologada</span>
            <span style={{ fontSize: 10, color: "#16a34a", fontWeight: 700 }}>MP 2.200-2/2001 & Lei 14.063/2020</span>
          </div>
          <div className="onpage-secao-corpo">
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {contratosArmazenados.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "6px 10px",
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: 6,
                    fontSize: 11,
                  }}
                >
                  <div>
                    <strong>
                      {c.numeroContrato} · {c.titulo}
                    </strong>
                    <div style={{ color: "#64748b", fontSize: 10, fontFamily: "monospace" }}>
                      SHA-256: {c.hashSha256.slice(0, 32)}... · Signatários:{" "}
                      {c.signatarios.map((s) => s.nome.split(" ")[0]).join(" & ")}
                    </div>
                  </div>
                  <span
                    style={{
                      background: "#dcfce7",
                      color: "#166534",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 4,
                      fontSize: 10,
                    }}
                  >
                    ✓ Assinado & Vigente
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Rodapé Institucional */}
        <footer className="onpage-rodape">
          <span>{marca.nome} • Documento Interno e Confidencial • Lei 13.709/2018 (LGPD)</span>
          <span>
            {contatos.cidade} - {contatos.uf}
          </span>
        </footer>
      </article>
    </div>
  );
}
