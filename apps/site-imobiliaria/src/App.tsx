import { MessageCircle } from "lucide-react";
import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from "react-router-dom";
import { AbrirAppCampo } from "./components/AbrirAppCampo";
import { Assistente } from "./components/Assistente";
import { AvisoLgpd } from "./components/AvisoLgpd";
import { Cabecalho } from "./components/Cabecalho";
import { PreferenciaOrigem } from "./components/PreferenciaOrigem";
import { Rodape } from "./components/Rodape";
import { linkWhatsApp } from "./lib/formato";
import { ehGamaPatrimonial, useSite } from "./lib/marca";
import { Anunciar } from "./pages/Anunciar";
import { AssinarDocumento, VerificarAssinatura } from "./pages/Assinatura";
import { Busca } from "./pages/Busca";

const PortalFornecedor = lazy(() => import("./pages/PortalFornecedor"));
const AutorizarOpenFinance = lazy(() => import("./pages/AutorizarOpenFinance"));
const LojaResolvePublica = lazy(() => import("./pages/LojaResolvePublica"));
const LojaResolveAlternativa = lazy(() => import("./pages/LojaResolveAlternativa"));
const LojaResolveModernaPage = lazy(() => import("./pages/LojaResolveModernaPage"));
const AppTecnicoResolve = lazy(() => import("./pages/AppTecnicoResolve"));
const SelecaoPrivada = lazy(() => import("./pages/SelecaoPrivada"));
const CaptacaoCorretor = lazy(() => import("./plataforma/CaptacaoCorretor"));
const Detalhe = lazy(() => import("./pages/Detalhe").then((m) => ({ default: m.Detalhe })));

import { Empresa } from "./pages/Empresa";
import { Encomendar } from "./pages/Encomendar";

const Favoritos = lazy(() => import("./pages/Favoritos").then((m) => ({ default: m.Favoritos })));

import { Financiamento } from "./pages/Financiamento";
import { Inicio } from "./pages/Inicio";
import { NaoEncontrado } from "./pages/NaoEncontrado";
import { Privacidade } from "./pages/Privacidade";
import { Proprietario } from "./pages/Proprietario";
import { QuantoVale } from "./pages/QuantoVale";

function TourLegado() {
  const { codigo } = useParams();
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: `/tour/${encodeURIComponent(codigo ?? "")}`, search, hash }} replace />;
}

function Cliente360Legado() {
  const { id } = useParams();
  return <Navigate to={`/plataforma/cliente-360/${encodeURIComponent(id ?? "")}`} replace />;
}

const EditarImovel = lazy(() => import("./painel/EditarImovel").then((m) => ({ default: m.EditarImovel })));
const Imoveis = lazy(() => import("./painel/Imoveis").then((m) => ({ default: m.Imoveis })));

const Importar = lazy(() => import("./painel/Importar").then((m) => ({ default: m.Importar })));
const Painel = lazy(() => import("./painel/Painel").then((m) => ({ default: m.Painel })));
const Resumo = lazy(() => import("./painel/Resumo").then((m) => ({ default: m.Resumo })));

const Atendimento = lazy(() => import("./painel/gestao/Atendimento"));
const Central = lazy(() => import("./painel/gestao/Central"));
const PainelAplicativo = lazy(() => import("./painel/PainelAplicativo"));
const PainelChecklistVisita = lazy(() => import("./painel/PainelChecklistVisita"));
const PainelVistoriaLocacao = lazy(() => import("./painel/PainelVistoriaLocacao"));
const AgendaVisitasPainel = lazy(() => import("./painel/gestao/AgendaVisitasPainel"));

import { BarraNavegacaoMobile } from "./components/BarraNavegacaoMobile";

function TelaGestao({ modo }: { modo: "funil" | "clientes" | "agenda" }) {
  return (
    <Suspense fallback={<p role="status">Abrindo gestão…</p>}>
      <Atendimento key={modo} modo={modo} />
    </Suspense>
  );
}

// A plataforma carrega à parte: quem só visita o site não baixa as telas da equipe.
const Descobrir = lazy(() => import("./pages/Descobrir"));
const Plataforma = lazy(() => import("./plataforma/Plataforma").then((m) => ({ default: m.Plataforma })));
const Hoje = lazy(() => import("./plataforma/Hoje").then((m) => ({ default: m.Hoje })));
const SitePortais = lazy(() => import("./plataforma/SitePortais").then((m) => ({ default: m.SitePortais })));
const EstudioVideos = lazy(() => import("./plataforma/EstudioVideos"));
function RotaEstudioVideos() {
  const site = useSite();
  if (ehGamaPatrimonial(site)) {
    return <Navigate to="/plataforma/imoveis" replace />;
  }
  return <EstudioVideos />;
}
const OperacaoImobiliaria = lazy(() => import("./plataforma/OperacaoImobiliaria"));
const RadarDemanda = lazy(() => import("./plataforma/RadarDemanda"));
const Grafo = lazy(() => import("./plataforma/Grafo").then((m) => ({ default: m.Grafo })));
const MercadoDiario = lazy(() => import("./plataforma/MercadoDiario").then((m) => ({ default: m.MercadoDiario })));
const MercadoRegiao = lazy(() => import("./plataforma/MercadoRegiao").then((m) => ({ default: m.MercadoRegiao })));
const MercadoRegiaoDetalhe = lazy(() =>
  import("./plataforma/MercadoRegiaoDetalhe").then((m) => ({ default: m.MercadoRegiaoDetalhe })),
);

const ConsultaCpfPage = lazy(() => import("./plataforma/ConsultaCpfPage"));
const TelemetriaCircuitosPage = lazy(() => import("./plataforma/TelemetriaCircuitosPage"));
const TourQrCode = lazy(() => import("./pages/TourQrCode").then((m) => ({ default: m.TourQrCode })));
const PrivacidadePlataforma = lazy(() => import("./plataforma/Privacidade").then((m) => ({ default: m.Privacidade })));
const Leiloes = lazy(() => import("./plataforma/Leiloes").then((m) => ({ default: m.Leiloes })));
const Agentes = lazy(() => import("./plataforma/Agentes").then((m) => ({ default: m.Agentes })));
const Automacoes = lazy(() => import("./plataforma/Automacoes"));
const Usuarios = lazy(() => import("./plataforma/Usuarios"));
const DadosGrupo = lazy(() => import("./plataforma/DadosGrupo"));
const Negocios = lazy(() => import("./plataforma/Negocios"));
const Conhecimento = lazy(() => import("./plataforma/Conhecimento"));
const FiscalGrupo = lazy(() => import("./plataforma/FiscalGrupo"));
const IntegracoesGrupo = lazy(() => import("./plataforma/IntegracoesGrupo"));
const PortalCliente = lazy(() => import("./portal/PortalCliente"));
const MesaCredito = lazy(() => import("./plataforma/MesaCredito"));
const GestaoBoletosCobrancas = lazy(() => import("./plataforma/GestaoBoletosCobrancas"));
const CorbanEsteira = lazy(() => import("./plataforma/CorbanEsteira"));
const GestaoPortal = lazy(() => import("./portal/GestaoPortal"));
const InteligenciaConstrutora = lazy(() => import("./plataforma/InteligenciaConstrutora"));
const CadastroInicial = lazy(() => import("./plataforma/CadastroInicial"));
const ConstrutoraGrupo = lazy(() => import("./plataforma/ConstrutoraGrupo"));
const SuprimentosConstrutora = lazy(() => import("./plataforma/SuprimentosConstrutora"));
const KyttoIaImportarProjetoDetalhamento = lazy(() => import("./plataforma/KyttoIaImportarProjetoDetalhamento"));
const PainelIaEngenhariaGuimaraes = lazy(() => import("./plataforma/PainelIaEngenhariaGuimaraes"));
const PainelDiarioObrasGuimaraes = lazy(() => import("./plataforma/PainelDiarioObrasGuimaraes"));
const PainelCalculadoraBdiTcu = lazy(() => import("./plataforma/PainelCalculadoraBdiTcu"));
const PainelCadastroMateriaisGuimaraes = lazy(() => import("./plataforma/PainelCadastroMateriaisGuimaraes"));
const PainelEngenhariaPredialGuimaraes = lazy(() => import("./plataforma/PainelEngenhariaPredialGuimaraes"));
const SimuladorObraPublico = lazy(() => import("./pages/SimuladorObraPublico"));

