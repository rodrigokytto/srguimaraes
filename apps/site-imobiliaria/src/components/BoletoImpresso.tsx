import type { BoletoProcessado } from "@plataforma/mod-credito/boletos";
import { Check, Copy, Printer, QrCode, Share2, X } from "lucide-react";
import { useState } from "react";

interface BoletoImpressoProps {
  boleto: BoletoProcessado;
  aoFechar?: () => void;
}

export default function BoletoImpresso({ boleto, aoFechar }: BoletoImpressoProps) {
  const [copiadoLinha, setCopiadoLinha] = useState(false);
  const [copiadoPix, setCopiadoPix] = useState(false);

  function copiarTexto(texto: string, tipo: "linha" | "pix") {
    navigator.clipboard.writeText(texto);
    if (tipo === "linha") {
      setCopiadoLinha(true);
      setTimeout(() => setCopiadoLinha(false), 2500);
    } else {
      setCopiadoPix(true);
      setTimeout(() => setCopiadoPix(false), 2500);
    }
  }

  function imprimirBoleto() {
    window.print();
  }

  const rotuloTipoCobranca: Record<string, string> = {
    sinal_reserva: "Sinal e Reserva de Imóvel",
    corretagem_intermediacao: "Honorários de Intermediação Imobiliária",
    parcela_construtora: "Parcela de Obra / Evolução da Construção",
    taxa_avaliacao_engenharia: "Taxa de Laudo e Vistoria de Engenharia",
  };

  return (
    <div className="boleto-modal-overlay">
      {/* Barra de Ações (Oculta na Impressão) */}
      <div className="boleto-barra-acoes no-print">
        <div className="boleto-acoes-info">
          <span className="boleto-tag-banco">{boleto.nomeBanco}</span>
          <strong>Documento: {boleto.numeroDocumento}</strong>
          <span className="boleto-tag-tipo">{rotuloTipoCobranca[boleto.tipoCobranca] || boleto.tipoCobranca}</span>
        </div>
        <div className="boleto-botoes-grupo">
          <button
            type="button"
            className="boleto-btn-acao sec"
            onClick={() => copiarTexto(boleto.linhaDigitavelFormatada, "linha")}
          >
            {copiadoLinha ? <Check size={16} color="#10B981" /> : <Copy size={16} />}
            {copiadoLinha ? "Linha Copiada!" : "Copiar Linha Digitável"}
          </button>

          <button
            type="button"
            className="boleto-btn-acao sec"
            onClick={() => copiarTexto(boleto.pixCopiaECola, "pix")}
          >
            {copiadoPix ? <Check size={16} color="#10B981" /> : <QrCode size={16} />}
            {copiadoPix ? "Pix Copiado!" : "Copiar Pix Copia e Cola"}
          </button>

          {boleto.linkWhatsApp && (
            <a
              href={boleto.linkWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
              className="boleto-btn-acao whatsapp"
            >
              <Share2 size={16} />
              Enviar no WhatsApp
            </a>
          )}

          <button type="button" className="boleto-btn-acao primario" onClick={imprimirBoleto}>
            <Printer size={16} />
            Imprimir / Salvar PDF
          </button>

          {aoFechar && (
            <button type="button" className="boleto-btn-fechar" onClick={aoFechar} aria-label="Fechar boleto">
              <X size={20} />
            </button>
          )}
        </div>
      </div>

      {/* Documento do Boleto (A4 Padrão Febraban) */}
      <div className="boleto-a4-folha">
        {/* Recibo do Pagador (Parte Superior) */}
        <section className="boleto-secao-recibo">
          <div className="boleto-topo-banco">
            <div className="boleto-banco-nome-bloco">
              <span className="boleto-logo-texto">{boleto.nomeBanco}</span>
              <span className="boleto-cod-banco">{boleto.codigoBanco}-9</span>
            </div>
            <div className="boleto-linha-dig-recibo">
              <span>Recibo do Pagador · {rotuloTipoCobranca[boleto.tipoCobranca] || "Cobrança"}</span>
            </div>
          </div>

          <table className="boleto-tabela-dados">
            <tbody>
              <tr>
                <td colSpan={3}>
                  <span className="boleto-label-txt">Beneficiário</span>
                  <strong>{boleto.beneficiario.nome}</strong> · CNPJ: {boleto.beneficiario.cnpj}
                  <div className="boleto-subtexto">{boleto.beneficiario.endereco}</div>
                </td>
                <td>
                  <span className="boleto-label-txt">Agência / Código Beneficiário</span>
                  <span>
                    {boleto.beneficiario.agencia} / {boleto.beneficiario.codigoCedente || boleto.beneficiario.conta}
                  </span>
                </td>
              </tr>
              <tr>
                <td>
                  <span className="boleto-label-txt">Nosso Número</span>
                  <span>{boleto.nossoNumeroFormatado}</span>
                </td>
                <td>
                  <span className="boleto-label-txt">Número do Documento</span>
                  <span>{boleto.numeroDocumento}</span>
                </td>
                <td>
                  <span className="boleto-label-txt">Data de Vencimento</span>
                  <strong className="destaque-vencimento">
                    {boleto.dataVencimento.split("-").reverse().join("/")}
                  </strong>
                </td>
                <td>
                  <span className="boleto-label-txt">Valor do Documento</span>
                  <strong className="destaque-valor">{boleto.valorFormatado}</strong>
                </td>
              </tr>
              <tr>
                <td colSpan={4}>
                  <span className="boleto-label-txt">Pagador</span>
                  <strong>{boleto.pagador.nome}</strong> · CPF/CNPJ: {boleto.pagador.cpfCnpj}
                  <div className="boleto-subtexto">
                    {boleto.pagador.endereco} - {boleto.pagador.cidade}/{boleto.pagador.uf} - CEP {boleto.pagador.cep}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Linha de Corte / Picote */}
        <div className="boleto-linha-corte">
          <span>Corte na linha pontilhada abaixo para separar a Ficha de Compensação</span>
          <div className="pontilhado" />
        </div>

        {/* Ficha de Compensação (Parte Inferior com Bolecode e Código de Barras) */}
        <section className="boleto-secao-compensacao">
          <div className="boleto-topo-banco">
            <div className="boleto-banco-nome-bloco">
              <span className="boleto-logo-texto">{boleto.nomeBanco}</span>
              <span className="boleto-cod-banco">{boleto.codigoBanco}-9</span>
            </div>
            <div className="boleto-linha-digitavel-oficial">
              <strong>{boleto.linhaDigitavelFormatada}</strong>
            </div>
          </div>

          <div className="boleto-grid-compensacao">
            <div className="boleto-col-esquerda">
              <div className="boleto-campo-bloco">
                <span className="boleto-label-txt">Local de Pagamento</span>
                <span>PAGÁVEL EM QUALQUER BANCO OU CORRESPONDENTE BANCÁRIO ATÉ O VENCIMENTO.</span>
              </div>

              <div className="boleto-linha-campos">
                <div className="boleto-campo-bloco" style={{ flex: 2 }}>
                  <span className="boleto-label-txt">Beneficiário</span>
                  <strong>{boleto.beneficiario.nome}</strong>
                  <div className="boleto-subtexto">{boleto.beneficiario.cnpj}</div>
                </div>
                <div className="boleto-campo-bloco" style={{ flex: 1 }}>
                  <span className="boleto-label-txt">Agência / Código Beneficiário</span>
                  <span>
                    {boleto.beneficiario.agencia} / {boleto.beneficiario.codigoCedente || boleto.beneficiario.conta}
                  </span>
                </div>
              </div>

              <div className="boleto-linha-campos">
                <div className="boleto-campo-bloco">
                  <span className="boleto-label-txt">Data do Documento</span>
                  <span>{boleto.dataEmissao.split("-").reverse().join("/")}</span>
                </div>
                <div className="boleto-campo-bloco">
                  <span className="boleto-label-txt">Número do Documento</span>
                  <span>{boleto.numeroDocumento}</span>
                </div>
                <div className="boleto-campo-bloco">
                  <span className="boleto-label-txt">Espécie Doc.</span>
                  <span>DM</span>
                </div>
                <div className="boleto-campo-bloco">
                  <span className="boleto-label-txt">Aceite</span>
                  <span>N</span>
                </div>
                <div className="boleto-campo-bloco">
                  <span className="boleto-label-txt">Data Processamento</span>
                  <span>{boleto.dataEmissao.split("-").reverse().join("/")}</span>
                </div>
              </div>

              <div className="boleto-linha-campos">
                <div className="boleto-campo-bloco">
                  <span className="boleto-label-txt">Uso do Banco</span>
                  <span>{boleto.fatorVencimento}</span>
                </div>
                <div className="boleto-campo-bloco">
                  <span className="boleto-label-txt">Carteira</span>
                  <span>{boleto.beneficiario.carteira}</span>
                </div>
                <div className="boleto-campo-bloco">
                  <span className="boleto-label-txt">Espécie Moeda</span>
                  <span>R$</span>
                </div>
                <div className="boleto-campo-bloco">
                  <span className="boleto-label-txt">Quantidade</span>
                  <span>-</span>
                </div>
                <div className="boleto-campo-bloco">
                  <span className="boleto-label-txt">Valor Moeda</span>
                  <span>-</span>
                </div>
              </div>

              {/* Bloco de Instruções + Box Bolecode Pix */}
              <div className="boleto-instrucoes-e-pix">
                <div className="boleto-bloco-instrucoes">
                  <span className="boleto-label-txt">
                    Instruções de Responsabilidade do Beneficiário (Texto de responsabilidade da Guimarães Construtora)
                  </span>
                  <ul>
                    {boleto.instrucoes.map((instrucao: string, _idx: number) => (
                      <li key={instrucao}>{instrucao}</li>
                    ))}
                  </ul>
                </div>

                {/* Box de Pagamento Instantâneo Pix (Bolecode) */}
                <div className="boleto-box-pix">
                  <div className="boleto-pix-header">
                    <span className="tag-pix">PIX / BOLECODE</span>
                    <span className="pix-titulo">Pague com Pix</span>
                  </div>
                  <div className="boleto-pix-corpo">
                    {/* QR Code gerador via API segura ou SVG */}
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(boleto.pixCopiaECola)}`}
                      alt="QR Code Pix do Boleto"
                      className="boleto-qr-img"
                    />
                    <div className="boleto-pix-info">
                      <span className="pix-sub">Liquidação instantânea</span>
                      <p>Aponte o app do seu banco para o QR Code para pagar pelo Pix em segundos.</p>
                      <button
                        type="button"
                        className="btn-copiar-pix-mini"
                        onClick={() => copiarTexto(boleto.pixCopiaECola, "pix")}
                      >
                        {copiadoPix ? "Copiado!" : "Copiar Pix"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Coluna Direita (Valores e Vencimento) */}
            <div className="boleto-col-direita">
              <div className="boleto-campo-lateral">
                <span className="boleto-label-txt">Vencimento</span>
                <strong>{boleto.dataVencimento.split("-").reverse().join("/")}</strong>
              </div>
              <div className="boleto-campo-lateral">
                <span className="boleto-label-txt">Agência / Código Beneficiário</span>
                <span>
                  {boleto.beneficiario.agencia} / {boleto.beneficiario.codigoCedente || boleto.beneficiario.conta}
                </span>
              </div>
              <div className="boleto-campo-lateral">
                <span className="boleto-label-txt">Nosso Número</span>
                <span>{boleto.nossoNumeroFormatado}</span>
              </div>
              <div className="boleto-campo-lateral destaque-lateral">
                <span className="boleto-label-txt">(=) Valor do Documento</span>
                <strong>{boleto.valorFormatado}</strong>
              </div>
              <div className="boleto-campo-lateral">
                <span className="boleto-label-txt">(-) Desconto / Abatimento</span>
                <span>-</span>
              </div>
              <div className="boleto-campo-lateral">
                <span className="boleto-label-txt">(+) Juros / Multa</span>
                <span>-</span>
              </div>
              <div className="boleto-campo-lateral">
                <span className="boleto-label-txt">(=) Valor Cobrado</span>
                <span>-</span>
              </div>
            </div>
          </div>

          {/* Dados do Pagador */}
          <div className="boleto-dados-pagador-final">
            <span className="boleto-label-txt">Pagador:</span>
            <strong>{boleto.pagador.nome}</strong> · CPF/CNPJ: {boleto.pagador.cpfCnpj}
            <div className="boleto-subtexto">
              Endereço: {boleto.pagador.endereco} - {boleto.pagador.cidade}/{boleto.pagador.uf} - CEP{" "}
              {boleto.pagador.cep}
            </div>
          </div>

          {/* Código de Barras Interleaved 2 of 5 Febraban (SVG Vetorial) */}
          <div className="boleto-codigo-barras-area">
            <div
              className="boleto-svg-container" // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG Febraban vetorial seguro
              dangerouslySetInnerHTML={{ __html: boleto.svgCodigoBarras }}
            />
            <div className="boleto-autenticacao-texto">Autenticação Mecânica / Ficha de Compensação Febraban</div>
          </div>
        </section>
      </div>

      <style>{`
        .boleto-modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(15, 23, 42, 0.75);
          backdrop-filter: blur(4px);
          z-index: 9999;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 24px 16px;
        }

        .boleto-barra-acoes {
          width: 100%;
          max-width: 860px;
          background: #1E293B;
          color: #F8FAFC;
          padding: 12px 20px;
          border-radius: 12px 12px 0 0;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
        }

        .boleto-acoes-info {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 0.9rem;
        }

        .boleto-tag-banco {
          background: #3B82F6;
          color: #FFF;
          font-weight: 700;
          font-size: 0.75rem;
          padding: 3px 8px;
          border-radius: 6px;
        }

        .boleto-tag-tipo {
          background: #334155;
          color: #94A3B8;
          font-size: 0.75rem;
          padding: 3px 8px;
          border-radius: 6px;
        }

        .boleto-botoes-grupo {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .boleto-btn-acao {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          border-radius: 8px;
          font-size: 0.825rem;
          font-weight: 600;
          cursor: pointer;
          border: none;
          text-decoration: none;
          transition: all 0.2s ease;
        }

        .boleto-btn-acao.primario {
          background: #10B981;
          color: #FFF;
        }
        .boleto-btn-acao.primario:hover {
          background: #059669;
        }

        .boleto-btn-acao.sec {
          background: #334155;
          color: #F1F5F9;
        }
        .boleto-btn-acao.sec:hover {
          background: #475569;
        }

        .boleto-btn-acao.whatsapp {
          background: #25D366;
          color: #FFF;
        }
        .boleto-btn-acao.whatsapp:hover {
          background: #1EBE5D;
        }

        .boleto-btn-fechar {
          background: transparent;
          border: none;
          color: #94A3B8;
          cursor: pointer;
          padding: 6px;
          display: flex;
          align-items: center;
        }
        .boleto-btn-fechar:hover {
          color: #FFF;
        }

        /* Folha A4 do Boleto */
        .boleto-a4-folha {
          width: 100%;
          max-width: 860px;
          background: #FFFFFF;
          color: #000000;
          padding: 32px 36px;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 11px;
          line-height: 1.25;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
          border-radius: 0 0 12px 12px;
          margin-bottom: 30px;
        }

        .boleto-topo-banco {
          display: flex;
          align-items: flex-end;
          border-bottom: 2px solid #000;
          padding-bottom: 4px;
          margin-bottom: 8px;
        }

        .boleto-banco-nome-bloco {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-right: 16px;
          border-right: 2px solid #000;
        }

        .boleto-logo-texto {
          font-size: 16px;
          font-weight: 900;
          letter-spacing: -0.5px;
        }

        .boleto-cod-banco {
          font-size: 18px;
          font-weight: 900;
        }

        .boleto-linha-dig-recibo {
          padding-left: 14px;
          font-weight: 700;
          color: #475569;
          font-size: 11px;
        }

        .boleto-linha-digitavel-oficial {
          flex: 1;
          text-align: right;
          font-size: 13px;
          font-family: monospace;
          letter-spacing: 0.5px;
        }

        .boleto-tabela-dados {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 12px;
        }

        .boleto-tabela-dados td {
          border: 1px solid #CBD5E1;
          padding: 4px 8px;
          vertical-align: top;
        }

        .boleto-tabela-dados .boleto-label-txt,
        .boleto-campo-bloco .boleto-label-txt,
        .boleto-campo-lateral .boleto-label-txt,
        .boleto-dados-pagador-final .boleto-label-txt,
        .boleto-bloco-instrucoes .boleto-label-txt {
          display: block;
          font-size: 8.5px;
          color: #64748B;
          text-transform: uppercase;
          font-weight: 700;
          margin-bottom: 2px;
        }

        .boleto-subtexto {
          font-size: 9.5px;
          color: #475569;
          margin-top: 2px;
        }

        .destaque-vencimento {
          color: #B91C1C;
          font-size: 13px;
        }

        .destaque-valor {
          font-size: 13px;
          color: #047857;
        }

        /* Linha de corte */
        .boleto-linha-corte {
          margin: 18px 0;
          text-align: center;
          font-size: 9px;
          color: #94A3B8;
        }
        .boleto-linha-corte .pontilhado {
          border-top: 1px dashed #64748B;
          margin-top: 4px;
        }

        /* Ficha de Compensação */
        .boleto-grid-compensacao {
          display: flex;
          border: 1px solid #000;
          margin-bottom: 6px;
        }

        .boleto-col-esquerda {
          flex: 3;
          border-right: 1px solid #000;
        }

        .boleto-col-direita {
          flex: 1.2;
          background: #FAFAFA;
        }

        .boleto-campo-bloco {
          border-bottom: 1px solid #CBD5E1;
          padding: 4px 6px;
          min-height: 28px;
        }

        .boleto-linha-campos {
          display: flex;
          border-bottom: 1px solid #CBD5E1;
        }
        .boleto-linha-campos .boleto-campo-bloco {
          flex: 1;
          border-bottom: none;
          border-right: 1px solid #CBD5E1;
        }
        .boleto-linha-campos .boleto-campo-bloco:last-child {
          border-right: none;
        }

        .boleto-campo-lateral {
          border-bottom: 1px solid #CBD5E1;
          padding: 4px 6px;
          text-align: right;
          min-height: 28px;
        }
        .boleto-campo-lateral:last-child {
          border-bottom: none;
        }
        .boleto-campo-lateral.destaque-lateral {
          background: #F0FDF4;
        }
        .boleto-campo-lateral.destaque-lateral strong {
          color: #047857;
          font-size: 12px;
        }

        /* Instruções e Pix */
        .boleto-instrucoes-e-pix {
          display: flex;
          padding: 6px;
          gap: 12px;
          min-height: 120px;
        }

        .boleto-bloco-instrucoes {
          flex: 2;
        }
        .boleto-bloco-instrucoes ul {
          margin: 4px 0 0;
          padding-left: 16px;
          font-size: 9.5px;
          line-height: 1.35;
          color: #1E293B;
        }

        /* Box Pix Bolecode */
        .boleto-box-pix {
          flex: 1.2;
          background: #F8FAFC;
          border: 1.5px solid #10B981;
          border-radius: 8px;
          padding: 8px;
        }

        .boleto-pix-header {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 6px;
        }
        .tag-pix {
          background: #10B981;
          color: #FFF;
          font-size: 8px;
          font-weight: 800;
          padding: 2px 4px;
          border-radius: 3px;
        }
        .pix-titulo {
          font-weight: 700;
          font-size: 10px;
          color: #065F46;
        }

        .boleto-pix-corpo {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .boleto-qr-img {
          width: 82px;
          height: 82px;
          border-radius: 4px;
          background: #FFF;
          padding: 2px;
          border: 1px solid #E2E8F0;
        }

        .boleto-pix-info {
          font-size: 8.5px;
          color: #475569;
        }
        .boleto-pix-info .pix-sub {
          font-weight: 700;
          color: #059669;
          display: block;
        }
        .boleto-pix-info p {
          margin: 2px 0 4px;
          line-height: 1.2;
        }

        .btn-copiar-pix-mini {
          background: #059669;
          color: #FFF;
          border: none;
          border-radius: 4px;
          padding: 3px 8px;
          font-size: 8px;
          font-weight: 700;
          cursor: pointer;
        }

        /* Dados Pagador Final */
        .boleto-dados-pagador-final {
          border: 1px solid #000;
          border-top: none;
          padding: 6px;
          margin-bottom: 12px;
        }

        /* Código de barras */
        .boleto-codigo-barras-area {
          padding-top: 6px;
        }
        .boleto-svg-container {
          width: 100%;
          max-width: 520px;
          height: 56px;
        }
        .boleto-autenticacao-texto {
          font-size: 9px;
          color: #64748B;
          text-align: right;
          margin-top: 4px;
        }

        /* Regras de Impressão */
        @media print {
          body * {
            visibility: hidden;
          }
          .boleto-modal-overlay,
          .boleto-modal-overlay * {
            visibility: visible;
          }
          .boleto-modal-overlay {
            position: absolute;
            left: 0;
            top: 0;
            background: #FFF !important;
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
          }
          .no-print {
            display: none !important;
          }
          .boleto-a4-folha {
            box-shadow: none !important;
            padding: 10mm 15mm !important;
            max-width: 100% !important;
            width: 100% !important;
          }
        }
      `}</style>
    </div>
  );
}
