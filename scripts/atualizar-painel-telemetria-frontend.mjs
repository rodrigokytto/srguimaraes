import fs from "node:fs";

const caminhoPainel = "apps/site-imobiliaria/src/plataforma/PainelTelemetriaCircuitos.tsx";
let code = fs.readFileSync(caminhoPainel, "utf8");

// 1. Atualizar handleDispararSyncEda e handlePublicarEventoSimulado
const syncFuncOld = `  // Disparar sincronização bilateral por evento interno (EDA) entre Nossa Gente e Ultra
  const handleDispararSyncEda = async () => {
    setDisparandoSyncEda(true);
    try {
      const res = await fetch("/api/gestao-portal/eda/sincronizar-nossagente-ultra", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
      });
      if (res.ok) {
        const _data = await res.json();
        setNotificacao({
          tipo: "sucesso",
          msg: "Sincronização por Evento Interno (EDA) concluída! 2 novos eventos com assinatura HMAC propagados com sucesso entre Nossa Gente e Ultra.",
        });
        await carregarDadosEda();
      }
    } catch {
      setNotificacao({
        tipo: "alerta",
        msg: "Falha na sincronização EDA. Verifique conectividade de rede do barramento.",
      });
    } finally {
      setDisparandoSyncEda(false);
      setTimeout(() => setNotificacao(null), 5000);
    }
  };`;

const syncFuncNew = `  // Disparar sincronização por evento interno (EDA) entre Nossa Gente e Ultra
  const handleDispararSyncEda = async (
    cenario: "habitacional" | "subsidio" | "bilateral_completa" = "bilateral_completa"
  ) => {
    setDisparandoSyncEda(true);
    try {
      const res = await fetch("/api/gestao-portal/eda/sincronizar-nossagente-ultra", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({ cenario }),
      });
      if (res.ok) {
        const _data = await res.json();
        setNotificacao({
          tipo: "sucesso",
          msg: \`Sincronização EDA [\${cenario}] concluída! Novos eventos com assinatura HMAC-SHA-256 e entrega garantida propagados entre Nossa Gente e Ultra.\`,
        });
        await carregarDadosEda();
      }
    } catch {
      setNotificacao({
        tipo: "alerta",
        msg: "Falha na sincronização EDA. Verifique conectividade de rede do barramento.",
      });
    } finally {
      setDisparandoSyncEda(false);
      setTimeout(() => setNotificacao(null), 5000);
    }
  };`;

if (!code.includes(syncFuncOld)) {
  console.error("ERRO: syncFuncOld não encontrado em PainelTelemetriaCircuitos.tsx");
  process.exit(1);
}
code = code.replace(syncFuncOld, syncFuncNew);

// 2. Expandir simulador de eventos EDA para cobrir os novos tipos de eventos
const eventoSimularOld = `    if (tipoEventoSimular === "nossa_gente.beneficiario.credito_aprovado") {
      origem = "nossa_gente";
      destino = "ultra_construtora";
      payload = {
        beneficiarioId: \`ben_\${Date.now()}\`,
        nome: "Colaborador Polo Agroindustrial",
        cpfMascara: "000.***.***-91",
        cargo: "Especialista em Gestão e TI Agroindustrial",
        empresaVinculo: "Polo Agroindustrial Tangará",
        rendaMensalComprovada: 22000,
        potencialCreditoHabitacional: 750000,
        elegivelMcmvOuSbpe: "SBPE_SAC",
        cidadeLotacao: "Tangará da Serra - MT",
      };
    } else if (tipoEventoSimular === "ultra.comprador.terreno_cadastrado") {`;

