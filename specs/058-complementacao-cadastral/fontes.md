# Pesquisa de fontes e evidências — 30/10/2026

| Fonte | Uso adequado nesta entrega | Situação |
| --- | --- | --- |
| [IBGE Localidades](https://servicodados.ibge.gov.br/api/docs/localidades) | Referência oficial de município e UF. A cidade já informada é comparada localmente. | Adaptador implementado para municípios de MT, reutilizando a fonte fixa e gateway existentes. Uma consulta real retornou 142 municípios. Cache de 24 horas por instância, deduplicação e intervalo após falhas. |
| [ViaCEP](https://viacep.com.br/) | Preenchimento de endereço por CEP durante atendimento. | Não habilitado para varrer a base. A documentação alerta sobre bloqueio por validação massiva de bases locais. CEP não confirma onde uma pessoa mora. |
| [Dados abertos da Receita Federal](https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/dados-abertos) | Referências empresariais, separadas de cadastros pessoais de RH. | A pesquisa empresarial existente permanece separada; nenhum CPF foi consultado ou vinculado a empresa inferida nesta entrega. |
| [Conecta — Cadastro Base do Cidadão](https://www.gov.br/conecta/catalogo/apis/cadastro-base-do-cidadao-cbc-cpf) | Integração governamental sujeita à habilitação institucional. | Não é API pública de enriquecimento pessoal da plataforma. Nenhuma tentativa de consulta de CPF ou de contornar o acesso restrito. |
| [Datavalid](https://www.gov.br/pt-br/servicos/obter-solucao-digital-para-validacao-de-identidade-datavalid) | Validação de dados apresentados, conforme habilitação e finalidade próprias. | Pesquisado; não contratado nem ativado. Sem biometria, consulta a documentos ou custo nesta entrega. |
| Sistemas operacionais autorizados e confirmação do titular | Contato, endereço atualizado e correção de divergências. | Não foi indicada outra fonte operacional; não se substituiu essa ausência por busca de contatos privados. |

## Diagnóstico agregado da origem

Comparação local do arquivo operacional já autorizado, agrupando as 4.356 matrículas em 3.806 pessoas. Nenhum atributo pessoal foi enviado à API; somente o catálogo público foi baixado. Resultados não incluem os complementos que já possam existir em outras fontes do Cliente 360:

- Ausência de telefone e e-mail: 3.806 pessoas em cada campo. O arquivo não contém essas colunas.
- Nascimento ausente: 234 pessoas; logradouro: 1.637; bairro: 1.645; município/UF: 1.579; CEP com formato válido: 695.
- Nove pessoas com divergência entre datas de nascimento das fontes; os valores originais continuam preservados.
- 1.522 pessoas têm pelo menos uma correspondência exata de cidade e UF MT com o catálogo do IBGE. Trata-se de referência geográfica, sem comprovação de endereço, verificação de identidade ou alteração cadastral.

O comprovante agregado e a cópia do catálogo público ficam na pasta privada da entrega. Planilhas e informações identificáveis não entram no Git, nas capturas de teste ou no PR.
