# Guia Operacional de Exportação: Guimarães Imóveis → Aestra Incorporadora

Este guia documenta o procedimento oficial, automatizado e auditado para a exportação de **todos os cadastros e todas as integrações** da plataforma Guimarães (`guimaraes-pg`, projeto GCP `avd-uisa-sistema-vision`, banco `plataforma`) para importação no núcleo da Aestra Incorporadora (`aestra-pg`, projeto GCP `aestra-plataforma-kytto`), conforme autorização expressa emitida por **Rodrigo Ribeiro Gonçalves** em 10/12/2026 e especificações de `PEDIDO-EXPORTACAO-GUIMARAES.md`.

---

## 1. Escopo de Tabelas

### 1.1 Tabelas Autorizadas (35 tabelas)
- **`core` (3 tabelas):** `tenants`, `empresas`, `consentimentos`.
- **`pessoas` (14 tabelas - totalidade do módulo):** `pessoa`, `identidade`, `contato`, `vinculo`, `vinculo_empresa`, `consentimento`, `segmento`, `perfil_busca`, `score`, `evento`, `evento_unificacao`, `julgamento_par`, `registro_fonte`, `acesso_perfil`.
- **`imobiliaria` (5 tabelas):** `imovel`, `site`, `lead`, `config_agentes`, `sequencial`.
- **`crm` (3 tabelas):** `funil`, `contato_reserva`, `registro`.
- **`construtora` (2 tabelas):** `registro`, `sinapi_item`.
- **`credito` (1 tabela):** `registro`.
- **`financeiro` (4 tabelas cadastrais):** `fin_categorias`, `fin_centros_custo`, `fin_contas_bancarias`, `tef_terminais`.
- **`fiscal` (1 tabela):** `registro`.
- **`integracoes` (1 tabela):** `registro` (WAHA WhatsApp, Meta Cloud API, SMTP, etc.).
- **`canais` (1 tabela):** `roteamento`.

### 1.2 Tabelas Proibidas (Isoladas / Não Exportar)
- **`otica.*`**: Todo o schema (`registro`, `receita`, `receita_acesso`), mantido estritamente isolado por compliance médico/saúde.
- **`acesso.registro`**: Usuários e senhas da equipe Guimarães (a Aestra cria os próprios colaboradores).
- **Movimentos Comerciais e Transacionais**: `crm.oportunidade`, `crm.atividade`, `crm.fechamento`, `imobiliaria.pedido`, `imobiliaria.pedido_item`, `imobiliaria.evento_pedido`.
- **Históricos e Auditoria**: `core.auditoria`, `imobiliaria.auditoria`, `imobiliaria.busca`, `imobiliaria.sugestao_agente`, `imobiliaria.execucao_agente`.
- **Movimentação Financeira**: `financeiro.fin_lancamentos`, `fin_rateios`, `fin_fechamentos`, `fin_extratos`, `fin_extrato_linhas`, `tesouraria_malotes`.
- **Conversas e Comunicação**: `canais.registro`, `canais.conversa`, `canais.mensagem`.
- **Outros módulos**: `portal.*`, `leiloes.*`, `documentos.*`, `dados.*`, `ia.*`, `automacao.*`.

---

## 2. Requisitos Técnicos e de Segurança

1. **Formato:** Cada tabela é exportada em CSV UTF-8 com cabeçalho via `\copy` e compactada em gzip (`<schema>.<tabela>.csv.gz`).
2. **Campos JSONB:** Exportados como texto JSON puro RFC 4180 (aspas duplicadas para escape padrão).
3. **Cifragem de Credenciais:** As chaves de API, senhas e tokens de integrações permanecem **cifradas** como estão no banco. Nenhuma chave de descriptografia, senha ou segredo em texto plano é exportada ou incluída no manifesto.
4. **Bypass e Isolamento RLS:** As tabelas utilizam `FORCE ROW LEVEL SECURITY` por `tenant_id`. O script detecta automaticamente se o usuário possui `BYPASSRLS` ou itera por cada tenant cadastrado via `SET app.tenant_id = '<uuid>'`, garantindo que nenhuma linha seja omitida.
5. **Conferência Rigorosa:** A contagem de cada arquivo `.csv.gz` gerado é validada linha por linha contra `SELECT count(*)` no banco sem filtro de RLS.
6. **Manifesto Consolidado (`manifesto.json`):** Gerado na raiz da exportação com SHA-256 de cada arquivo, contagens, inventário de integrações (com lista de campos a recadastrar), tenants, empresas, versão de migrations e justificativa de tabelas incluídas/excluídas.
7. **Destino Exclusivo:** `gs://aestra-plataforma-kytto-migracao/entrada/guimaraes-<AAAAMMDD>/`.
8. **Limpeza Local:** Todos os arquivos temporários são excluídos automaticamente ao término da operação.

---

## 3. Formas de Execução

### Opção A: Execução via Google Cloud Shell (Recomendada)

Abra o [Google Cloud Shell](https://shell.cloud.google.com/?project=avd-uisa-sistema-vision) e execute:

```bash
git clone https://github.com/rrodrigogon-byte/Imob_facil.git
cd Imob_facil
bash scripts/migracao/exportar-guimaraes-aestra.sh
```

O script cuidará de tudo automaticamente:
- Cria o backup sob demanda de `guimaraes-pg`;
- Conecta via Cloud SQL Auth Proxy;
- Exporta as 35 tabelas autorizadas;
- Gera o `manifesto.json`;
- Transfere para `gs://aestra-plataforma-kytto-migracao/entrada/guimaraes-$(date +%Y%m%d)/`;
- Remove os arquivos locais temporários.

### Opção B: Execução via GitHub Actions (1 Clique)

1. Acesse o repositório no GitHub: `rrodrigogon-byte/Imob_facil`.
2. Vá na aba **Actions** e selecione o workflow **Exportar Guimarães para Aestra**.
3. Clique em **Run workflow**.
4. No campo de confirmação, digite `EXPORTAR` e confirme.
5. O workflow executará a extração autenticada via Workload Identity Federation e entregará o pacote no Cloud Storage.

---

## 4. Retorno Oficial da Entrega

Ao término da exportação, o relatório emitido apresenta o seguinte formato:

- **Caminho no Bucket:** `gs://aestra-plataforma-kytto-migracao/entrada/guimaraes-<AAAAMMDD>/`
- **Total de Arquivos:** 36 arquivos (35 arquivos `.csv.gz` + `manifesto.json`)
- **Total de Linhas:** Conferido e validado contra o banco
- **Commit em Produção:** `4a58f805297b417b4e2432a2849510d70d532afa`
- **Commit Git:** Revisão auditada
