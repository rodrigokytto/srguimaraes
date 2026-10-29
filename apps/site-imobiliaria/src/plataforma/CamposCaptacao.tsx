import type { api } from "../lib/api";

type Dados = Parameters<typeof api.crm.fichas.salvar.mutate>[0]["dados"];
type Captacao = NonNullable<Dados["captacao"]>;
export default function CamposCaptacao({
  dados: d,
  mudar,
  empresa,
}: {
  dados: Dados;
  mudar: (c: Captacao) => void;
  empresa: string;
}) {
  const c = d.captacao ?? {};
  const texto = (campo: keyof Captacao, rotulo: string, max = 200) => (
    <label key={campo}>
      {rotulo}
      <input
        maxLength={max}
        value={String(c[campo] ?? "")}
        onChange={(e) => mudar({ ...c, [campo]: e.target.value })}
      />
    </label>
  );
  const area = (campo: keyof Captacao, rotulo: string, max = 2000) => (
    <label key={campo}>
      {rotulo}
      <textarea
        maxLength={max}
        value={String(c[campo] ?? "")}
        onChange={(e) => mudar({ ...c, [campo]: e.target.value })}
      />
    </label>
  );
  const escolha = (campo: keyof Captacao, rotulo: string, opcoes: string[] = ["a_confirmar", "sim", "nao"]) => (
    <label key={campo}>
      {rotulo}
      <select value={String(c[campo] ?? "a_confirmar")} onChange={(e) => mudar({ ...c, [campo]: e.target.value })}>
        {opcoes.map((x) => (
          <option key={x} value={x}>
            {x.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </label>
  );
  const percentual = (
    campo: "comissaoVenda" | "comissaoInicial" | "taxaAdministracao" | "taxaRenovacao",
    rotulo: string,
  ) => (
    <label key={campo}>
      {rotulo}
      <input
        type="number"
        min={0}
        max={100}
        step="0.01"
        value={c[campo] ?? ""}
        onChange={(e) => mudar({ ...c, [campo]: e.target.value === "" ? undefined : Number(e.target.value) })}
      />
    </label>
  );
  return (
    <div className="captacao-campos">
      <p>
        Modelo de {d.objetivo === "vender" ? "venda" : "locação"}. Salve como rascunho; o checklist indicará o que
        falta. Identidade e texto privado não são enviados à IA de prioridades.
      </p>
      <details open>
        <summary>Qualificação do proprietário e cônjuge</summary>
        {texto("proprietarioCpf", "CPF do proprietário")}
        {texto("proprietarioRg", "RG do proprietário")}
        {texto("proprietarioProfissao", "Profissão do proprietário")}
        {escolha("estadoCivil", "Estado civil", [
          "a_confirmar",
          "solteiro",
          "casado",
          "uniao_estavel",
          "divorciado",
          "viuvo",
        ])}
        {area("proprietarioResidencia", "Residência do proprietário", 500)}
        {escolha("possuiConjuge", "Possui cônjuge ou companheiro?")}
        {c.possuiConjuge === "sim" && (
          <>
            {texto("conjugeNome", "Nome do cônjuge")}
            {texto("conjugeCpf", "CPF do cônjuge")}
            {texto("conjugeRg", "RG do cônjuge")}
            {texto("conjugeProfissao", "Profissão do cônjuge")}
            {texto("conjugeContato", "Contato do cônjuge")}
            {area("conjugeResidencia", "Residência do cônjuge", 500)}
          </>
        )}
      </details>
      <details>
        <summary>Identificação e descrição da captação</summary>
        <label>
          Data da captação
          <input
            type="date"
            value={c.dataCaptacao ?? ""}
            onChange={(e) => mudar({ ...c, dataCaptacao: e.target.value || undefined })}
          />
        </label>
        {texto("bairroImovel", "Bairro do imóvel")}
        {texto("referenciaImovel", "Referência do imóvel")}
        {texto("captadorId", "Captador")}
        {area("descricaoImovel", "Descrição completa do imóvel", 4000)}
        {area("proposta", "Proposta e condições de negociação")}
      </details>
      {d.objetivo === "locar" && (
        <details>
          <summary>Encargos e condições da locação</summary>
          {area("formaCondominio", "Forma de cobrança do condomínio", 500)}
          {escolha("iptuResponsavel", "Responsável pelo IPTU", ["a_confirmar", "proprietario", "inquilino"])}
          {area("formaIptu", "Forma de cobrança do IPTU", 500)}
          {escolha("declaraRenda", "Proprietário fará declaração de imposto de renda?")}
          {escolha("autorizaDeclaracaoInquilino", "Autoriza declaração pelo inquilino?")}
          {escolha("cobraPintura", "Será cobrada pintura do inquilino?")}
          <label>
            <input
              type="checkbox"
              checked={c.encargosConfirmados ?? false}
              onChange={(e) => mudar({ ...c, encargosConfirmados: e.target.checked })}
            />
            Encargos conferidos pela equipe
          </label>
          <p>
            Banco, agência, conta e Pix: use “Documentos desta captação” após salvar, com o tipo financeiro “Dados
            bancários para repasse de aluguel”.
          </p>
        </details>
      )}
      <details>
        <summary>Remuneração e autorização</summary>
        {/casa nova/i.test(empresa) && (
          <button
            type="button"
            className="plat-botao sec"
            onClick={() =>
              mudar({
                ...c,
                qualificacaoIntermediadora:
                  c.qualificacaoIntermediadora ||
                  "RAYANNA RODRIGUES CASAGRANDE E CIA LTDA (CASA NOVA IMÓVEIS), CRECI/MT J 6949, CNPJ 07.804.150/0001-05, contato@casanovaimoveistga.com.br, rua Antônio Hortolani, nº 581 – W, Centro, Tangará da Serra – MT, CEP 78.300-000",
                textoPrivacidade:
                  c.textoPrivacidade ||
                  "Conforme o modelo fornecido pela Casa Nova, os dados pessoais são tratados para cadastro e execução dos serviços imobiliários, incluindo coleta, recepção, utilização, reprodução, processamento, arquivamento e compartilhamento necessário com parceiros e fornecedores. O titular pode exercer seus direitos e revogar o consentimento sem custo. O modelo informa armazenamento por 180 dias e posterior eliminação. A equipe deve conferir a finalidade, a base aplicável e a compatibilidade deste texto com o processo antes de coletar a assinatura.",
                comissaoVenda: d.objetivo === "vender" ? (c.comissaoVenda ?? 5) : c.comissaoVenda,
                autorizacaoModeloRevisado: false,
              })
            }
          >
            Aplicar dados do modelo Casa Nova para revisão
          </button>
        )}

        {d.objetivo === "vender" ? (
          <>
            <p>O modelo fornecido indica 5% negociáveis. Informe a porcentagem efetivamente acordada.</p>
            {percentual("comissaoVenda", "Comissão da venda (%)")}
            <fieldset>
              <legend>Formas de pagamento da venda</legend>
              {(["avista", "parcelado", "financiado"] as const).map((x) => (
                <label key={x}>
                  <input
                    type="checkbox"
                    checked={c.pagamentoVenda?.includes(x) ?? false}
                    onChange={(e) =>
                      mudar({
                        ...c,
                        pagamentoVenda: e.target.checked
                          ? [...new Set([...(c.pagamentoVenda ?? []), x])]
                          : (c.pagamentoVenda ?? []).filter((v) => v !== x),
                      })
                    }
                  />
                  {{ avista: "À vista", parcelado: "Parcelado", financiado: "Financiado" }[x]}
                </label>
              ))}
            </fieldset>
          </>
        ) : (
          <>
            {percentual("comissaoInicial", "Comissão do primeiro aluguel (%)")}
            {percentual("taxaAdministracao", "Administração mensal (%)")}
            {percentual("taxaRenovacao", "Renovação contratual (%)")}
          </>
        )}
        {area("condicoesRemuneracao", "Condições negociadas de remuneração", 1000)}
        {area("qualificacaoIntermediadora", "Qualificação da intermediadora para a autorização")}
        <p>
          Informe razão social, CNPJ, CRECI e endereço confirmados da empresa responsável. Não são deduzidos de outra
          empresa do grupo.
        </p>
        {area("textoPrivacidade", "Cláusula de tratamento de dados revisada", 4000)}
        <label>
          <input
            type="checkbox"
            checked={c.autorizacaoModeloRevisado ?? false}
            onChange={(e) => mudar({ ...c, autorizacaoModeloRevisado: e.target.checked })}
          />
          Conferi a intermediadora, as comissões e o texto da autorização para esta captação
        </label>

        <p>
          O modelo recebido menciona guarda por 180 dias. Confirme o texto aplicável com o responsável antes de gerar;
          este campo não altera automaticamente a retenção do sistema.
        </p>
      </details>
    </div>
  );
}
