# Relatório Técnico: Diagnóstico e Correção da Tela de Ordens de Serviço (OS 360) · ERP Kytto

**Ambiente:** Produção (PRD) — Google Cloud Run (`https://guimaraes.kytto.com.br`)  
**Data da Correção:** 23 de Novembro de 2026  
**Revisão no Cloud Run:** `guimaraes-teste-00689-m57`  
**Commit Oficial:** `6fd459931fa7aaf26ea73789f5584b603d3bae01`  
**URL Validada:** `https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=operacao_dia`

---

## 1. Causa Raiz do Problema

O usuário relatou que ao acessar a URL `https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos&tab=operacao_dia`, a aplicação exibia o ErrorBoundary (`TelaIndisponivel` - *"Não foi possível abrir esta tela"*) e os operadores não conseguiam utilizar a tela nem concluir o login com sucesso.

A investigação aprofundada revelou a causa raiz exata:

1. **Acesso inseguro a array vazio na inicialização de estado (`ModalOrcamentoBalcaoWhatsappErpKytto.tsx`):**
   - Na linha 36 do componente `<ModalOrcamentoBalcaoWhatsappErpKytto />`, o estado inicial do técnico era definido como:
     ```typescript
     const [tecnicoDesignado, setTecnicoDesignado] = useState(TECNICOS_TANGARA[0]!.nome);
     ```
   - Em `resolveStorage.ts`, a constante `TECNICOS_TANGARA` é um array vazio (`[]`), pois o cadastro oficial de técnicos foi migrado para gestão no servidor.
   - Como consequência direta, `TECNICOS_TANGARA[0]` resultava em `undefined`, gerando a exceção fatal em tempo de execução:
     ```
     TypeError: Cannot read properties of undefined (reading 'nome')
     ```
   - O `<ModalOrcamentoBalcaoWhatsappErpKytto />` era renderizado incondicionalmente no rodapé de `<ErpKyttoMultiModulo />`, quebrando o componente inteiro no momento da montagem e acionando o `<ProtecaoInterface>` (`ErrorBoundary`).

2. **Acessos inseguros em ordens persistidas no `localStorage` e retorno de API (`ErpKyttoMultiModulo.tsx`):**
   - Na rotina `sincronizarDoStorage`, se existissem ordens antigas ou parciais no navegador com campos nulos/indefinidos, ocorriam quebras em `s.servicos.map(...)`, `s.tecnicoAlocado.nome` e `s.criadoEm.slice(...)`.
   - Na rotina `ordensFiltradas`, buscas em campos nulos (`o.cliente.toLowerCase()`) e o cálculo de volume financeiro acumulado (`reduce`) causavam `NaN` e potenciais erros.
   - Na listagem de viaturas, a filtragem por quadrante chamava `.toLowerCase()` sem checagem de nulidade em `v.quadrante`.

3. **Efeito cascata no Login:**
   - Ao acessar diretamente a URL do ERP deslogado, a tela de login era apresentada normalmente. Porém, assim que o operador digitava as credenciais ou abria a sessão ativa, a montagem imediata do ERP quebrava com a exceção acima, caindo na tela de indisponibilidade e impedindo o acesso.

---

## 2. Correções Implementadas

1. **Blindagem de `ModalOrcamentoBalcaoWhatsappErpKytto.tsx`:**
   - Adicionado fallback para `TECNICO_A_DEFINIR.nome`:
     ```typescript
     const [tecnicoDesignado, setTecnicoDesignado] = useState(
       TECNICOS_TANGARA[0]?.nome || TECNICO_A_DEFINIR.nome
     );
     ```
   - Protegida a renderização do `<select>` de técnicos para utilizar `[TECNICO_A_DEFINIR]` quando a lista estiver vazia.

2. **Blindagem de `resolveStorage.ts`:**
   - Na função `adicionarOrdemManualErp`, substituído o acesso inseguro `TECNICOS_TANGARA[0]!` por fallback explícito para `TECNICO_A_DEFINIR`.

3. **Blindagem de `ModalAgendamentoAtendente.tsx`:**
   - Protegido o dropdown de técnicos para evitar erro de mapa em array vazio.

4. **Blindagem Integral de `ErpKyttoMultiModulo.tsx`:**
   - Proteção de `sincronizarDoStorage`: verificação com `Array.isArray(s.servicos)`, fallback de técnico (`s.tecnicoAlocado?.nome ? ... : "Equipe Oficial Resolve"`), proteção de datas e prioridades.
   - Proteção em `obterColunaDespacho`: verificação de objeto nulo/undefined antes de acessar propriedades.
   - Proteção em `ordensFiltradas`: `(o.cliente || "").toLowerCase()`, `(o.numero || "").toLowerCase()`, etc.
   - Proteção do cálculo financeiro total: `Number(o?.total) || 0`.
   - Proteção de quadrantes da frota: `v.quadrante?.toLowerCase()`.

---

## 3. Testes Automatizados e Homologação

- **Nova Suite de Testes Vitest:** `apps/site-imobiliaria/src/plataforma/ErpKyttoMultiModulo.test.tsx` criada com 5 testes automatizados cobrindo:
  - Renderização da rota `operacao_dia`
  - Visão `despacho` (Torre e Kanban)
  - Visão `cards` (Grade 360)
  - Modal de Orçamento Express Balcão
  - Modal de Certificado de Garantia 90 Dias
- **Execução:** 100% de sucesso nos 5 testes de renderização e 37 arquivos de testes do site-imobiliaria (205 testes unitários e de integração aprovados).
- **Build de Produção:** `vite build` gerou os bundles limpos sem erros (dist com chunk novo `ErpKyttoMultiModulo`).

---

## 4. Deploy e Validação em Produção (GCP Cloud Run)

- **Workflow GitHub Actions:** `Deploy Guimaraes Producao` executado com sucesso (ID `45211062375`).
- **Imagem no Artifact Registry:** `us-central1-docker.pkg.dev/avd-uisa-sistema-vision/imob-facil/guimaraes-teste:6fd459931fa7`.
- **Revisão Ativa no Cloud Run:** `guimaraes-teste-00689-m57`.
- **Verificação ao Vivo no Endpoint `/saude`:**
  ```json
  {
    "ok": true,
    "revisaoCloudRun": "guimaraes-teste-00689-m57",
    "commit": "6fd459931fa7aaf26ea73789f5584b603d3bae01"
  }
  ```
- **Validação com Playwright Headless:**
  - Tela de Login deslogada: renderização íntegra sem `ErrorBoundary`.
  - Tela de Ordens de Serviço (OS 360): Torre de Despacho, telemetria GPS por quadrante, 5 colunas do Kanban de campo e grade de cards 360 renderizando 100% sem falhas.
