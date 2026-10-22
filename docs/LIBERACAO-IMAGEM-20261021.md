# Imagem verificada e proposta de produção

O usuário autorizou explicitamente o envio para GitHub e GCP e informou que fará o cadastro/validação posteriormente. A branch foi publicada no repositório privado e a proposta está no [PR #9](https://github.com/rrodrigogon-byte/Imob_facil/pull/9), como rascunho. Não houve merge, alteração de banco existente ou mudança de serviços/tráfego. As pastas de trabalho do Claude foram preservadas.

## Artefato entregue

- Projeto: `avd-uisa-sistema-vision`.
- Commit da imagem: `2a01641f480d87ed2a8659bee1a048b5219869cc`.
- Imagem imutável: `us-central1-docker.pkg.dev/avd-uisa-sistema-vision/imob-facil/casanova-producao@sha256:99a68736d4213c1fc29869968c20b7c97272f9fe826df7c92f7587f16f326473`.
- [Cloud Build concluído com sucesso](https://console.cloud.google.com/cloud-build/builds/cbc156ee-6650-4498-a281-321ac6e083ea?project=avd-uisa-sistema-vision).
- Manifesto, hashes e referências dos relatórios: `infra/gcp/producao/liberacao-20261021.json`.

O teste executou a própria imagem com Node 26.12.1, usuário de sistema `node` e PostgreSQL 16 descartável em rede Docker sem saída. Aplicou 16 migrations, concedeu permissões ao usuário restrito, executou bootstrap, confirmou que esse usuário não pode criar tabelas, conferiu prontidão, login da equipe, convite/ativação/login do cliente, cookie Secure/HttpOnly e rejeição de acesso sem sessão. O encerramento terminou com código zero. Nenhum banco remoto foi utilizado nesse teste.

A varredura Trivy 0.76.0 encontrou **zero vulnerabilidades HIGH/CRITICAL com correção disponível**, sob a política `--severity HIGH,CRITICAL --ignore-unfixed --exit-code 1`. Isso não afirma ausência de todo tipo de vulnerabilidade. O inventário CycloneDX da imagem contém 81 componentes; a análise do lockfile da aplicação é realizada separadamente pelo OSV no GitHub.

Foram corrigidas três ocorrências altas nas dependências do npm da imagem base (`brace-expansion` e `undici`). O npm foi removido somente do runtime, que usa arquivos já compilados. O Node e o `fetch` da aplicação permanecem disponíveis; o undici embutido do Node foi verificado como 8.12.2. A varredura continuou bloqueando a publicação enquanto os componentes vulneráveis estavam presentes. Não foram adicionadas exceções para silenciar os alertas.

## Verificações técnicas

| Execução | Evidência |
| --- | --- |
| Verificação local | 303 testes, tipos, arquitetura e licenças aprovados em 17 workspaces |
| CI remoto com Docker | [CI aprovado](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/39710422230): 307 testes, incluindo os quatro antes ignorados localmente |
| PostgreSQL dedicado | Cinco testes reais, incluindo recuperação persistente da emissão incerta |
| Navegador no CI | Seis testes do site, seis do portal/gestão/construtora em desenvolvimento e seis em produção, computador/celular |
| Compilação | [Qualidade aprovada](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/39710422274) |
| Segredos, licenças e OSV | [Segurança aprovada](https://github.com/rrodrigogon-byte/Imob_facil/actions/runs/39710422617) |
| Execução real da imagem | `smoke-imagem.json`, no manifesto de liberação |
| Trivy/SBOM | `trivy.json` e `sbom.cdx.json`, no manifesto de liberação |

O CI citado corresponde ao commit `fc32173`, que contém o mesmo código da aplicação da imagem. As mudanças posteriores foram na construção/diagnóstico e remoção do npm no runtime. O manifesto registra a árvore de fontes usada na imagem; commits posteriores exclusivamente documentais não exigem reconstruir o mesmo conteúdo. A nova cabeça do PR executa seus checks normalmente após a publicação da documentação.

## Revisão por IA

O workflow existente de revisão por IA falhou com `API_KEY_INVALID` na credencial `GEMINI_API_KEY` do GitHub. Nenhum segredo foi lido, substituído ou incluído nesta entrega. O workflow foi preservado, sem enfraquecer o tratamento de erro. Essa revisão não ocorreu e não deve ser anunciada como aprovada. Corrigir a credencial pelo cofre do GitHub e/ou concluir a revisão humana antes de integrar a proposta.

## Cadastro e homologação posteriores

Conforme a orientação do responsável, não foram inventados CNPJ, pagadores, contratos bancários ou decisões de crédito. A emissão Asaas permanece dependente de conta/cliente válidos, credenciais no cofre e opt-in da conexão após homologação. Os demais bancos ainda exigem conectores e homologação; transferências reais e aprovação bancária de crédito não estão implementadas.

A imagem está preparada para a próxima etapa. Para publicar uma candidata de produção, será necessário definir e provisionar destino/base próprios, ensaiar restauração de backup, revisar dados/cadastros e preencher o plano de produção. A autorização desta etapa foi para branch/proposta e construção/verificação de imagem, sem alterar bancos ou tráfego. O serviço `casanova-teste`, suas tags e a frente paralela não foram substituídos.