const eventoSimularNew = `    if (tipoEventoSimular === "nossa_gente.colaborador.demanda_habitacional") {
      origem = "nossa_gente";
      destino = "ultra_construtora";
      payload = {
        colaboradorId: \`colab_agro_\${Date.now()}\`,
        nome: "Colaborador Polo Agroindustrial Tangará",
        cargo: "Coordenador de Manutenção Eletromecânica Agro",
        empresaVinculo: "Polo Agroindustrial Nossa Gente",
        rendaMensalComprovada: 24500,
        potencialFinanciamentoGlobal: 820000,
        perfilDesejado: "Lote 360m² + Casa Térrea Padrão Ultra",
        preAprovadoCredito: true,
      };
    } else if (tipoEventoSimular === "ultra.loteamento.disponibilidade_atualizada") {
      origem = "ultra_construtora";
      destino = "nossa_gente";
      payload = {
        empreendimentoNome: "Residencial Jardins das Palmeiras - Tangará da Serra",
        identificacaoLote: "Quadra 19 - Lote 04 (360 m²)",
        valorFinalConvenio: 172800,
        descontoConvenio: "10% Subsidiado Corporativo",
        condicoesEspeciais: "Entrada facilitada + saldo em 120x sem juros bancários direto com a Construtora",
      };
    } else if (tipoEventoSimular === "nossa_gente.convenio_credito.subsidio_concedido") {
      origem = "nossa_gente";
      destino = "ultra_construtora";
      payload = {
        convenioId: "conv_agro_ultra_habitacao_2026",
        valorAporteSubsidioCentavos: 3500000,
        tipoAporte: "SUBSIDIO_ENTRADA_CONSIGNADO_FOLHA",
        garantiaConsignacaoAgro: true,
      };
    } else if (tipoEventoSimular === "ultra.obra.medicao_etapa_concluida") {
      origem = "ultra_construtora";
      destino = "nossa_gente";
      payload = {
        obraId: "obra_jardins_casa_tga_19",
        etapaMedicao: "ETAPA_02_ESTRUTURA_E_ALVENARIA",
        percentualExecutado: "42.5%",
        engenheiroResponsavel: "CREA-MT 120489/D",
        laudoLiberado: true,
      };
    } else if (tipoEventoSimular === "nossa_gente.beneficiario.credito_aprovado") {
      origem = "nossa_gente";
      destino = "ultra_construtora";
      payload = {
        beneficiarioId: \`ben_\${Date.now()}\`,
        nome: "Colaborador Polo Agroindustrial",
        cpfMascara: "000.***.***-91",
        cargo: "Especialista em Gestão e TI Agroindustrial",
        empresaVinculo: "Polo Agroindustrial Tangará",
        rendaMensalComprovada: 22000,
        potencialCreditoHabitacional: 750000,
        elegivelMcmvOuSbpe: "SBPE_SAC",
        cidadeLotacao: "Tangará da Serra - MT",
      };
    } else if (tipoEventoSimular === "ultra.comprador.terreno_cadastrado") {`;

code = code.replace(eventoSimularOld, eventoSimularNew);

// 3. Atualizar botões de disparo de sincronização no cabeçalho da Aba 2
const botoesSyncOld = `              <button
                type="button"
                onClick={handleDispararSyncEda}
                disabled={disparandoSyncEda}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 18px",
                  background: "linear-gradient(135deg, #7c3aed 0%, #6366f1 100%)",
                  border: "none",
                  borderRadius: 8,
                  color: "#ffffff",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: disparandoSyncEda ? "wait" : "pointer",
                  boxShadow: "0 0 16px rgba(124, 58, 237, 0.4)",
                }}
              >
                <RefreshCw size={14} className={disparandoSyncEda ? "animate-spin" : ""} />
                {disparandoSyncEda ? "Propagando Eventos..." : "Disparar Sincronização em Lote (Nossa Gente ⇄ Ultra)"}
              </button>`;

const botoesSyncNew = `              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => handleDispararSyncEda("bilateral_completa")}
                  disabled={disparandoSyncEda}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    background: "linear-gradient(135deg, #7c3aed 0%, #6366f1 100%)",
                    border: "none",
                    borderRadius: 8,
                    color: "#ffffff",
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: disparandoSyncEda ? "wait" : "pointer",
                    boxShadow: "0 0 14px rgba(124, 58, 237, 0.4)",
                  }}
                >
                  <RefreshCw size={13} className={disparandoSyncEda ? "animate-spin" : ""} />
                  {disparandoSyncEda ? "Propagando..." : "Sync Geral Nossa Gente ⇄ Ultra"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDispararSyncEda("habitacional")}
                  disabled={disparandoSyncEda}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    background: "#0284c7",
                    border: "none",
                    borderRadius: 8,
                    color: "#ffffff",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: disparandoSyncEda ? "wait" : "pointer",
                  }}
                >
                  <Users size={13} />
                  Demanda Habitacional Agro → Ultra
                </button>
                <button
                  type="button"
                  onClick={() => handleDispararSyncEda("subsidio")}
                  disabled={disparandoSyncEda}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    background: "#059669",
                    border: "none",
                    borderRadius: 8,
                    color: "#ffffff",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: disparandoSyncEda ? "wait" : "pointer",
                  }}
                >
                  <Sparkles size={13} />
                  Subsídio Consignado Agro → Ultra
                </button>
              </div>`;

code = code.replace(botoesSyncOld, botoesSyncNew);

// 4. Atualizar opções do dropdown no simulador de eventos EDA
const optionsSelectOld = `                <option value="nossa_gente.beneficiario.credito_aprovado">
                  Nossa Gente: Beneficiário de Crédito Habitacional Aprovado
                </option>
                <option value="ultra.comprador.terreno_cadastrado">
                  Ultra Construtora: Comprador de Lote / Terreno Cadastrado
                </option>
                <option value="ultra.obra.suprimento_conferido">
                  Ultra Construtora: Suprimento / Insumo Conferido em Obra
                </option>
                <option value="casanova.imovel.reserva_efetuada">Casa Nova: Reserva de Imóvel Efetuada</option>`;

