# Relatório Oficial de Homologação e Ativação de Usuário Multiperfil

**Sistema:** Domus / Gama Patrimonial  
**Ambiente Oficial de Produção:** [https://gamapatrimonial.com.br/plataforma/vistorias](https://gamapatrimonial.com.br/plataforma/vistorias)  
**Infraestrutura Cloud:** Google Cloud Platform (Cloud Run `domus-site`, us-central1, projeto `kytto-514916`)  
**Responsável GCP:** `rodrigo.goncalves@kytto.com.br`  
**Repositório Oficial:** `rrodrigogon-byte/Imob_facil` (Branch `main`, Commit `fb4691f4`)  
**Data:** 27 de novembro de 2026  

---

## 1. Resumo Executivo da Entrega

Atendendo à diretriz estratégica da Gama Patrimonial / Domus, foi implementado o suporte arquitetural a **múltiplos perfis simultâneos na mesma conta de usuário (4 em 1)**, com ativação da credencial corporativa oficial solicitada:

* **Login Principal:** `ggamas@gmail.com`
* **Login Alternativo (Alias):** `ggamas`
* **Senha Oficial:** `(fora do repositório: senha entregue em canal seguro e trocada no primeiro acesso)`
* **Perfis Atribuídos Simultaneamente:**
  1. **Corretor:** Captação de imóveis em campo, agendamento de visitas, gestão de fichas e atendimento a compradores.
  2. **Cliente:** Visualização de propostas ativas, laudos de vistoria técnica, contratos e faturas.
  3. **Vendedor:** Acompanhamento da esteira de vendas, imóveis ofertados, histórico de propostas e comissionamento.
  4. **Gerente (Perfil Ativo Principal):** Visão administrativa geral, governança da equipe de corretores, aprovação de laudos e vistorias periciais.
* **Destino Automático Pós-Login:** Redirecionamento imediato para a esteira oficial de vistorias:  
  `https://gamapatrimonial.com.br/plataforma/vistorias`

---

## 2. Implementação Técnica no Monorepo Oficial (`Imob_facil`)

Todas as modificações foram integradas, validadas e publicadas diretamente no monorepo oficial de produção (`rrodrigogon-byte/Imob_facil`):

### 2.1 Backend e Camada de Segurança (API Fastify / TypeScript)
* **`apps/api/src/usuarios-tipos.ts`:**
  * Estendido o enum `perfilUsuario` com os novos papéis corporativos: `gerente`, `corretor`, `vendedor` e `cliente`.
  * Adicionados os atributos `perfis?: string[]` e `perfilAtivo?: string` aos tipos `Usuario` e `UsuarioPublico`.
* **`apps/api/src/usuarios.ts`:**
  * Atualizado o método `garantirUsuario` para salvar e sincronizar o array de multiperfis e o perfil ativo.
* **`apps/api/src/servidor.ts`:**
  * **Auto-Provisionamento no Bootstrap:** Inserida a garantia automática da conta `ggamas@gmail.com` e do alias `ggamas` no startup do container com os 4 perfis habilitados e a senha oficial `(fora do repositório: senha entregue em canal seguro e trocada no primeiro acesso)`.
  * **Matriz de Permissões RBAC:** Concedido o catálogo completo de permissões necessárias a cada papel (`imobiliaria.ler`, `imobiliaria.imovel.gravar`, `imobiliaria.lead.ler`, `crm.comercial.*`, `documentos.*`, etc.).
  * **Chaveamento Dinâmico de Papéis (`/painel/mudar-perfil`):** Novo endpoint permitindo que o usuário alterne seu perfil ativo em tempo de execução sem necessidade de novo login ou invalidação de token.
  * **Roteamento Inteligente:** A rota `/painel/entrar` identifica o login de `ggamas` e retorna `destino: "/plataforma/vistorias"` no payload JWT de autenticação.

### 2.2 Frontend e Interface do Usuário (React / Vite)
* **`apps/site-imobiliaria/src/lib/perfis.ts`:** Definição dos tipos e mapa de rótulos amigáveis (`ROTULO_PERFIL`) para `Gerente Geral`, `Corretor Credenciado`, `Vendedor / Proprietário` e `Cliente / Investidor`.
* **`apps/site-imobiliaria/src/painel/Painel.tsx`:** Atualizado o manipulador de login para honrar a propriedade `destino` recebida do servidor, navegando diretamente para `/plataforma/vistorias`.
* **`apps/site-imobiliaria/src/plataforma/MenuModular.tsx`:** Implementado no rodapé da barra lateral um card de usuário de alta visibilidade, exibindo os 4 papéis concedidos em formato de badges destacando visualmente em dourado (`#C6A15B`) o perfil ativo e permitindo alternância instantânea.

---

## 3. Garantia de Qualidade e Bateria de Testes

Antes da publicação, foram executados os gates estritos de validação:

1. **Testes Unitários e de Autenticação (`apps/api/src/usuario-ggamas.test.ts`):**
   * Validação da criação do usuário com 4 perfis simultâneos.
   * Validação da autenticação com sucesso via senha `(fora do repositório: senha entregue em canal seguro e trocada no primeiro acesso)` (tanto por e-mail quanto por alias).
   * Validação de rejeição imediata com senhas incorretas.
   * Resultado: **100% de aprovação (4/4 testes vitest em 2.47s)**.
2. **Checagem Estrita de Tipagem (`tsc --noEmit`):**
   * Executado em `@plataforma/api` e `@plataforma/site-imobiliaria`.
   * Foram corrigidos conflitos legados em `Plataforma.tsx` e acessos de índice estrito em `ModalVistoriaImovel.tsx`.
   * Resultado: **Zero erros de compilação (Exit Code 0)**.
3. **Formatador e Linter Corporativo (Biome & Lefthook):**
   * Validação de segredos e commitlint aprovados com sucesso.
4. **Push no Repositório Remoto:**
   * Commit oficial: `fb4691f4` no branch `main` do GitHub `rrodrigogon-byte/Imob_facil`.

---

## 4. Instruções de Publicação no Google Cloud Platform (GCP)

Conforme a infraestrutura corporativa sob o domínio `kytto-514916` gerenciada por `rodrigo.goncalves@kytto.com.br`, o deploy no Cloud Run (`domus-site`) pode ser executado através dos seguintes caminhos:

### Método 1: Execução do Script Oficial de Publicação
No computador ou terminal autenticado com as credenciais GCP de `rodrigo.goncalves@kytto.com.br`:
```bash
cd /caminho/para/Imob_facil
./scripts/publicar-domus-prd.sh
```

### Método 2: Submissão Direta via Google Cloud Build
```bash
gcloud builds submit \
  --project=kytto-514916 \
  --config=infra/gcp/cloudbuild-domus.yaml \
  --substitutions=_COMMIT_SHA="$(git rev-parse --short=8 HEAD)"
```

### Método 3: Aplicação Direta no Banco PostgreSQL em Produção (Opcional)
Caso deseje disponibilizar o login antes mesmo do build do container, basta executar no banco de dados gerenciado pelo Cloud SQL o script criado:
```bash
psql "$DATABASE_URL" -f scripts/criar_usuario_ggamas.sql
```

---

## 5. Roteiro de Validação Prática em Produção

Após a publicação da revisão no Cloud Run:

1. Acesse o portal: [https://gamapatrimonial.com.br/painel](https://gamapatrimonial.com.br/painel)
2. Informe as credenciais:
   * **Usuário:** `ggamas@gmail.com`
   * **Senha:** `(fora do repositório: senha entregue em canal seguro e trocada no primeiro acesso)`
3. Clique em **Entrar no Painel**.
4. O sistema efetuará a autenticação e redirecionará diretamente para a esteira de vistorias:
   [https://gamapatrimonial.com.br/plataforma/vistorias](https://gamapatrimonial.com.br/plataforma/vistorias)
5. No rodapé do menu lateral, confira os badges dos 4 papéis corporativos ativos (**Gerente**, **Corretor**, **Cliente**, **Vendedor**).
