# Configuração e Ativação do Usuário Multiperfil Gama Patrimonial / Domus

## 1. Identificação da Conta e Permissões Oficiais

* **Login / E-mail:** `ggamas@gmail.com` (e alias `ggamas`)
* **Senha Oficial:** `(fora do repositório: senha entregue em canal seguro e trocada no primeiro acesso)`
* **Tenant ID:** `d1000000-0000-4000-8000-000000000001` (Domus / Gama Patrimonial)
* **Chave do Site:** `domus`
* **Perfis Simultâneos (4 em 1):**
  1. **Corretor:** Captação de imóveis, agendamento de vistorias, geração de fichas e atendimento a clientes.
  2. **Cliente:** Visualização de propostas, laudos de vistorias, contratos de locação/venda e faturas.
  3. **Vendedor:** Acompanhamento de propostas ativas, esteira de vendas, comissões e gestão de imóveis anunciados.
  4. **Gerente (Perfil Ativo Principal):** Visão executiva completa, aprovação de laudos, gestão de equipe de corretores e vistorias.
* **Destino Inicial Pós-Login:** `/plataforma/vistorias`
* **Ambiente Oficial de Produção:** [https://gamapatrimonial.com.br/plataforma/vistorias](https://gamapatrimonial.com.br/plataforma/vistorias)
* **Infraestrutura Cloud:** Google Cloud Platform (Cloud Run: serviço `domus-site`, região `us-central1`, projeto `kytto-514916`), gerenciado por `rodrigo.goncalves@kytto.com.br`.

---

## 2. Implementação no Código-Fonte

### Backend (API Fastify)
* `apps/api/src/usuarios-tipos.ts`: Adicionados os perfis `gerente`, `corretor`, `vendedor` e `cliente` ao enum `perfilUsuario`, bem como suporte aos campos `perfis` (array com múltiplos papéis) e `perfilAtivo`.
* `apps/api/src/usuarios.ts`: Persistência de multiperfis e chaveamento dinâmico sem perda de integridade.
* `apps/api/src/servidor.ts`:
  * Garantia automática do usuário `ggamas@gmail.com` e `ggamas` na inicialização do servidor com os 4 perfis concedidos e senha `(fora do repositório: senha entregue em canal seguro e trocada no primeiro acesso)`.
  * Matriz RBAC estendida com todas as permissões concedidas aos perfis (`imoveis:ler`, `imoveis:escrever`, `vistorias:ler`, `vistorias:escrever`, `propostas:ler`, `propostas:escrever`, `relatorios:ler`, `configuracoes:ler`).
  * Endpoint `/painel/mudar-perfil` para permitir alternância fluida entre os 4 perfis em tempo real.
  * Login com destino inteligente: autenticações com `ggamas` ou `ggamas@gmail.com` retornam `destino: "/plataforma/vistorias"`.

### Frontend (React / Vite)
* `apps/site-imobiliaria/src/lib/perfis.ts`: Definição de tipos e rótulos (`ROTULO_PERFIL`) para os novos papéis.
* `apps/site-imobiliaria/src/painel/Painel.tsx`: Suporte a redirecionamento dinâmico para `/plataforma/vistorias` imediatamente após autenticação.
* `apps/site-imobiliaria/src/plataforma/MenuModular.tsx`: Card de perfil do usuário renderizando badges com os 4 perfis concedidos (Corretor, Cliente, Vendedor e Gerente) com destaque visual no perfil ativo.

---

## 3. Comandos de Deploy e Publicação em Produção (GCP)

### Opção A: Deploy via Script Direto (GCP Cloud Run de rodrigo.goncalves@kytto.com.br)
No terminal local autenticado no GCP com a conta `rodrigo.goncalves@kytto.com.br`:
```bash
./scripts/publicar-domus-prd.sh
```
Ou manualmente via gcloud:
```bash
gcloud builds submit \
  --project=kytto-514916 \
  --config=infra/gcp/cloudbuild-domus.yaml \
  --substitutions=_COMMIT_SHA="$(git rev-parse --short=8 HEAD)"
```

### Opção B: Acionamento via GitHub Actions
```bash
gh workflow run deploy-domus-auto.yml -f confirmar_deploy_prd=SIM -f modo_rapido=SIM
```

---

## 4. Roteiro de Teste e Validação E2E em Produção

1. Acesse: `https://gamapatrimonial.com.br/painel`
2. Preencha:
   * **Usuário:** `ggamas@gmail.com` (ou `ggamas`)
   * **Senha:** `(fora do repositório: senha entregue em canal seguro e trocada no primeiro acesso)`
3. Clique em **Entrar no Painel**.
4. Verifique que o sistema redireciona automaticamente para:
   `https://gamapatrimonial.com.br/plataforma/vistorias`
5. No menu lateral inferior esquerdo, verifique o card do usuário exibindo:
   * Nome: **G. Gamas**
   * Badges de perfil: **[Gerente (Ativo)] [Corretor] [Cliente] [Vendedor]**
6. No módulo de Vistorias, confirme que todas as ações de leitura, criação e laudo estão totalmente liberadas.
