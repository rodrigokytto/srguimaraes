#!/usr/bin/env python3
import re

caminho = "/home/ubuntu/repos/Imob_facil/apps/site-imobiliaria/src/plataforma/PainelMateriaisReparoErpKytto.tsx"
with open(caminho, "r", encoding="utf-8") as f:
    conteudo = f.read()

# 1. Expandir MATERIAIS_PADRAO
novos_materiais = '''  {
    id: "MAT-012",
    codigoBarras: "7891234560128",
    nome: "Fita Isolante Imperial Alta Fusão 20m",
    categoria: "Elétrica",
    marca: "3M",
    ncm: "3919.10.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 4.5,
    margem: 100.0,
    precoVenda: 9.0,
    estoqueCentral: 80,
    estoqueViaturas: 20,
    estoqueMinimo: 25,
    fornecedor: "Eletro Tangará Distribuidora",
    localizacaoPrateleira: "Corredor B - Prateleira 02",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 16:00",
  },
  // INSUMOS HOMOLOGADOS TANGARÁ DA SERRA - MT
  {
    id: "MAT-013",
    codigoBarras: "7891234560135",
    nome: "Cabo Chato Submerso 3x2,5mm² 1kV para Bomba Palito (Metro)",
    categoria: "Geral",
    marca: "Prysmian MT",
    ncm: "8544.49.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "m",
    precoCusto: 7.20,
    margem: 66.7,
    precoVenda: 12.0,
    estoqueCentral: 250,
    estoqueViaturas: 50,
    estoqueMinimo: 60,
    fornecedor: "Poços Tangará Equipamentos",
    localizacaoPrateleira: "Corredor E - Carretel 01",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 10:20",
  },
  {
    id: "MAT-014",
    codigoBarras: "7891234560142",
    nome: "Capacitor Permanente 35uF 450VAC para Motor Bomba / Split",
    categoria: "Climatização",
    marca: "Epcos / TDK",
    ncm: "8532.25.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 18.50,
    margem: 89.2,
    precoVenda: 35.0,
    estoqueCentral: 28,
    estoqueViaturas: 10,
    estoqueMinimo: 8,
    fornecedor: "Clima Norte Tangará",
    localizacaoPrateleira: "Corredor D - Gaveta 03",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 11:00",
  },
  {
    id: "MAT-015",
    codigoBarras: "7891234560159",
    nome: "Fita de Autofusão Scotch 23 19mm x 2m (Emenda Submersa)",
    categoria: "Geral",
    marca: "3M",
    ncm: "3919.10.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "rolo",
    precoCusto: 22.0,
    margem: 72.7,
    precoVenda: 38.0,
    estoqueCentral: 40,
    estoqueViaturas: 15,
    estoqueMinimo: 12,
    fornecedor: "Poços Tangará Equipamentos",
    localizacaoPrateleira: "Corredor E - Prateleira 02",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 09:40",
  },
  {
    id: "MAT-016",
    codigoBarras: "7891234560166",
    nome: "Válvula de Retenção Vertical Docol 1 Polegada Latão",
    categoria: "Hidráulica",
    marca: "Docol Metais",
    ncm: "8481.80.95",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 48.0,
    margem: 66.7,
    precoVenda: 80.0,
    estoqueCentral: 20,
    estoqueViaturas: 6,
    estoqueMinimo: 6,
    fornecedor: "Tigre MT Suprimentos",
    localizacaoPrateleira: "Corredor C - Prateleira 04",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 13:10",
  },
  {
    id: "MAT-017",
    codigoBarras: "7891234560173",
    nome: "Pressostato Automático de Linha 20-40 PSI Margirius",
    categoria: "Hidráulica",
    marca: "Margirius",
    ncm: "9032.20.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 45.0,
    margem: 66.7,
    precoVenda: 75.0,
    estoqueCentral: 15,
    estoqueViaturas: 4,
    estoqueMinimo: 5,
    fornecedor: "Tigre MT Suprimentos",
    localizacaoPrateleira: "Corredor C - Prateleira 05",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 14:00",
  },
  {
    id: "MAT-018",
    codigoBarras: "7891234560180",
    nome: "Suporte Condensadora Split 500mm Galvanizado Epóxi Anti-Sol",
    categoria: "Climatização",
    marca: "Metalfrio MT",
    ncm: "7326.90.90",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "par",
    precoCusto: 38.0,
    margem: 71.0,
    precoVenda: 65.0,
    estoqueCentral: 35,
    estoqueViaturas: 8,
    estoqueMinimo: 10,
    fornecedor: "Clima Norte Tangará",
    localizacaoPrateleira: "Corredor D - Prateleira 03",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 15:30",
  },
  {
    id: "MAT-019",
    codigoBarras: "7891234560197",
    nome: "Isolamento Blindado Tubex UV 1/4 e 3/8 para Calor Extremo 42°C",
    categoria: "Climatização",
    marca: "Tubex Armacell",
    ncm: "3917.39.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "barra 2m",
    precoCusto: 6.50,
    margem: 84.6,
    precoVenda: 12.0,
    estoqueCentral: 60,
    estoqueViaturas: 16,
    estoqueMinimo: 20,
    fornecedor: "Clima Norte Tangará",
    localizacaoPrateleira: "Corredor D - Prateleira 02",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 12:45",
  },
  {
    id: "MAT-020",
    codigoBarras: "7891234560203",
    nome: "Fita Asfáltica Aluminizada Vedatudo 20cm x 10m Anti-Temporal",
    categoria: "Alvenaria",
    marca: "Dryko Impermeabilizantes",
    ncm: "6807.10.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "rolo",
    precoCusto: 62.0,
    margem: 61.3,
    precoVenda: 100.0,
    estoqueCentral: 25,
    estoqueViaturas: 6,
    estoqueMinimo: 8,
    fornecedor: "Casa do Construtor TGA",
    localizacaoPrateleira: "Corredor A - Prateleira 06",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 16:15",
  },
  {
    id: "MAT-021",
    codigoBarras: "7891234560210",
    nome: "Selante PU 40 Flexível Calhas e Rufos Cinza 400g",
    categoria: "Alvenaria",
    marca: "Quartzolit",
    ncm: "3214.10.10",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 24.0,
    margem: 66.7,
    precoVenda: 40.0,
    estoqueCentral: 55,
    estoqueViaturas: 14,
    estoqueMinimo: 15,
    fornecedor: "Casa do Construtor TGA",
    localizacaoPrateleira: "Corredor A - Prateleira 04",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 17:00",
  },
  {
    id: "MAT-022",
    codigoBarras: "7891234560227",
    nome: "Dispositivo Protetor contra Surtos DPS 275V 45kA Clamper Energisa",
    categoria: "Elétrica",
    marca: "Clamper",
    ncm: "8536.30.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 42.0,
    margem: 66.7,
    precoVenda: 70.0,
    estoqueCentral: 32,
    estoqueViaturas: 8,
    estoqueMinimo: 10,
    fornecedor: "Eletro Tangará Distribuidora",
    localizacaoPrateleira: "Corredor B - Prateleira 05",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 14:40",
  },
  {
    id: "MAT-023",
    codigoBarras: "7891234560234",
    nome: "Fechadura Digital Biométrica sobrepor Senha/Cartão FR 101 Intelbras",
    categoria: "Ferragens",
    marca: "Intelbras",
    ncm: "8301.40.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 290.0,
    margem: 55.2,
    precoVenda: 450.0,
    estoqueCentral: 12,
    estoqueViaturas: 3,
    estoqueMinimo: 4,
    fornecedor: "Segurança Tangará Tech",
    localizacaoPrateleira: "Corredor F - Prateleira 01",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 11:30",
  },
  {
    id: "MAT-024",
    codigoBarras: "7891234560241",
    nome: "Bioativador Enzimático p/ Fossa Séptica e Gordura 500g Enzilimp",
    categoria: "Geral",
    marca: "Enzilimp",
    ncm: "3824.99.89",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "pote 500g",
    precoCusto: 38.0,
    margem: 71.0,
    precoVenda: 65.0,
    estoqueCentral: 40,
    estoqueViaturas: 12,
    estoqueMinimo: 10,
    fornecedor: "Tigre MT Suprimentos",
    localizacaoPrateleira: "Corredor C - Prateleira 08",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 13:00",
  },
  {
    id: "MAT-025",
    codigoBarras: "7891234560258",
    nome: "Fundo Preparador Base Água Coral 3,6L Anti-Poeira Vermelha",
    categoria: "Pintura",
    marca: "Coral / AkzoNobel",
    ncm: "3209.10.10",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "galão 3,6L",
    precoCusto: 48.0,
    margem: 56.3,
    precoVenda: 75.0,
    estoqueCentral: 22,
    estoqueViaturas: 4,
    estoqueMinimo: 6,
    fornecedor: "Tintas Tangará Express",
    localizacaoPrateleira: "Corredor A - Prateleira 01",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 15:45",
  },'''