import { AssistenteFlutuanteIaGuimaraes } from "./components/AssistenteFlutuanteIaGuimaraes";

const CompradorInteligenteOperacional = lazy(() => import("./plataforma/CompradorInteligenteOperacional"));
const CentralContratosMinutas = lazy(() => import("./plataforma/CentralContratosMinutas"));
const CatalogoMateriaisBrasil = lazy(() => import("./plataforma/CatalogoMateriaisBrasil"));
const PainelCotacaoMultiLocais = lazy(() => import("./plataforma/PainelCotacaoMultiLocais"));
const ListaMateriaisObraPainel = lazy(() => import("./plataforma/ListaMateriaisObraPainel"));
const CompradorSemiAutonomoPainel = lazy(() => import("./plataforma/CompradorSemiAutonomoPainel"));
const PainelIntegracoesCanteiroConstrutora = lazy(() => import("./plataforma/PainelIntegracoesCanteiroConstrutora"));
const AgendaUnificada = lazy(() => import("./plataforma/AgendaUnificada"));
const CentralAprovacoes = lazy(() => import("./plataforma/CentralAprovacoes"));
const OticaGrupo = lazy(() => import("./plataforma/OticaGrupo"));
const AtendimentoWhatsApp = lazy(() => import("./plataforma/Atendimento"));
const AtendimentoIaSuperHumana = lazy(() => import("./plataforma/AtendimentoIaSuperHumana"));
const WhatsappFilaTrex = lazy(() => import("./plataforma/WhatsappFilaTrex"));
const Documentos = lazy(() => import("./plataforma/Documentos"));
const AnaliseCredito = lazy(() => import("./plataforma/AnaliseCredito"));
const Cerebro = lazy(() => import("./plataforma/Cerebro"));
const Clientes360 = lazy(() => import("./plataforma/Clientes360"));
const PreCadastro360 = lazy(() => import("./plataforma/PreCadastro360"));
const CadastrosBase = lazy(() => import("./plataforma/CadastrosBase"));
const Pedidos = lazy(() => import("./painel/Pedidos").then((m) => ({ default: m.Pedidos })));
const PedidosCentral = lazy(() => import("./plataforma/PedidosCentral"));
const ErpKyttoMultiModulo = lazy(() => import("./plataforma/ErpKyttoMultiModulo"));
const FinanceiroRazao = lazy(() => import("./plataforma/financeiro/FinanceiroRazao"));
const RoletaDistribuicaoLeads = lazy(() => import("./plataforma/RoletaDistribuicaoLeads"));
const PainelReguaCobrancaEDimob = lazy(() => import("./plataforma/PainelReguaCobrancaEDimob"));
const PainelObrasCronogramaSinapi = lazy(() => import("./plataforma/PainelObrasCronogramaSinapi"));
const CadastroImovelIa = lazy(() => import("./plataforma/CadastroImovelIa"));
const VistoriaImoveisApp = lazy(() => import("./plataforma/VistoriaImoveisApp"));
const ParceriasImobiliarias = lazy(() => import("./plataforma/ParceriasImobiliarias"));
const RoteiroVisitasOtimizado = lazy(() => import("./plataforma/RoteiroVisitasOtimizado"));
const RateioComissoesPage = lazy(() => import("./plataforma/RateioComissoesPage"));
const GarantiasReajustesLocacao = lazy(() => import("./plataforma/GarantiasReajustesLocacao"));
const PainelOperacaoImobiliaria = lazy(() => import("./plataforma/PainelOperacaoImobiliaria"));
const ExclusivasImobiliaria = lazy(() => import("./plataforma/ExclusivasImobiliaria"));
const DossieImovel = lazy(() => import("./plataforma/DossieImovel"));
const PosChave = lazy(() => import("./plataforma/PosChave"));
const ImovelAvancado = lazy(() => import("./plataforma/ImovelAvancado"));
const FinanciamentoTaxasEsteira = lazy(() => import("./plataforma/FinanciamentoTaxasEsteira"));
const AssistenteIaOperacao = lazy(() => import("./plataforma/AssistenteIaOperacao"));
const NegociacaoPublica = lazy(() => import("./pages/NegociacaoPublica"));
const CasaNovaPublica = lazy(() => import("./pages/CasaNovaPublica"));
const AceiteParceria = lazy(() => import("./pages/ParceriaPublica"));
const Tour360Publico = lazy(() => import("./pages/Tour360Publico"));
const AreaParceira = lazy(() => import("./pages/ParceriaPublica").then((m) => ({ default: m.AreaParceira })));
const LocacaoReguaDimobPage = lazy(() => import("./plataforma/LocacaoReguaDimobPage"));
const PaginaAplicativosAndroid = lazy(() => import("./paginas/PaginaAplicativosAndroid"));
const GovernancaIaConhecimentoLgpd = lazy(() => import("./plataforma/GovernancaIaConhecimentoLgpd"));
const BuscaSemelhancaEmbeddings = lazy(() => import("./plataforma/BuscaSemelhancaEmbeddings"));
const SketchupVideoConstrutora = lazy(() => import("./plataforma/SketchupVideoConstrutora"));
const CofreCertificadoA1Auditoria = lazy(() => import("./plataforma/CofreCertificadoA1Auditoria"));
const FotografoIaAcervoPage = lazy(() => import("./plataforma/FotografoIaAcervoPage"));
const PortaisLeadPushCorretorPage = lazy(() => import("./plataforma/PortaisLeadPushCorretorPage"));
const OpenFinanceConciliacaoCreditoPage = lazy(() => import("./plataforma/OpenFinanceConciliacaoCreditoPage"));
const McpPerguntarDadosIaPage = lazy(() => import("./plataforma/McpPerguntarDadosIaPage"));
const PainelIaImobiliaria = lazy(() => import("./plataforma/PainelIaImobiliaria"));
const Consorcios = lazy(() => import("./pages/Consorcios"));
const PainelConsorciosSite = lazy(() => import("./plataforma/PainelConsorciosSite"));

function RotaConsorcios({ gestao = false }: { gestao?: boolean }) {
  const site = useSite();
  if (!ehGamaPatrimonial(site)) {
    return <Navigate to={gestao ? "/plataforma/corban" : "/financiamento"} replace />;
  }
  return gestao ? <PainelConsorciosSite /> : <Consorcios />;
}

const espera = <span className="girando" aria-busy="true" />;

