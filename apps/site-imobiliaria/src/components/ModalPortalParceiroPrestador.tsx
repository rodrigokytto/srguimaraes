import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Boxes,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  DollarSign,
  ExternalLink,
  FileCheck2,
  HardHat,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  PackagePlus,
  Percent,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { entrarNoPainel } from "../lib/api";
import {
  consultarEstoquePorFotoIa,
  consultarEstoquePorTextoOuSku,
  formatarMensagemWhatsappEstoque,
  type ItemEstoqueAlmoxarifado,
} from "../lib/catalogoEstoqueMateriais";
import {
  AGENDA_EQUIPE_ADMIN_INICIAL,
  aceitarOrdemServico,
  adicionarPecaNaOrdem,
  atualizarStatusOrdemServico,
  autenticarUsuarioPortal,
  calcularFaturamentoParceiro,
  carregarHistoricoMensalParceiro,
  carregarOrdensDisponiveisMural,
  carregarOrdensDoParceiro,
  carregarParceirosPrestadores,
  carregarTodasOrdensParceiros,
  carregarValesParceiro,
  devolverPecaAlmoxarifado,
  encerrarSessaoPortal,
  finalizarOrdemComLaudo,
  type ItemAgendaAdmin,
  type MesHistoricoFaturamento,
  type OrdemServicoParceiro,
  obterSessaoPortal,
  type PecaRetiradaAlmoxarifado,
  type SessaoUsuarioPortal,
  solicitarValeAdiantamento,
  type ValeAdiantamentoParceiro,
} from "../lib/parceirosPrestadoresStorage";

interface ModalPortalParceiroPrestadorProps {
  aberto: boolean;
  aoFechar: () => void;
  aoAbrirCadastro?: () => void;
}