alvo_mat12 = '''  {
    id: "MAT-012",
    codigoBarras: "7891234560128",
    nome: "Fita Isolante Imperial Alta Fusão 20m",
    categoria: "Elétrica",
    marca: "3M",
    ncm: "3919.10.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 4.5,
    margem: 100.0,
    precoVenda: 9.0,
    estoqueCentral: 80,
    estoqueViaturas: 20,
    estoqueMinimo: 25,
    fornecedor: "Eletro Tangará Distribuidora",
    localizacaoPrateleira: "Corredor B - Prateleira 02",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 16:00",
  },'''

if "MAT-013" not in conteudo:
    conteudo = conteudo.replace(alvo_mat12, novos_materiais, 1)

# 2. Adicionar estados para Transferência para Viatura
alvo_estados_mat = '''  const [categoriaReajuste, setCategoriaReajuste] = useState<string>("TODAS");'''
novos_estados_mat = '''  const [categoriaReajuste, setCategoriaReajuste] = useState<string>("TODAS");

  // Modal Transferir Insumo para Viatura
  const [modalTransferenciaViatura, setModalTransferenciaViatura] = useState<MaterialReparo | null>(null);
  const [qtdTransferir, setQtdTransferir] = useState<number>(1);
  const [viaturaSelecionada, setViaturaSelecionada] = useState("Viatura 01 - Amarok Resolve (Téc. Carlos)");'''