function SitePublico() {
  const site = useSite();
  const whats = linkWhatsApp(site.contatos.whatsappPlantao, `Olá! Vim pelo site da ${site.marca.nome}.`);
  return (
    <>
      <a href="#conteudo" className="pular">
        Ir para o conteúdo
      </a>
      <Cabecalho />
      <main id="conteudo">
        <Outlet />
      </main>
      <PreferenciaOrigem />
      <Rodape />
      {whats && (
        <a
          className="whats-flutuante so-celular"
          href={whats}
          target="_blank"
          rel="noreferrer"
          aria-label="Conversar no WhatsApp"
        >
          <MessageCircle aria-hidden="true" />
        </a>
      )}
      <Assistente />
      <AssistenteFlutuanteIaGuimaraes />
      <AvisoLgpd />
      <BarraNavegacaoMobile />
    </>
  );
}

export function App() {
  return (
    <Routes>
      <Route
        path="/admin/whatsapp-fila"
        element={
          <Suspense fallback={espera}>
            <WhatsappFilaTrex />
          </Suspense>
        }
      />
      <Route
        path="/whatsapp-fila"
        element={
          <Suspense fallback={espera}>
            <WhatsappFilaTrex />
          </Suspense>
        }
      />
      <Route
        path="/autorizar/open-finance"
        element={
          <Suspense fallback={<p>Carregando…</p>}>
            <AutorizarOpenFinance />
          </Suspense>
        }
      />
      <Route
        path="/fornecedor/cotacao"
        element={
          <Suspense fallback={<p>Carregando convite…</p>}>
            <PortalFornecedor />
          </Suspense>
        }
      />
      <Route
        path="/cliente"
        element={
          <Suspense fallback={espera}>
            <PortalCliente />
          </Suspense>
        }
      />
      <Route
        path="/portal"
        element={
          <Suspense fallback={espera}>
            <PortalCliente />
          </Suspense>
        }
      />
      <Route
        path="/cliente/vistorias"
        element={
          <Suspense fallback={espera}>
            <PortalCliente abaInicial="vistorias" />
          </Suspense>
        }
      />
      <Route
        path="/portal/vistorias"
        element={
          <Suspense fallback={espera}>
            <PortalCliente abaInicial="vistorias" />
          </Suspense>
        }
      />
      <Route
        path="/app-cliente"
        element={
          <Suspense fallback={espera}>
            <PortalCliente abaInicial="vistorias" />
          </Suspense>
        }
      />
      <Route
        path="/pwa/cliente"
        element={
          <Suspense fallback={espera}>
            <PortalCliente abaInicial="vistorias" />
          </Suspense>
        }
      />
      <Route
        path="/pwa/vistoria"
        element={
          <Suspense fallback={espera}>
            <PortalCliente abaInicial="vistorias" />
          </Suspense>
        }
      />
      <Route
        path="/tour/:codigo"
        element={
          <Suspense fallback={espera}>
            <TourQrCode />
          </Suspense>
        }
      />
      <Route
        path="/tour"
        element={
          <Suspense fallback={espera}>
            <TourQrCode />
          </Suspense>
        }
      />
      {/* Atalhos e redirecionamentos globais */}
      <Route path="/tours/:codigo" element={<TourLegado />} />
      <Route path="/tours" element={<Navigate to="/tour" replace />} />
      <Route path="/painel/entrar" element={<Navigate to="/painel" replace />} />
      <Route path="/login" element={<Navigate to="/painel" replace />} />
      <Route path="/entrar" element={<Navigate to="/painel" replace />} />
      <Route path="/plataforma/entrar" element={<Navigate to="/painel" replace />} />
      <Route path="/plataforma/login" element={<Navigate to="/painel" replace />} />
      <Route path="/estudio" element={<Navigate to="/plataforma/estudio-videos" replace />} />
      <Route path="/estudio-videos" element={<Navigate to="/plataforma/estudio-videos" replace />} />
      <Route path="/integracoes" element={<Navigate to="/plataforma/integracoes" replace />} />
      <Route path="/ti/integracoes" element={<Navigate to="/plataforma/integracoes" replace />} />
      <Route path="/ti" element={<Navigate to="/plataforma/integracoes" replace />} />
      <Route path="/inteligencia" element={<Navigate to="/plataforma/construtora/inteligencia" replace />} />
      <Route path="/suprimentos" element={<Navigate to="/plataforma/construtora/suprimentos" replace />} />
      <Route path="/catalogo-brasil" element={<Navigate to="/plataforma/construtora/catalogo-brasil" replace />} />
      <Route
        path="/cotacao-multi-locais"
        element={<Navigate to="/plataforma/construtora/cotacao-multi-locais" replace />}
      />
      <Route path="/lista-materiais" element={<Navigate to="/plataforma/construtora/lista-materiais" replace />} />
      <Route
        path="/comprador-semi-autonomo"
        element={<Navigate to="/plataforma/construtora/comprador-semi-autonomo" replace />}
      />
      <Route
        path="/construtora/importar-projeto-ia"
        element={<Navigate to="/plataforma/construtora/importar-projeto-ia" replace />}
      />
      <Route path="/importar-projeto" element={<Navigate to="/plataforma/construtora/importar-projeto-ia" replace />} />
      <Route path="/kytto-ia" element={<Navigate to="/plataforma/construtora/importar-projeto-ia" replace />} />
      <Route path="/construtora/ia-hub" element={<Navigate to="/plataforma/construtora/ia-hub" replace />} />
      <Route path="/ia-hub" element={<Navigate to="/plataforma/construtora/ia-hub" replace />} />
      <Route path="/guimaraes-ia" element={<Navigate to="/plataforma/construtora/ia-hub" replace />} />
      <Route path="/construtora/rdo" element={<Navigate to="/plataforma/construtora/rdo" replace />} />
      <Route path="/rdo" element={<Navigate to="/plataforma/construtora/rdo" replace />} />
      <Route path="/diario-obras" element={<Navigate to="/plataforma/construtora/rdo" replace />} />
      <Route
        path="/construtora/calculadora-bdi-tcu"
        element={<Navigate to="/plataforma/construtora/calculadora-bdi-tcu" replace />}
      />
      <Route path="/calculadora-bdi" element={<Navigate to="/plataforma/construtora/calculadora-bdi-tcu" replace />} />
      <Route path="/bdi" element={<Navigate to="/plataforma/construtora/calculadora-bdi-tcu" replace />} />
      <Route
        path="/construtora/cadastro-materiais"
        element={<Navigate to="/plataforma/construtora/cadastro-materiais" replace />}
      />
      <Route
        path="/cadastro-materiais"
        element={<Navigate to="/plataforma/construtora/cadastro-materiais" replace />}
      />
      <Route path="/materiais" element={<Navigate to="/plataforma/construtora/cadastro-materiais" replace />} />
      <Route
        path="/construtora/predios-engenharia"
        element={<Navigate to="/plataforma/construtora/predios-engenharia" replace />}
      />
      <Route path="/predios" element={<Navigate to="/plataforma/construtora/predios-engenharia" replace />} />
      <Route
        path="/construcao-vertical"
        element={<Navigate to="/plataforma/construtora/predios-engenharia" replace />}
      />
      <Route
        path="/engenharia-predial"
        element={<Navigate to="/plataforma/construtora/predios-engenharia" replace />}
      />
      <Route path="/simulador" element={<Navigate to="/simulador-obra" replace />} />
      <Route path="/mercado-regiao" element={<Navigate to="/plataforma/mercado-regiao" replace />} />
      <Route path="/mercado-diario" element={<Navigate to="/plataforma/mercado" replace />} />
      <Route path="/mercado" element={<Navigate to="/plataforma/mercado" replace />} />
      <Route path="/sentinela" element={<Navigate to="/plataforma/mercado-regiao?aba=sentinela" replace />} />
      <Route path="/corban" element={<Navigate to="/plataforma/corban" replace />} />
      <Route path="/boletos" element={<Navigate to="/plataforma/boletos" replace />} />
      <Route path="/erp" element={<Navigate to="/plataforma/erp" replace />} />
      <Route path="/admin/financeiro" element={<Navigate to="/plataforma/financeiro" replace />} />
      <Route path="/financeiro" element={<Navigate to="/plataforma/financeiro" replace />} />
      <Route path="/roleta-leads" element={<Navigate to="/plataforma/roleta-leads" replace />} />
      <Route path="/locacao-regua-dimob" element={<Navigate to="/plataforma/locacao-regua-dimob" replace />} />
      <Route path="/vistorias" element={<Navigate to="/plataforma/vistorias" replace />} />
      <Route path="/vistoria" element={<Navigate to="/plataforma/vistorias" replace />} />
      <Route path="/parcerias" element={<Navigate to="/plataforma/parcerias" replace />} />
      <Route path="/roteiro-visitas" element={<Navigate to="/plataforma/roteiro-visitas" replace />} />
      <Route path="/cadastro-imovel-ia" element={<Navigate to="/plataforma/cadastro-imovel-ia" replace />} />
      <Route path="/rateio-comissoes" element={<Navigate to="/plataforma/rateio-comissoes" replace />} />
      <Route path="/cartas-contempladas" element={<Navigate to="/consorcios" replace />} />
      <Route path="/simulador-consorcio" element={<Navigate to="/consorcios" replace />} />
      <Route path="/admin/consorcios" element={<Navigate to="/plataforma/consorcios" replace />} />
      <Route
        path="/loja-resolve"
        element={
          <Suspense fallback={espera}>
            <LojaResolvePublica />
          </Suspense>
        }
      />
      <Route
        path="/loja-resolve1"
        element={
          <Suspense fallback={espera}>
            <LojaResolveAlternativa />
          </Suspense>
        }
      />
      <Route
        path="/loja-resolve2"
        element={
          <Suspense fallback={espera}>
            <LojaResolveModernaPage />
          </Suspense>
        }
      />
      <Route path="/resolve2" element={<Navigate to="/loja-resolve2" replace />} />
      <Route path="/loja2" element={<Navigate to="/loja-resolve2" replace />} />
      <Route path="/loja" element={<Navigate to="/loja-resolve" replace />} />
      <Route path="/resolve" element={<Navigate to="/loja-resolve" replace />} />
      <Route
        path="/negociacao/:token"
        element={
          <Suspense fallback={null}>
            <NegociacaoPublica />
          </Suspense>
        }
      />
      <Route
        path="/casa-nova/:token"
        element={
          <Suspense fallback={null}>
            <CasaNovaPublica />
          </Suspense>
        }
      />
      <Route
        path="/tour/:codigo"
        element={
          <Suspense fallback={null}>
            <Tour360Publico />
          </Suspense>
        }
      />
      <Route
        path="/parcerias/aceitar/:token"
        element={
          <Suspense fallback={null}>
            <AceiteParceria />
          </Suspense>
        }
      />
      <Route
        path="/parcerias/area"
        element={
          <Suspense fallback={null}>
            <AreaParceira />
          </Suspense>
        }
      />
      <Route path="/resolve-casanova" element={<Navigate to="/loja-resolve" replace />} />
      <Route path="/resolve_casanova" element={<Navigate to="/loja-resolve" replace />} />
      <Route
        path="/resolve/parceiro"
        element={
          <Suspense fallback={espera}>
            <LojaResolvePublica />
          </Suspense>
        }
      />
      <Route
        path="/portal-parceiro"
        element={
          <Suspense fallback={espera}>
            <LojaResolvePublica />
          </Suspense>
        }
      />
      <Route
        path="/parceiro-resolve"
        element={
          <Suspense fallback={espera}>
            <LojaResolvePublica />
          </Suspense>
        }
      />
      <Route
        path="/parceiro"
        element={
          <Suspense fallback={espera}>
            <LojaResolvePublica />
          </Suspense>
        }
      />
      {/* O app iOS do corretor e links antigos abrem /app-campo/; a pasta estática só responde em index.html. */}
      <Route path="/app-campo" element={<AbrirAppCampo />} />
      <Route path="/campo/tablet" element={<AbrirAppCampo />} />
      <Route path="/campo/corretor-gestor" element={<Navigate to="/campo/tablet" replace />} />
      <Route path="/corretor/tablet" element={<Navigate to="/campo/tablet" replace />} />
      <Route path="/corretor/campo" element={<Navigate to="/campo/tablet" replace />} />
      <Route path="/plataforma/campo-tablet" element={<Navigate to="/campo/tablet" replace />} />
      <Route
        path="/resolve/tecnico"
        element={
          <Suspense fallback={espera}>
            <AppTecnicoResolve />
          </Suspense>
        }
      />
      <Route path="/tecnico" element={<Navigate to="/resolve/tecnico" replace />} />
      <Route path="/app-tecnico" element={<Navigate to="/resolve/tecnico" replace />} />
      <Route
        path="/pwa/tecnico"
        element={
          <Suspense fallback={espera}>
            <AppTecnicoResolve />
          </Suspense>
        }
      />
      <Route path="/pwa/corretor" element={<AbrirAppCampo />} />
      <Route
        path="/pwa/parceiro"
        element={
          <Suspense fallback={espera}>
            <LojaResolvePublica />
          </Suspense>
        }
      />
      <Route
        path="/open-finance-conciliacao"
        element={<Navigate to="/plataforma/open-finance-conciliacao" replace />}
      />
      <Route path="/fotografo-ia-acervo" element={<Navigate to="/plataforma/fotografo-ia-acervo" replace />} />
      <Route path="/portais-push-corretor" element={<Navigate to="/plataforma/portais-push-corretor" replace />} />
      <Route path="/mcp-dados-ia" element={<Navigate to="/plataforma/mcp-dados-ia" replace />} />
      <Route path="/ia-governanca-lgpd" element={<Navigate to="/plataforma/ia-governanca-lgpd" replace />} />
      <Route path="/busca-embeddings" element={<Navigate to="/plataforma/busca-embeddings" replace />} />
      <Route path="/sketchup-video-obras" element={<Navigate to="/plataforma/sketchup-video-obras" replace />} />
      <Route path="/otica-receita-estoque" element={<Navigate to="/plataforma/otica" replace />} />
      <Route path="/vistorias-app" element={<Navigate to="/plataforma/vistorias" replace />} />
      <Route path="/plataforma/vistorias-app" element={<Navigate to="/plataforma/vistorias" replace />} />
      <Route path="/parcerias-rede" element={<Navigate to="/plataforma/parcerias" replace />} />
      <Route path="/plataforma/parcerias-rede" element={<Navigate to="/plataforma/parcerias" replace />} />
      <Route path="/portais-lead-push" element={<Navigate to="/plataforma/portais-push-corretor" replace />} />
      <Route
        path="/plataforma/portais-lead-push"
        element={<Navigate to="/plataforma/portais-push-corretor" replace />}
      />
      <Route path="/cofre-a1-auditoria" element={<Navigate to="/plataforma/cofre-a1-auditoria" replace />} />
      <Route
        path="/plataforma"
        element={
          <Suspense fallback={espera}>
            <Plataforma />
          </Suspense>
        }
      >
        <Route
          index
          element={
            <Suspense fallback={espera}>
              <Hoje />
            </Suspense>
          }
        />
        <Route
          path="leiloes"
          element={
            <Suspense fallback={espera}>
              <Leiloes />
            </Suspense>
          }
        />
        <Route
          path="oportunidades"
          element={
            <Suspense fallback={espera}>
              <Leiloes />
            </Suspense>
          }
        />
        <Route
          path="site"
          element={
            <Suspense fallback={espera}>
              <SitePortais />
            </Suspense>
          }
        />
        <Route
          path="cerebro"
          element={
            <Suspense fallback={espera}>
              <Cerebro />
            </Suspense>
          }
        />
        <Route
          path="automacoes"
          element={
            <Suspense fallback={espera}>
              <Automacoes />
            </Suspense>
          }
        />
        <Route path="clientes-360/:id" element={<Cliente360Legado />} />
        <Route path="clientes-360" element={<Navigate to="/plataforma/cliente-360" replace />} />
        <Route path="cliente360/:id" element={<Cliente360Legado />} />
        <Route path="cliente360" element={<Navigate to="/plataforma/cliente-360" replace />} />
        <Route path="suprimentos" element={<Navigate to="/plataforma/construtora/suprimentos" replace />} />
        <Route path="compras" element={<Navigate to="/plataforma/construtora/suprimentos" replace />} />
        <Route path="inteligencia" element={<Navigate to="/plataforma/construtora/inteligencia" replace />} />
        <Route path="estudio" element={<Navigate to="/plataforma/estudio-videos" replace />} />
        <Route path="marketing/estudio" element={<Navigate to="/plataforma/estudio-videos" replace />} />
        <Route path="marketing" element={<Navigate to="/plataforma/estudio-videos" replace />} />
        <Route path="videos" element={<Navigate to="/plataforma/estudio-videos" replace />} />
        <Route path="ti/integracoes" element={<Navigate to="/plataforma/integracoes" replace />} />
        <Route path="ti" element={<Navigate to="/plataforma/integracoes" replace />} />
        <Route path="integracao" element={<Navigate to="/plataforma/integracoes" replace />} />
        <Route path="fontes" element={<Navigate to="/plataforma/integracoes" replace />} />
        <Route path="fontes/saude" element={<Navigate to="/plataforma/integracoes" replace />} />
        <Route path="sentinela" element={<Navigate to="/plataforma/mercado-regiao?aba=sentinela" replace />} />
        <Route path="mercado/sentinela" element={<Navigate to="/plataforma/mercado-regiao?aba=sentinela" replace />} />
        <Route path="mercado-sentinela" element={<Navigate to="/plataforma/mercado-regiao?aba=sentinela" replace />} />
        <Route path="arbitragem" element={<Navigate to="/plataforma/mercado-regiao?aba=sentinela" replace />} />
        <Route path="mercado-da-regiao" element={<Navigate to="/plataforma/mercado-regiao" replace />} />
        <Route path="mercado-diario" element={<Navigate to="/plataforma/mercado" replace />} />
        <Route path="mercado/diario" element={<Navigate to="/plataforma/mercado" replace />} />
        <Route path="corban/esteira" element={<Navigate to="/plataforma/corban" replace />} />
        <Route path="esteira" element={<Navigate to="/plataforma/corban" replace />} />
        <Route path="esteira-corban" element={<Navigate to="/plataforma/corban" replace />} />
        <Route
          path="comprador-inteligente"
          element={<Navigate to="/plataforma/construtora/comprador-inteligente" replace />}
        />
        <Route
          path="sincronizacao-ultra"
          element={<Navigate to="/plataforma/construtora/sincronizacao-ultra" replace />}
        />
        <Route
          path="credito"
          element={
            <Suspense fallback={espera}>
              <MesaCredito />
            </Suspense>
          }
        />
        <Route
          path="boletos"
          element={
            <Suspense fallback={espera}>
              <GestaoBoletosCobrancas />
            </Suspense>
          }
        />
        <Route
          path="corban"
          element={
            <Suspense fallback={espera}>
              <CorbanEsteira />
            </Suspense>
          }
        />
        <Route
          path="consorcios"
          element={
            <Suspense fallback={espera}>
              <RotaConsorcios gestao />
            </Suspense>
          }
        />
        <Route
          path="portal-clientes"
          element={
            <Suspense fallback={espera}>
              <GestaoPortal />
            </Suspense>
          }
        />
        <Route
          path="usuarios"
          element={
            <Suspense fallback={espera}>
              <Usuarios />
            </Suspense>
          }
        />
        <Route
          path="dados"
          element={
            <Suspense fallback={espera}>
              <DadosGrupo />
            </Suspense>
          }
        />
        <Route
          path="negocios"
          element={
            <Suspense fallback={<p role="status">Abrindo oportunidades…</p>}>
              <Negocios />
            </Suspense>
          }
        />
        <Route
          path="conhecimento"
          element={
            <Suspense fallback={<p role="status">Abrindo documentos…</p>}>
              <Conhecimento />
            </Suspense>
          }
        />
        <Route
          path="fiscal"
          element={
            <Suspense fallback={espera}>
              <FiscalGrupo />
            </Suspense>
          }
        />
        <Route
          path="cliente-360/qualificacao-regional"
          element={
            <Suspense fallback={espera}>
              <CadastroInicial />
            </Suspense>
          }
        />
        <Route
          path="construtora/inteligencia"
          element={
            <Suspense fallback={espera}>
              <InteligenciaConstrutora />
            </Suspense>
          }
        />
        <Route
          path="construtora"
          element={
            <Suspense fallback={espera}>
              <ConstrutoraGrupo />
            </Suspense>
          }
        />
        <Route
          path="construtora/suprimentos"
          element={
            <Suspense fallback={espera}>
              <SuprimentosConstrutora />
            </Suspense>
          }
        />
        <Route
          path="construtora/ia-hub"
          element={
            <Suspense fallback={espera}>
              <PainelIaEngenhariaGuimaraes />
            </Suspense>
          }
        />
        <Route
          path="construtora/importar-projeto-ia"
          element={
            <Suspense fallback={espera}>
              <KyttoIaImportarProjetoDetalhamento />
            </Suspense>
          }
        />
        <Route
          path="construtora/comprador-inteligente"
          element={
            <Suspense fallback={espera}>
              <CompradorInteligenteOperacional />
            </Suspense>
          }
        />
        <Route
          path="construtora/contratos-minutas"
          element={
            <Suspense fallback={espera}>
              <CentralContratosMinutas />
            </Suspense>
          }
        />
        <Route
          path="construtora/catalogo-brasil"
          element={
            <Suspense fallback={espera}>
              <CatalogoMateriaisBrasil />
            </Suspense>
          }
        />
        <Route
          path="construtora/cotacao-multi-locais"
          element={
            <Suspense fallback={espera}>
              <PainelCotacaoMultiLocais />
            </Suspense>
          }
        />
        <Route
          path="construtora/lista-materiais"
          element={
            <Suspense fallback={espera}>
              <ListaMateriaisObraPainel obraId="obra-central" obraNome="Residencial Guimarães & Castro" />
            </Suspense>
          }
        />
        <Route
          path="construtora/comprador-semi-autonomo"
          element={
            <Suspense fallback={espera}>
              <CompradorSemiAutonomoPainel />
            </Suspense>
          }
        />
        <Route
          path="construtora/sincronizacao-ultra"
          element={
            <Suspense fallback={espera}>
              <PainelIntegracoesCanteiroConstrutora />
            </Suspense>
          }
        />
        <Route
          path="construtora/rdo"
          element={
            <Suspense fallback={espera}>
              <PainelDiarioObrasGuimaraes />
            </Suspense>
          }
        />
        <Route
          path="construtora/calculadora-bdi-tcu"
          element={
            <Suspense fallback={espera}>
              <PainelCalculadoraBdiTcu />
            </Suspense>
          }
        />
        <Route
          path="construtora/cadastro-materiais"
          element={
            <Suspense fallback={espera}>
              <PainelCadastroMateriaisGuimaraes />
            </Suspense>
          }
        />
        <Route
          path="construtora/predios-engenharia"
          element={
            <Suspense fallback={espera}>
              <PainelEngenhariaPredialGuimaraes />
            </Suspense>
          }
        />
        <Route
          path="cadastro-imovel-ia"
          element={
            <Suspense fallback={espera}>
              <CadastroImovelIa />
            </Suspense>
          }
        />
        <Route
          path="vistorias"
          element={
            <Suspense fallback={espera}>
              <VistoriaImoveisApp />
            </Suspense>
          }
        />
        <Route
          path="parcerias"
          element={
            <Suspense fallback={espera}>
              <ParceriasImobiliarias />
            </Suspense>
          }
        />
        <Route
          path="roteiro-visitas"
          element={
            <Suspense fallback={espera}>
              <RoteiroVisitasOtimizado />
            </Suspense>
          }
        />
        <Route
          path="rateio-comissoes"
          element={
            <Suspense fallback={espera}>
              <RateioComissoesPage />
            </Suspense>
          }
        />
        <Route
          path="locacao-garantias-reajustes"
          element={
            <Suspense fallback={espera}>
              <GarantiasReajustesLocacao />
            </Suspense>
          }
        />
        <Route
          path="inteligencia-comercial"
          element={
            <Suspense fallback={espera}>
              <ExclusivasImobiliaria />
            </Suspense>
          }
        />
        <Route
          path="dossie-imovel"
          element={
            <Suspense fallback={espera}>
              <DossieImovel />
            </Suspense>
          }
        />
        <Route
          path="pos-chave"
          element={
            <Suspense fallback={espera}>
              <PosChave />
            </Suspense>
          }
        />
        <Route
          path="imovel-avancado"
          element={
            <Suspense fallback={espera}>
              <ImovelAvancado />
            </Suspense>
          }
        />
        <Route
          path="financiamento-taxas"
          element={
            <Suspense fallback={espera}>
              <FinanciamentoTaxasEsteira />
            </Suspense>
          }
        />
        <Route
          path="assistente-ia"
          element={
            <Suspense fallback={espera}>
              <AssistenteIaOperacao />
            </Suspense>
          }
        />
        <Route
          path="resolve/assistente-ia"
          element={
            <Suspense fallback={espera}>
              <AssistenteIaOperacao abaInicial="orcamento" />
            </Suspense>
          }
        />
        <Route
          path="painel-imobiliaria"
          element={
            <Suspense fallback={espera}>
              <PainelOperacaoImobiliaria />
            </Suspense>
          }
        />
        <Route
          path="locacao-regua-dimob"
          element={
            <Suspense fallback={espera}>
              <LocacaoReguaDimobPage />
            </Suspense>
          }
        />
        <Route
          path="dimob"
          element={
            <Suspense fallback={espera}>
              <LocacaoReguaDimobPage />
            </Suspense>
          }
        />
        <Route
          path="regua-cobranca"
          element={
            <Suspense fallback={espera}>
              <LocacaoReguaDimobPage />
            </Suspense>
          }
        />
        <Route
          path="ia-governanca-lgpd"
          element={
            <Suspense fallback={espera}>
              <GovernancaIaConhecimentoLgpd />
            </Suspense>
          }
        />
        <Route
          path="busca-embeddings"
          element={
            <Suspense fallback={espera}>
              <BuscaSemelhancaEmbeddings />
            </Suspense>
          }
        />
        <Route
          path="sketchup-video-obras"
          element={
            <Suspense fallback={espera}>
              <SketchupVideoConstrutora />
            </Suspense>
          }
        />
        {/* Receita e estoque da ótica ficam na tela real (receita isolada no schema otica, com trilha). */}
        <Route path="otica-receita-estoque" element={<Navigate to="/plataforma/otica" replace />} />
        <Route
          path="cofre-a1-auditoria"
          element={
            <Suspense fallback={espera}>
              <CofreCertificadoA1Auditoria />
            </Suspense>
          }
        />
        <Route
          path="fotografo-ia-acervo"
          element={
            <Suspense fallback={espera}>
              <FotografoIaAcervoPage />
            </Suspense>
          }
        />
        <Route
          path="portais-push-corretor"
          element={
            <Suspense fallback={espera}>
              <PortaisLeadPushCorretorPage />
            </Suspense>
          }
        />
        <Route
          path="open-finance-conciliacao"
          element={
            <Suspense fallback={espera}>
              <OpenFinanceConciliacaoCreditoPage />
            </Suspense>
          }
        />
        <Route
          path="mcp-dados-ia"
          element={
            <Suspense fallback={espera}>
              <McpPerguntarDadosIaPage />
            </Suspense>
          }
        />
        <Route
          path="contratos-minutas"
          element={
            <Suspense fallback={espera}>
              <CentralContratosMinutas />
            </Suspense>
          }
        />
        <Route
          path="aprovacoes"
          element={
            <Suspense fallback={espera}>
              <CentralAprovacoes />
            </Suspense>
          }
        />
        <Route
          path="oportunidades"
          element={
            <Suspense fallback={espera}>
              <Leiloes />
            </Suspense>
          }
        />
        <Route
          path="otica"
          element={
            <Suspense fallback={espera}>
              <OticaGrupo />
            </Suspense>
          }
        />
        {/* Centro de IA Imobiliária, Matchmaking, Matrícula Pericial & Feeds */}
        <Route
          path="ia-imobiliaria"
          element={
            <Suspense fallback={espera}>
              <PainelIaImobiliaria />
            </Suspense>
          }
        />
        <Route path="matchmaking-ia" element={<Navigate to="/plataforma/ia-imobiliaria" replace />} />
        <Route path="extrator-matricula" element={<Navigate to="/plataforma/ia-imobiliaria" replace />} />

        {/* Roleta de Leads com SLA 15 min e Ingestão de Portais */}
        <Route
          path="roleta-leads"
          element={
            <Suspense fallback={espera}>
              <RoletaDistribuicaoLeads />
            </Suspense>
          }
        />
        <Route path="roleta" element={<Navigate to="/plataforma/roleta-leads" replace />} />
        <Route path="distribuicao-leads" element={<Navigate to="/plataforma/roleta-leads" replace />} />

        {/* Régua de Cobrança, Repasse Proprietários & DIMOB Oficial */}
        <Route
          path="locacao-regua-dimob"
          element={
            <Suspense fallback={espera}>
              <PainelReguaCobrancaEDimob />
            </Suspense>
          }
        />
        <Route path="dimob" element={<Navigate to="/plataforma/locacao-regua-dimob" replace />} />
        <Route path="regua-cobranca" element={<Navigate to="/plataforma/locacao-regua-dimob" replace />} />

        {/* Obras SINAPI-MT, Curva S, LOB & Reajuste INCC BACEN */}
        <Route
          path="obras-sinapi-cronograma"
          element={
            <Suspense fallback={espera}>
              <PainelObrasCronogramaSinapi />
            </Suspense>
          }
        />
        <Route path="obras-cronograma" element={<Navigate to="/plataforma/obras-sinapi-cronograma" replace />} />
        <Route path="sinapi-obras" element={<Navigate to="/plataforma/obras-sinapi-cronograma" replace />} />

        {/* Lojas, caixa e PDV da ótica ficam na tela real; NFC-e só com a chave do provedor fiscal. */}
        <Route path="otica-nfce-caixas" element={<Navigate to="/plataforma/otica" replace />} />
        <Route path="otica-pdv" element={<Navigate to="/plataforma/otica" replace />} />
        <Route path="otica-lojas" element={<Navigate to="/plataforma/otica" replace />} />

        <Route
          path="captacao"
          element={
            <Suspense fallback={espera}>
              <CaptacaoCorretor />
            </Suspense>
          }
        />
        <Route
          path="cliente-360/pre-cadastros"
          element={
            <Suspense fallback={espera}>
              <PreCadastro360 />
            </Suspense>
          }
        />
        <Route
          path="cliente-360"
          element={
            <Suspense fallback={espera}>
              <Clientes360 tela="lista" />
            </Suspense>
          }
        />
        <Route
          path="documentos"
          element={
            <Suspense fallback={espera}>
              <Documentos />
            </Suspense>
          }
        />
        <Route
          path="cliente-360/inicial"
          element={
            <Suspense fallback={espera}>
              <Clientes360 tela="inicial" />
            </Suspense>
          }
        />
        <Route
          path="cliente-360/revisao"
          element={
            <Suspense fallback={espera}>
              <Clientes360 tela="revisao" />
            </Suspense>
          }
        />
        <Route
          path="atendimento"
          element={
            <Suspense fallback={espera}>
              <AtendimentoWhatsApp />
            </Suspense>
          }
        />
        <Route
          path="whatsapp-fila"
          element={
            <Suspense fallback={espera}>
              <WhatsappFilaTrex />
            </Suspense>
          }
        />
        <Route
          path="atendimento-ia"
          element={
            <Suspense fallback={espera}>
              <AtendimentoIaSuperHumana />
            </Suspense>
          }
        />
        <Route
          path="casito"
          element={
            <Suspense fallback={espera}>
              <AtendimentoIaSuperHumana />
            </Suspense>
          }
        />
        <Route
          path="mascote"
          element={
            <Suspense fallback={espera}>
              <AtendimentoIaSuperHumana />
            </Suspense>
          }
        />
        <Route
          path="canais/atendimento"
          element={
            <Suspense fallback={espera}>
              <AtendimentoWhatsApp />
            </Suspense>
          }
        />
        <Route
          path="canais"
          element={
            <Suspense fallback={espera}>
              <AtendimentoWhatsApp />
            </Suspense>
          }
        />
        <Route
          path="canais/whatsapp"
          element={
            <Suspense fallback={espera}>
              <AtendimentoWhatsApp />
            </Suspense>
          }
        />
        <Route
          path="whatsapp"
          element={
            <Suspense fallback={espera}>
              <AtendimentoWhatsApp />
            </Suspense>
          }
        />
        <Route
          path="cliente-360/segmentos"
          element={
            <Suspense fallback={espera}>
              <Clientes360 tela="segmentos" />
            </Suspense>
          }
        />
        <Route
          path="analise-credito"
          element={
            <Suspense fallback={espera}>
              <AnaliseCredito />
            </Suspense>
          }
        />
        <Route
          path="cliente-360/:id"
          element={
            <Suspense fallback={espera}>
              <Clientes360 tela="perfil" />
            </Suspense>
          }
        />
        <Route
          path="integracoes"
          element={
            <Suspense fallback={espera}>
              <IntegracoesGrupo />
            </Suspense>
          }
        />
        <Route
          path="agentes"
          element={
            <Suspense fallback={espera}>
              <Agentes />
            </Suspense>
          }
        />
        <Route
          path="estudio-videos"
          element={
            <Suspense fallback={espera}>
              <RotaEstudioVideos />
            </Suspense>
          }
        />
        <Route
          path="operacao-imobiliaria"
          element={
            <Suspense fallback={espera}>
              <OperacaoImobiliaria />
            </Suspense>
          }
        />
        <Route
          path="demanda"
          element={
            <Suspense fallback={espera}>
              <RadarDemanda />
            </Suspense>
          }
        />
        <Route
          path="grafo"
          element={
            <Suspense fallback={espera}>
              <Grafo />
            </Suspense>
          }
        />
        <Route
          path="mercado"
          element={
            <Suspense fallback={espera}>
              <MercadoDiario />
            </Suspense>
          }
        />
        <Route
          path="mercado-regiao"
          element={
            <Suspense fallback={espera}>
              <MercadoRegiao />
            </Suspense>
          }
        />
        <Route
          path="mercado-regiao/detalhe"
          element={
            <Suspense fallback={espera}>
              <MercadoRegiaoDetalhe />
            </Suspense>
          }
        />
        <Route
          path="erp"
          element={
            <Suspense fallback={espera}>
              <ErpKyttoMultiModulo />
            </Suspense>
          }
        />
        <Route
          path="resolve"
          element={
            <Suspense fallback={espera}>
              <ErpKyttoMultiModulo />
            </Suspense>
          }
        />
        <Route
          path="loja-resolve"
          element={
            <Suspense fallback={espera}>
              <LojaResolvePublica />
            </Suspense>
          }
        />
        <Route path="campo-tablet" element={<AbrirAppCampo />} />
        <Route
          path="resolve/tecnico"
          element={
            <Suspense fallback={espera}>
              <AppTecnicoResolve />
            </Suspense>
          }
        />
        <Route path="loja" element={<Navigate to="/plataforma/loja-resolve" replace />} />
        <Route path="loja-publica" element={<Navigate to="/plataforma/loja-resolve" replace />} />
        <Route path="resolve-casanova" element={<Navigate to="/plataforma/loja-resolve" replace />} />
        <Route path="resolve_casanova" element={<Navigate to="/plataforma/loja-resolve" replace />} />
        <Route
          path="resolve/parceiro"
          element={
            <Suspense fallback={espera}>
              <LojaResolvePublica />
            </Suspense>
          }
        />
        <Route
          path="portal-parceiro"
          element={
            <Suspense fallback={espera}>
              <LojaResolvePublica />
            </Suspense>
          }
        />
        <Route path="tecnico" element={<Navigate to="/plataforma/resolve/tecnico" replace />} />
        <Route path="app-tecnico" element={<Navigate to="/plataforma/resolve/tecnico" replace />} />
        <Route
          path="financeiro"
          element={
            <Suspense fallback={espera}>
              <FinanceiroRazao />
            </Suspense>
          }
        />
        <Route
          path="cadastros-base"
          element={
            <Suspense fallback={espera}>
              <CadastrosBase />
            </Suspense>
          }
        />
        <Route
          path="administracao"
          element={
            <Suspense fallback={espera}>
              <CadastrosBase />
            </Suspense>
          }
        />
        <Route
          path="telemetria"
          element={
            <Suspense fallback={espera}>
              <TelemetriaCircuitosPage />
            </Suspense>
          }
        />
        <Route
          path="administracao/telemetria"
          element={
            <Suspense fallback={espera}>
              <TelemetriaCircuitosPage />
            </Suspense>
          }
        />
        <Route
          path="consulta-cpf"
          element={
            <Suspense fallback={espera}>
              <ConsultaCpfPage />
            </Suspense>
          }
        />
        <Route path="score-detalhe" element={<Navigate to="/plataforma/consulta-cpf" replace />} />
        <Route path="consulta-cpf/score-detalhe" element={<Navigate to="/plataforma/consulta-cpf" replace />} />
        <Route
          path="mercado-concorrentes"
          element={
            <Suspense fallback={espera}>
              <MercadoRegiao />
            </Suspense>
          }
        />
        <Route
          path="privacidade"
          element={
            <Suspense fallback={espera}>
              <PrivacidadePlataforma />
            </Suspense>
          }
        />
        <Route
          element={
            <div className="gestao-operacao">
              <Outlet />
            </div>
          }
        >
          <Route path="funil" element={<TelaGestao modo="funil" />} />
          <Route
            path="agenda"
            element={
              <Suspense fallback={espera}>
                <AgendaUnificada />
              </Suspense>
            }
          />
          <Route path="clientes" element={<TelaGestao modo="clientes" />} />
          <Route
            path="pedidos"
            element={
              <Suspense fallback={espera}>
                <Pedidos />
              </Suspense>
            }
          />
          <Route
            path="central-pedidos"
            element={
              <Suspense fallback={espera}>
                <PedidosCentral />
              </Suspense>
            }
          />
          <Route
            path="imoveis"
            element={
              <Suspense fallback={espera}>
                <Imoveis />
              </Suspense>
            }
          />
          <Route
            path="imoveis/:id"
            element={
              <Suspense fallback={espera}>
                <EditarImovel />
              </Suspense>
            }
          />
          <Route
            path="importar"
            element={
              <Suspense fallback={espera}>
                <Importar />
              </Suspense>
            }
          />
          <Route
            path="indicadores"
            element={
              <Suspense fallback={espera}>
                <Resumo />
              </Suspense>
            }
          />
        </Route>
      </Route>
      <Route
        path="/painel"
        element={
          <Suspense fallback={espera}>
            <Painel />
          </Suspense>
        }
      >
        <Route
          index
          element={
            <Suspense fallback={<p role="status">Abrindo central…</p>}>
              <Central />
            </Suspense>
          }
        />
        <Route
          path="indicadores"
          element={
            <Suspense fallback={espera}>
              <Resumo />
            </Suspense>
          }
        />
        <Route path="funil" element={<TelaGestao modo="funil" />} />
        <Route path="clientes" element={<TelaGestao modo="clientes" />} />
        <Route
          path="agenda"
          element={
            <Suspense fallback={<p role="status">Carregando agenda de visitas…</p>}>
              <AgendaVisitasPainel />
            </Suspense>
          }
        />
        <Route
          path="imoveis"
          element={
            <Suspense fallback={<p role="status">Carregando imóveis…</p>}>
              <Imoveis />
            </Suspense>
          }
        />
        <Route
          path="captacao"
          element={
            <Suspense fallback={espera}>
              <CaptacaoCorretor />
            </Suspense>
          }
        />
        <Route
          path="imoveis/novo"
          element={
            <Suspense fallback={<p role="status">Carregando editor…</p>}>
              <EditarImovel />
            </Suspense>
          }
        />
        <Route
          path="imoveis/:id"
          element={
            <Suspense fallback={<p role="status">Carregando editor…</p>}>
              <EditarImovel />
            </Suspense>
          }
        />
        <Route
          path="pedidos"
          element={
            <Suspense fallback={espera}>
              <Pedidos />
            </Suspense>
          }
        />
        <Route
          path="importar"
          element={
            <Suspense fallback={espera}>
              <Importar />
            </Suspense>
          }
        />
        <Route
          path="aplicativo"
          element={
            <Suspense fallback={espera}>
              <PainelAplicativo />
            </Suspense>
          }
        />
        <Route path="aplicativos" element={<Navigate to="/painel/aplicativo" replace />} />
        <Route
          path="checklist-visita"
          element={
            <Suspense fallback={espera}>
              <PainelChecklistVisita />
            </Suspense>
          }
        />
        <Route
          path="vistoria-locacao"
          element={
            <Suspense fallback={espera}>
              <PainelVistoriaLocacao />
            </Suspense>
          }
        />
        <Route path="vistorias" element={<Navigate to="/painel/vistoria-locacao" replace />} />
      </Route>
      <Route path="/plataforma/*" element={<Navigate to="/plataforma" replace />} />
      <Route element={<SitePublico />}>
        <Route index element={<Inicio />} />
        <Route
          path="simulador-obra"
          element={
            <Suspense fallback={espera}>
              <SimuladorObraPublico />
            </Suspense>
          }
        />
        <Route
          path="descobrir"
          element={
            <Suspense fallback={espera}>
              <Descobrir />
            </Suspense>
          }
        />
        <Route
          path="selecao"
          element={
            <Suspense fallback={espera}>
              <SelecaoPrivada />
            </Suspense>
          }
        />
        <Route path="imoveis" element={<Busca />} />
        <Route
          path="imovel/:slug"
          element={
            <Suspense fallback={espera}>
              <Detalhe />
            </Suspense>
          }
        />

        <Route
          path="favoritos"
          element={
            <Suspense fallback={espera}>
              <Favoritos />
            </Suspense>
          }
        />
        <Route path="financiamento" element={<Financiamento />} />
        <Route
          path="consorcios"
          element={
            <Suspense fallback={espera}>
              <RotaConsorcios />
            </Suspense>
          }
        />
        <Route path="anunciar" element={<Anunciar />} />
        <Route path="encomendar" element={<Encomendar />} />
        <Route path="quanto-vale" element={<QuantoVale />} />
        <Route path="proprietario/:token" element={<Proprietario />} />
        <Route path="assinar/:token" element={<AssinarDocumento />} />
        <Route path="verificar-assinatura" element={<VerificarAssinatura />} />
        <Route path="verificar-assinatura/:codigo" element={<VerificarAssinatura />} />
        <Route path="a-imobiliaria" element={<Empresa />} />
        <Route
          path="aplicativos"
          element={
            <Suspense fallback={espera}>
              <PaginaAplicativosAndroid />
            </Suspense>
          }
        />
        <Route path="apps" element={<Navigate to="/aplicativos" replace />} />
        <Route path="apk" element={<Navigate to="/aplicativos" replace />} />
        <Route
          path="plataforma/aplicativos"
          element={
            <Suspense fallback={espera}>
              <PaginaAplicativosAndroid />
            </Suspense>
          }
        />
        <Route
          path="painel/aplicativos"
          element={
            <Suspense fallback={espera}>
              <PaginaAplicativosAndroid />
            </Suspense>
          }
        />
        <Route path="privacidade" element={<Privacidade />} />
        <Route path="*" element={<NaoEncontrado />} />
      </Route>
    </Routes>
  );
}
