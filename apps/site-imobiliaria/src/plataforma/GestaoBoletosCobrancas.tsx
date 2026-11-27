import type { BoletoProcessado, DadosEmissaoBoleto } from "@plataforma/mod-credito/boletos";
import {
  AlertCircle,
  ArrowDownToLine,
  CheckCircle,
  Copy,
  DollarSign,
  Filter,
  Plus,
  Printer,
  Share2,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import BoletoImpresso from "../components/BoletoImpresso";
import { requisicao } from "../portal/api";

export default function GestaoBoletosCobrancas() {
  const [boletos, setBoletos] = useState<BoletoProcessado[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [modalAberto, setModalAberto] = useState(false);
  const [boletoVisualizado, setBoletoVisualizado] = useState<BoletoProcessado | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState("");
  /** Mensagem do servidor quando a emissão depende da integração bancária (503): mostrada como "não configurado". */
  const [naoConfigurado, setNaoConfigurado] = useState("");

  // Formulário de Nova Emissão
  const [novoBoleto, setNovoBoleto] = useState<DadosEmissaoBoleto>({
    codigoBanco: "104",
    numeroDocumento: "",
    nossoNumero: "",
    dataVencimento: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    valorCentavos: 0,
    tipoCobranca: "sinal_reserva",
    beneficiario: {
      nome: "",
      cnpj: "",
      endereco: "",
      agencia: "",
      conta: "",
      carteira: "",
      codigoCedente: "",
    },
    pagador: {
      nome: "",
      cpfCnpj: "",
      endereco: "",
      cidade: "",
      uf: "",
      cep: "",
      telefoneWhatsApp: "",
    },
  });

  const carregarBoletos = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      const res = await requisicao<{ total: number; boletos: BoletoProcessado[]; totalCentavos: number }>(
        "/boletos/listar",
        undefined,
        true,
      );
      setBoletos(res.boletos || []);
    } catch (e: any) {
      setErro(e.message || "Erro ao carregar boletos.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregarBoletos();
  }, [carregarBoletos]);

  async function emitirNovoBoleto(e: React.FormEvent) {
    e.preventDefault();
    if (!novoBoleto.pagador.nome || !novoBoleto.pagador.cpfCnpj || novoBoleto.valorCentavos <= 0) {
      setErro("Por favor, preencha os dados do pagador e o valor.");
      return;
    }

    try {
      const res = await requisicao<{ ok: boolean; boleto: BoletoProcessado }>("/boletos/emitir", novoBoleto, true);

      if (res.ok && res.boleto) {
        setBoletos((prev) => [res.boleto, ...prev]);
        setModalAberto(false);
        setBoletoVisualizado(res.boleto);
        setMensagemSucesso("Boleto emitido com sucesso com código de barras Febraban e Bolecode Pix!");
        setTimeout(() => setMensagemSucesso(""), 4000);
      }
    } catch (err: any) {
      if (err?.status === 503) {
        setModalAberto(false);
        setNaoConfigurado(err.message);
        return;
      }
      setErro(err.message || "Erro ao emitir boleto.");
    }
  }

  async function liquidarBoleto(id: string) {
    // Liquidacao direta confirmada
    try {
      await requisicao<{ ok: boolean; boleto: BoletoProcessado }>(
        `/boletos/${encodeURIComponent(id)}/liquidar`,
        {},
        true,
      );
      setBoletos((prev) => prev.map((b) => (b.id === id ? { ...b, status: "liquidado" } : b)));
      setMensagemSucesso("Boleto marcado como liquidado com sucesso!");
      setTimeout(() => setMensagemSucesso(""), 3000);
    } catch (err: any) {
      setErro(err.message || "Erro ao liquidar boleto.");
    }
  }

  async function baixarArquivoRemessa() {
    try {
      const res = await requisicao<{ ok: boolean; nomeArquivo: string; conteudo: string; totalTitulos: number }>(
        "/boletos/cnab/remessa",
        {},
        true,
      );
      if (res.ok && res.conteudo) {
        const blob = new Blob([res.conteudo], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = res.nomeArquivo || "REMESSA_FEBRABAN_240.REM";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setMensagemSucesso(`Arquivo de remessa CNAB 240 gerado com ${res.totalTitulos} títulos.`);
        setTimeout(() => setMensagemSucesso(""), 4000);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao gerar arquivo de remessa.");
    }
  }

  const boletosFiltrados = boletos.filter((b) => {
    if (filtroStatus === "todos") return true;
    return b.status === filtroStatus;
  });

  const totalEmitidoCentavos = boletos.reduce((acc, b) => acc + b.valorCentavos, 0);
  const totalLiquidadoCentavos = boletos
    .filter((b) => b.status === "liquidado")
    .reduce((acc, b) => acc + b.valorCentavos, 0);
  const totalPendentes = boletos.filter((b) => b.status === "emitido").length;
  const totalLiquidados = boletos.filter((b) => b.status === "liquidado").length;

  return (
    <div className="plataforma-conteudo-modulo">
      {/* Cabeçalho */}
      <header className="modulo-cabecalho">
        <div>
          <div className="modulo-tag-soberana">
            <DollarSign size={14} />
            <span>Módulo Soberano Febraban & Bolecode</span>
          </div>
          <h1 className="modulo-titulo">Gestão de Boletos & Cobranças</h1>
          <p className="modulo-descricao">
            Boletos gravados pela empresa, remessa CNAB 240 e baixa. A emissão de boleto e Pix depende da integração
            bancária (Asaas) configurada em Integrações; sem ela, nenhum boleto é gerado.
          </p>
        </div>

        <div className="modulo-acoes-topo">
          <button type="button" className="btn-acao-outline" onClick={baixarArquivoRemessa}>
            <ArrowDownToLine size={16} />
            Gerar Remessa CNAB 240
          </button>
          <button type="button" className="btn-acao-primario" onClick={() => setModalAberto(true)}>
            <Plus size={16} />
            Nova Cobrança / Emitir Boleto
          </button>
        </div>
      </header>

      {mensagemSucesso && (
        <div className="alerta-sucesso">
          <CheckCircle size={18} />
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {naoConfigurado && (
        <div className="alerta-erro" role="alert">
          <AlertCircle size={18} />
          <span>
            <strong>Integração bancária não configurada.</strong> {naoConfigurado}
          </span>
        </div>
      )}

      {erro && (
        <div className="alerta-erro">
          <AlertCircle size={18} />
          <span>{erro}</span>
        </div>
      )}

      {/* Cards de Métricas */}
      <div className="metricas-grid">
        <div className="metrica-card">
          <span className="metrica-rotulo">Volume Total Emitido</span>
          <strong className="metrica-valor">
            {(totalEmitidoCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
          </strong>
          <span className="metrica-detalhe">{boletos.length} boletos gerados</span>
        </div>

        <div className="metrica-card destaque-verde">
          <span className="metrica-rotulo">Total Liquidado (Caixa)</span>
          <strong className="metrica-valor">
            {(totalLiquidadoCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
          </strong>
          <span className="metrica-detalhe">{totalLiquidados} títulos pagos</span>
        </div>

        <div className="metrica-card">
          <span className="metrica-rotulo">Boletos em Aberto</span>
          <strong className="metrica-valor">{totalPendentes}</strong>
          <span className="metrica-detalhe">Aguardando compensação / Pix</span>
        </div>

        <div className="metrica-card">
          <span className="metrica-rotulo">Emissão</span>
          <strong className="metrica-valor">{naoConfigurado ? "Não configurada" : "Pela integração Asaas"}</strong>
          <span className="metrica-detalhe">Configure a integração bancária em Integrações</span>
        </div>
      </div>

      {/* Filtros e Tabela de Boletos */}
      <div className="tabela-container-card">
        <div className="tabela-header-filtros">
          <div className="filtros-grupo">
            <Filter size={16} />
            <button
              type="button"
              className={`filtro-btn ${filtroStatus === "todos" ? "ativo" : ""}`}
              onClick={() => setFiltroStatus("todos")}
            >
              Todos ({boletos.length})
            </button>
            <button
              type="button"
              className={`filtro-btn ${filtroStatus === "emitido" ? "ativo" : ""}`}
              onClick={() => setFiltroStatus("emitido")}
            >
              Pendentes ({totalPendentes})
            </button>
            <button
              type="button"
              className={`filtro-btn ${filtroStatus === "liquidado" ? "ativo" : ""}`}
              onClick={() => setFiltroStatus("liquidado")}
            >
              Liquidados ({totalLiquidados})
            </button>
          </div>
        </div>

        {carregando ? (
          <div className="estado-vazio">Carregando boletos emitidos...</div>
        ) : boletosFiltrados.length === 0 ? (
          <div className="estado-vazio">
            {boletos.length === 0
              ? "Nenhum boleto gravado para esta empresa."
              : "Nenhum boleto encontrado para este filtro."}
          </div>
        ) : (
          <section
            className="boletos-rolagem"
            aria-label="Tabela de boletos"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: região rolável precisa de foco para navegação por setas.
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
              e.preventDefault();
              e.currentTarget.scrollLeft += e.key === "ArrowRight" ? 120 : -120;
            }}
          >
            <table className="tabela-boletos">
              <thead>
                <tr>
                  <th>Banco</th>
                  <th>Documento</th>
                  <th>Tipo de Cobrança</th>
                  <th>Pagador</th>
                  <th>Vencimento</th>
                  <th>Valor</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {boletosFiltrados.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <span className="tag-banco-mini">{b.nomeBanco}</span>
                      <div className="sub-texto-mini">Nosso Nº: {b.nossoNumero}</div>
                    </td>
                    <td>
                      <strong>{b.numeroDocumento}</strong>
                      <div className="sub-texto-mini">{b.id}</div>
                    </td>
                    <td>
                      <span className="tag-tipo-cobranca">
                        {b.tipoCobranca === "sinal_reserva"
                          ? "Sinal / Reserva"
                          : b.tipoCobranca === "corretagem_intermediacao"
                            ? "Corretagem"
                            : b.tipoCobranca === "parcela_construtora"
                              ? "Parcela Obra"
                              : "Laudo / Vistoria"}
                      </span>
                    </td>
                    <td>
                      <strong>{b.pagador.nome}</strong>
                      <div className="sub-texto-mini">{b.pagador.cpfCnpj}</div>
                    </td>
                    <td>
                      <strong>{b.dataVencimento.split("-").reverse().join("/")}</strong>
                    </td>
                    <td>
                      <strong className="valor-destaque">{b.valorFormatado}</strong>
                    </td>
                    <td>
                      <span className={`status-badge ${b.status}`}>
                        {b.status === "liquidado" ? "Liquidado" : "Emitido"}
                      </span>
                    </td>
                    <td>
                      <div className="acoes-tabela-linha">
                        <button
                          type="button"
                          className="btn-tabela-acao"
                          title="Visualizar e Imprimir Boleto"
                          onClick={() => setBoletoVisualizado(b)}
                        >
                          <Printer size={15} />
                        </button>

                        <button
                          type="button"
                          className="btn-tabela-acao"
                          title="Copiar Linha Digitável"
                          onClick={() => {
                            navigator.clipboard.writeText(b.linhaDigitavelFormatada);
                            setMensagemSucesso("Linha digitável copiada!");
                            setTimeout(() => setMensagemSucesso(""), 2000);
                          }}
                        >
                          <Copy size={15} />
                        </button>

                        {b.linkWhatsApp && (
                          <a
                            href={b.linkWhatsApp}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-tabela-acao whats"
                            title="Enviar no WhatsApp"
                          >
                            <Share2 size={15} />
                          </a>
                        )}

                        {b.status !== "liquidado" && (
                          <button
                            type="button"
                            className="btn-tabela-acao check"
                            title="Marcar como Liquidado"
                            onClick={() => liquidarBoleto(b.id)}
                          >
                            <CheckCircle size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>

      {/* Modal de Nova Emissão */}
      {modalAberto && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card">
            <header className="modal-formulario-header">
              <h3>Emitir Novo Boleto Bancário (Bolecode)</h3>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalAberto(false)}>
                &times;
              </button>
            </header>

            <form onSubmit={emitirNovoBoleto} className="modal-form-corpo">
              <div className="form-linha-dupla">
                <div className="form-grupo">
                  <span className="form-label-txt">Banco Cedente</span>
                  <select
                    value={novoBoleto.codigoBanco}
                    onChange={(e) =>
                      setNovoBoleto({
                        ...novoBoleto,
                        codigoBanco: e.target.value as any,
                      })
                    }
                  >
                    <option value="104">104 - Caixa Econômica Federal</option>
                    <option value="001">001 - Banco do Brasil</option>
                    <option value="341">341 - Itaú Unibanco</option>
                    <option value="237">237 - Banco Bradesco</option>
                    <option value="033">033 - Banco Santander</option>
                    <option value="756">756 - Sicoob</option>
                    <option value="748">748 - Sicredi</option>
                  </select>
                </div>

                <div className="form-grupo">
                  <span className="form-label-txt">Tipo de Cobrança</span>
                  <select
                    value={novoBoleto.tipoCobranca}
                    onChange={(e) =>
                      setNovoBoleto({
                        ...novoBoleto,
                        tipoCobranca: e.target.value as any,
                      })
                    }
                  >
                    <option value="sinal_reserva">Sinal e Reserva de Imóvel</option>
                    <option value="corretagem_intermediacao">Honorários de Corretagem</option>
                    <option value="parcela_construtora">Parcela de Obra / Construtora</option>
                    <option value="taxa_avaliacao_engenharia">Taxa de Laudo de Engenharia</option>
                  </select>
                </div>
              </div>

              <div className="form-linha-dupla">
                <div className="form-grupo">
                  <span className="form-label-txt">Número do Documento</span>
                  <input
                    type="text"
                    value={novoBoleto.numeroDocumento}
                    onChange={(e) => setNovoBoleto({ ...novoBoleto, numeroDocumento: e.target.value })}
                    required
                  />
                </div>

                <div className="form-grupo">
                  <span className="form-label-txt">Vencimento</span>
                  <input
                    type="date"
                    value={novoBoleto.dataVencimento}
                    onChange={(e) => setNovoBoleto({ ...novoBoleto, dataVencimento: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-linha-dupla">
                <div className="form-grupo">
                  <span className="form-label-txt">Valor (R$)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={(novoBoleto.valorCentavos / 100).toFixed(2)}
                    onChange={(e) =>
                      setNovoBoleto({
                        ...novoBoleto,
                        valorCentavos: Math.round(Number.parseFloat(e.target.value || "0") * 100),
                      })
                    }
                    required
                  />
                </div>

                <div className="form-grupo">
                  <span className="form-label-txt">WhatsApp do Pagador (para envio automático)</span>
                  <input
                    type="text"
                    placeholder="65999887766"
                    value={novoBoleto.pagador.telefoneWhatsApp || ""}
                    onChange={(e) =>
                      setNovoBoleto({
                        ...novoBoleto,
                        pagador: { ...novoBoleto.pagador, telefoneWhatsApp: e.target.value },
                      })
                    }
                  />
                </div>
              </div>

              <div className="form-linha-dupla">
                <div className="form-grupo">
                  <span className="form-label-txt">Nome Completo do Pagador</span>
                  <input
                    type="text"
                    placeholder="Ex: João da Silva"
                    value={novoBoleto.pagador.nome}
                    onChange={(e) =>
                      setNovoBoleto({
                        ...novoBoleto,
                        pagador: { ...novoBoleto.pagador, nome: e.target.value },
                      })
                    }
                    required
                  />
                </div>

                <div className="form-grupo">
                  <span className="form-label-txt">CPF ou CNPJ do Pagador</span>
                  <input
                    type="text"
                    placeholder="000.000.000-00"
                    value={novoBoleto.pagador.cpfCnpj}
                    onChange={(e) =>
                      setNovoBoleto({
                        ...novoBoleto,
                        pagador: { ...novoBoleto.pagador, cpfCnpj: e.target.value },
                      })
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-grupo">
                <span className="form-label-txt">Endereço Completo do Pagador (Tangará da Serra / Região)</span>
                <input
                  type="text"
                  placeholder="Rua, número, bairro"
                  value={novoBoleto.pagador.endereco}
                  onChange={(e) =>
                    setNovoBoleto({
                      ...novoBoleto,
                      pagador: { ...novoBoleto.pagador, endereco: e.target.value },
                    })
                  }
                />
              </div>

              <footer className="modal-form-rodape">
                <button type="button" className="btn-cancelar" onClick={() => setModalAberto(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-acao-primario">
                  Gerar Boleto & Bolecode
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Visualizador de Boleto Aberto */}
      {boletoVisualizado && <BoletoImpresso boleto={boletoVisualizado} aoFechar={() => setBoletoVisualizado(null)} />}

      <style>{`
        .plataforma-conteudo-modulo {
          padding: 24px;
          width: 100%;
          min-width: 0;
          max-width: 1280px;
          box-sizing: border-box;
          overflow-wrap: anywhere;
          margin: 0 auto;
        }

        .plataforma-conteudo-modulo > *,
        .modulo-cabecalho > * { min-width: 0; max-width: 100%; }
        .boletos-rolagem { max-width: 100%; overflow-x: auto; }
        .boletos-rolagem:focus-visible { outline: 3px solid #047857; outline-offset: -3px; }
        @media (max-width: 600px) {
          .plataforma-conteudo-modulo { padding: 12px; }
        }

        .modulo-cabecalho {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 24px;
          flex-wrap: wrap;
        }

        .modulo-tag-soberana {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #EEF2FF;
          color: #4F46E5;
          font-size: 0.75rem;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 999px;
          margin-bottom: 8px;
        }

        .modulo-titulo {
          font-size: 1.75rem;
          font-weight: 800;
          color: #0F172A;
          margin: 0 0 6px;
        }

        .modulo-descricao {
          font-size: 0.925rem;
          color: #64748B;
          max-width: 720px;
          margin: 0;
          line-height: 1.45;
        }

        .modulo-acoes-topo {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          align-items: center;
        }

        .btn-acao-primario {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #10B981;
          color: #FFF;
          font-weight: 700;
          font-size: 0.875rem;
          padding: 10px 18px;
          border-radius: 8px;
          border: none;
          cursor: pointer;
          transition: background 0.2s;
        }
        .btn-acao-primario:hover {
          background: #059669;
        }

        .btn-acao-outline {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #FFF;
          color: #334155;
          border: 1px solid #CBD5E1;
          font-weight: 600;
          font-size: 0.875rem;
          padding: 10px 16px;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-acao-outline:hover {
          background: #F8FAFC;
          border-color: #94A3B8;
        }

        .alerta-sucesso {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #ECFDF5;
          color: #065F46;
          border: 1px solid #A7F3D0;
          padding: 12px 16px;
          border-radius: 8px;
          margin-bottom: 20px;
          font-size: 0.875rem;
        }

        .alerta-erro {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #FEF2F2;
          color: #991B1B;
          border: 1px solid #FECACA;
          padding: 12px 16px;
          border-radius: 8px;
          margin-bottom: 20px;
          font-size: 0.875rem;
        }

        .metricas-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .metrica-card {
          background: #FFF;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 18px 20px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
        }
        .metrica-card.destaque-verde {
          background: #F0FDF4;
          border-color: #BBF7D0;
        }

        .metrica-rotulo {
          display: block;
          font-size: 0.775rem;
          text-transform: uppercase;
          font-weight: 700;
          color: #64748B;
          margin-bottom: 6px;
        }

        .metrica-valor {
          display: block;
          font-size: 1.5rem;
          font-weight: 800;
          color: #0F172A;
        }

        .metrica-detalhe {
          display: block;
          font-size: 0.8rem;
          color: #94A3B8;
          margin-top: 4px;
        }

        .tabela-container-card {
          background: #FFF;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
        }

        .tabela-header-filtros {
          padding: 14px 20px;
          border-bottom: 1px solid #E2E8F0;
          background: #F8FAFC;
        }

        .filtros-grupo {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          color: #64748B;
        }

        .filtro-btn {
          background: transparent;
          border: none;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 0.825rem;
          font-weight: 600;
          color: #64748B;
          cursor: pointer;
        }
        .filtro-btn.ativo {
          background: #FFF;
          color: #0F172A;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
        }

        .tabela-boletos {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.875rem;
        }

        .tabela-boletos th {
          text-align: left;
          padding: 12px 18px;
          background: #F8FAFC;
          font-size: 0.75rem;
          text-transform: uppercase;
          color: #64748B;
          font-weight: 700;
          border-bottom: 1px solid #E2E8F0;
        }

        .tabela-boletos td {
          padding: 14px 18px;
          border-bottom: 1px solid #F1F5F9;
          vertical-align: middle;
        }

        .tag-banco-mini {
          font-weight: 700;
          color: #1E293B;
        }

        .sub-texto-mini {
          font-size: 0.75rem;
          color: #94A3B8;
          margin-top: 2px;
        }

        .tag-tipo-cobranca {
          background: #F1F5F9;
          color: #475569;
          font-size: 0.75rem;
          font-weight: 600;
          padding: 3px 8px;
          border-radius: 6px;
        }

        .valor-destaque {
          color: #047857;
        }

        .status-badge {
          display: inline-block;
          font-size: 0.75rem;
          font-weight: 700;
          padding: 3px 8px;
          border-radius: 6px;
        }
        .status-badge.liquidado {
          background: #DEF7EC;
          color: #03543F;
        }
        .status-badge.emitido {
          background: #FEF08A;
          color: #854D0E;
        }

        .acoes-tabela-linha {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .btn-tabela-acao {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          color: #475569;
          padding: 6px;
          border-radius: 6px;
          cursor: pointer;
          display: flex;
          align-items: center;
          text-decoration: none;
        }
        .btn-tabela-acao:hover {
          background: #E2E8F0;
          color: #0F172A;
        }
        .btn-tabela-acao.whats {
          color: #10B981;
        }
        .btn-tabela-acao.check {
          color: #059669;
        }

        .estado-vazio {
          padding: 40px;
          text-align: center;
          color: #94A3B8;
        }

        /* Modal de Formulário */
        .modal-formulario-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(15, 23, 42, 0.7);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9998;
          padding: 16px;
        }

        .modal-formulario-card {
          background: #FFF;
          width: 100%;
          max-width: 620px;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
        }

        .modal-formulario-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          border-bottom: 1px solid #E2E8F0;
          background: #F8FAFC;
        }
        .modal-formulario-header h3 {
          margin: 0;
          font-size: 1.1rem;
          color: #0F172A;
        }

        .btn-fechar-modal {
          background: transparent;
          border: none;
          font-size: 24px;
          line-height: 1;
          color: #94A3B8;
          cursor: pointer;
        }

        .modal-form-corpo {
          padding: 20px;
        }

        .form-linha-dupla {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 14px;
        }

        .form-grupo {
          margin-bottom: 14px;
        }
        .form-grupo .form-label-txt {
          display: block;
          font-size: 0.8rem;
          font-weight: 700;
          color: #334155;
          margin-bottom: 4px;
        }
        .form-grupo input,
        .form-grupo select {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid #CBD5E1;
          border-radius: 8px;
          font-size: 0.875rem;
          box-sizing: border-box;
        }

        .modal-form-rodape {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 20px;
          padding-top: 14px;
          border-top: 1px solid #E2E8F0;
        }

        .btn-cancelar {
          background: transparent;
          border: 1px solid #CBD5E1;
          color: #64748B;
          padding: 8px 16px;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
        }
      `}</style>
    </div>
  );
}