if "modalTransferenciaViatura" not in conteudo:
    conteudo = conteudo.replace(alvo_estados_mat, novos_estados_mat, 1)

# 3. Adicionar função executarTransferenciaViatura
alvo_salvar_storage = '''  // Persistência no LocalStorage
  const salvarNoStorage = (novos: MaterialReparo[]) => {'''

funcao_transferencia = '''  const executarTransferenciaViatura = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalTransferenciaViatura || qtdTransferir <= 0) return;
    if (modalTransferenciaViatura.estoqueCentral < qtdTransferir) {
      alert(`Estoque central insuficiente! Disponível no depósito: ${modalTransferenciaViatura.estoqueCentral} ${modalTransferenciaViatura.unidade}`);
      return;
    }
    const novos = materiais.map((m) => {
      if (m.id !== modalTransferenciaViatura.id) return m;
      const novoCentral = m.estoqueCentral - qtdTransferir;
      const novoViaturas = m.estoqueViaturas + qtdTransferir;
      return {
        ...m,
        estoqueCentral: novoCentral,
        estoqueViaturas: novoViaturas,
        status: (novoCentral <= m.estoqueMinimo ? "ALERTA_ESTOQUE" : "DISPONÍVEL") as MaterialReparo["status"],
        atualizadoEm: `Hoje às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} (Transferência p/ ${viaturaSelecionada.split(" - ")[0]})`,
      };
    });
    salvarNoStorage(novos);
    onNotificar?.(
      `${qtdTransferir}x ${modalTransferenciaViatura.nome} transferidos com sucesso para ${viaturaSelecionada}!`,
    );
    setModalTransferenciaViatura(null);
  };

  // Persistência no LocalStorage
  const salvarNoStorage = (novos: MaterialReparo[]) => {'''

if "executarTransferenciaViatura" not in conteudo:
    conteudo = conteudo.replace(alvo_salvar_storage, funcao_transferencia, 1)

