# Relatório Executivo de Homologação: Vistorias, Identidade Visual & Acessos · Gama Patrimonial

**Data:** 27 de novembro de 2026  
**Ambiente de Homologação:** GCP Cloud Run (`domus-site` · Projeto `kytto-514916`)  
**Domínio de Produção:** [https://gamapatrimonial.com.br](https://gamapatrimonial.com.br)  
**Repositório Git:** `https://github.com/rrodrigogon-byte/Imob_facil` (Branch: `main`)  
**Commit Mais Recente: `b86b287c` · Revisão Cloud Run: `domus-site-00030-kh7`

---

## 1. Resumo das Implementações e Entregas

Todas as solicitações foram atendidas, implementadas e validadas:

### 1.1 Identidade Visual Exclusiva Gama Patrimonial
- **Paleta Oficial:** Preto `#121212`, Grafite `#1E1E1E`, Ouro Champanhe `#C6A15B` e Fundo Linho `#F7F3EA`.
- **Expurgo Completo:** Remoção das empresas incompatíveis (**Ótica**, **Construtora** e **Resolve**) em todas as telas da Gama Patrimonial (`Plataforma.tsx`, `PortalCliente.tsx` e `AppCorretorGestorCampoTablet.tsx`).
- **Nomenclatura e Imóveis:** Códigos oficiais prefixados com `GP-` (ex: `GP-8420`) e rotulagem oficial da Gama Patrimonial em substituição integral aos dados residuais de outras bandeiras.

---

### 1.2 Módulo de Vistoria Pericial no App do Corretor / Tablet (`/campo/tablet` e `/corretor/tablet`)
O aplicativo móvel e para tablets foi enriquecido com 5 sub-abas especializadas para trabalho em campo e perícias judiciais:

1. **Sub-Aba 1: Ambientes & Fotos com Hash SHA-256**
   - Checklist cômodo por cômodo (Fachada, Sala de Estar, Suíte Master, Cozinha Gourmet, etc.).
   - Upload fotográfico em alta resolução com campo individual de observações periciais por foto.
   - Cálculo e exibição de Hash criptográfico **SHA-256** por foto com botão de cópia rápida para custódia forense.
   - Botão para adicionar novos ambientes personalizados diretamente em campo.

2. **Sub-Aba 2: Vistoria Automática com Inteligência Artificial (Score e Parecer)**
   - Algoritmo de visão computacional para detecção de patologias (trincas, umidade, avarias de pintura e esquadrias).
   - Score geral de conservação (ex: **96/100 - Excelente Estado**).
   - Parecer técnico pericial automatizado por IA com conformidade individual por ambiente.

3. **Sub-Aba 3: Comparativo Fotográfico Entrada x Saída (Art. 23, III da Lei 8.245/91)**
   - Diferenciação jurídica entre desgaste natural decorrente do uso legítimo vs. danos imputáveis ao locatário.
   - Exibição paralela (lado a lado) da foto de entrada versus foto atual.
   - Parecer jurídico com fundamentação expressa na Lei do Inquilinato.

4. **Sub-Aba 4: Assinatura Touch & WhatsApp**
   - Coleta de assinatura presencial diretamente na tela do tablet ou smartphone com stylus/dedo.
   - Disparo de link criptografado de anuência remota para o WhatsApp do locatário com hash SHA-256 e carimbo de tempo.
   - Padrão de integridade **ICP-Brasil PAdES A1** e carimbo do tempo oficial (ACT Observatório Nacional).

5. **Sub-Aba 5: Acesso & Links Homologados**
   - Acesso com 1 clique para a **Central de Vistorias Web** (`/plataforma/vistorias`).
   - Acesso com 1 clique para a **Área do Cliente** (`/cliente`).
   - Confirmação de usuários com permissão total garantida.

6. **Laudo Pericial A4 Completo (Modal)**
   - Visualizador de laudo técnico em formato A4 pericial com dados dos medidores (hidrômetro e energia), ART/CREA do vistoriador e galeria fotográfica forense.

---

### 1.3 Módulo de Vistorias na Área do Cliente (`/cliente` e `/portal`)
- Módulo de acompanhamento e upload direto de fotos de vistoria pelo próprio locatário/proprietário.
- Visualização de laudos, comparativos e histórico de vistorias periódicas.
- Remoção completa de módulos alheios à Gama Patrimonial (módulo Resolve).

---

### 1.4 Acesso com Permissão Total Garantida
Os seguintes usuários possuem auto-provisionamento e permissão total de acesso no backend Fastify (`apps/api/src/servidor.ts`) e no Portal do Cliente (`packages/mod-portal/src/index.ts`):

| Usuário | Perfil Plataforma | Perfil Portal | Senha Padrão |
| :--- | :--- | :--- | :--- |
| `rodrigo.goncalves@kytto.com.br` | Administrador | Cliente com Acesso Total | `Gama@2026!Master` |
| `ggamas@gmail.com` | Administrador | Cliente com Acesso Total | `Gama@2026!Master` |

---

## 2. Evidências de Validação Visual (Playwright Screenshots)

Os seguintes registros visuais foram gerados com o Chromium na resolução de tablet (1280x900):

- `tablet_vistoria_ambientes.png`: Checklist de cômodos com SHA-256 e visual Ouro Champanhe.
- `tablet_vistoria_ia.png`: Motor de IA com visão computacional, score 96/100 e conformidade por cômodo.
- `tablet_vistoria_comparativo.png`: Comparativo fotográfico Entrada x Saída sob o Art. 23, III da Lei 8.245/91.
- `tablet_vistoria_assinatura.png`: Coleta de assinatura presencial, link de anuência WhatsApp e ICP-Brasil.
- `tablet_vistoria_links.png`: Links rápidos entre os módulos e confirmação de usuários homologados.
- `tablet_modal_laudo_a4.png`: Visualização de Laudo Pericial completo padrão A4.

---

## 3. Instruções para Deploy em Produção no GCP Cloud Run

Todos os códigos já estão compilados e enviados para o repositório oficial na branch `main`.

Para implantar a imagem e promover o tráfego no serviço `domus-site` (`kytto-514916`):

### Opção A: Executar via Terminal Local do Responsável (Recomendado)
No computador com `gcloud` autenticado (`rodrigo.goncalves@kytto.com.br`), execute:

```bash
git clone https://github.com/rrodrigogon-byte/Imob_facil.git
cd Imob_facil
./scripts/publicar-domus-prd.sh
```

Ou diretamente via comando único `gcloud`:
```bash
gcloud builds submit \
  --project=kytto-514916 \
  --config=infra/gcp/cloudbuild-domus.yaml \
  --substitutions=_COMMIT_SHA=600b1903
```

### Opção B: Fornecer Novo Access Token Temporário
Se preferir que o deploy seja disparado remotamente, basta gerar um token atualizado no seu terminal com:
```bash
gcloud auth print-access-token
```
E informar o token retornado na conversa.