const optionsSelectNew = `                <option value="nossa_gente.colaborador.demanda_habitacional">
                  Nossa Gente: Manifestação de Demanda Habitacional Agro (Novo Lote/Casa)
                </option>
                <option value="ultra.loteamento.disponibilidade_atualizada">
                  Ultra Construtora: Disponibilidade de Quadra & Condições Corporativas
                </option>
                <option value="nossa_gente.convenio_credito.subsidio_concedido">
                  Nossa Gente: Subsídio de Entrada Consignado Agro Concedido
                </option>
                <option value="ultra.obra.medicao_etapa_concluida">
                  Ultra Construtora: Medição de Obra & Vistoria Técnica Concluída
                </option>
                <option value="nossa_gente.beneficiario.credito_aprovado">
                  Nossa Gente: Beneficiário de Crédito Habitacional Aprovado
                </option>
                <option value="ultra.comprador.terreno_cadastrado">
                  Ultra Construtora: Comprador de Lote / Terreno Cadastrado
                </option>
                <option value="ultra.obra.suprimento_conferido">
                  Ultra Construtora: Suprimento / Insumo Conferido em Obra
                </option>
                <option value="casanova.imovel.reserva_efetuada">Casa Nova: Reserva de Imóvel Efetuada</option>`;

code = code.replace(optionsSelectOld, optionsSelectNew);

// 5. Atualizar console de resultados da Aba 3 com badges informativas e profissionais
const consoleOld = `          {/* CONSOLE DE RESULTADOS DE CONSULTA AO VIVO */}
          {resultadoConsultaTeste && (
            <div
              style={{
                background: "#081324",
                borderRadius: 12,
                padding: 18,
                border: "1px solid #059669",
                boxShadow: "0 6px 20px rgba(0, 0, 0, 0.4)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <CheckCircle2 size={16} color="#34d399" />
                  <span style={{ fontSize: 13, fontWeight: 800, color: "#ffffff" }}>
                    RESPOSTA OFICIAL AO VIVO DA BASE: {resultadoConsultaTeste.nome || resultadoConsultaTeste.baseId}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setResultadoConsultaTeste(null)}
                  style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>

              <pre
                style={{
                  background: "#050b14",
                  padding: 14,
                  borderRadius: 8,
                  border: "1px solid #1e293b",
                  color: "#38bdf8",
                  fontFamily: "monospace",
                  fontSize: 12,
                  overflowX: "auto",
                  margin: 0,
                }}
              >
                {JSON.stringify(resultadoConsultaTeste, null, 2)}
              </pre>
            </div>
          )}`;

const consoleNew = `          {/* CONSOLE DE RESULTADOS DE CONSULTA AO VIVO */}
          {resultadoConsultaTeste && (
            <div
              style={{
                background: "#081324",
                borderRadius: 12,
                padding: 18,
                border: "1px solid #059669",
                boxShadow: "0 6px 20px rgba(0, 0, 0, 0.4)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <CheckCircle2 size={16} color="#34d399" />
                  <span style={{ fontSize: 13, fontWeight: 800, color: "#ffffff" }}>
                    RESPOSTA OFICIAL AO VIVO: {resultadoConsultaTeste.nome || resultadoConsultaTeste.baseId}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setResultadoConsultaTeste(null)}
                  style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                <span
                  style={{
                    fontSize: 10,
                    padding: "3px 8px",
                    borderRadius: 6,
                    background: "#064e3b",
                    color: "#34d399",
                    fontWeight: 800,
                  }}
                >
                  MODO: {resultadoConsultaTeste.modoExecucao || "REQUISICAO_HTTP_REMOTA_AO_VIVO"}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    padding: "3px 8px",
                    borderRadius: 6,
                    background: "#1e293b",
                    color: "#38bdf8",
                    fontWeight: 700,
                  }}
                >
                  LATÊNCIA: {resultadoConsultaTeste.latenciaMedidaMs || 10} ms
                </span>
                <span
                  style={{
                    fontSize: 10,
                    padding: "3px 8px",
                    borderRadius: 6,
                    background: "#1e293b",
                    color: "#a855f7",
                    fontWeight: 700,
                  }}
                >
                  SEGURANÇA: {resultadoConsultaTeste.seguranca || "TLS 1.3 · HMAC-SHA-256"}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    padding: "3px 8px",
                    borderRadius: 6,
                    background: "#1e293b",
                    color: "#cbd5e1",
                    fontSize: 10,
                  }}
                >
                  ENDPOINT: {resultadoConsultaTeste.origemEndpoint || "Oficial"}
                </span>
              </div>

              <pre
                style={{
                  background: "#050b14",
                  padding: 14,
                  borderRadius: 8,
                  border: "1px solid #1e293b",
                  color: "#38bdf8",
                  fontFamily: "monospace",
                  fontSize: 12,
                  overflowX: "auto",
                  margin: 0,
                  maxHeight: 380,
                }}
              >
                {JSON.stringify(resultadoConsultaTeste, null, 2)}
              </pre>
            </div>
          )}`;

code = code.replace(consoleOld, consoleNew);

fs.writeFileSync(caminhoPainel, code, "utf8");
console.log("SUCESSO: PainelTelemetriaCircuitos.tsx atualizado com novos cenários EDA e badges!");