# 4. Adicionar botão de transferir para viatura na tabela de materiais
alvo_botoes_mat_tabela = '''                          <button
                            type="button"
                            onClick={() => abrirModalAlterarValor(mat)}
                            title="Alterar valor de custo e venda"'''

novo_botoes_mat_tabela = '''                          <button
                            type="button"
                            onClick={() => {
                              setModalTransferenciaViatura(mat);
                              setQtdTransferir(1);
                            }}
                            title="Alocar / Transferir este insumo para Viatura Resolve"
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              width: 30,
                              height: 30,
                              background: "#e0f2fe",
                              border: "1px solid #bae6fd",
                              borderRadius: 6,
                              color: "#0369a1",
                              cursor: "pointer",
                            }}
                          >
                            <Truck size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => abrirModalAlterarValor(mat)}
                            title="Alterar valor de custo e venda"'''

if "Alocar / Transferir este insumo para Viatura Resolve" not in conteudo:
    conteudo = conteudo.replace(alvo_botoes_mat_tabela, novo_botoes_mat_tabela, 1)

# 5. Adicionar Modal de Transferência para Viatura no final do componente
modal_transferencia_jsx = '''      {/* ========================================================================= */}
      {/* MODAL: TRANSFERÊNCIA DE INSUMO PARA VIATURA                              */}
      {/* ========================================================================= */}
      {modalTransferenciaViatura && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 480,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              border: "1px solid #e2e8f0",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "#e0f2fe",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#0284c7",
                  }}
                >
                  <Truck size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    Alocar Insumo para Viatura
                  </h3>
                  <span style={{ fontSize: 11, color: "#64748b" }}>
                    {modalTransferenciaViatura.id} · {modalTransferenciaViatura.nome}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalTransferenciaViatura(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={executarTransferenciaViatura} style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ background: "#f1f5f9", padding: "10px 12px", borderRadius: 8, fontSize: 12, display: "flex", justifyContent: "space-between" }}>
                <span>Disponível no Almoxarifado Central:</span>
                <strong style={{ color: "#0f172a" }}>{modalTransferenciaViatura.estoqueCentral} {modalTransferenciaViatura.unidade}</strong>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Viatura Móvel de Destino (Tangará da Serra)
                </label>
                <select
                  value={viaturaSelecionada}
                  onChange={(e) => setViaturaSelecionada(e.target.value)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    fontWeight: 600,
                    outline: "none",
                    background: "#ffffff",
                  }}
                >
                  <option value="Viatura 01 - Amarok Resolve (Téc. Carlos - Hidráulica e Poços)">Viatura 01 - Amarok Resolve (Téc. Carlos - Hidráulica e Poços)</option>
                  <option value="Viatura 02 - Fiorino Express (Téc. Marcos - Elétrica Energisa e Climatização)">Viatura 02 - Fiorino Express (Téc. Marcos - Elétrica e Clima)</option>
                  <option value="Viatura 03 - Hilux Obras (Téc. Roberto - Alvenaria, Telhados e Coberturas)">Viatura 03 - Hilux Obras (Téc. Roberto - Telhados e Obras)</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Quantidade a Transferir ({modalTransferenciaViatura.unidade})
                </label>
                <input
                  type="number"
                  min="1"
                  max={modalTransferenciaViatura.estoqueCentral}
                  required
                  value={qtdTransferir}
                  onChange={(e) => setQtdTransferir(Number(e.target.value))}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "2px solid #0284c7",
                    fontSize: 16,
                    fontWeight: 800,
                    color: "#0f172a",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalTransferenciaViatura(null)}
                  style={{
                    padding: "9px 16px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "9px 20px",
                    borderRadius: 8,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Truck size={15} /> Confirmar Alocação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
'''

if "MODAL: TRANSFERÊNCIA DE INSUMO PARA VIATURA" not in conteudo:
    pos = conteudo.rfind("    </div>\n  );\n}")
    if pos != -1:
        conteudo = conteudo[:pos] + modal_transferencia_jsx + "\n" + conteudo[pos:]

with open(caminho, "w", encoding="utf-8") as f:
    f.write(conteudo)

print("PainelMateriaisReparoErpKytto.tsx atualizado com 25+ materiais e alocação de viaturas!")
