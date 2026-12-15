import { Check, DollarSign, FileText, Package, RefreshCw, ShieldCheck, Sparkles, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import type { ItemCatalogoMt } from "./CatalogoMateriaisMt";

export interface ModalCadastroMaterialProps {
  aberto: boolean;
  onFechar: () => void;
  onSalvar: (material: ItemCatalogoMt) => void;
  materialEdicao?: ItemCatalogoMt | null;
  modoDuplicacao?: boolean;
}

export const CATEGORIAS_OFICIAIS = [
  "Aço e Metais",
  "Agregados Minerais",
  "Alvenarias e Fechamentos",
  "Cimentos e Argamassas",
  "Coberturas e Telhados",
  "Estrutural e Aço",
  "Fixações e Serralheria",
  "Iluminação",
  "Impermeabilização e Drenagem",
  "Instalações Elétricas",
  "Instalações Hidráulicas e Esgoto",
  "Louças e Metais Sanitários",
  "Madeiramento e Esquadrias",
  "Madeiras, Decks e Marcenaria",
  "Máquinas e Equipamentos",
  "Pisos e Revestimentos",
  "Pinturas e Acabamentos",
  "Serviços de Engenharia e Instalações (SINAPI-MT)",
  "Outros Materiais de Construção",
];

export const UNIDADES_MEDIDA = [
  { sigla: "UN", nome: "Unidade" },
  { sigla: "M", nome: "Metro Linear" },
  { sigla: "M2", nome: "Metro Quadrado" },
  { sigla: "M3", nome: "Metro Cúbico" },
  { sigla: "KG", nome: "Quilograma" },
  { sigla: "SC", nome: "Saco" },
  { sigla: "CJ", nome: "Conjunto" },
  { sigla: "CX", nome: "Caixa" },
  { sigla: "BARRA", nome: "Barra (6m / 12m)" },
  { sigla: "L", nome: "Litro" },
  { sigla: "TB", nome: "Tubo" },
  { sigla: "ROLO", nome: "Rolo" },
  { sigla: "MIL", nome: "Milheiro" },
  { sigla: "H", nome: "Hora (Mão de Obra)" },
];

export default function ModalCadastroMaterial({
  aberto,
  onFechar,
  onSalvar,
  materialEdicao,
  modoDuplicacao = false,
}: ModalCadastroMaterialProps) {
  const [abaAtiva, setAbaAtiva] = useState<"geral" | "precos" | "fiscal" | "previa">("geral");
  const [termoIa, setTermoIa] = useState("");
  const [analisandoIa, setAnalisandoIa] = useState(false);
  const [sucessoIa, setSucessoIa] = useState(false);

  // Campos do formulário
  const [id, setId] = useState("");
  const [codigo, setCodigo] = useState("");
  const [codigoCaixa, setCodigoCaixa] = useState("");
  const [tipo, setTipo] = useState<"material" | "servico">("material");
  const [categoria, setCategoria] = useState("Pisos e Revestimentos");
  const [descricao, setDescricao] = useState("");
  const [unidade, setUnidade] = useState("UN");
  const [especificacaoTecnica, setEspecificacaoTecnica] = useState("");
  const [perdaTecnicaPadrao, setPerdaTecnicaPadrao] = useState(5);

  // Comercial & Preços
  const [precoReais, setPrecoReais] = useState<number>(0);
  const [precoDesoneradoReais, setPrecoDesoneradoReais] = useState<number>(0);
  const [estoqueMinimo, setEstoqueMinimo] = useState<number>(10);
  const [pontoPedido, setPontoPedido] = useState<number>(20);
  const [politicaMarca, setPoliticaMarca] = useState<"sem_marca" | "marcas_homologadas" | "marca_obrigatoria">(
    "marcas_homologadas",
  );
  const [marcaSugerida, setMarcaSugerida] = useState("");
  const [marcasHomologadas, setMarcasHomologadas] = useState<string[]>([]);
  const [novaMarcaInput, setNovaMarcaInput] = useState("");

  // Fiscal MT
  const [ncm, setNcm] = useState("");
  const [cest, setCest] = useState("");
  const [cfopPadrao, setCfopPadrao] = useState("1.405");
  const [origem, setOrigem] = useState(0);
  const [tipoSped, setTipoSped] = useState("00");
  const [aliquotaIcmsMt, setAliquotaIcmsMt] = useState(17);
  const [sujeitoIcmsSt, setSujeitoIcmsSt] = useState(true);
  const [fethabAplicavel, setFethabAplicavel] = useState(false);
  const [aliquotaPis, setAliquotaPis] = useState(1.65);
  const [aliquotaCofins, setAliquotaCofins] = useState(7.6);
  // Reforma Tributária do Consumo (RTC - LC 214/2025)
  const [cstRtc, setCstRtc] = useState("000");
  const [cClassTrib, setCClassTrib] = useState("000001");
  const [creditoIbsCbsApropriavel, setCreditoIbsCbsApropriavel] = useState(true);

  // Inicialização ao abrir ou mudar material
  useEffect(() => {
    if (!aberto) return;

    if (materialEdicao) {
      setId(modoDuplicacao ? `MAT-USR-${Date.now().toString().slice(-6)}` : materialEdicao.id);
      setCodigo(modoDuplicacao ? `${materialEdicao.codigo}-COPIA` : materialEdicao.codigo);
      setCodigoCaixa(materialEdicao.codigoCaixa || "");
      setTipo(materialEdicao.tipo || "material");
      setCategoria(materialEdicao.categoria || "Outros Materiais de Construção");
      setDescricao(modoDuplicacao ? `${materialEdicao.descricao} (CÓPIA)` : materialEdicao.descricao);
      setUnidade(materialEdicao.unidade || "UN");
      setEspecificacaoTecnica(materialEdicao.especificacaoTecnica || "");
      setPerdaTecnicaPadrao(materialEdicao.perdaTecnicaPadrao ?? 5);

      setPrecoReais(materialEdicao.precoReferenciaCentavos ? materialEdicao.precoReferenciaCentavos / 100 : 0);
      setPrecoDesoneradoReais(
        materialEdicao.precoNaoDesoneradoCentavos
          ? materialEdicao.precoNaoDesoneradoCentavos / 100
          : materialEdicao.precoReferenciaCentavos / 100,
      );
      setEstoqueMinimo(materialEdicao.estoqueMinimo ?? 10);
      setPontoPedido(materialEdicao.pontoPedido ?? 20);
      setPoliticaMarca(materialEdicao.politicaMarca || "marcas_homologadas");
      setMarcaSugerida(materialEdicao.marcaSugerida || "");
      setMarcasHomologadas(materialEdicao.marcasHomologadas ? [...materialEdicao.marcasHomologadas] : []);

      setNcm(materialEdicao.ncm || "");
      setCest(materialEdicao.cest || "");
      setCfopPadrao(materialEdicao.cfopPadrao || "1.405");
      setOrigem(materialEdicao.origem ?? 0);
      setTipoSped(materialEdicao.tipoSped || "00");
      setAliquotaIcmsMt(materialEdicao.aliquotaIcmsMt ?? 17);
      setSujeitoIcmsSt(materialEdicao.sujeitoIcmsSt ?? true);
      setFethabAplicavel(materialEdicao.fethabAplicavel ?? false);
      setAliquotaPis(materialEdicao.aliquotaPis ?? 1.65);
      setAliquotaCofins(materialEdicao.aliquotaCofins ?? 7.6);
      setCstRtc(materialEdicao.cstRtc || "000");
      setCClassTrib(materialEdicao.cClassTrib || "000001");
      setCreditoIbsCbsApropriavel(materialEdicao.creditoIbsCbsApropriavel ?? true);
    } else {
      // Novo Material em branco
      const novoId = `MAT-USR-${Date.now().toString().slice(-6)}`;
      setId(novoId);
      setCodigo(`GUIM-${Date.now().toString().slice(-5)}`);
      setCodigoCaixa("");
      setTipo("material");
      setCategoria("Pisos e Revestimentos");
      setDescricao("");
      setUnidade("UN");
      setEspecificacaoTecnica("");
      setPerdaTecnicaPadrao(5);
      setPrecoReais(0);
      setPrecoDesoneradoReais(0);
      setEstoqueMinimo(10);
      setPontoPedido(20);
      setPoliticaMarca("marcas_homologadas");
      setMarcaSugerida("");
      setMarcasHomologadas([]);
      setNcm("6907.21.00");
      setCest("10.034.00");
      setCfopPadrao("1.405");
      setOrigem(0);
      setTipoSped("00");
      setAliquotaIcmsMt(17);
      setSujeitoIcmsSt(true);
      setFethabAplicavel(false);
      setAliquotaPis(1.65);
      setAliquotaCofins(7.6);
    }
    setAbaAtiva("geral");
    setTermoIa("");
    setSucessoIa(false);
  }, [aberto, materialEdicao, modoDuplicacao]);

  if (!aberto) return null;

  // Assistente Inteligente com IA
  const executarAssistenteIa = () => {
    const texto = (termoIa || descricao).trim().toLowerCase();
    if (!texto) return;

    setAnalisandoIa(true);
    setSucessoIa(false);

    setTimeout(() => {
      // Motor de classificação de engenharia
      if (
        texto.includes("tubo") ||
        texto.includes("conex") ||
        texto.includes("esgoto") ||
        texto.includes("joelho") ||
        texto.includes("ppr") ||
        texto.includes("valvula")
      ) {
        setCategoria("Instalações Hidráulicas e Esgoto");
        setUnidade(texto.includes("tubo") || texto.includes("barra") ? "M" : "UN");
        setNcm("3917.23.00");
        setCest("10.007.00");
        setSujeitoIcmsSt(true);
        setCfopPadrao("1.405");
        setFethabAplicavel(false);
        setMarcasHomologadas(["Tigre", "Amanco Wavin", "Krona", "Fortlev"]);
        setMarcaSugerida("Tigre");
        setPerdaTecnicaPadrao(5);
        if (precoReais === 0) setPrecoReais(45.5);
      } else if (
        texto.includes("cabo") ||
        texto.includes("fio") ||
        texto.includes("disjuntor") ||
        texto.includes("quadro") ||
        texto.includes("eletroduto") ||
        texto.includes("dps") ||
        texto.includes("dr")
      ) {
        setCategoria("Instalações Elétricas");
        setUnidade(texto.includes("cabo") || texto.includes("fio") ? "M" : "UN");
        setNcm("8544.49.00");
        setCest("10.021.00");
        setSujeitoIcmsSt(true);
        setCfopPadrao("1.405");
        setFethabAplicavel(false);
        setMarcasHomologadas(["Sil Fios", "Prysmian", "Schneider Electric", "Siemens", "Cobrecom"]);
        setMarcaSugerida("Sil Fios");
        setPerdaTecnicaPadrao(3);
        if (precoReais === 0) setPrecoReais(32.0);
      } else if (
        texto.includes("porcelanato") ||
        texto.includes("piso") ||
        texto.includes("revestimento") ||
        texto.includes("ceramica") ||
        texto.includes("rodape") ||
        texto.includes("vinilico")
      ) {
        setCategoria("Pisos e Revestimentos");
        setUnidade(texto.includes("rodape") ? "M" : "M2");
        setNcm("6907.21.00");
        setCest("10.034.00");
        setSujeitoIcmsSt(true);
        setCfopPadrao("1.405");
        setFethabAplicavel(false);
        setMarcasHomologadas(["Portobello", "Biancogres", "Eliane", "Portinari", "Santa Luzia", "Ceusa"]);
        setMarcaSugerida("Portobello");
        setPerdaTecnicaPadrao(10);
        if (precoReais === 0) setPrecoReais(119.9);
      } else if (
        texto.includes("cimento") ||
        texto.includes("argamassa") ||
        texto.includes("rejunte") ||
        texto.includes("concreto")
      ) {
        setCategoria("Cimentos e Argamassas");
        setUnidade(texto.includes("concreto") ? "M3" : texto.includes("rejunte") ? "KG" : "SC");
        setNcm(texto.includes("cimento") ? "2523.29.10" : "3824.50.00");
        setCest(texto.includes("cimento") ? "05.001.00" : "10.046.00");
        setSujeitoIcmsSt(true);
        setCfopPadrao("1.405");
        setFethabAplicavel(false);
        setMarcasHomologadas(["Votoran", "Quartzolit", "Votomassa", "Sika", "Ciplan"]);
        setMarcaSugerida("Votoran");
        setPerdaTecnicaPadrao(8);
        if (precoReais === 0) setPrecoReais(39.9);
      } else if (
        texto.includes("areia") ||
        texto.includes("brita") ||
        texto.includes("pedrisco") ||
        texto.includes("rachao") ||
        texto.includes("saibro")
      ) {
        setCategoria("Agregados Minerais");
        setUnidade("M3");
        setNcm(texto.includes("areia") ? "2505.10.00" : "2517.10.00");
        setCest("05.002.00");
        setSujeitoIcmsSt(false);
        setCfopPadrao("1.102");
        setFethabAplicavel(true); // FETHAB incide sobre minerais em MT
        setMarcasHomologadas(["Pedreira Tangará MT", "Areais Tangará MT", "Mineração Parecis"]);
        setMarcaSugerida("Pedreira Tangará MT");
        setPerdaTecnicaPadrao(12);
        if (precoReais === 0) setPrecoReais(88.0);
      } else if (
        texto.includes("manta") ||
        texto.includes("impermeabiliz") ||
        texto.includes("viaplus") ||
        texto.includes("sikatop") ||
        texto.includes("primer") ||
        texto.includes("dreno")
      ) {
        setCategoria("Impermeabilização e Drenagem");
        setUnidade(texto.includes("manta") ? "M2" : texto.includes("dreno") ? "M" : "CJ");
        setNcm("6807.10.00");
        setCest("10.045.00");
        setSujeitoIcmsSt(true);
        setCfopPadrao("1.405");
        setFethabAplicavel(false);
        setMarcasHomologadas(["Vedacit", "Viapol", "Sika", "Denver", "Dryko"]);
        setMarcaSugerida("Vedacit");
        setPerdaTecnicaPadrao(7);
        if (precoReais === 0) setPrecoReais(65.0);
      } else if (
        texto.includes("tinta") ||
        texto.includes("verniz") ||
        texto.includes("massa corrida") ||
        texto.includes("textura") ||
        texto.includes("esmalte")
      ) {
        setCategoria("Pinturas e Acabamentos");
        setUnidade(texto.includes("massa") || texto.includes("textura") ? "UN" : "L");
        setNcm("3209.10.10");
        setCest("10.040.00");
        setSujeitoIcmsSt(true);
        setCfopPadrao("1.405");
        setFethabAplicavel(false);
        setMarcasHomologadas(["Suvinil", "Coral", "Sherwin-Williams", "Terracor"]);
        setMarcaSugerida("Suvinil");
        setPerdaTecnicaPadrao(5);
        if (precoReais === 0) setPrecoReais(380.0);
      } else if (
        texto.includes("aco") ||
        texto.includes("vergalhao") ||
        texto.includes("ca-50") ||
        texto.includes("ca-60") ||
        texto.includes("tela")
      ) {
        setCategoria("Estrutural e Aço");
        setUnidade(texto.includes("tela") ? "M2" : "KG");
        setNcm("7214.20.00");
        setCest("10.001.00");
        setSujeitoIcmsSt(true);
        setCfopPadrao("1.405");
        setFethabAplicavel(false);
        setMarcasHomologadas(["Gerdau", "ArcelorMittal", "CSN", "Simec"]);
        setMarcaSugerida("Gerdau");
        setPerdaTecnicaPadrao(7);
        if (precoReais === 0) setPrecoReais(8.5);
      } else if (texto.includes("porta") || texto.includes("janela") || texto.includes("esquadria")) {
        setCategoria("Madeiramento e Esquadrias");
        setUnidade("UN");
        setNcm("4418.20.00");
        setCest("10.013.00");
        setSujeitoIcmsSt(true);
        setCfopPadrao("1.405");
        setFethabAplicavel(false);
        setMarcasHomologadas(["Pormade", "Sasazaki", "Rohden", "Alumax MT"]);
        setMarcaSugerida("Pormade");
        setPerdaTecnicaPadrao(2);
        if (precoReais === 0) setPrecoReais(750.0);
      } else if (
        texto.includes("bacia") ||
        texto.includes("torneira") ||
        texto.includes("cuba") ||
        texto.includes("chuveiro")
      ) {
        setCategoria("Louças e Metais Sanitários");
        setUnidade("UN");
        setNcm("6910.10.00");
        setCest("10.026.00");
        setSujeitoIcmsSt(true);
        setCfopPadrao("1.405");
        setFethabAplicavel(false);
        setMarcasHomologadas(["Deca", "Docol", "Roca", "Celite", "Fabrimar"]);
        setMarcaSugerida("Deca");
        setPerdaTecnicaPadrao(3);
        if (precoReais === 0) setPrecoReais(450.0);
      }

      // Se a descrição ainda estiver vazia, usa o termo digitado em maiúsculas
      if (!descricao.trim()) {
        setDescricao(termoIa.toUpperCase());
      }
      if (!especificacaoTecnica.trim()) {
        setEspecificacaoTecnica(
          `Insumo especificado para obras da Guimarães Construtora conforme normas ABNT NBR aplicáveis. Armazenamento adequado em canteiro e controle tecnológico de recebimento de suprimentos.`,
        );
      }

      setAnalisandoIa(false);
      setSucessoIa(true);
    }, 450);
  };

  const adicionarMarca = () => {
    const nome = novaMarcaInput.trim();
    if (nome && !marcasHomologadas.includes(nome)) {
      setMarcasHomologadas([...marcasHomologadas, nome]);
      setNovaMarcaInput("");
      if (!marcaSugerida) setMarcaSugerida(nome);
    }
  };

  const removerMarca = (nome: string) => {
    const novas = marcasHomologadas.filter((m) => m !== nome);
    setMarcasHomologadas(novas);
    if (marcaSugerida === nome) {
      setMarcaSugerida(novas[0] || "");
    }
  };

  const submeter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim()) {
      alert("Por favor, preencha a descrição do material.");
      setAbaAtiva("geral");
      return;
    }

    const materialFinal: ItemCatalogoMt = {
      id: id || `MAT-USR-${Date.now().toString().slice(-6)}`,
      codigo: codigo || `GUIM-${Date.now().toString().slice(-5)}`,
      codigoCaixa: codigoCaixa || undefined,
      tipo,
      categoria,
      descricao: descricao.trim().toUpperCase(),
      unidade: unidade.toUpperCase(),
      especificacaoTecnica:
        especificacaoTecnica.trim() || `Insumo homologado Guimarães Construtora MT para obras e orçamentos executivos.`,
      ncm: ncm.trim() || "0000.00.00",
      cest: cest.trim() || "00.000.00",
      cfopPadrao: cfopPadrao || (sujeitoIcmsSt ? "1.405" : "1.102"),
      origem,
      tipoSped,
      aliquotaIcmsMt,
      sujeitoIcmsSt,
      fethabAplicavel,
      cstPis: "01",
      aliquotaPis,
      cstCofins: "01",
      aliquotaCofins,
      ufReferencia: "MT",
      precoReferenciaCentavos: Math.round(Number(precoReais || 0) * 100),
      precoNaoDesoneradoCentavos: Math.round(Number(precoDesoneradoReais || precoReais || 0) * 100),
      politicaMarca,
      marcaSugerida: marcaSugerida || (marcasHomologadas[0] ?? ""),
      marcasHomologadas: marcasHomologadas.length > 0 ? marcasHomologadas : ["Guimarães Construtora Padrão"],
      origemRegistro: "USUARIO_GUIMARAES_CONSTRUTORA",
      mesReferencia: "12/2026",
      perdaTecnicaPadrao: Number(perdaTecnicaPadrao || 0),
      estoqueMinimo: Number(estoqueMinimo || 0),
      pontoPedido: Number(pontoPedido || 0),
      cstRtc,
      cClassTrib,
      aliquotaCbsTeste2026: 0.9,
      aliquotaIbsEstadualTeste2026: 0.075,
      aliquotaIbsMunicipalTeste2026: 0.025,
      aliquotaTotalIbsTeste2026: 0.1,
      aliquotaCbsPlena2033: 8.8,
      aliquotaIbsEstadualPlena2033: 13.275,
      aliquotaIbsMunicipalPlena2033: 4.425,
      aliquotaTotalIbsPlena2033: 17.7,
      creditoIbsCbsApropriavel,
      percentualCreditoApropriavel: creditoIbsCbsApropriavel ? 100 : 0,
      reformaTributariaRegime: "Regime Regular RTC (LC 214/2025)",
      repositorioOficialRfb: "https://github.com/ReceitaFederal/calculadora-rtc-regime-regular",
    };

    onSalvar(materialFinal);
  };

  const reais = (valor: number) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "880px",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* Cabeçalho */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
            color: "#ffffff",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: "10px",
                background: "#E0531A",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
              }}
            >
              <Package size={22} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "#ffffff" }}>
                {modoDuplicacao
                  ? "Duplicar Material / Insumo"
                  : materialEdicao
                    ? "Editar Material Homologado"
                    : "Cadastrar Novo Material de Obra"}
              </h2>
              <span style={{ fontSize: "12px", color: "#cbd5e1" }}>
                Guimarães Construtora · Catálogo Técnico SINAPI-MT & SEFAZ-MT
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{
              background: "rgba(255, 255, 255, 0.1)",
              border: "none",
              color: "#ffffff",
              width: 32,
              height: 32,
              borderRadius: "50%",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Barra de Assistente IA Inteligente */}
        <div
          style={{
            padding: "14px 24px",
            background: "#fff7ed",
            borderBottom: "1px solid #fed7aa",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Sparkles size={16} color="#E0531A" />
              <span style={{ fontSize: "13px", fontWeight: 800, color: "#9a3412" }}>
                Assistente de Engenharia & Enquadramento Fiscal com IA
              </span>
            </div>
            {sucessoIa && (
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#166534",
                  background: "#dcfce7",
                  padding: "2px 8px",
                  borderRadius: "12px",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Check size={12} /> Sugestões tributárias e técnicas aplicadas com sucesso!
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <input
              type="text"
              value={termoIa}
              onChange={(e) => setTermoIa(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  executarAssistenteIa();
                }
              }}
              placeholder="Digite o nome comum ou cole da NF-e (ex: Tubo Tigre esgoto 100mm, Porcelanato Portinari 120x120, Concreto fck 30 MPa)"
              style={{
                flex: 1,
                padding: "9px 14px",
                borderRadius: "8px",
                border: "1px solid #fdba74",
                fontSize: "13px",
                outline: "none",
                background: "#ffffff",
              }}
            />
            <button
              type="button"
              onClick={executarAssistenteIa}
              disabled={analisandoIa}
              style={{
                background: "#E0531A",
                color: "#ffffff",
                border: "none",
                padding: "0 18px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              {analisandoIa ? (
                <>
                  <RefreshCw size={14} className="animar-giro" /> Analisando...
                </>
              ) : (
                <>
                  <Sparkles size={14} /> Preencher com IA
                </>
              )}
            </button>
          </div>
        </div>

        {/* Abas do Formulário */}
        <div
          style={{
            display: "flex",
            borderBottom: "1px solid #e2e8f0",
            background: "#f8fafc",
            padding: "0 24px",
          }}
        >
          <button
            type="button"
            onClick={() => setAbaAtiva("geral")}
            style={{
              padding: "14px 18px",
              border: "none",
              background: "none",
              fontSize: "13px",
              fontWeight: 800,
              cursor: "pointer",
              color: abaAtiva === "geral" ? "#E0531A" : "#64748b",
              borderBottom: abaAtiva === "geral" ? "2px solid #E0531A" : "2px solid transparent",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Package size={15} /> 1. Dados Básicos & Engenharia
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("precos")}
            style={{
              padding: "14px 18px",
              border: "none",
              background: "none",
              fontSize: "13px",
              fontWeight: 800,
              cursor: "pointer",
              color: abaAtiva === "precos" ? "#E0531A" : "#64748b",
              borderBottom: abaAtiva === "precos" ? "2px solid #E0531A" : "2px solid transparent",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <DollarSign size={15} /> 2. Preços, Custos & Marcas
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("fiscal")}
            style={{
              padding: "14px 18px",
              border: "none",
              background: "none",
              fontSize: "13px",
              fontWeight: 800,
              cursor: "pointer",
              color: abaAtiva === "fiscal" ? "#E0531A" : "#64748b",
              borderBottom: abaAtiva === "fiscal" ? "2px solid #E0531A" : "2px solid transparent",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <ShieldCheck size={15} /> 3. Fiscal & SEFAZ-MT
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("previa")}
            style={{
              padding: "14px 18px",
              border: "none",
              background: "none",
              fontSize: "13px",
              fontWeight: 800,
              cursor: "pointer",
              color: abaAtiva === "previa" ? "#E0531A" : "#64748b",
              borderBottom: abaAtiva === "previa" ? "2px solid #E0531A" : "2px solid transparent",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <FileText size={15} /> 4. Ficha Técnica Timbrada
          </button>
        </div>

        {/* Corpo com Scroll */}
        <form
          onSubmit={submeter}
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "20px",
          }}
        >
          {/* ABA 1: DADOS BÁSICOS & ENGENHARIA */}
          {abaAtiva === "geral" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: "16px" }}>
              <div style={{ gridColumn: "span 4" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Código Interno / SINAPI *
                </label>
                <input
                  type="text"
                  required
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                  placeholder="Ex: MAT-REV-045"
                />
              </div>

              <div style={{ gridColumn: "span 4" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Tipo de Insumo *
                </label>
                <select
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as "material" | "servico")}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                >
                  <option value="material">Material Físico / Insumo</option>
                  <option value="servico">Serviço de Engenharia / Mão de Obra</option>
                </select>
              </div>

              <div style={{ gridColumn: "span 4" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Unidade de Medida *
                </label>
                <select
                  value={unidade}
                  onChange={(e) => setUnidade(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                >
                  {UNIDADES_MEDIDA.map((u) => (
                    <option key={u.sigla} value={u.sigla}>
                      {u.sigla} — {u.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ gridColumn: "span 12" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Descrição Completa do Material (Padrão de Engenharia) *
                </label>
                <input
                  type="text"
                  required
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex: PORCELANATO ESMALTADO POLIDO RETIFICADO 90X90CM EXTRA BORDA RETA CLASSE A"
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                    fontWeight: 600,
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 8" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Categoria de Engenharia *
                </label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                >
                  {CATEGORIAS_OFICIAIS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ gridColumn: "span 4" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Perda Técnica em Canteiro (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  value={perdaTecnicaPadrao}
                  onChange={(e) => setPerdaTecnicaPadrao(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 12" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Especificação Técnica e Normas ABNT NBR
                </label>
                <textarea
                  rows={4}
                  value={especificacaoTecnica}
                  onChange={(e) => setEspecificacaoTecnica(e.target.value)}
                  placeholder="Detalhamento técnico para memorial descritivo, controle de qualidade e recebimento no canteiro de obras..."
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                    resize: "vertical",
                  }}
                />
              </div>
            </div>
          )}

          {/* ABA 2: PREÇOS, CUSTOS & MARCAS */}
          {abaAtiva === "precos" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: "16px" }}>
              <div style={{ gridColumn: "span 6" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Preço de Referência Unitário (R$) *
                </label>
                <div style={{ position: "relative" }}>
                  <span
                    style={{
                      position: "absolute",
                      left: 12,
                      top: 10,
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#64748b",
                    }}
                  >
                    R$
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={precoReais}
                    onChange={(e) => setPrecoReais(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "9px 12px 9px 36px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 14,
                      fontWeight: 700,
                      color: "#0f172a",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <span style={{ fontSize: "11px", color: "#64748b", marginTop: 4, display: "block" }}>
                  Valor base para orçamentos e composição analítica (CPU)
                </span>
              </div>

              <div style={{ gridColumn: "span 6" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Preço Não-Desonerado (R$)
                </label>
                <div style={{ position: "relative" }}>
                  <span
                    style={{
                      position: "absolute",
                      left: 12,
                      top: 10,
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#64748b",
                    }}
                  >
                    R$
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={precoDesoneradoReais}
                    onChange={(e) => setPrecoDesoneradoReais(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "9px 12px 9px 36px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 14,
                      fontWeight: 700,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <span style={{ fontSize: "11px", color: "#64748b", marginTop: 4, display: "block" }}>
                  Valor considerando encargos sociais convencionais (sem desoneração CPRB)
                </span>
              </div>

              <div style={{ gridColumn: "span 6" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Estoque Mínimo em Canteiro ({unidade})
                </label>
                <input
                  type="number"
                  min="0"
                  value={estoqueMinimo}
                  onChange={(e) => setEstoqueMinimo(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 6" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Ponto de Ressuprimento / Pedido ({unidade})
                </label>
                <input
                  type="number"
                  min="0"
                  value={pontoPedido}
                  onChange={(e) => setPontoPedido(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 6" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Política de Marcas
                </label>
                <select
                  value={politicaMarca}
                  onChange={(e) =>
                    setPoliticaMarca(e.target.value as "sem_marca" | "marcas_homologadas" | "marca_obrigatoria")
                  }
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                >
                  <option value="marcas_homologadas">Marcas Homologadas (Padrão de Qualidade)</option>
                  <option value="marca_obrigatoria">Marca Obrigatória (Especificação Rígida)</option>
                  <option value="sem_marca">Sem Restrição de Marca (Commodity)</option>
                </select>
              </div>

              <div style={{ gridColumn: "span 6" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Marca Sugerida / Preferencial
                </label>
                <input
                  type="text"
                  value={marcaSugerida}
                  onChange={(e) => setMarcaSugerida(e.target.value)}
                  placeholder="Ex: Tigre, Portobello, Votoran"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 12" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Marcas Homologadas na Guimarães Construtora
                </label>
                <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
                  <input
                    type="text"
                    value={novaMarcaInput}
                    onChange={(e) => setNovaMarcaInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        adicionarMarca();
                      }
                    }}
                    placeholder="Adicionar marca homologada (ex: Deca, Suvinil, Sil) e pressione Enter"
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                  <button
                    type="button"
                    onClick={adicionarMarca}
                    style={{
                      padding: "8px 14px",
                      background: "#0f172a",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 6,
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Adicionar
                  </button>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {marcasHomologadas.map((m) => (
                    <span
                      key={m}
                      style={{
                        background: "#f1f5f9",
                        color: "#1e293b",
                        border: "1px solid #cbd5e1",
                        padding: "4px 10px",
                        borderRadius: "16px",
                        fontSize: "12px",
                        fontWeight: 700,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      {m}
                      <button
                        type="button"
                        onClick={() => removerMarca(m)}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#94a3b8",
                          cursor: "pointer",
                          padding: 0,
                          display: "flex",
                          alignItems: "center",
                        }}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                  {marcasHomologadas.length === 0 && (
                    <span style={{ fontSize: "12px", color: "#94a3b8", fontStyle: "italic" }}>
                      Nenhuma marca homologada adicionada ainda.
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ABA 3: FISCAL & SEFAZ-MT */}
          {abaAtiva === "fiscal" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: "16px" }}>
              <div style={{ gridColumn: "span 4" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  NCM (8 dígitos) *
                </label>
                <input
                  type="text"
                  required
                  value={ncm}
                  onChange={(e) => setNcm(e.target.value)}
                  placeholder="Ex: 6907.21.00"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 4" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  CEST (Substituição Tributária)
                </label>
                <input
                  type="text"
                  value={cest}
                  onChange={(e) => setCest(e.target.value)}
                  placeholder="Ex: 10.034.00"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 4" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  CFOP Padrão de Entrada
                </label>
                <select
                  value={cfopPadrao}
                  onChange={(e) => setCfopPadrao(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                >
                  <option value="1.405">1.405 — Compra com ICMS-ST Retido</option>
                  <option value="1.102">1.102 — Compra para Comercialização / Aplicação</option>
                  <option value="1.126">1.126 — Compra para Utilização na Prestação de Serviço</option>
                  <option value="2.405">2.405 — Compra Interestadual com ST</option>
                  <option value="2.102">2.102 — Compra Interestadual Normal</option>
                </select>
              </div>

              <div style={{ gridColumn: "span 4" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Alíquota ICMS Interna MT (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="35"
                  step="0.5"
                  value={aliquotaIcmsMt}
                  onChange={(e) => setAliquotaIcmsMt(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ gridColumn: "span 4" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Origem da Mercadoria
                </label>
                <select
                  value={origem}
                  onChange={(e) => setOrigem(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                >
                  <option value={0}>0 — Nacional</option>
                  <option value={1}>1 — Estrangeira (Importação Direta)</option>
                  <option value={2}>2 — Estrangeira (Adquirida no Mercado Interno)</option>
                </select>
              </div>

              <div style={{ gridColumn: "span 4" }}>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                >
                  Tipo SPED Fiscal
                </label>
                <select
                  value={tipoSped}
                  onChange={(e) => setTipoSped(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                >
                  <option value="00">00 — Mercadoria para Revenda</option>
                  <option value="01">01 — Matéria-Prima</option>
                  <option value="02">02 — Embalagem</option>
                  <option value="07">07 — Material de Uso e Consumo</option>
                  <option value="08">08 — Ativo Imobilizado</option>
                </select>
              </div>

              <div style={{ gridColumn: "span 6" }}>
                <div
                  style={{
                    background: sujeitoIcmsSt ? "#eff6ff" : "#f8fafc",
                    border: `1px solid ${sujeitoIcmsSt ? "#bfdbfe" : "#e2e8f0"}`,
                    borderRadius: "8px",
                    padding: "12px 14px",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "10px",
                  }}
                >
                  <input
                    type="checkbox"
                    id="chk-icms-st"
                    checked={sujeitoIcmsSt}
                    onChange={(e) => setSujeitoIcmsSt(e.target.checked)}
                    style={{ marginTop: 3, cursor: "pointer" }}
                  />
                  <div>
                    <label
                      htmlFor="chk-icms-st"
                      style={{ fontSize: 13, fontWeight: 700, color: "#1e3a8a", cursor: "pointer" }}
                    >
                      Sujeito a Substituição Tributária (ICMS-ST)
                    </label>
                    <p style={{ margin: "2px 0 0 0", fontSize: 11.5, color: "#475569" }}>
                      Insumo com retenção antecipada na fonte conforme Convênio ICMS 142/2018 e regulamento de MT.
                    </p>
                  </div>
                </div>
              </div>

              <div style={{ gridColumn: "span 6" }}>
                <div
                  style={{
                    background: fethabAplicavel ? "#fff7ed" : "#f8fafc",
                    border: `1px solid ${fethabAplicavel ? "#fed7aa" : "#e2e8f0"}`,
                    borderRadius: "8px",
                    padding: "12px 14px",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "10px",
                  }}
                >
                  <input
                    type="checkbox"
                    id="chk-fethab"
                    checked={fethabAplicavel}
                    onChange={(e) => setFethabAplicavel(e.target.checked)}
                    style={{ marginTop: 3, cursor: "pointer" }}
                  />
                  <div>
                    <label
                      htmlFor="chk-fethab"
                      style={{ fontSize: 13, fontWeight: 700, color: "#9a3412", cursor: "pointer" }}
                    >
                      Contribuição FETHAB-MT Aplicável
                    </label>
                    <p style={{ margin: "2px 0 0 0", fontSize: 11.5, color: "#475569" }}>
                      Incide sobre circulação e extração mineral (areia, brita, saibro) e madeiras nativas em MT.
                    </p>
                  </div>
                </div>
              </div>

              {/* PAINEL OFICIAL REFORMA TRIBUTÁRIA (RTC / RECEITA FEDERAL - LC 214/2025) */}
              <div style={{ gridColumn: "span 12", marginTop: "10px" }}>
                <div
                  style={{
                    background: "linear-gradient(135deg, #f0fdf4 0%, #e0f2fe 100%)",
                    border: "1px solid #86efac",
                    borderRadius: "12px",
                    padding: "16px 20px",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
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
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ fontSize: "16px" }}>🏛️</span>
                      <span style={{ fontSize: "14px", fontWeight: 800, color: "#166534" }}>
                        Reforma Tributária do Consumo (RTC) · Portaria Cotec nº 342/2026 & LC 214/2025
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "#0369a1",
                        background: "#e0f2fe",
                        padding: "2px 8px",
                        borderRadius: "8px",
                      }}
                    >
                      Receita Federal do Brasil (MIT)
                    </span>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: "14px" }}>
                    <div style={{ gridColumn: "span 6" }}>
                      <label
                        style={{
                          display: "block",
                          fontSize: "11.5px",
                          fontWeight: 700,
                          color: "#1e293b",
                          marginBottom: "4px",
                        }}
                      >
                        CST RTC Oficial da Receita Federal
                      </label>
                      <select
                        value={cstRtc}
                        onChange={(e) => setCstRtc(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: "1px solid #86efac",
                          fontSize: "12px",
                          background: "#ffffff",
                        }}
                      >
                        <option value="000">000 — Tributação Integral (Padrão de Mercado)</option>
                        <option value="010">010 — Alíquotas Uniformes (FGTS e Operações Financeiras)</option>
                        <option value="011">011 — Alíquotas Uniformes Reduzidas em 60% ou 30%</option>
                        <option value="200">200 — Alíquota Reduzida / Alíquota Zero</option>
                        <option value="222">222 — Redução de Base de Cálculo</option>
                        <option value="400">400 — Isenção Legal (LC 214/2025)</option>
                        <option value="510">510 — Diferimento Tributário</option>
                        <option value="820">820 — Regime Específico da Construção Civil (Art. 295)</option>
                      </select>
                    </div>

                    <div style={{ gridColumn: "span 6" }}>
                      <label
                        style={{
                          display: "block",
                          fontSize: "11.5px",
                          fontWeight: 700,
                          color: "#1e293b",
                          marginBottom: "4px",
                        }}
                      >
                        Classificação Tributária (cClassTrib - 6 dígitos)
                      </label>
                      <select
                        value={cClassTrib}
                        onChange={(e) => setCClassTrib(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: "1px solid #86efac",
                          fontSize: "12px",
                          background: "#ffffff",
                        }}
                      >
                        <option value="000001">000001 — Tributação Integral pelo IBS e CBS (Geral)</option>
                        <option value="820001">820001 — Construção Civil: Insumos com Crédito Amplo (Art. 295)</option>
                        <option value="820002">820002 — Incorporação Imobiliária sob RET 4% (Lei 10.931/2004)</option>
                        <option value="222001">222001 — Operações com Imóveis: Redução de 70% na Base</option>
                        <option value="222002">222002 — Corretagem de Imóveis: Redução de 50% na Base</option>
                        <option value="400001">400001 — Isenção de CBS e IBS</option>
                        <option value="510001">510001 — Diferimento Total de CBS e IBS</option>
                      </select>
                    </div>

                    <div style={{ gridColumn: "span 12" }}>
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #bbf7d0",
                          borderRadius: "8px",
                          padding: "10px 14px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <div>
                          <span style={{ fontSize: "12px", fontWeight: 800, color: "#15803d", display: "block" }}>
                            ✅ Apropriação Integral de Crédito Fiscal (Artigo 295 da LC 214/2025)
                          </span>
                          <span style={{ fontSize: "11px", color: "#475569" }}>
                            100% da CBS (0,9% em 2026 / 8,8% em 2033) e do IBS (0,1% em 2026 / 17,7% em 2033) pagos na
                            compra deste material geram créditos compensáveis diretos para a Guimarães Construtora.
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={creditoIbsCbsApropriavel}
                          onChange={(e) => setCreditoIbsCbsApropriavel(e.target.checked)}
                          style={{ width: "18px", height: "18px", cursor: "pointer" }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ABA 4: PRÉVIA DA FICHA TÉCNICA */}
          {abaAtiva === "previa" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div
                style={{
                  border: "1px solid #fed7aa",
                  borderRadius: "12px",
                  padding: "20px",
                  background: "linear-gradient(135deg, #ffffff 0%, #fff7ed 100%)",
                  boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 12,
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        textTransform: "uppercase",
                        color: "#E0531A",
                        letterSpacing: "0.05em",
                      }}
                    >
                      {categoria} · {tipo === "material" ? "Insumo Físico" : "Serviço de Obra"}
                    </span>
                    <h3 style={{ margin: "4px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                      {descricao || "NOME DO MATERIAL NÃO INFORMADO"}
                    </h3>
                    <span style={{ fontSize: 12, color: "#64748b", fontFamily: "monospace" }}>
                      Código: {codigo || "GUIM-NOVO"} · Unidade: {unidade}
                    </span>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 20, fontWeight: 900, color: "#E0531A" }}>{reais(precoReais)}</div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>Preço Ref. por {unidade}</span>
                  </div>
                </div>

                <p style={{ fontSize: 12.5, color: "#334155", lineHeight: 1.5, margin: "10px 0" }}>
                  {especificacaoTecnica || "Sem especificação técnica detalhada informada."}
                </p>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: 10,
                    paddingTop: 12,
                    borderTop: "1px dashed #cbd5e1",
                    fontSize: 12,
                  }}
                >
                  <div>
                    <span style={{ color: "#64748b", display: "block" }}>NCM:</span>
                    <strong>{ncm || "—"}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", display: "block" }}>ICMS-ST:</span>
                    <strong style={{ color: sujeitoIcmsSt ? "#166534" : "#64748b" }}>
                      {sujeitoIcmsSt ? "Sim (ST Retida)" : "Não"}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", display: "block" }}>FETHAB-MT:</span>
                    <strong style={{ color: fethabAplicavel ? "#9a3412" : "#64748b" }}>
                      {fethabAplicavel ? "Sim" : "Não"}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", display: "block" }}>Marca Sugerida:</span>
                    <strong>{marcaSugerida || (marcasHomologadas[0] ?? "—")}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Rodapé de Ações */}
          <div
            style={{
              paddingTop: "16px",
              borderTop: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <button
              type="button"
              onClick={onFechar}
              style={{
                padding: "10px 18px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#475569",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="submit"
                style={{
                  padding: "10px 24px",
                  borderRadius: 8,
                  border: "none",
                  background: "#E0531A",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  boxShadow: "0 2px 4px rgba(224, 83, 26, 0.2)",
                }}
              >
                <Check size={16} /> Salvar no Catálogo Guimarães
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
