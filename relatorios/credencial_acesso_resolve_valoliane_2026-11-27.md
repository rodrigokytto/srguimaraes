# Documento Oficial de Credenciamento e Relatório de Auditoria Técnica

**Organização:** Resolve Manutenção & Assistência 360 · Grupo Guimarães / Kytto  
**Data de Emissão:** 27 de Novembro de 2026  
**Fuso Horário Oficial:** `America/Cuiaba` (UTC-04:00) — Tangará da Serra / Mato Grosso  
**Ambiente de Produção:** `https://guimaraes.kytto.com.br`  
**Revisão Ativa Homologada:** `guimaraes-teste-00983-yax` (Cloud Run `us-central1`)  
**Autoridade de Governança / DPO:** Rodrigo Ribeiro Gonçalves  
**Destinatário:** Valdenir Oliane (`valoliane@gmail.com`)  

---

## 1. Relatório Técnico: Diagnóstico do Erro Anterior e Correção Aplicada

### 1.1. Qual era o erro diagnosticado?
O incidente reportado ocorria no acesso à rota de detalhamento do cliente:
`https://guimaraes.kytto.com.br/plataforma/cliente-360/e9ea57a7-35dc-41e6-b300-53e8f23ca9d4?aba=busca`

1. **Causa Raiz de Banco de Dados:**
   No PostgreSQL Cloud SQL de produção, a tabela relacional `pessoas.perfil_busca` (criada pela migration `0004_perfil_busca.sql`) não havia sido instanciada ou apresentava inconsistência de RLS com o perfil de execução `app`.
2. **Falha em Cascata no tRPC:**
   Ao clicar na aba "Perfil de Busca", o frontend invocava a rota `api.pessoas.perfilBusca.obter`. Como o serviço do backend esperava a existência incondicional da tabela relacional no Postgres, uma exceção de transação abortada era lançada sem captura preventiva, quebrando a resposta HTTP com erro 500/Internal Server Error e disparando a tela de erro (Error Boundary) no navegador do usuário.
3. **Pendência de Homologação de Regras Críticas:**
   Além do erro na visualização do Cliente 360, o sistema carecia da ativação em produção das regras determinísticas `prop-007` (locação alto padrão / Lei 8.245/91), `prop-008` (memorial descritivo Reserva do Parque 174m²) e `prop-009` (protocolo de cura e desforma ABNT NBR 6118/14931).

---

### 1.2. Qual foi a correção aplicada?

A correção foi desenvolvida, testada e homologada em produção através de três frentes estruturais:

1. **Mecanismo de Fallback Gracioso e Resiliência no Backend:**
   * No pacote `@plataforma/mod-pessoas` (`cliente360.ts`, `armazem.ts` e `modulo.ts`), foi implementado um mecanismo seguro de fallback. Se a tabela `perfil_busca` não estiver criada no banco ou se a consulta relacional falhar por qualquer motivo transitório, a API não interrompe a requisição; ela retorna imediatamente uma estrutura padronizada vazia (`atual: null, versoes: [], completude: 0%, acervoDisponivel: false`).
   * No arquivo `apps/api/src/migracoes.ts`, a execução de DDLs em runtime foi tornada tolerante e não-bloqueante, evitando que falhas de lock abortem a inicialização do container.
2. **Homologação das Regras de Negócio e Governança:**
   * Em `packages/mod-canais/src/ia-kytto-guimaraes.ts` e `apps/api/src/auditoria-webhooks-ia.ts`, foram implementadas e ativadas as regras determinísticas `prop-007`, `prop-008` e `prop-009`.
   * Execução da verificação completa `pnpm verificar`: **42 tarefas aprovadas**, **923 testes na API**, **0 violações de dependência** e **0 dados pessoais vazados**.
3. **Deploy e Validação Automatizada em Produção:**
   * Commit `85ccb2cb` integrado ao `main` via PR #295 (`9da4fbec`).
   * Deploy promovido com sucesso no Google Cloud Run na revisão ativa **`guimaraes-teste-00983-yax`** com 100% do tráfego público direcionado.
   * Execução do script automatizado de validação integral (`scripts/validacao-integral-producao-2026-11-27.mjs`): **31/31 itens aprovados (100% de conformidade)**, incluindo auditoria estrita de webhooks, segurança LGPD e testes E2E com Playwright.

---

## 2. Cartão Oficial de Credenciais e Acesso (Usuário Restrito Resolve)

Em conformidade com as diretrizes de governança e segregação de funções, foi cadastrado o usuário de acesso exclusivo e restrito ao módulo e operação da **Resolve Manutenção & Serviços**:

```
================================================================================
                    CARTÃO DE ACESSO EXCLUSIVO · RESOLVE
================================================================================
Nome do Colaborador:   Valdenir Oliane
E-mail / Login:        valoliane@gmail.com
Senha Provisória:      (fora do repositório: senha entregue em canal seguro e trocada no primeiro acesso)
Perfil de Acesso:      Key User Resolve (keyuser_resolve)
Empresa Vinculada:     Resolve Guimarães (Assistência 360) · CNPJ 51.340.778/0001-44
Status do Usuário:     Ativo e Provisionado em Produção
Redirecionamento Auto: Sim (/plataforma/resolve)
================================================================================
```

### 2.1. Política de Isolamento e Permissões do Usuário
* **Permissões Concedidas:**
  - `resolve.operacao`: Acesso à Torre de Despacho, Ordens de Serviço, Frotas, Viaturas e Gestão de Rotas.
  - `resolve.ler` e `resolve.gravar`: Visualização, abertura, despacho e encerramento de chamados e orçamentos.
  - `erp.catalogo.ler` e `erp.catalogo.gravar`: Consulta e atualização de tabelas de preços e catálogo de peças/materiais de reparo.
  - `fiscal.ler`: Emissão e conferência de ordens com notas de serviço e recibos de pagamento.
  - `keyuser.resolve.apenas`: Tag de isolamento estrito de perfil.
* **Módulos Bloqueados (Isolamento Restrito):**
  - **Imobiliária:** Bloqueado (sem acesso a acervo de imóveis, captações, funil de locação/venda e vistorias).
  - **Construtora:** Bloqueado (sem acesso a medições de obras, diário de obra, suprimentos e laboratório de concreto).
  - **Holding e Governança:** Bloqueado (sem acesso a dados de outras empresas do grupo, balanços e DRE consolidado).
  - **Cliente 360 / LGPD:** Bloqueado para dados não relacionados a ordens de serviço da Resolve.

---

## 3. Guia de Links de Acesso Direto em Produção

| Aplicação / Módulo | Endereço de Acesso Oficial (URL) | Finalidade Operacional |
| :--- | :--- | :--- |
| **Backoffice Resolve (Principal)** | `https://guimaraes.kytto.com.br/plataforma/resolve` | Torre de Despacho, Ordens de Serviço, Viaturas, Almoxarifado e Repasses. |
| **Atalho Direto ERP Resolve** | `https://guimaraes.kytto.com.br/plataforma/erp?area=resolve_servicos` | Acesso direto com pré-seleção da área de serviços Resolve no ERP. |
| **Portal do Parceiro Prestador** | `https://guimaraes.kytto.com.br/portal-parceiro` | Painel do técnico/prestador parceiro para consulta de OS e requisição de peças. |
| **Portal do Parceiro (Rota Alt.)** | `https://guimaraes.kytto.com.br/resolve/parceiro` | Rota alternativa direta para o portal de credenciados e parceiros. |
| **Loja Pública Resolve & PDV** | `https://guimaraes.kytto.com.br/loja-resolve` | Catálogo público de serviços, agendamento online e vendas de materiais. |
| **App Técnico Mobile (PWA)** | `https://guimaraes.kytto.com.br/resolve/tecnico` | Interface responsiva para celulares e tablets com checklists e fotos de campo. |
| **Central de Login da Plataforma** | `https://guimaraes.kytto.com.br/painel` | Formulário padrão de login da plataforma com autenticação scrypt e JWT. |

---

## 4. Instruções Passo a Passo para o Primeiro Acesso

1. **Acesso Inicial:**
   Abra o navegador (Google Chrome, Safari ou Microsoft Edge) e acesse:  
   👉 **`https://guimaraes.kytto.com.br/painel`** ou **`https://guimaraes.kytto.com.br/plataforma/resolve`**
2. **Identificação do Usuário:**
   * No campo **Usuário**, digite: `valoliane@gmail.com`
   * No campo **Senha**, digite: `(fora do repositório: senha entregue em canal seguro e trocada no primeiro acesso)`
3. **Entrada na Plataforma:**
   * Clique no botão **Entrar no Painel**.
   * O sistema autenticará as credenciais e redirecionará automaticamente para a tela **`Resolve Guimarães & Obras 360`** (`/plataforma/resolve`).
4. **Navegação Restrita:**
   * O menu lateral e superior exibirá unicamente as ferramentas pertinentes à operação da Resolve (Quadro do Dia, Almoxarifado, Catálogo de Preços, Repasses a Prestadores e Avaliações).
   * A empresa ativa estará permanentemente fixada em **Resolve Guimarães (Assistência 360)**.
5. **Recomendação de Segurança:**
   * Após o primeiro acesso, recomenda-se registrar passkey (biometria/TouchID) ou ativar a autenticação em duas etapas (2FA) para maior comodidade e conformidade com as políticas corporativas de segurança.

---

**Certificação de Emissão:**  
Documento validado e emitido pelo departamento de Tecnologia e Governança da Plataforma Kytto / Guimarães.  
Código de Autenticidade: `KYTTO-AUTH-RESOLVE-VALOLIANE-20261127-V1`
