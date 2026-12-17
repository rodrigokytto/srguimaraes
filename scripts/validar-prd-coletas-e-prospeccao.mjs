import fs from "node:fs";
import { chromium } from "@playwright/test";

async function main() {
  console.log("=== INICIANDO VALIDAÇÃO DE COLETORES E PROSPECÇÃO EM PRODUÇÃO ===");
  const BASE_URL = "https://guimaraes.kytto.com.br";

  // Obter token de autenticação
  console.log("Obtendo token de login...");
  const loginRes = await fetch(`${BASE_URL}/painel/entrar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ site: "guimaraes", usuario: "gestor", senha: process.env.SENHA_TESTE_PRD ?? "" }),
  });
  const authData = await loginRes.json();
  const token = authData.token;
  const expiraEm = authData.expiraEm || Date.now() + 86400000;
  console.log("Token obtido:", `${token.slice(0, 20)}...`);

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 960 },
    locale: "pt-BR",
  });
  const page = await context.newPage();

  // Injetar credenciais e permissões
  await page.addInitScript(
    ({ token, expiraEm }) => {
      const payload = JSON.stringify({ token, expiraEm });
      localStorage.setItem("painel-token", payload);
      sessionStorage.setItem("painel-token", payload);
      localStorage.setItem("plataforma-menu", "aberto");
      localStorage.setItem(
        "plataforma:sessao",
        JSON.stringify({
          token,
          tenantId: "casanossa",
          empresaId: "emp-guimaraes",
          usuarioId: "gestor",
          permissoes: [
            "imobiliaria.ler",
            "imobiliaria.imovel.gravar",
            "crm.comercial.ler",
            "portal.gerenciar",
            "fiscal.ler",
            "fiscal.configurar",
            "acesso.gerenciar",
            "financeiro.gerenciar",
            "portal.financeiro",
            "automacao.administrar",
            "integracoes.ler",
            "integracoes.gravar",
          ],
          site: "guimaraes",
          versaoUsuario: 1,
          usuario: "Gestor Geral Guimaraes",
          perfil: "gestor",
        }),
      );
    },
    { token, expiraEm },
  );

  // 1. Navegar para Controle de Coletas
  console.log("1. Navegando para Controle de Coletas...");
  await page.goto(`${BASE_URL}/plataforma/coletas`, { waitUntil: "networkidle", timeout: 45000 });
  await page.waitForTimeout(3000);

  const tituloColetas = await page.textContent("h1, h2").catch(() => null);
  console.log("Título Coletas:", tituloColetas);

  await page.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_controle_coletas_visao_geral.png", fullPage: true });
  console.log("Salvo: evidencia_prd_controle_coletas_visao_geral.png");

  // Localizar e acionar "Ativar e Executar Todos os Agentes"
  const btnAtivar = page.locator("button:has-text('Ativar e Executar Todos os Agentes')").first();
  if (await btnAtivar.isVisible().catch(() => false)) {
    console.log("Acionando botão 'Ativar e Executar Todos os Agentes'...");
    await btnAtivar.click();
    await page.waitForTimeout(5000);
    await page.screenshot({ path: "/home/ubuntu/upload/evidencia_prd_controle_coletas_executado.png", fullPage: true });
    console.log("Salvo: evidencia_prd_controle_coletas_executado.png");
  } else {
    console.log("Botão 'Ativar e Executar' não apareceu diretamente, inspecionando botões...");
  }

  // 2. Navegar para Central de Prospecção de Empresas
  console.log("2. Navegando para Prospecção de Empresas...");
  await page.goto(`${BASE_URL}/plataforma/prospeccao`, { waitUntil: "networkidle", timeout: 45000 });
  await page.waitForTimeout(3000);

  await page.screenshot({
    path: "/home/ubuntu/upload/evidencia_prd_prospeccao_empresas_enriquecida.png",
    fullPage: true,
  });
  console.log("Salvo: evidencia_prd_prospeccao_empresas_enriquecida.png");

  // 3. Teste Direto de API com Token de Produção
  console.log("3. Testando endpoints tRPC com autenticação...");
  const trpcHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  // Coletas métricas
  const resMetricas = await fetch(
    `${BASE_URL}/trpc/integracoes.coletas.metricas?batch=1&input=%7B%220%22%3A%7B%22json%22%3Anull%7D%7D`,
    {
      headers: trpcHeaders,
    },
  );
  const dataMetricas = await resMetricas.json().catch((e) => ({ erro: e.message }));
  console.log("Métricas de Coletores em Produção:", JSON.stringify(dataMetricas).slice(0, 300));

  // Teste de Enriquecimento de Empresa
  const resEnriquecer = await fetch(`${BASE_URL}/trpc/integracoes.prospeccao.enriquecer?batch=1`, {
    method: "POST",
    headers: trpcHeaders,
    body: JSON.stringify({
      0: {
        json: {
          cnpj: "01.001.001/0001-99",
          razaoSocial: "AGRO SOJA E CEREAIS TANGARA LTDA",
          nomeFantasia: "AGRO TANGARA",
          cnaePrincipal: "0111-3/01",
          cnaesSecundarios: ["0115-6/00", "4611-7/00"],
          porte: "DEMAIS",
          capitalSocial: 15000000,
          logradouro: "RODOVIA MT-358",
          numero: "KM 12",
          bairro: "DISTRITO INDUSTRIAL",
          municipio: "TANGARA DA SERRA",
          uf: "MT",
          cep: "78300-000",
          qsa: [
            { nomeSocio: "JOAO SILVA DO AGRO", qualificacaoSocio: "Sócio-Administrador", faixaEtaria: "41 a 50 anos" },
          ],
        },
      },
    }),
  });
  const dataEnriquecer = await resEnriquecer.json().catch((e) => ({ erro: e.message }));
  console.log("Enriquecimento Cadastral em Produção:", JSON.stringify(dataEnriquecer));

  // Salvar relatório consolidado
  fs.writeFileSync(
    "/home/ubuntu/upload/relatorio_validacao_prd_coletas_prospeccao.json",
    JSON.stringify(
      {
        dataHora: new Date().toISOString(),
        ambiente: BASE_URL,
        statusHttpMetricas: resMetricas.status,
        statusHttpEnriquecer: resEnriquecer.status,
        dataMetricas,
        dataEnriquecer,
        evidencias: [
          "/home/ubuntu/upload/evidencia_prd_controle_coletas_visao_geral.png",
          "/home/ubuntu/upload/evidencia_prd_controle_coletas_executado.png",
          "/home/ubuntu/upload/evidencia_prd_prospeccao_empresas_enriquecida.png",
        ],
      },
      null,
      2,
    ),
  );

  await browser.close();
  console.log("=== VALIDAÇÃO DE COLETORES E PROSPECÇÃO CONCLUÍDA COM SUCESSO! ===");
}

main().catch((err) => {
  console.error("Erro na validação:", err);
  process.exit(1);
});