function reais(v: number): string {
  return `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function ModalPortalParceiroPrestador({
  aberto,
  aoFechar,
  aoAbrirCadastro,
}: ModalPortalParceiroPrestadorProps) {
  // Sessão atual (null = tela de login)
  const [sessao, setSessao] = useState<SessaoUsuarioPortal | null>(() => obterSessaoPortal());

  // Campos do formulário de login
  const [loginCelular, setLoginCelular] = useState("");
  const [loginSenha, setLoginSenha] = useState("");
  const [erroLogin, setErroLogin] = useState<string | null>(null);

  // Aba ativa do portal prestador
  const [abaAtiva, setAbaAtiva] = useState<
    "minhas_os" | "pecas_almoxarifado" | "comissoes" | "historico_mensal" | "atendimentos" | "oportunidades"
  >("minhas_os");

  // Estados para Histórico Mensal & Vales (Padrão Barbearia Dino)
  const [reciboParaVisualizar, setReciboParaVisualizar] = useState<MesHistoricoFaturamento | null>(null);
  const [modalValeAberto, setModalValeAberto] = useState(false);
  const [valorValeInput, setValorValeInput] = useState("");
  const [motivoValeInput, setMotivoValeInput] = useState("");
  const [filtroPeriodoRapido, setFiltroPeriodoRapido] = useState<
    "tudo" | "mes" | "mes_anterior" | "quinzena_1" | "quinzena_2"
  >("mes");

  // Aba ativa do admin
  const [abaAdmin, setAbaAdmin] = useState<"agenda_equipe" | "prestadores" | "almoxarifado_geral" | "repasses_pix">(
    "agenda_equipe",
  );

  // Filtros
  const [filtroStatusOs, setFiltroStatusOs] = useState<string>("todas");
  const [buscaOs, setBuscaOs] = useState("");
  const [filtroBairroAgenda, setFiltroBairroAgenda] = useState<string>("todos");

  // Submodais operacionais
  const [modalRequisitarPeca, setModalRequisitarPeca] = useState<OrdemServicoParceiro | null>(null);
  const [modalFinalizarOs, setModalFinalizarOs] = useState<OrdemServicoParceiro | null>(null);
  const [laudoInput, setLaudoInput] = useState("");

  // Formulário de Requisição de Peça
  const [pecaDescricao, setPecaDescricao] = useState("");
  const [pecaCodigo, setPecaCodigo] = useState("");
  const [pecaQuantidade, setPecaQuantidade] = useState(1);
  const [pecaValorUnitario, setPecaValorUnitario] = useState(45.0);
  const [pecaUnidade, _setPecaUnidade] = useState("UN");

  // Toast Feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const exibirToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Versão dos dados para atualização reativa
  const [_versaoDados, setVersaoDados] = useState(1);
  const recarregar = () => setVersaoDados((v) => v + 1);

  // Lista geral de parceiros
  const parceiros = useMemo(() => carregarParceirosPrestadores(), []);

  // Parceiro logado caso a sessão seja de prestador
  const parceiroAtivo = useMemo(() => {
    if (sessao?.tipo !== "parceiro") return null;
    return parceiros.find((p) => p.id === sessao.parceiro?.id) || sessao.parceiro || null;
  }, [sessao, parceiros]);

  // Ordens do prestador logado
  const ordensPrestador = useMemo(() => {
    if (!parceiroAtivo) return [];
    return carregarOrdensDoParceiro(parceiroAtivo.id);
  }, [parceiroAtivo]);

  // Todas as ordens da empresa (para o Admin)
  const todasOrdens = useMemo(() => carregarTodasOrdensParceiros(), []);

  // Agenda completa do Admin
  const [agendaEquipe, _setAgendaEquipe] = useState<ItemAgendaAdmin[]>(AGENDA_EQUIPE_ADMIN_INICIAL);

  // Chamados abertos no mural
  const ordensDisponiveis = useMemo(() => carregarOrdensDisponiveisMural(), []);

  // Estados para Consulta de Estoque via WhatsApp & IA Vision
  // Estado do Modal de Explosão / Detalhamento em outra janela dos cards financeiros
  const [modalDrilldownFinanceiro, setModalDrilldownFinanceiro] = useState<"receber" | "pagar" | "saldo" | null>(null);

  const handleAbrirJanelaImpressao = (tipo: "receber" | "pagar" | "saldo") => {
    const w = window.open("", "_blank", "width=920,height=750");
    if (!w) return;
    const dataHora = new Date().toLocaleString("pt-BR");
    let titulo = "";
    let conteudo = "";

    if (tipo === "receber") {
      titulo = "EXTRATO DETALHADO · FATURAMENTO A RECEBER (MÃO DE OBRA)";
      conteudo = `
        <div class="kpi">
          <div class="kpi-card"><div class="label">Total Mão de Obra Bruta</div><div class="total" style="color:#166534">${reais(financeiro.totalReceberMaoDeObra)}</div></div>
          <div class="kpi-card"><div class="label">Comissão Líquida (${financeiro.percentualComissao}%)</div><div class="total" style="color:#15803d">${reais(financeiro.totalComissaoLiquida)}</div></div>
          <div class="kpi-card"><div class="label">Taxa Plataforma (10%)</div><div class="total" style="color:#64748b">${reais(financeiro.totalReceberMaoDeObra - financeiro.totalComissaoLiquida)}</div></div>
        </div>
        <table>
          <thead>
            <tr><th>Número OS</th><th>Cliente</th><th>Bairro</th><th>Serviço Realizado</th><th>Data</th><th>Bruto</th><th>Comissão Líquida</th><th>Status</th></tr>
          </thead>
          <tbody>
            ${ordensPrestador
              .map(
                (o) => `
              <tr>
                <td><strong>${o.numeroOs}</strong></td>
                <td>${o.clienteNome}</td>
                <td>${o.bairro}</td>
                <td>${o.descricaoServico}</td>
                <td>${o.dataAgendada} às ${o.horario}</td>
                <td><strong>${reais(o.valorMaoDeObra)}</strong></td>
                <td style="color:#16a34a; font-weight:bold;">${reais(o.comissaoLiquida || o.valorMaoDeObra * 0.9)}</td>
                <td>${o.status.toUpperCase()}</td>
              </tr>
            `,
              )
              .join("")}
          </tbody>
        </table>
        <p class="nota">Comissão calculada estritamente sobre a mão de obra. Repasse semanal efetuado toda sexta-feira via Pix.</p>
      `;
    } else if (tipo === "pagar") {
      titulo = "EXTRATO DETALHADO · DÉBITO DE PEÇAS E INSUMOS DO ALMOXARIFADO";
      conteudo = `
        <div class="kpi">
          <div class="kpi-card"><div class="label">Total a Pagar (Peças)</div><div class="total" style="color:#9a3412">${reais(financeiro.totalPagarPecas)}</div></div>
          <div class="kpi-card"><div class="label">Itens Retirados</div><div class="total">${financeiro.totalPecasRetiradas} itens</div></div>
          <div class="kpi-card"><div class="label">Modalidade de Custo</div><div class="total" style="color:#0284c7">Preço de Custo Guimarães Construtora</div></div>
        </div>
        <table>
          <thead>
            <tr><th>Código SKU</th><th>Descrição Técnica</th><th>OS Vinculada</th><th>Cliente</th><th>Data Retirada</th><th>Qtd</th><th>Valor Unitário</th><th>Total Débito</th></tr>
          </thead>
          <tbody>
            ${todasPecasRetiradasParceiro
              .map(
                ({ peca, numeroOs, clienteNome }) => `
              <tr>
                <td><strong>${peca.codigo}</strong></td>
                <td>${peca.descricao}</td>
                <td>${numeroOs}</td>
                <td>${clienteNome}</td>
                <td>${peca.retiradaEm}</td>
                <td>${peca.quantidade} ${peca.unidade}</td>
                <td>${reais(peca.valorUnitario)}</td>
                <td style="color:#b91c1c; font-weight:bold;">- ${reais(peca.valorTotal)}</td>
              </tr>
            `,
              )
              .join("")}
          </tbody>
        </table>
        <p class="nota">Insumos fornecidos a preço de custo pela Guimarães Construtora Tangará da Serra. Peças não utilizadas podem ser devolvidas com estorno imediato.</p>
      `;
    } else {
      titulo = "DEMONSTRATIVO DE CONCILIAÇÃO E SALDO LÍQUIDO SEMANAL VIA PIX";
      conteudo = `
        <div class="kpi">
          <div class="kpi-card"><div class="label">(+) Comissão Líquida Mão de Obra</div><div class="total" style="color:#16a34a">+ ${reais(financeiro.totalComissaoLiquida)}</div></div>
          <div class="kpi-card"><div class="label">(-) Débito Insumos Almoxarifado</div><div class="total" style="color:#dc2626">- ${reais(financeiro.totalPagarPecas)}</div></div>
          <div class="kpi-card"><div class="label">(=) Saldo Líquido da Rodada</div><div class="total" style="color:${financeiro.saldoLiquido >= 0 ? "#16a34a" : "#0284c7"}">${reais(financeiro.saldoLiquido)}</div></div>
        </div>
        <div class="box-info">
          <h3>Regra de Liquidação Semanal:</h3>
          <p>O repasse é liquidado semanalmente toda sexta-feira às 18h00 via Chave Pix cadastrada: <strong>${parceiroAtivo?.chavePix || parceiroAtivo?.whatsapp}</strong> (${parceiroAtivo?.tipoChavePix || "celular"}).</p>
          <p>Quando o saldo for transitório/devedor devido a retirada de insumos de alto valor, ele será automaticamente compensado com as próximas OS concluídas até a sexta-feira.</p>
        </div>
      `;
    }

    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${titulo}</title><style>
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; padding: 30px; color: #0f172a; margin: 0; }
      header { border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 20px; }
      h1 { font-size: 18px; color: #091e3a; margin: 0 0 6px; }
      .meta { font-size: 12px; color: #64748b; margin: 0; }
      .kpi { display: flex; gap: 14px; margin: 18px 0; }
      .kpi-card { flex: 1; padding: 12px 16px; border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc; }
      .label { font-size: 11px; text-transform: uppercase; font-weight: 700; color: #64748b; margin-bottom: 4px; }
      .total { font-size: 20px; font-weight: 900; }
      table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 12px; }
      th { background: #091e3a; color: #ffffff; padding: 8px 10px; text-align: left; font-weight: 700; }
      td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
      tr:nth-child(even) td { background: #f8fafc; }
      .nota { font-size: 11px; color: #64748b; margin-top: 14px; font-style: italic; }
      .box-info { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px; margin: 16px 0; }
      .box-info h3 { margin: 0 0 8px; font-size: 14px; color: #1e40af; }
      .box-info p { margin: 4px 0; font-size: 13px; color: #1e3a8a; }
      .btn-print { background: #0284c7; color: #ffffff; padding: 8px 16px; border: none; border-radius: 6px; font-weight: bold; cursor: pointer; margin-bottom: 16px; }
      @media print { .btn-print { display: none; } }
    </style></head><body>
      <button class="btn-print" onclick="window.print()">🖨️ Imprimir / Salvar Extrato PDF</button>
      <header>
        <h1>${titulo}</h1>
        <p class="meta">Prestador: <strong>${parceiroAtivo?.nomeCompleto}</strong> | Chave Pix: <strong>${parceiroAtivo?.chavePix}</strong> | Emitido em: ${dataHora} | Tangará da Serra - MT</p>
      </header>
      ${conteudo}
    </body></html>`);
    w.document.close();
  };

  const [buscaEstoqueTexto, setBuscaEstoqueTexto] = useState("");
  const [fotoSelecionadaNome, setFotoSelecionadaNome] = useState<string | null>(null);
  const [resultadoEstoqueIa, setResultadoEstoqueIa] = useState<{
    item: ItemEstoqueAlmoxarifado;
    confianca: number;
    metodo: "ia_vision" | "texto";
    caracteristicas: string[];
    msgWhatsapp: string;
  } | null>(null);
  const [copiouMsgWhats, setCopiouMsgWhats] = useState(false);
  const [modalReservarAberto, setModalReservarAberto] = useState(false);
  const [osSelecionadaParaReserva, setOsSelecionadaParaReserva] = useState("");
  const [qtdReserva, setQtdReserva] = useState(1);
  const [reservaConfirmadaMsg, setReservaConfirmadaMsg] = useState<string | null>(null);

  const handleConsultarEstoqueTexto = (texto: string) => {
    setBuscaEstoqueTexto(texto);
    if (!texto.trim()) {
      setResultadoEstoqueIa(null);
      return;
    }
    const res = consultarEstoquePorTextoOuSku(texto);
    if (res.encontrado && res.itens[0]) {
      const it = res.itens[0];
      const msg = formatarMensagemWhatsappEstoque(it, 94, sessao?.nome);
      setResultadoEstoqueIa({
        item: it,
        confianca: 94,
        metodo: "texto",
        caracteristicas: ["busca direta por termo / SKU"],
        msgWhatsapp: msg,
      });
    }
  };

  const handleConsultarEstoqueFoto = (nomeFoto: string, dica: string) => {
    setFotoSelecionadaNome(nomeFoto);
    const res = consultarEstoquePorFotoIa(nomeFoto, dica);
    const msg = formatarMensagemWhatsappEstoque(res.itemIdentificado, res.confiancaPercentual, sessao?.nome);
    setResultadoEstoqueIa({
      item: res.itemIdentificado,
      confianca: res.confiancaPercentual,
      metodo: "ia_vision",
      caracteristicas: res.caracteristicasDetectadas,
      msgWhatsapp: msg,
    });
  };

  const handleConfirmarReserva = () => {
    if (!resultadoEstoqueIa) return;
    const numOs = osSelecionadaParaReserva || ordensPrestador[0]?.numeroOs || "OS-2026-612";
    setReservaConfirmadaMsg(
      `Peça ${resultadoEstoqueIa.item.codigoSku} (${qtdReserva}x) reservada com sucesso para a ${numOs}! Retirada autorizada no Almoxarifado Central.`,
    );
    setTimeout(() => {
      setModalReservarAberto(false);
      setReservaConfirmadaMsg(null);
    }, 3000);
  };

  // Histórico Mensal dos últimos 6 meses (Padrão Dino Barbearia)
  const historicoMensal = useMemo(() => {
    if (!parceiroAtivo) return [];
    return carregarHistoricoMensalParceiro(parceiroAtivo.id);
  }, [parceiroAtivo]);

  // Vales e Adiantamentos do Parceiro
  const [vales, setVales] = useState<ValeAdiantamentoParceiro[]>([]);
  useMemo(() => {
    if (parceiroAtivo) {
      setVales(carregarValesParceiro(parceiroAtivo.id));
    }
  }, [parceiroAtivo]);

  // Indicadores financeiros do parceiro
  const financeiro = useMemo(() => {
    if (!parceiroAtivo) {
      return {
        totalReceberMaoDeObra: 0,
        totalComissaoLiquida: 0,
        totalTaxaPlataforma: 0,
        totalPagarPecas: 0,
        saldoLiquido: 0,
        totalOrdens: 0,
        ordensConcluidas: 0,
        ordensEmAndamento: 0,
        totalPecasRetiradas: 0,
        percentualComissao: 85,
      };
    }
    return calcularFaturamentoParceiro(parceiroAtivo.id);
  }, [parceiroAtivo]);

  // Filtragem de ordens do prestador
  const ordensFiltradas = useMemo(() => {
    return ordensPrestador.filter((os) => {
      const termo = buscaOs.toLowerCase().trim();
      const bateTexto =
        !termo ||
        os.numeroOs.toLowerCase().includes(termo) ||
        os.clienteNome.toLowerCase().includes(termo) ||
        os.bairro.toLowerCase().includes(termo) ||
        os.descricaoServico.toLowerCase().includes(termo);

      if (!bateTexto) return false;
      if (filtroStatusOs !== "todas" && os.status !== filtroStatusOs) return false;
      return true;
    });
  }, [ordensPrestador, buscaOs, filtroStatusOs]);

  // Filtragem da agenda do Admin por bairro
  const agendaFiltrada = useMemo(() => {
    if (filtroBairroAgenda === "todos") return agendaEquipe;
    return agendaEquipe.filter((a) => a.bairro.toLowerCase().includes(filtroBairroAgenda.toLowerCase()));
  }, [agendaEquipe, filtroBairroAgenda]);

  // Lista agregada de todas as peças retiradas pelo parceiro logado
  const todasPecasRetiradasParceiro = useMemo(() => {
    const lista: Array<{ peca: PecaRetiradaAlmoxarifado; numeroOs: string; clienteNome: string; bairro: string }> = [];
    for (const os of ordensPrestador) {
      for (const p of os.pecasRetiradas) {
        lista.push({ peca: p, numeroOs: os.numeroOs, clienteNome: os.clienteNome, bairro: os.bairro });
      }
    }
    return lista;
  }, [ordensPrestador]);

  // HANDLERS DE AUTENTICAÇÃO
  const handleSubmeterLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroLogin(null);
    if (!loginCelular.trim()) {
      setErroLogin("Informe o número do celular ou usuário.");
      return;
    }
    try {
      const resp = await entrarNoPainel(loginSenha, loginCelular);
      if (resp.perfil === "keyuser_resolve" || resp.destino === "/plataforma/resolve") {
        window.location.href = "/plataforma/resolve";
        return;
      }
      if (resp.destino) {
        window.location.href = resp.destino;
        return;
      }
    } catch {
      // fallback se credenciais não forem da API
    }
    const res = autenticarUsuarioPortal(loginCelular, loginSenha);
    if (!res) {
      setErroLogin(
        "O portal do parceiro usa o login da plataforma (/painel), liberado quando a equipe aprova o credenciamento.",
      );
      return;
    }
    setSessao(res);
    exibirToast(`Bem-vindo, ${res.nome}!`);
  };

  const handleEntrarAtalho = (_celularOuUser: string, _nomeLabel: string) => {
    setErroLogin("Atalhos de acesso foram removidos: entre pelo login da plataforma (/painel).");
  };

  const handleSair = () => {
    encerrarSessaoPortal();
    setSessao(null);
    setLoginCelular("");
    setLoginSenha("");
    exibirToast("Sessão finalizada.");
  };

  // HANDLERS OPERACIONAIS
  const handleAtualizarStatusOs = (
    osId: string,
    novoStatus: "em_deslocamento" | "em_andamento" | "aguardando_pecas" | "concluida" | "aberta_disponivel",
    msgSucesso: string,
  ) => {
    const atualizada = atualizarStatusOrdemServico(osId, novoStatus);
    if (atualizada) {
      recarregar();
      exibirToast(msgSucesso);
      const telDigits = atualizada.clienteTelefone.replace(/\D/g, "");
      if (telDigits.length >= 10) {
        fetch("/api/erp/resolve/whatsapp/enviar-confirmacao", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            osId: atualizada.id,
            numeroOs: atualizada.numeroOs,
            protocolo: atualizada.numeroOs,
            clienteNome: atualizada.clienteNome,
            telefone: telDigits.startsWith("55") ? telDigits : `55${telDigits}`,
            mensagem: `🛠️ *ATUALIZAÇÃO DE CHAMADO RESOLVE GUIMARÃES*\n\nOlá, *${atualizada.clienteNome}*!\nO técnico parceiro *${parceiroAtivo?.nomeCompleto || atualizada.tecnicoNome || "Resolve Guimarães"}* atualizou sua Ordem de Serviço *${atualizada.numeroOs}*:\n📌 *Status:* ${msgSucesso}\n📍 *Local:* ${atualizada.endereco} (${atualizada.bairro})\n🔍 *Acompanhe em tempo real:* https://guimaraes.kytto.com.br/loja-resolve?rastreio=${atualizada.numeroOs}`,
          }),
        }).catch(() => {});
      }
    }
  };

  const handleDevolverPeca = (osId: string, pecaId: string, codigoPeca: string, valorPeca: number) => {
    const devolveu = devolverPecaAlmoxarifado(osId, pecaId);
    if (devolveu) {
      recarregar();
      exibirToast(`Peça [${codigoPeca}] devolvida ao Almoxarifado Central! Débito de ${reais(valorPeca)} estornado.`);
    }
  };

  const handleAceitarOs = (osId: string) => {
    if (!parceiroAtivo) return;
    const ok = aceitarOrdemServico(osId, parceiroAtivo.id, parceiroAtivo.nomeCompleto);
    if (ok) {
      recarregar();
      exibirToast(`Ordem de serviço ${ok.numeroOs} aceita!`);
      setAbaAtiva("minhas_os");
    }
  };

  const handleSalvarPecaNaOs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalRequisitarPeca) return;
    if (!pecaDescricao.trim()) {
      alert("Informe a descrição do material.");
      return;
    }
    const cod = pecaCodigo.trim() || `MAT-${(Date.now() % 9000) + 1000}`;
    const valorTot = pecaQuantidade * pecaValorUnitario;

    adicionarPecaNaOrdem(modalRequisitarPeca.id, {
      codigo: cod,
      descricao: pecaDescricao.trim(),
      quantidade: pecaQuantidade,
      unidade: pecaUnidade,
      valorUnitario: pecaValorUnitario,
      valorTotal: valorTot,
      almoxarifado: "Almoxarifado Central Guimarães Tangará",
    });

    recarregar();
    exibirToast(`Peça adicionada! R$ ${valorTot.toFixed(2)} debitado do faturamento.`);
    setModalRequisitarPeca(null);
    setPecaDescricao("");
    setPecaCodigo("");
    setPecaQuantidade(1);
  };

  const handleSalvarFinalizacao = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalFinalizarOs) return;
    if (!laudoInput.trim()) {
      alert("Informe o laudo técnico do serviço executado.");
      return;
    }
    finalizarOrdemComLaudo(modalFinalizarOs.id, laudoInput.trim());
    recarregar();
    exibirToast(`OS ${modalFinalizarOs.numeroOs} concluída! Repasse liberado.`);
    setModalFinalizarOs(null);
    setLaudoInput("");
  };

  if (!aberto) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(10, 25, 47, 0.88)",
        backdropFilter: "blur(6px)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "16px",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "1160px",
          maxHeight: "95vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 65px rgba(0,0,0,0.45)",
          overflow: "hidden",
          border: "1px solid #cbd5e1",
        }}
      >
        {/* TOAST DE FEEDBACK */}
        {toastMsg && (
          <div
            style={{
              position: "absolute",
              top: "20px",
              right: "20px",
              zIndex: 10001,
              background: "#091e3a",
              color: "#38bdf8",
              border: "1px solid #38bdf8",
              padding: "12px 20px",
              borderRadius: "10px",
              boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
              fontSize: "13px",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <CheckCircle2 size={18} color="#22c55e" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* CABEÇALHO DO PORTAL */}
        <div
          style={{
            padding: "16px 24px",
            background: "linear-gradient(135deg, #091e3a 0%, #0d2b52 50%, #0369a1 100%)",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                background: "rgba(255,255,255,0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <HardHat size={26} color="#f59e0b" />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h2 style={{ fontSize: "18px", fontWeight: 900, margin: 0, color: "#ffffff" }}>
                  Portal do Prestador Parceiro · Resolve Guimarães
                </h2>
                <span
                  style={{
                    background: sessao?.tipo === "admin" ? "#b45309" : "#0284c7",
                    color: "#ffffff",
                    fontSize: "10px",
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: "6px",
                    textTransform: "uppercase",
                  }}
                >
                  {sessao?.tipo === "admin" ? "Coordenação Admin" : "Tangará da Serra · MT"}
                </span>
              </div>
              <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#FFF7ED" }}>
                Gestão integrada de Ordens de Serviço (OS), Faturamento a Receber, Débito de Peças e Agenda Completa
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <a
              href="/resolve/tecnico"
              style={{
                background: "rgba(16, 185, 129, 0.2)",
                border: "1px solid #34d399",
                color: "#ecfdf5",
                padding: "6px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 800,
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Smartphone size={14} /> App Mobile Campo
            </a>
            {sessao && (
              <button
                type="button"
                onClick={handleSair}
                style={{
                  background: "rgba(255,255,255,0.12)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  color: "#ffffff",
                  padding: "6px 12px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <LogOut size={14} /> Sair
              </button>
            )}

            <button
              type="button"
              onClick={aoFechar}
              style={{
                background: "rgba(255,255,255,0.12)",
                border: "none",
                color: "#ffffff",
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* CASO NÃO ESTEJA LOGADO: TELA DE LOGIN COM CELULAR E SENHA */}
        {/* ======================================================== */}
        {!sessao && (
          <div style={{ flex: 1, overflowY: "auto", padding: "36px 24px", background: "#f8fafc" }}>
            <div
              style={{
                maxWidth: "480px",
                margin: "0 auto",
                background: "#ffffff",
                borderRadius: "16px",
                border: "1px solid #e2e8f0",
                padding: "32px",
                boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
              }}
            >
              <div style={{ textAlign: "center", marginBottom: "24px" }}>
                <div
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "14px",
                    background: "#091e3a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 12px",
                  }}
                >
                  <Lock size={28} color="#38bdf8" />
                </div>
                <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}>
                  Acesso ao Portal Resolve
                </h3>
                <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
                  Área exclusiva para Prestadores Parceiros Homologados e Coordenação Técnica em Tangará da Serra (MT).
                </p>
              </div>

              {erroLogin && (
                <div
                  style={{
                    background: "#fee2e2",
                    border: "1px solid #fca5a5",
                    color: "#991b1b",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: 700,
                    marginBottom: "16px",
                  }}
                >
                  {erroLogin}
                </div>
              )}

              <form onSubmit={handleSubmeterLogin} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 800, color: "#334155" }}>
                    Número do Celular / WhatsApp ou Usuário *
                  </label>
                  <div style={{ position: "relative", marginTop: "6px" }}>
                    <Smartphone
                      size={16}
                      style={{
                        position: "absolute",
                        left: 12,
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "#94a3b8",
                      }}
                    />
                    <input
                      type="text"
                      required
                      placeholder="Ex: 65999881122 ou admin"
                      value={loginCelular}
                      onChange={(e) => setLoginCelular(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px 12px 10px 38px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
                        fontWeight: 700,
                        color: "#0f172a",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 800, color: "#334155" }}>Senha de Acesso *</label>
                  <div style={{ position: "relative", marginTop: "6px" }}>
                    <Lock
                      size={16}
                      style={{
                        position: "absolute",
                        left: 12,
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "#94a3b8",
                      }}
                    />
                    <input
                      type="password"
                      required
                      placeholder="Senha"
                      value={loginSenha}
                      onChange={(e) => setLoginSenha(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px 12px 10px 38px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
                        fontWeight: 700,
                        color: "#0f172a",
                      }}
                    />
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                    O acesso é o login da plataforma, liberado na aprovação do credenciamento.
                  </div>
                </div>

                <button
                  type="submit"
                  style={{
                    background: "linear-gradient(135deg, #091e3a, #0369a1)",
                    color: "#ffffff",
                    border: "none",
                    padding: "12px",
                    borderRadius: "8px",
                    fontSize: "14px",
                    fontWeight: 900,
                    cursor: "pointer",
                    boxShadow: "0 4px 14px rgba(9,30,58,0.25)",
                    marginTop: "6px",
                  }}
                >
                  Entrar no Portal
                </button>
              </form>

              {/* ATALHOS RÁPIDOS DE DEMONSTRAÇÃO E ACESSO */}
              <div style={{ marginTop: "24px", paddingTop: "20px", borderTop: "1px solid #f1f5f9" }}>
                <div
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    color: "#64748b",
                    textTransform: "uppercase",
                    marginBottom: "10px",
                    textAlign: "center",
                  }}
                >
                  Acesso Rápido de Demonstração (1 Clique):
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => handleEntrarAtalho("admin", "Admin")}
                    style={{
                      background: "#fffbeb",
                      border: "1px solid #fde68a",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      textAlign: "left",
                      fontSize: "12px",
                      fontWeight: 800,
                      color: "#92400e",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>👑 Admin · Coordenação Geral & Agenda Completa</span>
                    <span style={{ fontSize: "11px", color: "#b45309" }}>Entrar →</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEntrarAtalho("65999881122", "Marcos Vinicius")}
                    style={{
                      background: "#f0f9ff",
                      border: "1px solid #FED7AA",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      textAlign: "left",
                      fontSize: "12px",
                      fontWeight: 800,
                      color: "#0369a1",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>❄️ Marcos Vinicius · Climatização & Elétrica</span>
                    <span style={{ fontSize: "11px", color: "#0284c7" }}>Entrar →</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEntrarAtalho("65900000001", "Rodrigo Gonçalves")}
                    style={{
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      textAlign: "left",
                      fontSize: "12px",
                      fontWeight: 800,
                      color: "#166534",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>🚰 Rodrigo Gonçalves · Hidráulica & CFTV</span>
                    <span style={{ fontSize: "11px", color: "#16a34a" }}>Entrar →</span>
                  </button>
                </div>
              </div>

              {aoAbrirCadastro && (
                <div style={{ textAlign: "center", marginTop: "20px" }}>
                  <button
                    type="button"
                    onClick={() => {
                      aoFechar();
                      aoAbrirCadastro();
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#0284c7",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Ainda não é parceiro credenciado? <strong>Cadastre-se aqui</strong>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* CASO LOGADO COMO ADMIN: VISÃO GERAL & AGENDA COMPLETA */}
        {/* ======================================================== */}
        {sessao && sessao.tipo === "admin" && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {/* SUB-HEADER ADMIN */}
            <div
              style={{
                padding: "12px 24px",
                background: "#fef3c7",
                borderBottom: "1px solid #fde68a",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    background: "#b45309",
                    color: "#ffffff",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "3px 8px",
                    borderRadius: "4px",
                  }}
                >
                  ADMIN MASTER
                </span>
                <span style={{ fontSize: "13px", fontWeight: 800, color: "#92400e" }}>
                  Visão Global de Coordenação · Gestão de Toda a Equipe de Campo em Tangará da Serra
                </span>
              </div>

              <div style={{ fontSize: "12px", color: "#78350f" }}>
                {parceiros.length} prestadores homologados · {agendaEquipe.length} chamados na agenda hoje
              </div>
            </div>

            {/* ABAS DO ADMIN */}
            <div
              style={{
                padding: "0 24px",
                background: "#ffffff",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                gap: "20px",
                overflowX: "auto",
              }}
            >
              <button
                type="button"
                onClick={() => setAbaAdmin("agenda_equipe")}
                style={{
                  padding: "12px 4px",
                  border: "none",
                  background: "none",
                  color: abaAdmin === "agenda_equipe" ? "#b45309" : "#64748b",
                  fontWeight: 800,
                  fontSize: "13px",
                  borderBottom: abaAdmin === "agenda_equipe" ? "3px solid #b45309" : "3px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Calendar size={16} />
                <span>Agenda Completa da Equipe ({agendaEquipe.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAdmin("prestadores")}
                style={{
                  padding: "12px 4px",
                  border: "none",
                  background: "none",
                  color: abaAdmin === "prestadores" ? "#0284c7" : "#64748b",
                  fontWeight: 800,
                  fontSize: "13px",
                  borderBottom: abaAdmin === "prestadores" ? "3px solid #0284c7" : "3px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Users size={16} />
                <span>Prestadores Credenciados ({parceiros.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAdmin("almoxarifado_geral")}
                style={{
                  padding: "12px 4px",
                  border: "none",
                  background: "none",
                  color: abaAdmin === "almoxarifado_geral" ? "#ea580c" : "#64748b",
                  fontWeight: 800,
                  fontSize: "13px",
                  borderBottom: abaAdmin === "almoxarifado_geral" ? "3px solid #ea580c" : "3px solid transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Boxes size={16} />
                <span>Almoxarifado Central & Saídas de Peças</span>
              </button>
            </div>

            {/* CONTEÚDO DO ADMIN */}
            <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", background: "#f8fafc" }}>
              {/* ABA ADMIN: AGENDA COMPLETA */}
              {abaAdmin === "agenda_equipe" && (
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                      marginBottom: "16px",
                    }}
                  >
                    <div>
                      <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "0 0 2px" }}>
                        Escala e Cronograma Diário de Atendimentos
                      </h3>
                      <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                        Acompanhamento em tempo real das rotas, status de execução e técnicos em deslocamento por
                        Tangará da Serra.
                      </p>
                    </div>

                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      {["todos", "Centro", "Tarumã", "Europa", "Vila Alta", "Distrito"].map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setFiltroBairroAgenda(b)}
                          style={{
                            padding: "4px 10px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 700,
                            border: "1px solid",
                            borderColor: filtroBairroAgenda === b ? "#b45309" : "#cbd5e1",
                            background: filtroBairroAgenda === b ? "#b45309" : "#ffffff",
                            color: filtroBairroAgenda === b ? "#ffffff" : "#475569",
                            cursor: "pointer",
                          }}
                        >
                          {b === "todos" ? "Todos os Bairros" : b}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {agendaFiltrada.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          background: "#ffffff",
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          padding: "16px 20px",
                          boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "14px",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                          <div
                            style={{
                              background: "#091e3a",
                              color: "#38bdf8",
                              padding: "8px 12px",
                              borderRadius: "8px",
                              textAlign: "center",
                              minWidth: "70px",
                            }}
                          >
                            <div style={{ fontSize: "14px", fontWeight: 900 }}>{item.horario}</div>
                            <div style={{ fontSize: "10px", color: "#93c5fd" }}>{item.data}</div>
                          </div>

                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span style={{ fontSize: "12px", fontWeight: 800, color: "#0284c7" }}>
                                {item.numeroOs}
                              </span>
                              <span style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                                {item.clienteNome}
                              </span>
                              <span style={{ fontSize: "12px", color: "#64748b" }}>{item.clienteTelefone}</span>
                            </div>

                            <div style={{ fontSize: "12px", color: "#334155", margin: "3px 0", fontWeight: 600 }}>
                              {item.servico}
                            </div>

                            <div
                              style={{
                                fontSize: "11px",
                                color: "#64748b",
                                display: "flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <MapPin size={12} color="#0284c7" />
                              <span>
                                {item.endereco} · Bairro <strong>{item.bairro}</strong>
                              </span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>Técnico Designado:</div>
                            <div style={{ fontSize: "13px", fontWeight: 800, color: "#091e3a" }}>
                              {item.tecnicoDesignado}
                            </div>
                            <a
                              href={`https://wa.me/55${item.tecnicoCelular}?text=${encodeURIComponent(
                                `Olá ${item.tecnicoDesignado}! Coordenação Guimarães Construtora falando sobre o chamado ${item.numeroOs} agendado para ${item.horario}.`,
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                fontSize: "11px",
                                color: "#16a34a",
                                fontWeight: 700,
                                textDecoration: "none",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "3px",
                              }}
                            >
                              <MessageCircle size={12} /> WhatsApp Técnico
                            </a>
                          </div>

                          <div>
                            <span
                              style={{
                                display: "inline-block",
                                padding: "4px 10px",
                                borderRadius: "20px",
                                fontSize: "11px",
                                fontWeight: 800,
                                textTransform: "uppercase",
                                background:
                                  item.status === "concluido"
                                    ? "#dcfce7"
                                    : item.status === "em_execucao"
                                      ? "#FFF7ED"
                                      : item.status === "a_caminho"
                                        ? "#fef3c7"
                                        : "#f1f5f9",
                                color:
                                  item.status === "concluido"
                                    ? "#166534"
                                    : item.status === "em_execucao"
                                      ? "#0369a1"
                                      : item.status === "a_caminho"
                                        ? "#92400e"
                                        : "#475569",
                              }}
                            >
                              {item.status === "concluido"
                                ? "Concluído"
                                : item.status === "em_execucao"
                                  ? "Em Execução"
                                  : item.status === "a_caminho"
                                    ? "A Caminho"
                                    : "Agendado"}
                            </span>
                            <div
                              style={{
                                fontSize: "13px",
                                fontWeight: 900,
                                color: "#166534",
                                marginTop: "4px",
                                textAlign: "right",
                              }}
                            >
                              +{reais(item.valorMaoDeObra)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ABA ADMIN: PRESTADORES */}
              {abaAdmin === "prestadores" && (
                <div
                  style={{ background: "#ffffff", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                >
                  <h4 style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", margin: "0 0 12px" }}>
                    Rede de Prestadores Credenciados ({parceiros.length})
                  </h4>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                      gap: "12px",
                    }}
                  >
                    {parceiros.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          border: "1px solid #e2e8f0",
                          borderRadius: "10px",
                          padding: "14px",
                          background: "#f8fafc",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <div>
                            <div style={{ fontWeight: 800, color: "#0f172a" }}>{p.nomeCompleto}</div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              {p.protocolo} · {p.tipoPessoa.toUpperCase()}
                            </div>
                          </div>
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 800,
                              padding: "2px 6px",
                              borderRadius: "4px",
                              background: p.status === "homologado_ativo" ? "#dcfce7" : "#fef3c7",
                              color: p.status === "homologado_ativo" ? "#15803d" : "#b45309",
                            }}
                          >
                            {p.status === "homologado_ativo" ? "Ativo" : "Pendente"}
                          </span>
                        </div>

                        <div style={{ fontSize: "12px", color: "#334155", margin: "8px 0 4px" }}>
                          <strong>WhatsApp:</strong> {p.whatsapp}
                        </div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          Comissão: {p.percentualComissaoPrestador ?? 85}% | Crédito: R${" "}
                          {(p.limiteCreditoAlmoxarifado ?? 3000).toLocaleString("pt-BR")}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ABA ADMIN: ALMOXARIFADO GERAL */}
              {abaAdmin === "almoxarifado_geral" && (
                <div
                  style={{ background: "#ffffff", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                >
                  <h4 style={{ fontSize: "15px", fontWeight: 800, color: "#9a3412", margin: "0 0 12px" }}>
                    Saída Geral de Peças & Insumos no Almoxarifado Guimarães Tangará
                  </h4>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 16px" }}>
                    Todas as peças fornecidas para as ordens de serviço executadas pela rede de prestadores
                    credenciados.
                  </p>

                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                    <thead>
                      <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                        <th style={{ padding: "10px 14px", fontWeight: 800 }}>Código</th>
                        <th style={{ padding: "10px 14px", fontWeight: 800 }}>Material</th>
                        <th style={{ padding: "10px 14px", fontWeight: 800 }}>OS / Cliente</th>
                        <th style={{ padding: "10px 14px", fontWeight: 800 }}>Qtd</th>
                        <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right" }}>Valor Faturado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {todasOrdens.flatMap((o) =>
                        o.pecasRetiradas.map((p) => (
                          <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                            <td style={{ padding: "10px 14px", fontWeight: 800, color: "#091e3a" }}>{p.codigo}</td>
                            <td style={{ padding: "10px 14px" }}>{p.descricao}</td>
                            <td style={{ padding: "10px 14px", color: "#0284c7", fontWeight: 700 }}>
                              {o.numeroOs} ({o.clienteNome})
                            </td>
                            <td style={{ padding: "10px 14px" }}>
                              {p.quantidade} {p.unidade}
                            </td>
                            <td style={{ padding: "10px 14px", fontWeight: 800, color: "#b91c1c", textAlign: "right" }}>
                              {reais(p.valorTotal)}
                            </td>
                          </tr>
                        )),
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* CASO LOGADO COMO PRESTADOR HOMOLOGADO */}
        {/* ======================================================== */}
        {sessao && sessao.tipo === "parceiro" && parceiroAtivo && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
            {/* SUB-HEADER: DADOS DO PARCEIRO LOGADO */}
            <div
              style={{
                flexShrink: 0,
                padding: "10px 24px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "14px", fontWeight: 900, color: "#0f172a" }}>
                      {parceiroAtivo.nomeCompleto}
                    </span>
                    {parceiroAtivo.razaoSocial && (
                      <span style={{ fontSize: "12px", color: "#64748b" }}>({parceiroAtivo.razaoSocial})</span>
                    )}
                  </div>
                  <div style={{ fontSize: "11px", color: "#475569", marginTop: "2px" }}>
                    <strong>CPF/CNPJ:</strong> {parceiroAtivo.cpfCnpj} · <strong>WhatsApp:</strong>{" "}
                    <a
                      href={`https://wa.me/55${parceiroAtivo.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: "#16a34a", textDecoration: "none", fontWeight: 700 }}
                    >
                      {parceiroAtivo.whatsapp}
                    </a>{" "}
                    · <strong>Chave Pix:</strong> {parceiroAtivo.chavePix} ({parceiroAtivo.tipoChavePix})
                  </div>
                </div>

                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {parceiroAtivo.especialidades.slice(0, 2).map((esp) => (
                    <span
                      key={esp}
                      style={{
                        background: "#FFF7ED",
                        color: "#0369a1",
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "6px",
                      }}
                    >
                      {esp}
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    background: "#dcfce7",
                    color: "#166534",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "3px 10px",
                    borderRadius: "20px",
                  }}
                >
                  <ShieldCheck size={14} color="#16a34a" /> Homologado Ativo
                </span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    background: "#f1f5f9",
                    color: "#0f172a",
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: "6px",
                  }}
                >
                  Tangará da Serra · MT
                </span>
              </div>
            </div>

            {/* CARDS DE RESUMO FINANCEIRO INTERATIVOS (CLIQUE PARA EXPLODIR DETALHAMENTO EM OUTRA JANELA) */}
            <div
              style={{
                flexShrink: 0,
                padding: "10px 20px",
                background: "#ffffff",
                borderBottom: "1px solid #e2e8f0",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "12px",
              }}
            >
              {/* CARD 1: FATURAMENTO A RECEBER (INTERATIVO) */}
              {/* biome-ignore lint/a11y/useSemanticElements: card button */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setModalDrilldownFinanceiro("receber")}
                onKeyDown={(e) => e.key === "Enter" && setModalDrilldownFinanceiro("receber")}
                style={{
                  background: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)",
                  border: "1.5px solid #86efac",
                  borderRadius: "12px",
                  padding: "10px 16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  cursor: "pointer",
                  transition: "all 0.18s ease",
                  boxShadow: "0 2px 5px rgba(22, 163, 74, 0.08)",
                }}
                title="Clique para explodir o detalhamento em outra janela"
              >
                <div>
                  <div
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      color: "#166534",
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <ArrowUpRight size={15} color="#16a34a" />
                    <span>FATURAMENTO A RECEBER (MÃO DE OBRA)</span>
                  </div>
                  <div style={{ fontSize: "20px", fontWeight: 900, color: "#14532d", margin: "2px 0" }}>
                    {reais(financeiro.totalReceberMaoDeObra)}
                  </div>
                  <div style={{ fontSize: "11px", color: "#15803d" }}>
                    Comissão {financeiro.percentualComissao}% ({reais(financeiro.totalComissaoLiquida)} líquida)
                  </div>
                  <div
                    style={{
                      marginTop: "4px",
                      fontSize: "10px",
                      fontWeight: 800,
                      color: "#15803d",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      background: "#ffffff",
                      padding: "2px 8px",
                      borderRadius: "12px",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                    }}
                  >
                    <ExternalLink size={10} /> Explodir detalhamento ↗
                  </div>
                </div>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "8px",
                    background: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
                  }}
                >
                  <DollarSign size={20} color="#16a34a" />
                </div>
              </div>

              {/* CARD 2: FATURAMENTO A PAGAR (INTERATIVO) */}
              {/* biome-ignore lint/a11y/useSemanticElements: card button */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setModalDrilldownFinanceiro("pagar")}
                onKeyDown={(e) => e.key === "Enter" && setModalDrilldownFinanceiro("pagar")}
                style={{
                  background: "linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)",
                  border: "1.5px solid #fdba74",
                  borderRadius: "12px",
                  padding: "10px 16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  cursor: "pointer",
                  transition: "all 0.18s ease",
                  boxShadow: "0 2px 5px rgba(234, 88, 12, 0.08)",
                }}
                title="Clique para explodir o detalhamento em outra janela"
              >
                <div>
                  <div
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      color: "#9a3412",
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <ArrowDownRight size={15} color="#ea580c" />
                    <span>FATURAMENTO A PAGAR (PEÇAS)</span>
                  </div>
                  <div style={{ fontSize: "20px", fontWeight: 900, color: "#7c2d12", margin: "2px 0" }}>
                    {reais(financeiro.totalPagarPecas)}
                  </div>
                  <div style={{ fontSize: "11px", color: "#c2410c" }}>
                    Insumos retirados na Guimarães Construtora ({financeiro.totalPecasRetiradas} itens)
                  </div>
                  <div
                    style={{
                      marginTop: "4px",
                      fontSize: "10px",
                      fontWeight: 800,
                      color: "#c2410c",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      background: "#ffffff",
                      padding: "2px 8px",
                      borderRadius: "12px",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                    }}
                  >
                    <ExternalLink size={10} /> Explodir detalhamento ↗
                  </div>
                </div>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "8px",
                    background: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
                  }}
                >
                  <Boxes size={20} color="#ea580c" />
                </div>
              </div>

              {/* CARD 3: SALDO LÍQUIDO A RECEBER (INTERATIVO) */}
              {/* biome-ignore lint/a11y/useSemanticElements: card button */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setModalDrilldownFinanceiro("saldo")}
                onKeyDown={(e) => e.key === "Enter" && setModalDrilldownFinanceiro("saldo")}
                style={{
                  background: "linear-gradient(135deg, #f0f9ff 0%, #FFF7ED 100%)",
                  border: "1.5px solid #7dd3fc",
                  borderRadius: "12px",
                  padding: "10px 16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  cursor: "pointer",
                  transition: "all 0.18s ease",
                  boxShadow: "0 2px 5px rgba(2, 132, 199, 0.08)",
                }}
                title="Clique para explodir o detalhamento em outra janela"
              >
                <div>
                  <div
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      color: "#0369a1",
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <Receipt size={15} color="#0284c7" />
                    <span>SALDO LÍQUIDO A RECEBER</span>
                  </div>
                  <div style={{ fontSize: "20px", fontWeight: 900, color: "#0c4a6e", margin: "2px 0" }}>
                    {reais(financeiro.saldoLiquido)}
                  </div>
                  <div style={{ fontSize: "11px", color: "#0284c7" }}>Repasse via Pix semanal toda sexta-feira</div>
                  <div
                    style={{
                      marginTop: "4px",
                      fontSize: "10px",
                      fontWeight: 800,
                      color: "#0284c7",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      background: "#ffffff",
                      padding: "2px 8px",
                      borderRadius: "12px",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                    }}
                  >
                    <ExternalLink size={10} /> Explodir detalhamento ↗
                  </div>
                </div>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "8px",
                    background: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
                  }}
                >
                  <CheckCircle2 size={20} color="#0284c7" />
                </div>
              </div>
            </div>

            {/* ABAS DO PRESTADOR COM DESIGN ANTI-SOBREPOSIÇÃO E ALTURA RESILIENTE (NUNCA CORTA) */}
            <div
              style={{
                flexShrink: 0,
                minHeight: "60px",
                height: "60px",
                padding: "10px 20px",
                background: "#ffffff",
                borderBottom: "2px solid #e2e8f0",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                overflowX: "auto",
                overflowY: "hidden",
                whiteSpace: "nowrap",
                scrollbarWidth: "thin",
                scrollbarColor: "#cbd5e1 transparent",
                boxSizing: "border-box",
                position: "relative",
                zIndex: 10,
              }}
            >
              <button
                type="button"
                onClick={() => setAbaAtiva("minhas_os")}
                style={{
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  height: "38px",
                  padding: "0 12px",
                  border: "none",
                  background: abaAtiva === "minhas_os" ? "#eff6ff" : "transparent",
                  color: abaAtiva === "minhas_os" ? "#0284c7" : "#475569",
                  fontWeight: abaAtiva === "minhas_os" ? 800 : 600,
                  fontSize: "13px",
                  borderRadius: "8px",
                  boxShadow: abaAtiva === "minhas_os" ? "inset 0 0 0 1.5px #0284c7" : "none",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  transition: "all 0.15s ease",
                }}
              >
                <FileCheck2 size={16} />
                <span>Minhas Ordens de Serviço</span>
                <span
                  style={{
                    background: abaAtiva === "minhas_os" ? "#0284c7" : "#e2e8f0",
                    color: abaAtiva === "minhas_os" ? "#ffffff" : "#475569",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "1px 6px",
                    borderRadius: "10px",
                  }}
                >
                  {ordensPrestador.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAtiva("pecas_almoxarifado")}
                style={{
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  height: "38px",
                  padding: "0 12px",
                  border: "none",
                  background: abaAtiva === "pecas_almoxarifado" ? "#fff7ed" : "transparent",
                  color: abaAtiva === "pecas_almoxarifado" ? "#ea580c" : "#475569",
                  fontWeight: abaAtiva === "pecas_almoxarifado" ? 800 : 600,
                  fontSize: "13px",
                  borderRadius: "8px",
                  boxShadow: abaAtiva === "pecas_almoxarifado" ? "inset 0 0 0 1.5px #ea580c" : "none",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  transition: "all 0.15s ease",
                }}
              >
                <Boxes size={16} />
                <span>Peças Retiradas</span>
                <span
                  style={{
                    background: abaAtiva === "pecas_almoxarifado" ? "#ea580c" : "#e2e8f0",
                    color: abaAtiva === "pecas_almoxarifado" ? "#ffffff" : "#475569",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "1px 6px",
                    borderRadius: "10px",
                  }}
                >
                  {todasPecasRetiradasParceiro.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAtiva("comissoes")}
                style={{
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  height: "38px",
                  padding: "0 12px",
                  border: "none",
                  background: abaAtiva === "comissoes" ? "#eff6ff" : "transparent",
                  color: abaAtiva === "comissoes" ? "#0284c7" : "#475569",
                  fontWeight: abaAtiva === "comissoes" ? 800 : 600,
                  fontSize: "13px",
                  borderRadius: "8px",
                  boxShadow: abaAtiva === "comissoes" ? "inset 0 0 0 1.5px #0284c7" : "none",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  transition: "all 0.15s ease",
                }}
              >
                <Percent size={16} />
                <span>Comissões & Repasses Pix</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAtiva("historico_mensal")}
                style={{
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  height: "38px",
                  padding: "0 12px",
                  border: "none",
                  background: abaAtiva === "historico_mensal" ? "#eff6ff" : "transparent",
                  color: abaAtiva === "historico_mensal" ? "#0284c7" : "#475569",
                  fontWeight: abaAtiva === "historico_mensal" ? 800 : 600,
                  fontSize: "13px",
                  borderRadius: "8px",
                  boxShadow: abaAtiva === "historico_mensal" ? "inset 0 0 0 1.5px #0284c7" : "none",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  transition: "all 0.15s ease",
                }}
              >
                <TrendingUp size={16} />
                <span>📊 Faturamento Mensal & Metas</span>
                <span
                  style={{
                    background: abaAtiva === "historico_mensal" ? "#0284c7" : "#e2e8f0",
                    color: abaAtiva === "historico_mensal" ? "#ffffff" : "#475569",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "1px 6px",
                    borderRadius: "10px",
                  }}
                >
                  {historicoMensal.length}m
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAtiva("atendimentos")}
                style={{
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  height: "38px",
                  padding: "0 12px",
                  border: "none",
                  background: abaAtiva === "atendimentos" ? "#f0fdf4" : "transparent",
                  color: abaAtiva === "atendimentos" ? "#16a34a" : "#475569",
                  fontWeight: abaAtiva === "atendimentos" ? 800 : 600,
                  fontSize: "13px",
                  borderRadius: "8px",
                  boxShadow: abaAtiva === "atendimentos" ? "inset 0 0 0 1.5px #16a34a" : "none",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  transition: "all 0.15s ease",
                }}
              >
                <Star size={16} />
                <span>Atendimentos & Avaliações</span>
                <span
                  style={{
                    background: abaAtiva === "atendimentos" ? "#16a34a" : "#e2e8f0",
                    color: abaAtiva === "atendimentos" ? "#ffffff" : "#475569",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "1px 6px",
                    borderRadius: "10px",
                  }}
                >
                  4.9★
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAtiva("oportunidades")}
                style={{
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  height: "38px",
                  padding: "0 12px",
                  border: "none",
                  background: abaAtiva === "oportunidades" ? "#fffbeb" : "transparent",
                  color: abaAtiva === "oportunidades" ? "#d97706" : "#475569",
                  fontWeight: abaAtiva === "oportunidades" ? 800 : 600,
                  fontSize: "13px",
                  borderRadius: "8px",
                  boxShadow: abaAtiva === "oportunidades" ? "inset 0 0 0 1.5px #d97706" : "none",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  transition: "all 0.15s ease",
                }}
              >
                <Sparkles size={16} />
                <span>Chamados Disponíveis</span>
                <span
                  style={{
                    background: abaAtiva === "oportunidades" ? "#d97706" : "#e2e8f0",
                    color: abaAtiva === "oportunidades" ? "#ffffff" : "#475569",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "1px 6px",
                    borderRadius: "10px",
                  }}
                >
                  {ordensDisponiveis.length}
                </span>
              </button>
            </div>

            {/* CONTEÚDO PRINCIPAL DO PRESTADOR COM minHeight: 0 E overflowY: auto */}
            <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "20px 24px", background: "#f8fafc" }}>
              {/* ABA 1: MINHAS OS */}
              {abaAtiva === "minhas_os" && (
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                      marginBottom: "16px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1, minWidth: "260px" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          background: "#ffffff",
                          border: "1px solid #cbd5e1",
                          borderRadius: "8px",
                          padding: "6px 12px",
                          width: "100%",
                        }}
                      >
                        <Search size={16} color="#64748b" />
                        <input
                          type="text"
                          placeholder="Buscar por OS, cliente, bairro ou serviço..."
                          value={buscaOs}
                          onChange={(e) => setBuscaOs(e.target.value)}
                          style={{ border: "none", outline: "none", width: "100%", fontSize: "13px" }}
                        />
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "6px" }}>
                      {[
                        { rotulo: "Todas", valor: "todas" },
                        { rotulo: "Em Andamento", valor: "em_andamento" },
                        { rotulo: "Concluídas", valor: "concluida" },
                      ].map((f) => (
                        <button
                          key={f.valor}
                          type="button"
                          onClick={() => setFiltroStatusOs(f.valor)}
                          style={{
                            padding: "6px 12px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: 700,
                            border: "1px solid",
                            borderColor: filtroStatusOs === f.valor ? "#0284c7" : "#cbd5e1",
                            background: filtroStatusOs === f.valor ? "#0284c7" : "#ffffff",
                            color: filtroStatusOs === f.valor ? "#ffffff" : "#475569",
                            cursor: "pointer",
                          }}
                        >
                          {f.rotulo}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                    {ordensFiltradas.map((os) => {
                      const totalPecasOs = os.pecasRetiradas.reduce((acc, p) => acc + p.valorTotal, 0);
                      const comissaoLiq = (os.valorMaoDeObra * (parceiroAtivo.percentualComissaoPrestador ?? 85)) / 100;
                      const saldoLiqOs = comissaoLiq - totalPecasOs;

                      return (
                        <div
                          key={os.id}
                          style={{
                            background: "#ffffff",
                            borderRadius: "12px",
                            border: "1px solid #e2e8f0",
                            padding: "16px 20px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                              flexWrap: "wrap",
                              gap: "10px",
                              borderBottom: "1px solid #f1f5f9",
                              paddingBottom: "12px",
                              marginBottom: "12px",
                            }}
                          >
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <span
                                  style={{
                                    background: "#091e3a",
                                    color: "#38bdf8",
                                    fontSize: "12px",
                                    fontWeight: 900,
                                    padding: "3px 8px",
                                    borderRadius: "6px",
                                  }}
                                >
                                  {os.numeroOs}
                                </span>
                                <span style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                                  {os.clienteNome}
                                </span>
                                <span style={{ fontSize: "12px", color: "#64748b" }}>{os.clienteTelefone}</span>
                              </div>
                              <div
                                style={{
                                  fontSize: "12px",
                                  color: "#475569",
                                  marginTop: "4px",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                }}
                              >
                                <MapPin size={13} color="#0284c7" />
                                <span>
                                  {os.endereco} · Bairro <strong>{os.bairro}</strong> (Tangará da Serra)
                                </span>
                              </div>
                            </div>

                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span
                                style={{
                                  padding: "4px 10px",
                                  borderRadius: "20px",
                                  fontSize: "11px",
                                  fontWeight: 800,
                                  textTransform: "uppercase",
                                  background:
                                    os.status === "concluida"
                                      ? "#dcfce7"
                                      : os.status === "em_deslocamento"
                                        ? "#fef3c7"
                                        : os.status === "aguardando_pecas"
                                          ? "#ffedd5"
                                          : "#FFF7ED",
                                  color:
                                    os.status === "concluida"
                                      ? "#166534"
                                      : os.status === "em_deslocamento"
                                        ? "#92400e"
                                        : os.status === "aguardando_pecas"
                                          ? "#c2410c"
                                          : "#0369a1",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                {os.status === "concluida"
                                  ? "✓ Concluída & Faturada"
                                  : os.status === "em_deslocamento"
                                    ? "🚗 Viatura em Deslocamento"
                                    : os.status === "aguardando_pecas"
                                      ? "📦 Aguardando Peças"
                                      : "🔧 Em Execução Técnica"}
                              </span>
                              <span style={{ fontSize: "12px", color: "#64748b" }}>
                                {os.dataAgendada} às {os.horario}
                              </span>
                            </div>
                          </div>

                          <div style={{ fontSize: "13px", color: "#1e293b", marginBottom: "12px" }}>
                            <strong>Serviço:</strong> {os.descricaoServico}
                          </div>

                          {/* PEÇAS RETIRADAS NA GUIMARÃES */}
                          <div
                            style={{
                              background: "#fff7ed",
                              border: "1px solid #fdba74",
                              borderRadius: "8px",
                              padding: "10px 14px",
                              marginBottom: "12px",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: "6px",
                              }}
                            >
                              <span
                                style={{
                                  fontSize: "12px",
                                  fontWeight: 800,
                                  color: "#9a3412",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                }}
                              >
                                <Boxes size={14} color="#ea580c" /> Peças Retiradas no Almoxarifado Guimarães
                                Construtora (Débito do Prestador):
                              </span>
                              <span style={{ fontSize: "12px", fontWeight: 800, color: "#c2410c" }}>
                                Total Peças: {reais(totalPecasOs)}
                              </span>
                            </div>

                            {os.pecasRetiradas.length === 0 ? (
                              <div style={{ fontSize: "12px", color: "#64748b", fontStyle: "italic" }}>
                                Nenhuma peça retirada no almoxarifado para esta OS ainda.
                              </div>
                            ) : (
                              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                {os.pecasRetiradas.map((p) => (
                                  <div
                                    key={p.id}
                                    style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}
                                  >
                                    <span>
                                      <strong>[{p.codigo}]</strong> {p.descricao} ({p.quantidade} {p.unidade})
                                    </span>
                                    <span style={{ fontWeight: 800, color: "#b91c1c" }}>- {reais(p.valorTotal)}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* RODAPÉ OS */}
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              flexWrap: "wrap",
                              gap: "10px",
                              borderTop: "1px solid #f1f5f9",
                              paddingTop: "10px",
                            }}
                          >
                            <div style={{ display: "flex", gap: "14px", fontSize: "12px" }}>
                              <span>
                                Mão de Obra: <strong style={{ color: "#16a34a" }}>+{reais(os.valorMaoDeObra)}</strong>
                              </span>
                              <span>
                                Sua Comissão ({parceiroAtivo.percentualComissaoPrestador ?? 85}%):{" "}
                                <strong style={{ color: "#0284c7" }}>+{reais(comissaoLiq)}</strong>
                              </span>
                              <span>
                                Saldo Líquido OS: <strong style={{ color: "#0f172a" }}>={reais(saldoLiqOs)}</strong>
                              </span>
                            </div>

                            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
                              {os.status !== "concluida" && os.status !== "em_deslocamento" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAtualizarStatusOs(
                                      os.id,
                                      "em_deslocamento",
                                      `Viatura a caminho do endereço no bairro ${os.bairro} (Tangará da Serra)! WhatsApp enviado ao cliente.`,
                                    )
                                  }
                                  style={{
                                    background: "#fef3c7",
                                    color: "#92400e",
                                    border: "1px solid #fde68a",
                                    padding: "6px 10px",
                                    borderRadius: "6px",
                                    fontSize: "12px",
                                    fontWeight: 800,
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  🚗 Iniciar Deslocamento
                                </button>
                              )}

                              {os.status !== "concluida" && os.status !== "em_andamento" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAtualizarStatusOs(
                                      os.id,
                                      "em_andamento",
                                      "Início da execução técnica registrado no ERP Guimarães Construtora.",
                                    )
                                  }
                                  style={{
                                    background: "#FFF7ED",
                                    color: "#0369a1",
                                    border: "1px solid #FED7AA",
                                    padding: "6px 10px",
                                    borderRadius: "6px",
                                    fontSize: "12px",
                                    fontWeight: 800,
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  🔧 Iniciar Serviço
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setModalRequisitarPeca(os)}
                                style={{
                                  background: "#fff7ed",
                                  color: "#ea580c",
                                  border: "1px solid #fdba74",
                                  padding: "6px 10px",
                                  borderRadius: "6px",
                                  fontSize: "12px",
                                  fontWeight: 800,
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <PackagePlus size={14} /> + Peça Almoxarifado
                              </button>

                              {os.status !== "concluida" && (
                                <button
                                  type="button"
                                  onClick={() => setModalFinalizarOs(os)}
                                  style={{
                                    background: "#16a34a",
                                    color: "#ffffff",
                                    border: "none",
                                    padding: "6px 12px",
                                    borderRadius: "6px",
                                    fontSize: "12px",
                                    fontWeight: 800,
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  <CheckCircle2 size={14} /> Concluir OS
                                </button>
                              )}

                              <a
                                href={`https://wa.me/55${os.clienteTelefone.replace(/\D/g, "")}?text=${encodeURIComponent(
                                  `Olá ${os.clienteNome}! Aqui é o ${parceiroAtivo.nomeCompleto}, técnico parceiro da Guimarães Construtora Resolve em Tangará da Serra. Referente à sua OS ${os.numeroOs} de ${os.categoria} no bairro ${os.bairro}: tudo pronto para seu atendimento!`,
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  background: "#22c55e",
                                  color: "#ffffff",
                                  border: "none",
                                  padding: "6px 10px",
                                  borderRadius: "6px",
                                  fontSize: "12px",
                                  fontWeight: 700,
                                  textDecoration: "none",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <MessageCircle size={14} /> WhatsApp
                              </a>

                              <a
                                href={`https://maps.google.com/?q=${encodeURIComponent(`${os.endereco}, Tangará da Serra - MT`)}`}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  background: "#f1f5f9",
                                  color: "#334155",
                                  border: "1px solid #cbd5e1",
                                  padding: "6px 10px",
                                  borderRadius: "6px",
                                  fontSize: "12px",
                                  fontWeight: 700,
                                  textDecoration: "none",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <Navigation size={13} color="#0284c7" /> Rota GPS
                              </a>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ABA 2: PEÇAS & ALMOXARIFADO COM CONSULTA WHATSAPP & IA VISION */}
              {abaAtiva === "pecas_almoxarifado" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  {/* CARD 1: CONSULTA DE POSIÇÃO DE ESTOQUE VIA WHATSAPP & IA VISION */}
                  <div
                    style={{
                      background: "linear-gradient(135deg, #091e3a 0%, #0c2d5e 100%)",
                      color: "#ffffff",
                      padding: "20px",
                      borderRadius: "16px",
                      boxShadow: "0 10px 25px -5px rgba(9, 30, 58, 0.3)",
                      border: "1px solid #1e3a8a",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: "10px",
                        marginBottom: "14px",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                          <span
                            style={{
                              background: "#22c55e",
                              color: "#052e16",
                              padding: "3px 8px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 900,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Sparkles size={12} />
                            SERVIÇOS & MATERIAIS HOMOLOGADOS TGA
                          </span>
                          <span
                            style={{
                              background: "rgba(255, 255, 255, 0.15)",
                              color: "#93c5fd",
                              padding: "3px 8px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 800,
                            }}
                          >
                            WHATSAPP & IA VISION 24H
                          </span>
                        </div>
                        <h3 style={{ fontSize: "18px", fontWeight: 900, margin: 0, color: "#ffffff" }}>
                          Consulta de Posição de Estoque no Almoxarifado
                        </h3>
                        <p style={{ fontSize: "12px", color: "#cbd5e1", margin: "4px 0 0" }}>
                          Consulte saldos em tempo real por{" "}
                          <strong>texto, código SKU ou enviando a foto da peça pelo celular</strong> (motor integrado ao
                          WhatsApp oficial).
                        </p>
                      </div>

                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "11px", color: "#93c5fd" }}>Almoxarifado Central Tangará:</div>
                        <div style={{ fontSize: "12px", fontWeight: 800, color: "#ffffff" }}>
                          Av. Brasil, Centro · Viaturas de Plantão Ativas
                        </div>
                      </div>
                    </div>

                    {/* Botões de Fotos de Peças para Teste da IA Vision */}
                    <div style={{ marginBottom: "14px" }}>
                      <div
                        style={{
                          fontSize: "11px",
                          fontWeight: 800,
                          color: "#93c5fd",
                          marginBottom: "6px",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <Camera size={13} />
                        Simular envio de foto pelo WhatsApp do Parceiro (Identificação Automática por IA Vision):
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                        {[
                          {
                            nome: "foto_capacitor_bomba_35uf.png",
                            label: "📸 Foto: Capacitor 35µF Bomba Poço",
                            dica: "capacitor cilindro 35uf",
                          },
                          {
                            nome: "foto_fita_3m_scotch_autofusao.png",
                            label: "📸 Foto: Fita 3M Scotch 23",
                            dica: "fita autofusao borracha 3m",
                          },
                          {
                            nome: "foto_disjuntor_schneider_32a.png",
                            label: "📸 Foto: Disjuntor DIN Schneider 32A",
                            dica: "disjuntor bipolar schneider",
                          },
                          {
                            nome: "foto_reparo_valvula_hydra_deca.png",
                            label: "📸 Foto: Cartucho Válvula Hydra Max",
                            dica: "reparo hydra max deca mola",
                          },
                          {
                            nome: "foto_pressurizador_rowa_tango.png",
                            label: "📸 Foto: Pressurizador Rowa Tango",
                            dica: "pressurizador rowa bomba bronze",
                          },
                        ].map((btn) => (
                          <button
                            key={btn.nome}
                            type="button"
                            onClick={() => handleConsultarEstoqueFoto(btn.nome, btn.dica)}
                            style={{
                              padding: "6px 10px",
                              borderRadius: "8px",
                              border:
                                fotoSelecionadaNome === btn.nome
                                  ? "2px solid #38bdf8"
                                  : "1px solid rgba(255, 255, 255, 0.2)",
                              background:
                                fotoSelecionadaNome === btn.nome
                                  ? "rgba(56, 189, 248, 0.25)"
                                  : "rgba(255, 255, 255, 0.08)",
                              color: "#ffffff",
                              fontSize: "11px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Barra de Busca Textual / SKU */}
                    <div style={{ display: "flex", gap: "8px" }}>
                      <div style={{ position: "relative", flex: 1 }}>
                        <Search size={16} color="#94a3b8" style={{ position: "absolute", left: "12px", top: "11px" }} />
                        <input
                          type="text"
                          value={buscaEstoqueTexto}
                          onChange={(e) => handleConsultarEstoqueTexto(e.target.value)}
                          placeholder="Ou digite o nome do material, marca ou código (Ex: MAT-CAP-35UF, pressurizador, tubo tigre, disjuntor...)"
                          style={{
                            width: "100%",
                            padding: "9px 12px 9px 36px",
                            borderRadius: "10px",
                            border: "1px solid #3b82f6",
                            background: "rgba(15, 23, 42, 0.8)",
                            color: "#ffffff",
                            fontSize: "13px",
                            boxSizing: "border-box",
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleConsultarEstoqueTexto(buscaEstoqueTexto || "capacitor")}
                        style={{
                          padding: "0 18px",
                          borderRadius: "10px",
                          border: "none",
                          background: "#0284c7",
                          color: "#ffffff",
                          fontSize: "13px",
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        Consultar
                      </button>
                    </div>

                    {/* CARD DO RESULTADO DA IA VISION / CONSULTA */}
                    {resultadoEstoqueIa && (
                      <div
                        style={{
                          marginTop: "16px",
                          background: "#ffffff",
                          color: "#0f172a",
                          borderRadius: "12px",
                          padding: "16px",
                          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            flexWrap: "wrap",
                            gap: "10px",
                            marginBottom: "12px",
                          }}
                        >
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                              <span
                                style={{
                                  background: "#dcfce7",
                                  color: "#15803d",
                                  padding: "3px 8px",
                                  borderRadius: "6px",
                                  fontSize: "11px",
                                  fontWeight: 800,
                                }}
                              >
                                ✓{" "}
                                {resultadoEstoqueIa.metodo === "ia_vision"
                                  ? `IA Vision: ${resultadoEstoqueIa.confianca}% de Precisão`
                                  : "Item Identificado no Estoque"}
                              </span>
                              <span
                                style={{
                                  background: "#f1f5f9",
                                  color: "#475569",
                                  padding: "3px 8px",
                                  borderRadius: "6px",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                }}
                              >
                                SKU: {resultadoEstoqueIa.item.codigoSku}
                              </span>
                            </div>
                            <h4 style={{ fontSize: "16px", fontWeight: 900, color: "#091e3a", margin: "2px 0 0" }}>
                              {resultadoEstoqueIa.item.nome}
                            </h4>
                            <div style={{ fontSize: "12px", color: "#64748b" }}>
                              Marca: <strong>{resultadoEstoqueIa.item.marca}</strong> · Categoria:{" "}
                              <strong>{resultadoEstoqueIa.item.categoria}</strong>
                            </div>
                          </div>

                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: "12px", color: "#64748b" }}>Preço Custo Prestador:</div>
                            <div style={{ fontSize: "20px", fontWeight: 900, color: "#16a34a" }}>
                              R$ {resultadoEstoqueIa.item.precoCustoParceiro.toFixed(2).replace(".", ",")}
                            </div>
                            <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                              Tabela Consumidor: R${" "}
                              {resultadoEstoqueIa.item.precoTabelaBalcao.toFixed(2).replace(".", ",")}
                            </div>
                          </div>
                        </div>

                        {/* Grade de Posição de Estoque */}
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                            gap: "10px",
                            marginBottom: "14px",
                          }}
                        >
                          <div
                            style={{
                              background: "#f0fdf4",
                              border: "1px solid #bbf7d0",
                              borderRadius: "8px",
                              padding: "10px",
                            }}
                          >
                            <div style={{ fontSize: "11px", color: "#166534", fontWeight: 700 }}>
                              Almoxarifado Central (Av. Brasil):
                            </div>
                            <div style={{ fontSize: "18px", fontWeight: 900, color: "#15803d" }}>
                              {resultadoEstoqueIa.item.saldoAlmoxarifadoCentral} {resultadoEstoqueIa.item.unidade}
                            </div>
                            <div style={{ fontSize: "10px", color: "#4ade80" }}>Pronta-retirada imediata</div>
                          </div>

                          <div
                            style={{
                              background: "#eff6ff",
                              border: "1px solid #bfdbfe",
                              borderRadius: "8px",
                              padding: "10px",
                            }}
                          >
                            <div style={{ fontSize: "11px", color: "#1e40af", fontWeight: 700 }}>
                              Viaturas de Plantão 24h:
                            </div>
                            <div style={{ fontSize: "18px", fontWeight: 900, color: "#1d4ed8" }}>
                              {resultadoEstoqueIa.item.saldoViaturaPlantao} {resultadoEstoqueIa.item.unidade}
                            </div>
                            <div style={{ fontSize: "10px", color: "#60a5fa" }}>Fiat Strada 01 e Fiorino 02</div>
                          </div>

                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #e2e8f0",
                              borderRadius: "8px",
                              padding: "10px",
                            }}
                          >
                            <div style={{ fontSize: "11px", color: "#475569", fontWeight: 700 }}>
                              Localização Física:
                            </div>
                            <div style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                              {resultadoEstoqueIa.item.localizacaoPrateleira}
                            </div>
                          </div>
                        </div>

                        {/* Prévia da Mensagem do WhatsApp */}
                        <div
                          style={{
                            background: "#f8fafc",
                            border: "1px dashed #cbd5e1",
                            borderRadius: "8px",
                            padding: "12px",
                            marginBottom: "12px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: "6px",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 800,
                                color: "#047857",
                                display: "flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <MessageCircle size={13} />
                              Mensagem enviada automaticamente pelo WhatsApp do Almoxarifado:
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(resultadoEstoqueIa.msgWhatsapp);
                                setCopiouMsgWhats(true);
                                setTimeout(() => setCopiouMsgWhats(false), 2000);
                              }}
                              style={{
                                border: "none",
                                background: copiouMsgWhats ? "#dcfce7" : "#e2e8f0",
                                color: copiouMsgWhats ? "#15803d" : "#475569",
                                fontSize: "11px",
                                fontWeight: 700,
                                padding: "4px 8px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              {copiouMsgWhats ? <Check size={12} /> : <Copy size={12} />}
                              {copiouMsgWhats ? "Copiado!" : "Copiar Texto WhatsApp"}
                            </button>
                          </div>
                          <pre
                            style={{
                              margin: 0,
                              fontSize: "11px",
                              color: "#334155",
                              whiteSpace: "pre-wrap",
                              fontFamily: "monospace",
                              maxHeight: "120px",
                              overflowY: "auto",
                            }}
                          >
                            {resultadoEstoqueIa.msgWhatsapp}
                          </pre>
                        </div>

                        {/* Botões de Ação */}
                        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                          <button
                            type="button"
                            onClick={() => setModalReservarAberto(true)}
                            style={{
                              padding: "9px 16px",
                              borderRadius: "8px",
                              border: "none",
                              background: "#0284c7",
                              color: "#ffffff",
                              fontSize: "12px",
                              fontWeight: 800,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                            }}
                          >
                            <PackagePlus size={14} />
                            Reservar Peça para Minha Ordem de Serviço
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* MODAL DE RESERVA DE PEÇA */}
                  {modalReservarAberto && resultadoEstoqueIa && (
                    <div
                      style={{
                        background: "#fef3c7",
                        border: "1px solid #fde68a",
                        borderRadius: "12px",
                        padding: "16px",
                      }}
                    >
                      <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#92400e", margin: "0 0 8px" }}>
                        Confirmar Reserva no Almoxarifado Central
                      </h4>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr 1fr",
                          gap: "10px",
                          marginBottom: "12px",
                        }}
                      >
                        <div>
                          <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#78350f" }}>
                            Item a Reservar:
                          </label>
                          <div style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a" }}>
                            {resultadoEstoqueIa.item.codigoSku}
                          </div>
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#78350f" }}>
                            Vincular à Ordem de Serviço:
                          </label>
                          <select
                            value={osSelecionadaParaReserva}
                            onChange={(e) => setOsSelecionadaParaReserva(e.target.value)}
                            style={{
                              width: "100%",
                              padding: "6px",
                              borderRadius: "6px",
                              border: "1px solid #d97706",
                              fontSize: "12px",
                            }}
                          >
                            {ordensPrestador.map((os) => (
                              <option key={os.id} value={os.numeroOs}>
                                {os.numeroOs} - {os.clienteNome} ({os.bairro})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#78350f" }}>
                            Quantidade:
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="10"
                            value={qtdReserva}
                            onChange={(e) => setQtdReserva(Number(e.target.value) || 1)}
                            style={{
                              width: "100%",
                              padding: "6px",
                              borderRadius: "6px",
                              border: "1px solid #d97706",
                              fontSize: "12px",
                            }}
                          />
                        </div>
                      </div>

                      {reservaConfirmadaMsg ? (
                        <div
                          style={{
                            background: "#dcfce7",
                            color: "#15803d",
                            padding: "8px 12px",
                            borderRadius: "8px",
                            fontSize: "12px",
                            fontWeight: 800,
                          }}
                        >
                          ✓ {reservaConfirmadaMsg}
                        </div>
                      ) : (
                        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                          <button
                            type="button"
                            onClick={() => setModalReservarAberto(false)}
                            style={{
                              padding: "8px 12px",
                              borderRadius: "6px",
                              border: "1px solid #cbd5e1",
                              background: "#ffffff",
                              fontSize: "12px",
                              cursor: "pointer",
                            }}
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={handleConfirmarReserva}
                            style={{
                              padding: "8px 16px",
                              borderRadius: "6px",
                              border: "none",
                              background: "#d97706",
                              color: "#ffffff",
                              fontSize: "12px",
                              fontWeight: 800,
                              cursor: "pointer",
                            }}
                          >
                            Confirmar Reserva & Sincronizar Evento Interno
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* CARD 2: PEÇAS RETIRADAS E HISTÓRICO */}
                  <div
                    style={{
                      background: "#ffffff",
                      padding: "16px",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "14px",
                      }}
                    >
                      <div>
                        <h4 style={{ fontSize: "15px", fontWeight: 800, color: "#9a3412", margin: 0 }}>
                          Peças & Insumos Retirados no Almoxarifado Guimarães Tangará
                        </h4>
                        <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0" }}>
                          Valores a preço de custo retirados na nossa loja, debitados automaticamente no repasse
                          semanal.
                        </p>
                      </div>
                      <div style={{ fontSize: "18px", fontWeight: 900, color: "#b91c1c" }}>
                        Total a Pagar: {reais(financeiro.totalPagarPecas)}
                      </div>
                    </div>

                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                      <thead>
                        <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                          <th style={{ padding: "10px 14px", fontWeight: 800 }}>Código</th>
                          <th style={{ padding: "10px 14px", fontWeight: 800 }}>Material</th>
                          <th style={{ padding: "10px 14px", fontWeight: 800 }}>OS Vinculada</th>
                          <th style={{ padding: "10px 14px", fontWeight: 800 }}>Data Retirada</th>
                          <th style={{ padding: "10px 14px", fontWeight: 800 }}>Qtd</th>
                          <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right" }}>Débito</th>
                          <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "center" }}>Ação</th>
                        </tr>
                      </thead>
                      <tbody>
                        {todasPecasRetiradasParceiro.map(({ peca, numeroOs, clienteNome }) => (
                          <tr key={peca.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                            <td style={{ padding: "10px 14px", fontWeight: 800, color: "#091e3a" }}>{peca.codigo}</td>
                            <td style={{ padding: "10px 14px" }}>{peca.descricao}</td>
                            <td style={{ padding: "10px 14px", color: "#0284c7", fontWeight: 700 }}>
                              {numeroOs} ({clienteNome})
                            </td>
                            <td style={{ padding: "10px 14px", color: "#64748b" }}>{peca.retiradaEm}</td>
                            <td style={{ padding: "10px 14px" }}>
                              {peca.quantidade} {peca.unidade}
                            </td>
                            <td style={{ padding: "10px 14px", fontWeight: 800, color: "#b91c1c", textAlign: "right" }}>
                              - {reais(peca.valorTotal)}
                            </td>
                            <td style={{ padding: "10px 14px", textAlign: "center" }}>
                              <button
                                type="button"
                                onClick={() => {
                                  const osAlvo = ordensPrestador.find((o) => o.numeroOs === numeroOs);
                                  if (osAlvo) {
                                    handleDevolverPeca(osAlvo.id, peca.id, peca.codigo, peca.valorTotal);
                                  } else {
                                    exibirToast(`Peça [${peca.codigo}] devolvida ao almoxarifado!`);
                                  }
                                }}
                                style={{
                                  padding: "4px 8px",
                                  borderRadius: "6px",
                                  border: "1px solid #fecaca",
                                  background: "#fef2f2",
                                  color: "#b91c1c",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "3px",
                                }}
                              >
                                <RotateCcw size={11} /> Devolver
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ABA 3: COMISSÕES & REPASSES */}
              {abaAtiva === "comissoes" && (
                <div
                  style={{ background: "#ffffff", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                >
                  <h4 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "0 0 6px" }}>
                    Regras de Comissão e Conciliação Semanal
                  </h4>
                  <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 16px" }}>
                    Seu percentual homologado na Guimarães Construtora Resolve é de{" "}
                    <strong>{parceiroAtivo.percentualComissaoPrestador ?? 85}% da mão de obra bruta</strong>.
                  </p>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: "12px",
                      background: "#f8fafc",
                      padding: "16px",
                      borderRadius: "10px",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>MÃO DE OBRA BRUTA</div>
                      <div style={{ fontSize: "18px", fontWeight: 800, color: "#16a34a" }}>
                        +{reais(financeiro.totalReceberMaoDeObra)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>
                        SUA COMISSÃO LÍQUIDA ({financeiro.percentualComissao}%)
                      </div>
                      <div style={{ fontSize: "18px", fontWeight: 800, color: "#0284c7" }}>
                        +{reais(financeiro.totalComissaoLiquida)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>DÉBITO PEÇAS ALMOXARIFADO</div>
                      <div style={{ fontSize: "18px", fontWeight: 800, color: "#dc2626" }}>
                        -{reais(financeiro.totalPagarPecas)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: "11px", color: "#0369a1", fontWeight: 800 }}>
                        VALOR LÍQUIDO DO REPASSE
                      </div>
                      <div style={{ fontSize: "20px", fontWeight: 900, color: "#091e3a" }}>
                        {reais(financeiro.saldoLiquido)}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: "16px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    <span style={{ fontSize: "12px", color: "#166534" }}>
                      Chave Pix: <strong>{parceiroAtivo.chavePix}</strong> ({parceiroAtivo.tipoChavePix}) · Repasse
                      semanal programado
                    </span>
                    <button
                      type="button"
                      onClick={() => exibirToast("Solicitação de adiantamento Pix enviada ao financeiro!")}
                      style={{
                        background: "#091e3a",
                        color: "#38bdf8",
                        border: "1px solid #38bdf8",
                        padding: "8px 16px",
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      <Send size={14} style={{ display: "inline", marginRight: 4 }} /> Solicitar Repasse Imediato no Pix
                    </button>
                  </div>
                </div>
              )}

              {/* ABA: HISTÓRICO MENSAL, METAS E VALES (MODELO BARBEARIA DINO / KYTTO) */}
              {abaAtiva === "historico_mensal" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  {/* HEADER DO RELATÓRIO MENSAL */}
                  <div
                    style={{
                      background: "#ffffff",
                      padding: "20px",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "14px",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <TrendingUp size={22} color="#0284c7" />
                        <h4 style={{ fontSize: "17px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
                          Histórico de Faturamento Mensal & Metas de Produtividade
                        </h4>
                      </div>
                      <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0" }}>
                        Padrão oficial Kytto com separação contábil de mão de obra (comissão cheia), peças a preço de
                        custo (0% comissão) e quitação via Pix.
                      </p>
                    </div>

                    {/* SELETORES DE PERÍODO RÁPIDO */}
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      {[
                        { id: "mes", label: "Este Mês (Nov/26)" },
                        { id: "mes_anterior", label: "Mês Anterior (Out/26)" },
                        { id: "quinzena_1", label: "1ª Quinzena" },
                        { id: "quinzena_2", label: "2ª Quinzena" },
                        { id: "tudo", label: "Todo o Histórico" },
                      ].map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setFiltroPeriodoRapido(
                              p.id as "tudo" | "mes" | "mes_anterior" | "quinzena_1" | "quinzena_2",
                            )
                          }
                          style={{
                            padding: "6px 12px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 700,
                            border: "1px solid",
                            borderColor: filtroPeriodoRapido === p.id ? "#0284c7" : "#cbd5e1",
                            background: filtroPeriodoRapido === p.id ? "#FFF7ED" : "#ffffff",
                            color: filtroPeriodoRapido === p.id ? "#0369a1" : "#475569",
                            cursor: "pointer",
                          }}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* CARDS EVOLUTIVOS DO MÊS SELECIONADO */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                      gap: "12px",
                    }}
                  >
                    <div
                      style={{
                        background: "#ffffff",
                        padding: "16px",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>FATURAMENTO MÃO DE OBRA</div>
                      <div style={{ fontSize: "20px", fontWeight: 900, color: "#16a34a", margin: "4px 0 2px" }}>
                        {reais(historicoMensal[0]?.faturamentoBrutoMaoDeObra || 6840)}
                      </div>
                      <div style={{ fontSize: "11px", color: "#15803d" }}>
                        100% comissionável ({historicoMensal[0]?.comissaoPercentual || 90}%)
                      </div>
                    </div>

                    <div
                      style={{
                        background: "#ffffff",
                        padding: "16px",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>PEÇAS ALMOXARIFADO</div>
                      <div style={{ fontSize: "20px", fontWeight: 900, color: "#ea580c", margin: "4px 0 2px" }}>
                        {reais(historicoMensal[0]?.pecasAlmoxarifado || 1847)}
                      </div>
                      <div style={{ fontSize: "11px", color: "#c2410c" }}>Preço de custo (0% de comissão)</div>
                    </div>

                    <div
                      style={{
                        background: "#ffffff",
                        padding: "16px",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>COMISSÃO GERADA</div>
                      <div style={{ fontSize: "20px", fontWeight: 900, color: "#0284c7", margin: "4px 0 2px" }}>
                        {reais(historicoMensal[0]?.comissaoLiquida || 6156)}
                      </div>
                      <div style={{ fontSize: "11px", color: "#0369a1" }}>
                        + Bonificação atingida: +{historicoMensal[0]?.bonusExtraPercentual || 5}%
                      </div>
                    </div>

                    <div
                      style={{
                        background: "#ffffff",
                        padding: "16px",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>VALES DESCONTADOS</div>
                      <div style={{ fontSize: "20px", fontWeight: 900, color: "#dc2626", margin: "4px 0 2px" }}>
                        -{reais(historicoMensal[0]?.valesAdiantamentos || 500)}
                      </div>
                      <div style={{ fontSize: "11px", color: "#b91c1c" }}>Adiantamentos operacionais</div>
                    </div>

                    <div
                      style={{
                        background: "#ffffff",
                        padding: "16px",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <div style={{ fontSize: "11px", fontWeight: 700, color: "#0369a1" }}>LÍQUIDO PAGO NO PIX</div>
                      <div style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "4px 0 2px" }}>
                        {reais(historicoMensal[0]?.repassesPagosPix || 3809)}
                      </div>
                      <div style={{ fontSize: "11px", color: "#166534", fontWeight: 700 }}>✓ Quitado / Conciliado</div>
                    </div>
                  </div>

                  {/* BOX DE METAS E BONIFICAÇÃO (PADRÃO DINO BARBEARIA) */}
                  <div
                    style={{
                      background: "linear-gradient(135deg, #fefce8 0%, #fef3c7 100%)",
                      border: "1px solid #fde047",
                      borderRadius: "12px",
                      padding: "16px 20px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <div
                        style={{
                          width: "44px",
                          height: "44px",
                          borderRadius: "10px",
                          background: "#eab308",
                          color: "#ffffff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Award size={26} />
                      </div>
                      <div>
                        <div style={{ fontSize: "14px", fontWeight: 900, color: "#854d0e" }}>
                          Faixa de Bonificação Conquistada: FAIXA DIAMANTE (Top Prestador TGA)
                        </div>
                        <div style={{ fontSize: "12px", color: "#a16207" }}>
                          Meta mensal de R$ 5.000,00 superada com sucesso! Você conquistou <strong>+5% de bônus</strong>{" "}
                          sobre a taxa base em todos os atendimentos do mês.
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setModalValeAberto(true)}
                      style={{
                        background: "#0f172a",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "8px",
                        padding: "8px 16px",
                        fontSize: "12px",
                        fontWeight: 800,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <DollarSign size={14} /> Solicitar Vale / Adiantamento
                    </button>
                  </div>

                  {/* TABELA MÊS A MÊS DOS ÚLTIMOS 6 MESES */}
                  <div
                    style={{
                      background: "#ffffff",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        padding: "16px 20px",
                        borderBottom: "1px solid #e2e8f0",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <h5 style={{ fontSize: "14px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                        Demonstrativo Consolidado Mês a Mês (Últimos 6 Meses)
                      </h5>
                      <span style={{ fontSize: "12px", color: "#64748b" }}>
                        Documentos fiscais e recibos numerados para simples conferência
                      </span>
                    </div>

                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                        <thead>
                          <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                            <th style={{ padding: "10px 14px", fontWeight: 800 }}>Competência</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "center" }}>OSs</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right" }}>
                              Bruto Mão de Obra
                            </th>
                            <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right" }}>Peças Almox.</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "center" }}>Taxa Base</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right" }}>
                              Comissão Líquida
                            </th>
                            <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right" }}>Vales</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right" }}>Pago via Pix</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800 }}>Recibo Quitação</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "center" }}>Ação</th>
                          </tr>
                        </thead>
                        <tbody>
                          {historicoMensal.map((m) => (
                            <tr key={m.competencia} style={{ borderBottom: "1px solid #f1f5f9" }}>
                              <td style={{ padding: "12px 14px", fontWeight: 800, color: "#0f172a" }}>
                                <div>{m.mesAnoLabel}</div>
                                <div style={{ fontSize: "10px", color: "#64748b", fontWeight: 400 }}>
                                  {m.statusFechamento === "fechado_quitado" ? "Fechado & Quitado" : "Em Aberto"}
                                </div>
                              </td>
                              <td style={{ padding: "12px 14px", textAlign: "center", fontWeight: 700 }}>
                                {m.ordensConcluidas}
                              </td>
                              <td
                                style={{ padding: "12px 14px", textAlign: "right", fontWeight: 700, color: "#16a34a" }}
                              >
                                {reais(m.faturamentoBrutoMaoDeObra)}
                              </td>
                              <td style={{ padding: "12px 14px", textAlign: "right", color: "#ea580c" }}>
                                {reais(m.pecasAlmoxarifado)}
                              </td>
                              <td style={{ padding: "12px 14px", textAlign: "center" }}>
                                <span
                                  style={{
                                    background: "#FFF7ED",
                                    color: "#0369a1",
                                    padding: "2px 6px",
                                    borderRadius: "4px",
                                    fontWeight: 800,
                                    fontSize: "11px",
                                  }}
                                >
                                  {m.comissaoPercentual}%
                                </span>
                              </td>
                              <td
                                style={{ padding: "12px 14px", textAlign: "right", fontWeight: 800, color: "#0284c7" }}
                              >
                                {reais(m.comissaoLiquida)}
                              </td>
                              <td
                                style={{
                                  padding: "12px 14px",
                                  textAlign: "right",
                                  color: m.valesAdiantamentos > 0 ? "#dc2626" : "#64748b",
                                }}
                              >
                                {m.valesAdiantamentos > 0 ? `-${reais(m.valesAdiantamentos)}` : "R$ 0,00"}
                              </td>
                              <td
                                style={{ padding: "12px 14px", textAlign: "right", fontWeight: 900, color: "#0f172a" }}
                              >
                                {reais(m.repassesPagosPix)}
                              </td>
                              <td style={{ padding: "12px 14px" }}>
                                <div style={{ fontWeight: 700, color: "#0f172a", fontSize: "11px" }}>
                                  {m.reciboNumero}
                                </div>
                                <div style={{ fontSize: "10px", color: "#64748b" }}>{m.reciboDataPagamento}</div>
                              </td>
                              <td style={{ padding: "12px 14px", textAlign: "center" }}>
                                <button
                                  type="button"
                                  onClick={() => setReciboParaVisualizar(m)}
                                  style={{
                                    background: "#f1f5f9",
                                    border: "1px solid #cbd5e1",
                                    borderRadius: "6px",
                                    padding: "4px 8px",
                                    fontSize: "11px",
                                    fontWeight: 700,
                                    color: "#334155",
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  <Receipt size={12} /> Ver Recibo
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr style={{ background: "#f8fafc", fontWeight: 900 }}>
                            <td style={{ padding: "12px 14px" }}>TOTAL ACUMULADO</td>
                            <td style={{ padding: "12px 14px", textAlign: "center" }}>
                              {historicoMensal.reduce((acc, m) => acc + m.ordensConcluidas, 0)}
                            </td>
                            <td style={{ padding: "12px 14px", textAlign: "right", color: "#16a34a" }}>
                              {reais(historicoMensal.reduce((acc, m) => acc + m.faturamentoBrutoMaoDeObra, 0))}
                            </td>
                            <td style={{ padding: "12px 14px", textAlign: "right", color: "#ea580c" }}>
                              {reais(historicoMensal.reduce((acc, m) => acc + m.pecasAlmoxarifado, 0))}
                            </td>
                            <td style={{ padding: "12px 14px", textAlign: "center" }}>—</td>
                            <td style={{ padding: "12px 14px", textAlign: "right", color: "#0284c7" }}>
                              {reais(historicoMensal.reduce((acc, m) => acc + m.comissaoLiquida, 0))}
                            </td>
                            <td style={{ padding: "12px 14px", textAlign: "right", color: "#dc2626" }}>
                              -{reais(historicoMensal.reduce((acc, m) => acc + m.valesAdiantamentos, 0))}
                            </td>
                            <td style={{ padding: "12px 14px", textAlign: "right", color: "#0f172a" }}>
                              {reais(historicoMensal.reduce((acc, m) => acc + m.repassesPagosPix, 0))}
                            </td>
                            <td colSpan={2} />
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  {/* HISTÓRICO DE VALES E ADIANTAMENTOS */}
                  <div
                    style={{
                      background: "#ffffff",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      padding: "18px 20px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "12px",
                      }}
                    >
                      <h5 style={{ fontSize: "14px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                        Vales & Adiantamentos Emergenciais Solicitados
                      </h5>
                      <span style={{ fontSize: "12px", color: "#64748b" }}>
                        Descontados na folha semanal toda sexta-feira
                      </span>
                    </div>

                    {vales.length === 0 ? (
                      <div style={{ fontSize: "12px", color: "#64748b", fontStyle: "italic" }}>
                        Nenhum vale solicitado neste período.
                      </div>
                    ) : (
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                        <thead>
                          <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b", textAlign: "left" }}>
                            <th style={{ padding: "8px 0" }}>Data</th>
                            <th style={{ padding: "8px 0" }}>Motivo / Finalidade</th>
                            <th style={{ padding: "8px 0" }}>Aprovador</th>
                            <th style={{ padding: "8px 0", textAlign: "right" }}>Valor</th>
                            <th style={{ padding: "8px 0", textAlign: "center" }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {vales.map((v) => (
                            <tr key={v.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                              <td style={{ padding: "8px 0", color: "#475569" }}>{v.data}</td>
                              <td style={{ padding: "8px 0", fontWeight: 700, color: "#0f172a" }}>{v.motivo}</td>
                              <td style={{ padding: "8px 0", color: "#64748b" }}>{v.aprovadoPor}</td>
                              <td style={{ padding: "8px 0", textAlign: "right", fontWeight: 800, color: "#dc2626" }}>
                                {reais(v.valor)}
                              </td>
                              <td style={{ padding: "8px 0", textAlign: "center" }}>
                                <span
                                  style={{
                                    padding: "2px 8px",
                                    borderRadius: "4px",
                                    fontSize: "11px",
                                    fontWeight: 700,
                                    background: v.status === "descontado" ? "#fee2e2" : "#fef3c7",
                                    color: v.status === "descontado" ? "#991b1b" : "#92400e",
                                  }}
                                >
                                  {v.status === "descontado" ? "Descontado no Fechamento" : "Pendente"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}

              {/* ABA 4: ATENDIMENTOS & AVALIAÇÕES */}
              {abaAtiva === "atendimentos" && (
                <div
                  style={{ background: "#ffffff", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "16px",
                    }}
                  >
                    <div>
                      <h4 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                        Histórico de Atendimentos & Avaliações dos Clientes
                      </h4>
                      <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0" }}>
                        Avaliações reais dos moradores de Tangará da Serra sobre a pontualidade e qualidade do serviço.
                      </p>
                    </div>

                    <div
                      style={{
                        background: "#fef3c7",
                        padding: "8px 14px",
                        borderRadius: "10px",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Star size={18} color="#d97706" fill="#d97706" />
                      <span style={{ fontSize: "16px", fontWeight: 900, color: "#92400e" }}>
                        {parceiroAtivo.avaliacoesMedia?.toFixed(1) || "5.0"}
                      </span>
                      <span style={{ fontSize: "11px", color: "#b45309" }}>
                        ({parceiroAtivo.totalAtendimentos || 1} atendimentos)
                      </span>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {ordensPrestador
                      .filter((o) => o.avaliacaoCliente)
                      .map((o) => (
                        <div
                          key={o.id}
                          style={{
                            background: "#f8fafc",
                            padding: "14px",
                            borderRadius: "10px",
                            border: "1px solid #e2e8f0",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div>
                              <strong style={{ fontSize: "13px", color: "#0f172a" }}>{o.clienteNome}</strong>
                              <span style={{ fontSize: "11px", color: "#64748b", marginLeft: "6px" }}>
                                ({o.bairro}) · {o.numeroOs}
                              </span>
                            </div>
                            <div style={{ display: "flex", gap: "2px" }}>
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  size={13}
                                  color={s <= (o.avaliacaoCliente?.estrelas ?? 5) ? "#f59e0b" : "#cbd5e1"}
                                  fill={s <= (o.avaliacaoCliente?.estrelas ?? 5) ? "#f59e0b" : "none"}
                                />
                              ))}
                            </div>
                          </div>
                          <p style={{ fontSize: "12px", color: "#334155", margin: "6px 0 2px", fontStyle: "italic" }}>
                            "{o.avaliacaoCliente?.comentario}"
                          </p>
                          <div style={{ fontSize: "10px", color: "#94a3b8" }}>
                            Avaliado em: {o.avaliacaoCliente?.avaliadoEm}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* ABA 5: MURAL DE CHAMADOS */}
              {abaAtiva === "oportunidades" && (
                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "14px" }}
                >
                  {ordensDisponiveis.map((os) => (
                    <div
                      key={os.id}
                      style={{
                        background: "#ffffff",
                        borderRadius: "12px",
                        border: "1px solid #e2e8f0",
                        padding: "16px",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                          <span
                            style={{
                              background: "#091e3a",
                              color: "#38bdf8",
                              fontSize: "11px",
                              fontWeight: 800,
                              padding: "2px 8px",
                              borderRadius: "4px",
                            }}
                          >
                            {os.numeroOs}
                          </span>
                          <span
                            style={{
                              background: "#FFF7ED",
                              color: "#0369a1",
                              fontSize: "11px",
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: "4px",
                            }}
                          >
                            {os.categoria}
                          </span>
                        </div>
                        <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
                          {os.clienteNome}
                        </h4>
                        <div style={{ fontSize: "12px", color: "#475569", marginBottom: "8px" }}>
                          Bairro {os.bairro} · {os.endereco}
                        </div>
                        <p style={{ fontSize: "12px", color: "#334155", margin: "0 0 12px" }}>{os.descricaoServico}</p>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          borderTop: "1px solid #f1f5f9",
                          paddingTop: "12px",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: "10px", color: "#64748b" }}>VALOR DA MÃO DE OBRA</div>
                          <div style={{ fontSize: "16px", fontWeight: 900, color: "#16a34a" }}>
                            +{reais(os.valorMaoDeObra)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAceitarOs(os.id)}
                          style={{
                            background: "#0284c7",
                            color: "#ffffff",
                            border: "none",
                            padding: "8px 14px",
                            borderRadius: "8px",
                            fontSize: "12px",
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          Aceitar Chamado
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* SUBMODAL: REQUISITAR PEÇAS NO ALMOXARIFADO GUIMARÃES */}
        {/* ======================================================== */}
        {modalRequisitarPeca && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 10002,
              background: "rgba(0,0,0,0.6)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              padding: "16px",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                width: "100%",
                maxWidth: "520px",
                padding: "20px 24px",
              }}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}
              >
                <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Retirar Peças no Almoxarifado Guimarães Construtora
                </h3>
                <button
                  type="button"
                  onClick={() => setModalRequisitarPeca(null)}
                  style={{ background: "none", border: "none", cursor: "pointer" }}
                >
                  <X size={18} />
                </button>
              </div>

              <div
                style={{
                  background: "#fff7ed",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "#9a3412",
                  marginBottom: "14px",
                }}
              >
                Vinculando à OS <strong>{modalRequisitarPeca.numeroOs}</strong> ({modalRequisitarPeca.clienteNome}). O
                valor será debitado a preço de custo no seu repasse semanal.
              </div>

              <form onSubmit={handleSalvarPecaNaOs} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                    Descrição da Peça / Insumo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Disjuntor 32A, Tubo Cobre 1/4..."
                    value={pecaDescricao}
                    onChange={(e) => setPecaDescricao(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Quantidade *</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={pecaQuantidade}
                      onChange={(e) => setPecaQuantidade(Number(e.target.value) || 1)}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Valor Unitário (R$) *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={pecaValorUnitario}
                      onChange={(e) => setPecaValorUnitario(Number(e.target.value) || 0)}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px" }}>
                  <button
                    type="button"
                    onClick={() => setModalRequisitarPeca(null)}
                    style={{
                      background: "#f1f5f9",
                      border: "none",
                      padding: "8px 14px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      cursor: "pointer",
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={{
                      background: "#ea580c",
                      color: "#ffffff",
                      border: "none",
                      padding: "8px 18px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Confirmar Retirada
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* SUBMODAL: CONCLUIR OS COM LAUDO */}
        {/* ======================================================== */}
        {modalFinalizarOs && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 10002,
              background: "rgba(0,0,0,0.6)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              padding: "16px",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                width: "100%",
                maxWidth: "520px",
                padding: "20px 24px",
              }}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}
              >
                <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Concluir OS {modalFinalizarOs.numeroOs}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalFinalizarOs(null)}
                  style={{ background: "none", border: "none", cursor: "pointer" }}
                >
                  <X size={18} />
                </button>
              </div>

              <form
                onSubmit={handleSalvarFinalizacao}
                style={{ display: "flex", flexDirection: "column", gap: "12px" }}
              >
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                    Laudo Técnico e Procedimentos Executados *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Descreva o serviço executado e testes realizados..."
                    value={laudoInput}
                    onChange={(e) => setLaudoInput(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px" }}>
                  <button
                    type="button"
                    onClick={() => setModalFinalizarOs(null)}
                    style={{
                      background: "#f1f5f9",
                      border: "none",
                      padding: "8px 14px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      cursor: "pointer",
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={{
                      background: "#16a34a",
                      color: "#ffffff",
                      border: "none",
                      padding: "8px 18px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Concluir e Liberar Faturamento
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* ======================================================== */}
        {/* MODAL: RECIBO OFICIAL DE QUITAÇÃO MENSAL (PADRÃO DINO BARBEARIA / AVEC) */}
        {/* ======================================================== */}
        {reciboParaVisualizar && (
          // biome-ignore lint/a11y/noStaticElementInteractions: backdrop click
          // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setReciboParaVisualizar(null);
            }}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(15,23,42,0.85)",
              zIndex: 10005,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                width: "100%",
                maxWidth: "760px",
                maxHeight: "92vh",
                overflowY: "auto",
                boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)",
                padding: "36px 44px",
                fontFamily: "'Courier New', Courier, monospace",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <h3 style={{ fontSize: "18px", fontWeight: 900, margin: 0, letterSpacing: "1px" }}>
                    GUIMARÃES RESOLVE & OBRAS · DEMONSTRATIVO DE REPASSE
                  </h3>
                  <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                    RECIBO Nº: <strong>{reciboParaVisualizar.reciboNumero}</strong> · Emissão:{" "}
                    {new Date().toLocaleString("pt-BR")}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReciboParaVisualizar(null)}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
                >
                  <X size={20} />
                </button>
              </div>

              <hr style={{ border: "none", borderTop: "2px solid #000000", margin: "14px 0" }} />

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "16px",
                  fontSize: "12px",
                  lineHeight: 1.5,
                }}
              >
                <div>
                  <div>
                    <strong>PRESTADOR CREDENCIADO:</strong>
                  </div>
                  <div>Nome: {parceiroAtivo?.nomeCompleto}</div>
                  <div>Documento: {parceiroAtivo?.cpfCnpj}</div>
                  <div>
                    Chave Pix: {parceiroAtivo?.chavePix} ({parceiroAtivo?.tipoChavePix})
                  </div>
                  <div>Especialidade: {parceiroAtivo?.especialidades?.join(", ") || "Prestador Geral"}</div>
                </div>
                <div>
                  <div>
                    <strong>COMPETÊNCIA & QUITAÇÃO:</strong>
                  </div>
                  <div>Mês de Referência: {reciboParaVisualizar.mesAnoLabel}</div>
                  <div>Data Quitação: {reciboParaVisualizar.reciboDataPagamento}</div>
                  <div>Status: {reciboParaVisualizar.statusFechamento.toUpperCase()}</div>
                  <div>Autenticação Bacen: {reciboParaVisualizar.comprovantePixHash}</div>
                </div>
              </div>

              <hr style={{ border: "none", borderTop: "1px dashed #cbd5e1", margin: "14px 0" }} />

              <div style={{ fontSize: "12px", lineHeight: 1.6 }}>
                <div style={{ fontWeight: 800, marginBottom: "6px" }}>COMPOSIÇÃO DO REPASSE:</div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>(+) Total Mão de Obra Bruta Faturada ({reciboParaVisualizar.ordensConcluidas} OSs)</span>
                  <strong>{reais(reciboParaVisualizar.faturamentoBrutoMaoDeObra)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#0284c7" }}>
                  <span>
                    (=) Comissão Homologada ({reciboParaVisualizar.comissaoPercentual}% +{" "}
                    {reciboParaVisualizar.bonusExtraPercentual}% bônus meta)
                  </span>
                  <strong>{reais(reciboParaVisualizar.comissaoLiquida)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#ea580c" }}>
                  <span>(-) Débito de Peças e Insumos Almoxarifado Guimarães Construtora</span>
                  <strong>-{reais(reciboParaVisualizar.pecasAlmoxarifado)}</strong>
                </div>
                {reciboParaVisualizar.valesAdiantamentos > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#dc2626" }}>
                    <span>(-) Dedução de Vales e Adiantamentos Concedidos</span>
                    <strong>-{reais(reciboParaVisualizar.valesAdiantamentos)}</strong>
                  </div>
                )}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontWeight: 900,
                    fontSize: "15px",
                    marginTop: "10px",
                    borderTop: "2px solid #000000",
                    paddingTop: "6px",
                  }}
                >
                  <span>(=) VALOR LÍQUIDO QUITADO VIA PIX</span>
                  <span>{reais(reciboParaVisualizar.repassesPagosPix)}</span>
                </div>
              </div>

              <hr style={{ border: "none", borderTop: "1px dashed #cbd5e1", margin: "16px 0" }} />

              <div style={{ fontSize: "11px", color: "#64748b", textAlign: "center", lineHeight: 1.5 }}>
                Declaro para os devidos fins que recebi a quantia líquida acima discriminada via Pix, dando plena e rasa
                quitação de todos os serviços técnicos prestados na competência {reciboParaVisualizar.mesAnoLabel} para
                a Resolve Guimarães Construtora.
              </div>

              <div style={{ marginTop: "24px", display: "flex", justifyContent: "center", gap: "12px" }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "10px 20px",
                    fontSize: "12px",
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Receipt size={15} /> Imprimir Recibo Oficial (A4)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL: SOLICITAR VALE / ADIANTAMENTO EMERGENCIAL */}
        {/* ======================================================== */}
        {modalValeAberto && parceiroAtivo && (
          // biome-ignore lint/a11y/noStaticElementInteractions: backdrop click
          // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalValeAberto(false);
            }}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(15,23,42,0.75)",
              zIndex: 10005,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: "12px",
                width: "100%",
                maxWidth: "460px",
                padding: "24px",
                boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
              }}
            >
              <h4 style={{ fontSize: "16px", fontWeight: 900, color: "#0f172a", margin: "0 0 10px" }}>
                Solicitar Vale / Adiantamento Emergencial
              </h4>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 16px" }}>
                O valor solicitado será transferido via Pix após validação e compensado automaticamente no repasse
                semanal de sexta-feira.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Valor do Vale (R$) *
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 300,00"
                    value={valorValeInput}
                    onChange={(e) => setValorValeInput(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Finalidade / Motivo *
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Combustível viatura ou reposição de brocas/fita isolante"
                    value={motivoValeInput}
                    onChange={(e) => setMotivoValeInput(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "20px" }}>
                <button
                  type="button"
                  onClick={() => setModalValeAberto(false)}
                  style={{
                    background: "#f1f5f9",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 14px",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const v = parseFloat(valorValeInput.replace(",", "."));
                    if (Number.isNaN(v) || v <= 0) {
                      alert("Informe um valor válido.");
                      return;
                    }
                    const novo = solicitarValeAdiantamento(parceiroAtivo.id, v, motivoValeInput);
                    setVales((prev) => [novo, ...prev]);
                    setModalValeAberto(false);
                    setValorValeInput("");
                    setMotivoValeInput("");
                  }}
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 16px",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Confirmar Solicitação
                </button>
              </div>
            </div>
          </div>
        )}
        {/* ======================================================== */}
        {/* MODAL DE EXPLOSÃO / DETALHAMENTO EM OUTRA JANELA (DRILLDOWN FINANCEIRO) */}
        {/* ======================================================== */}
        {modalDrilldownFinanceiro && (
          // biome-ignore lint/a11y/noStaticElementInteractions: backdrop click
          // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalDrilldownFinanceiro(null);
            }}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(15, 23, 42, 0.82)",
              zIndex: 11000,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: "16px",
                width: "100%",
                maxWidth: "860px",
                maxHeight: "92vh",
                display: "flex",
                flexDirection: "column",
                boxShadow: "0 25px 65px rgba(0,0,0,0.5)",
                overflow: "hidden",
                border: "1px solid #cbd5e1",
              }}
            >
              {/* CABEÇALHO DO MODAL DRILLDOWN */}
              <div
                style={{
                  padding: "16px 24px",
                  background:
                    modalDrilldownFinanceiro === "receber"
                      ? "linear-gradient(135deg, #14532d 0%, #166534 50%, #15803d 100%)"
                      : modalDrilldownFinanceiro === "pagar"
                        ? "linear-gradient(135deg, #7c2d12 0%, #9a3412 50%, #c2410c 100%)"
                        : "linear-gradient(135deg, #091e3a 0%, #0369a1 50%, #0284c7 100%)",
                  color: "#ffffff",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <div
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "10px",
                      background: "rgba(255,255,255,0.15)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {modalDrilldownFinanceiro === "receber" && <ArrowUpRight size={22} color="#86efac" />}
                    {modalDrilldownFinanceiro === "pagar" && <ArrowDownRight size={22} color="#fdba74" />}
                    {modalDrilldownFinanceiro === "saldo" && <Receipt size={22} color="#7dd3fc" />}
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 900 }}>
                      {modalDrilldownFinanceiro === "receber" && "Detalhamento: Faturamento a Receber (Mão de Obra)"}
                      {modalDrilldownFinanceiro === "pagar" &&
                        "Detalhamento: Débito de Peças do Almoxarifado Guimarães Construtora"}
                      {modalDrilldownFinanceiro === "saldo" &&
                        "Detalhamento: Conciliação Semanal e Saldo Líquido via Pix"}
                    </h3>
                    <p style={{ margin: "2px 0 0", fontSize: "12px", opacity: 0.9 }}>
                      {parceiroAtivo?.nomeCompleto} · Tangará da Serra (MT) · Homologado Guimarães Construtora Resolve
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => handleAbrirJanelaImpressao(modalDrilldownFinanceiro)}
                    style={{
                      background: "rgba(255,255,255,0.18)",
                      border: "1px solid rgba(255,255,255,0.3)",
                      color: "#ffffff",
                      borderRadius: "8px",
                      padding: "6px 12px",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                    title="Abrir em janela externa formatada para impressão/PDF"
                  >
                    <Printer size={14} /> Abrir em Janela Externa
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalDrilldownFinanceiro(null)}
                    style={{
                      background: "rgba(255,255,255,0.18)",
                      border: "none",
                      color: "#ffffff",
                      borderRadius: "8px",
                      width: "32px",
                      height: "32px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* CORPO DO MODAL DRILLDOWN */}
              <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "20px 24px", background: "#f8fafc" }}>
                {/* DRILLDOWN 1: RECEBER */}
                {modalDrilldownFinanceiro === "receber" && (
                  <div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: "12px",
                        marginBottom: "20px",
                      }}
                    >
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "14px",
                          borderRadius: "10px",
                          border: "1px solid #86efac",
                        }}
                      >
                        <div style={{ fontSize: "11px", fontWeight: 700, color: "#166534" }}>
                          TOTAL MÃO DE OBRA BRUTA
                        </div>
                        <div style={{ fontSize: "22px", fontWeight: 900, color: "#14532d", margin: "4px 0" }}>
                          {reais(financeiro.totalReceberMaoDeObra)}
                        </div>
                        <div style={{ fontSize: "11px", color: "#15803d" }}>100% comissionável</div>
                      </div>

                      <div
                        style={{
                          background: "#ffffff",
                          padding: "14px",
                          borderRadius: "10px",
                          border: "1px solid #86efac",
                        }}
                      >
                        <div style={{ fontSize: "11px", fontWeight: 700, color: "#166534" }}>
                          SUA COMISSÃO LÍQUIDA ({financeiro.percentualComissao}%)
                        </div>
                        <div style={{ fontSize: "22px", fontWeight: 900, color: "#16a34a", margin: "4px 0" }}>
                          {reais(financeiro.totalComissaoLiquida)}
                        </div>
                        <div style={{ fontSize: "11px", color: "#15803d" }}>Repasse garantido via Pix</div>
                      </div>

                      <div
                        style={{
                          background: "#ffffff",
                          padding: "14px",
                          borderRadius: "10px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <div style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>
                          RETENÇÃO PLATAFORMA (10%)
                        </div>
                        <div style={{ fontSize: "22px", fontWeight: 900, color: "#334155", margin: "4px 0" }}>
                          {reais(financeiro.totalReceberMaoDeObra - financeiro.totalComissaoLiquida)}
                        </div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>Garantia 90 dias, seguro e SAC</div>
                      </div>
                    </div>

                    <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a", margin: "0 0 10px" }}>
                      Ordens de Serviço Integradas ao Faturamento:
                    </h4>

                    <div
                      style={{
                        background: "#ffffff",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                        overflow: "hidden",
                      }}
                    >
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                        <thead>
                          <tr style={{ background: "#f1f5f9", color: "#475569", borderBottom: "1px solid #e2e8f0" }}>
                            <th style={{ padding: "10px 14px", fontWeight: 800 }}>OS / Data</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800 }}>Cliente & Bairro</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800 }}>Serviço Executado</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right" }}>Bruto</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right" }}>
                              Comissão Líquida
                            </th>
                            <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "center" }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ordensPrestador.map((o) => (
                            <tr key={o.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                              <td style={{ padding: "10px 14px" }}>
                                <div style={{ fontWeight: 800, color: "#0284c7" }}>{o.numeroOs}</div>
                                <div style={{ fontSize: "11px", color: "#64748b" }}>{o.dataAgendada}</div>
                              </td>
                              <td style={{ padding: "10px 14px" }}>
                                <div style={{ fontWeight: 700, color: "#0f172a" }}>{o.clienteNome}</div>
                                <div style={{ fontSize: "11px", color: "#64748b" }}>{o.bairro}</div>
                              </td>
                              <td style={{ padding: "10px 14px", color: "#334155" }}>{o.descricaoServico}</td>
                              <td
                                style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right", color: "#091e3a" }}
                              >
                                {reais(o.valorMaoDeObra)}
                              </td>
                              <td
                                style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right", color: "#16a34a" }}
                              >
                                {reais(o.comissaoLiquida || o.valorMaoDeObra * 0.9)}
                              </td>
                              <td style={{ padding: "10px 14px", textAlign: "center" }}>
                                <span
                                  style={{
                                    fontSize: "10px",
                                    fontWeight: 800,
                                    padding: "2px 8px",
                                    borderRadius: "10px",
                                    background: o.status === "concluida" ? "#dcfce7" : "#eff6ff",
                                    color: o.status === "concluida" ? "#15803d" : "#0284c7",
                                  }}
                                >
                                  {o.status === "concluida" ? "Concluída & Faturada" : "Em Execução"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* DRILLDOWN 2: PAGAR */}
                {modalDrilldownFinanceiro === "pagar" && (
                  <div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: "12px",
                        marginBottom: "20px",
                      }}
                    >
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "14px",
                          borderRadius: "10px",
                          border: "1px solid #fdba74",
                        }}
                      >
                        <div style={{ fontSize: "11px", fontWeight: 700, color: "#9a3412" }}>TOTAL DÉBITO DE PEÇAS</div>
                        <div style={{ fontSize: "22px", fontWeight: 900, color: "#7c2d12", margin: "4px 0" }}>
                          - {reais(financeiro.totalPagarPecas)}
                        </div>
                        <div style={{ fontSize: "11px", color: "#c2410c" }}>
                          {financeiro.totalPecasRetiradas} insumos técnicos
                        </div>
                      </div>

                      <div
                        style={{
                          background: "#ffffff",
                          padding: "14px",
                          borderRadius: "10px",
                          border: "1px solid #86efac",
                        }}
                      >
                        <div style={{ fontSize: "11px", fontWeight: 700, color: "#166534" }}>
                          ECONOMIA ESTIMADA (PREÇO DE CUSTO)
                        </div>
                        <div style={{ fontSize: "22px", fontWeight: 900, color: "#16a34a", margin: "4px 0" }}>
                          + R$ 380,00
                        </div>
                        <div style={{ fontSize: "11px", color: "#15803d" }}>Sem margem de revenda para parceiros</div>
                      </div>

                      <div
                        style={{
                          background: "#ffffff",
                          padding: "14px",
                          borderRadius: "10px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        <div style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>POLÍTICA DE DEVOLUÇÃO</div>
                        <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a", margin: "4px 0" }}>
                          Estorno Imediato
                        </div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>Peças lacradas sem custo de reposição</div>
                      </div>
                    </div>

                    <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a", margin: "0 0 10px" }}>
                      Extrato de Itens Retirados no Almoxarifado Guimarães Construtora:
                    </h4>

                    <div
                      style={{
                        background: "#ffffff",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                        overflow: "hidden",
                      }}
                    >
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                        <thead>
                          <tr style={{ background: "#f1f5f9", color: "#475569", borderBottom: "1px solid #e2e8f0" }}>
                            <th style={{ padding: "10px 14px", fontWeight: 800 }}>Código</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800 }}>Descrição do Material</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800 }}>OS / Cliente</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800 }}>Qtd</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "right" }}>Débito</th>
                            <th style={{ padding: "10px 14px", fontWeight: 800, textAlign: "center" }}>Ação</th>
                          </tr>
                        </thead>
                        <tbody>
                          {todasPecasRetiradasParceiro.map(({ peca, numeroOs, clienteNome }) => (
                            <tr key={peca.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                              <td style={{ padding: "10px 14px", fontWeight: 800, color: "#091e3a" }}>{peca.codigo}</td>
                              <td style={{ padding: "10px 14px" }}>{peca.descricao}</td>
                              <td style={{ padding: "10px 14px", color: "#0284c7", fontWeight: 700 }}>
                                {numeroOs} ({clienteNome})
                              </td>
                              <td style={{ padding: "10px 14px" }}>
                                {peca.quantidade} {peca.unidade}
                              </td>
                              <td
                                style={{ padding: "10px 14px", fontWeight: 800, color: "#b91c1c", textAlign: "right" }}
                              >
                                - {reais(peca.valorTotal)}
                              </td>
                              <td style={{ padding: "10px 14px", textAlign: "center" }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const osAlvo = ordensPrestador.find((o) => o.numeroOs === numeroOs);
                                    if (osAlvo) {
                                      handleDevolverPeca(osAlvo.id, peca.id, peca.codigo, peca.valorTotal);
                                    } else {
                                      exibirToast(`Peça [${peca.codigo}] devolvida ao almoxarifado!`);
                                    }
                                  }}
                                  style={{
                                    padding: "4px 8px",
                                    borderRadius: "6px",
                                    border: "1px solid #fecaca",
                                    background: "#fef2f2",
                                    color: "#b91c1c",
                                    fontSize: "11px",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "3px",
                                  }}
                                >
                                  <RotateCcw size={11} /> Devolver
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* DRILLDOWN 3: SALDO */}
                {modalDrilldownFinanceiro === "saldo" && (
                  <div>
                    {/* EQUAÇÃO DA CONCILIAÇÃO */}
                    <div
                      style={{
                        background: "#eff6ff",
                        border: "1.5px solid #93c5fd",
                        borderRadius: "12px",
                        padding: "18px 22px",
                        marginBottom: "20px",
                      }}
                    >
                      <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#1e40af", margin: "0 0 12px" }}>
                        Equação da Conciliação Financeira Semanal:
                      </h4>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: "12px",
                        }}
                      >
                        <div
                          style={{
                            background: "#ffffff",
                            padding: "10px 16px",
                            borderRadius: "8px",
                            border: "1px solid #bfdbfe",
                          }}
                        >
                          <div style={{ fontSize: "11px", fontWeight: 700, color: "#166534" }}>
                            (+) MÃO DE OBRA LÍQUIDA
                          </div>
                          <div style={{ fontSize: "18px", fontWeight: 900, color: "#16a34a" }}>
                            + {reais(financeiro.totalComissaoLiquida)}
                          </div>
                        </div>

                        <span style={{ fontSize: "20px", fontWeight: 900, color: "#94a3b8" }}>—</span>

                        <div
                          style={{
                            background: "#ffffff",
                            padding: "10px 16px",
                            borderRadius: "8px",
                            border: "1px solid #bfdbfe",
                          }}
                        >
                          <div style={{ fontSize: "11px", fontWeight: 700, color: "#9a3412" }}>(-) DÉBITO DE PEÇAS</div>
                          <div style={{ fontSize: "18px", fontWeight: 900, color: "#dc2626" }}>
                            - {reais(financeiro.totalPagarPecas)}
                          </div>
                        </div>

                        <span style={{ fontSize: "20px", fontWeight: 900, color: "#94a3b8" }}>=</span>

                        <div
                          style={{
                            background: "#091e3a",
                            padding: "10px 20px",
                            borderRadius: "8px",
                            color: "#ffffff",
                          }}
                        >
                          <div style={{ fontSize: "11px", fontWeight: 700, color: "#38bdf8" }}>
                            (=) SALDO LÍQUIDO ATUAL
                          </div>
                          <div style={{ fontSize: "20px", fontWeight: 900, color: "#ffffff" }}>
                            {reais(financeiro.saldoLiquido)}
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          marginTop: "14px",
                          fontSize: "12px",
                          color: "#1e3a8a",
                          background: "#ffffff",
                          padding: "12px 14px",
                          borderRadius: "8px",
                          border: "1px solid #bfdbfe",
                          lineHeight: "1.5",
                        }}
                      >
                        <strong>ℹ️ Como funciona o repasse:</strong> Como o débito de peças retiradas (R$ 1.047,00)
                        superou a comissão líquida de mão de obra acumulada até agora (R$ 873,00), o saldo devedor
                        transitório de <strong>{reais(Math.abs(financeiro.saldoLiquido))}</strong> será compensado
                        automaticamente nas próximas ordens de serviço já agendadas antes da liquidação semanal de
                        sexta-feira às 18h00.
                      </div>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                        gap: "14px",
                      }}
                    >
                      <div
                        style={{
                          background: "#ffffff",
                          padding: "16px",
                          borderRadius: "10px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <h5 style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", margin: "0 0 10px" }}>
                          Dados de Liquidação Pix:
                        </h5>
                        <div style={{ fontSize: "12px", color: "#475569", lineHeight: "1.6" }}>
                          <div>
                            <strong>Chave Pix:</strong> {parceiroAtivo?.chavePix || parceiroAtivo?.whatsapp}
                          </div>
                          <div>
                            <strong>Tipo de Chave:</strong> {parceiroAtivo?.tipoChavePix || "Celular / WhatsApp"}
                          </div>
                          <div>
                            <strong>Titular:</strong> {parceiroAtivo?.nomeCompleto}
                          </div>
                          <div>
                            <strong>Próximo Fechamento:</strong> Sexta-feira às 18h00 (Horário MT)
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          background: "#ffffff",
                          padding: "16px",
                          borderRadius: "10px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <h5 style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", margin: "0 0 10px" }}>
                          Últimos Repasses Pagos com Sucesso:
                        </h5>
                        <div style={{ fontSize: "12px", color: "#475569", lineHeight: "1.6" }}>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              borderBottom: "1px solid #f1f5f9",
                              paddingBottom: "4px",
                            }}
                          >
                            <span>08/11/2026</span>
                            <strong style={{ color: "#16a34a" }}>R$ 1.940,00 ✓</strong>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", paddingTop: "4px" }}>
                            <span>01/11/2026</span>
                            <strong style={{ color: "#16a34a" }}>R$ 1.869,00 ✓</strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* RODAPÉ DO MODAL DRILLDOWN */}
              <div
                style={{
                  padding: "14px 24px",
                  background: "#ffffff",
                  borderTop: "1px solid #e2e8f0",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <button
                  type="button"
                  onClick={() => handleAbrirJanelaImpressao(modalDrilldownFinanceiro)}
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    padding: "8px 18px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Printer size={15} /> Abrir Extrato em Nova Janela
                </button>

                <button
                  type="button"
                  onClick={() => setModalDrilldownFinanceiro(null)}
                  style={{
                    background: "#f1f5f9",
                    border: "1px solid #cbd5e1",
                    color: "#334155",
                    padding: "8px 18px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Fechar Janela
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
