# Perfil do entorno pelo Censo 2022 (IBGE)

Indicadores públicos e agregados do território, em três níveis, para apoiar a venda e a captação:

| Nível | Cobertura | Como é encontrado |
|---|---|---|
| Município | os 141 municípios de Mato Grosso no Censo 2022 | nome ou código IBGE da cidade |
| Bairro oficial do IBGE | 635 bairros em 44 municípios de MT | nome do bairro dentro da cidade informada (acentos, caixa e Jd./Res. normalizados; sem aproximação por semelhança) |
| Setor censitário | os 9.385 setores de Mato Grosso | coordenada que **já existe** no cadastro (por exemplo, a do imóvel), por ponto no polígono |

## O que cada perfil traz

- Rendimento nominal mensal **médio e mediano** da pessoa responsável pelo domicílio (V06004, V06006), comparado à mediana do município, e a faixa entre os setores do bairro.
- Pessoas, domicílios, média de moradores, domicílios vagos e de uso ocasional (V0001–V0009).
- Espécie do domicílio: casa, casa em condomínio, apartamento (V00047–V00049); domicílios com 1 e 2 moradores (V00017, V00018).
- Banheiros por domicílio (V00232–V00235, V00238), água da rede (V00111), esgoto na rede (V00309), lixo coletado (V00397, V00398).
- Faixa etária: até 14, 15–29, 30–59, 60+ (V01031–V01041).
- Entorno urbanístico: rua pavimentada, iluminação, calçada, arborização, bueiro e ponto de ônibus (V05000–V05033), onde o IBGE levantou.
- Frases de leitura comercial geradas a partir desses números.

**Cor ou raça fica de fora de propósito.** O perfil não deve servir de base para tratamento diferente por raça.

## Onde aparece

- **Cliente 360 → Complementação → Bairro de referência:** perfil do bairro informado pela própria pessoa, na cidade do mesmo endereço.
- **Consulta CPF/CNPJ:** perfil do bairro do cadastro (CPF) e do município da empresa (CNPJ).
- **Imóvel → Ficha técnica:** perfil do setor pela coordenada do imóvel; sem coordenada, bairro e cidade.
- **Mercado do dia:** ranking dos 28 bairros oficiais de Tangará da Serra pela renda mediana.
- **Agentes de IA:** ferramenta `imobiliaria_perfil_bairro` (só leitura, permissão `imobiliaria.ler`).
- **API:** `imobiliaria.admin.territorio.consultar`, `.bairros` e `.porImovel`.

## LGPD e uso correto

- É dado **do território**, não da pessoa. Nenhum endereço de cliente é geocodificado nem enviado para fora: a base fica no servidor e só o nome do bairro e da cidade já cadastrados são usados na busca local.
- Não use o perfil, sozinho, para decidir crédito, preço ou atendimento. Ele não entra em score nem em análise de crédito.
- Recortes com menos de 50 responsáveis são marcados como "base pequena"; onde o IBGE aplicou sigilo, o valor aparece como "—".
- Hobbies, hábitos e preferências de consumo de uma pessoa só entram no Cliente 360 quando declarados por ela (Complementação → preferência, origem "titular" ou "atendimento"), com categorias sensíveis bloqueadas.

## Fonte e atualização

Arquivos oficiais do FTP do IBGE (`https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/`): agregados por setor, bairro e município (básico, domicílio 1 e 2, demografia), rendimento do responsável (publicação de 08/05/2026), entorno dos domicílios e a malha de setores com atributos de MT. URL, tamanho e SHA-256 de cada arquivo ficam em `packages/mod-imobiliaria/dados/censo2022/fontes.json`.

Para regerar (ou gerar outra UF):

```bash
python3 -I scripts/censo2022/gerar_base_territorial.py --uf 51 --cache /tmp/ibge
# só uma região imediata: --rgi 510002
```

O script só usa a biblioteca padrão do Python, baixa para a pasta de cache (fora do repositório), simplifica os polígonos (≈4 m no urbano, ≈100 m no rural) e para com erro se algum tema vier vazio. Os setores saem em formato compacto (`setores-mt.json`, 3,9 MB): cabeçalho `campos`, uma linha por setor e polígonos em polyline codificada (precisão 1e-5, ≈1 m), decodificados sob demanda só para os setores cuja caixa contém a coordenada.

Os valores foram conferidos contra os CSVs originais nos testes (`territorio-censo.test.ts`), e os setores encontrados por coordenada contra a malha original, sem simplificação.
