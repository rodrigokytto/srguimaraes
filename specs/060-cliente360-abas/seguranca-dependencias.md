# Correção identificada pelo CI

Em 30/10/2026, o OSV do PR identificou cinco ocorrências de dois avisos novos nas dependências já presentes no projeto:

| Biblioteca | Versões encontradas | Versão corrigida fixada | Aviso oficial |
| --- | --- | --- | --- |
| glob | 10.5.0 e 13.0.6 | 14.0.2 | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) |
| minimatch | 5.1.9, 9.0.9 e 10.2.6 | 11.0.1 | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) |

Os avisos tratam de consumo de recursos no processamento de padrões/arquivos. Nenhuma dessas versões foi introduzida pela busca cadastral. Não foi criada dispensa no `osv-scanner.toml`, alterado o workflow nem desligada a reprovação por vulnerabilidade.

O `pnpm-workspace.yaml` fixa as versões corrigidas por `overrides`, com lockfile regenerado e instalação congelada. São versões maiores: exigem homologação dos consumidores, inclusive geração/manipulação de arquivos, compilação, testes e conferência de licenças. Os consumidores locais examinados usam `glob.sync` e `Minimatch`, preservados nas versões novas. Não assumir compatibilidade só porque o pacote foi instalado.

Metadados oficiais do registro npm: ambos declaram BlueOak-1.0.0 (já aceita pelo verificador do projeto) e Node `18 || 20 || >=22`. O ambiente de desenvolvimento e a imagem usam Node 26; o CI usa Node 22. LICENSE/NOTICE dos pacotes continuam distribuídos pelo mecanismo normal do gerenciador; não se substitui a licença dos pacotes por este documento.

As exceções de vulnerabilidades antigas existentes no projeto permanecem inalteradas; esta correção não é uma declaração de ausência de todo risco na plataforma. O resultado do scanner para o commit final deve ser conferido no PR antes da integração.

A mesma correção do commit 8625bee foi reaplicada isoladamente nesta branch. A validação desta entrega está registrada nas tarefas 060; resultados de outras branches não substituem os testes locais.
