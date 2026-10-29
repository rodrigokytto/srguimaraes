import type { api } from "../lib/api";

type Dados = Parameters<typeof api.crm.fichas.salvar.mutate>[0]["dados"];
type Captacao = NonNullable<Dados["captacao"]>;
export default function CamposCaptacaoCompleta({
  dados: d,
  aoMudar,
  financeiro,
  ocupado = false,
}: {
  dados: Captacao;
  aoMudar: (d: Captacao) => void;
  financeiro: boolean;
  ocupado?: boolean;
}) {
  const texto = (campo: keyof Captacao, rotulo: string, max = 200) => (
    <label key={campo}>
      {rotulo}
      <input
        maxLength={max}
        value={String(d[campo] ?? "")}
        onChange={(e) => aoMudar({ ...d, [campo]: e.target.value })}
      />
    </label>
  );
  const numero = (campo: keyof Captacao, rotulo: string) => (
    <label key={campo}>
      {rotulo}
      <input
        type="number"
        min="0"
        max="100"
        step="0.01"
        value={String(d[campo] ?? "")}
        onChange={(e) => aoMudar({ ...d, [campo]: e.target.value === "" ? undefined : Number(e.target.value) })}
      />
    </label>
  );
  return (
    <>
      <fieldset disabled={ocupado}>
        <legend>Identificação e documentos do proprietário — interno</legend>
        <label>
          Data da captação
          <input
            type="date"
            value={d.dataCaptacao ?? ""}
            onChange={(e) => aoMudar({ ...d, dataCaptacao: e.target.value || undefined })}
          />
        </label>
        {texto("cpf", "CPF informado", 20)}
        {texto("rg", "RG informado", 30)}
        {texto("estadoCivil", "Estado civil")}
        {texto("profissao", "Profissão")}
        {texto("enderecoProprietario", "Endereço do proprietário", 500)}
        {texto("conjugeNome", "Nome do cônjuge")}
        {texto("conjugeCpf", "CPF do cônjuge", 20)}
        {texto("conjugeRg", "RG do cônjuge", 30)}
        {texto("conjugeProfissao", "Profissão do cônjuge")}
        {texto("conjugeTelefone", "Contato do cônjuge")}
        <label>
          Comprovante de residência
          <select
            value={d.comprovanteResidencia ?? "pendente"}
            onChange={(e) =>
              aoMudar({ ...d, comprovanteResidencia: e.target.value as Captacao["comprovanteResidencia"] })
            }
          >
            {["pendente", "recebido", "conferido", "nao_aplicavel"].map((v) => (
              <option key={v} value={v}>
                {v.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
      </fieldset>
      <fieldset disabled={ocupado}>
        <legend>Descrição e condições da negociação</legend>
        <label>
          Descrição completa do imóvel
          <textarea
            maxLength={4000}
            rows={5}
            value={d.descricaoImovel ?? ""}
            onChange={(e) => aoMudar({ ...d, descricaoImovel: e.target.value })}
          />
        </label>
        <label>
          Proposta e condições
          <textarea
            maxLength={2000}
            rows={3}
            value={d.propostaTexto ?? ""}
            onChange={(e) => aoMudar({ ...d, propostaTexto: e.target.value })}
          />
        </label>
        {texto("captadorId", "Captador responsável")}
        {texto("condominioForma", "Forma de cobrança do condomínio", 500)}
        {texto("iptuForma", "Forma de cobrança do IPTU", 500)}
        <label>
          Quem paga o IPTU
          <select
            value={d.iptuResponsavel ?? "a_confirmar"}
            onChange={(e) => aoMudar({ ...d, iptuResponsavel: e.target.value as Captacao["iptuResponsavel"] })}
          >
            {["a_confirmar", "proprietario", "inquilino"].map((v) => (
              <option key={v} value={v}>
                {v.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        {(
          [
            ["proprietarioDeclaraIr", "Proprietário declara imposto de renda"],
            ["autorizaDeclaracaoIr", "Proprietário autoriza declaração pelo inquilino"],
          ] as const
        ).map(([campo, rotulo]) => (
          <label key={campo}>
            {rotulo}
            <select value={d[campo] ?? "a_confirmar"} onChange={(e) => aoMudar({ ...d, [campo]: e.target.value })}>
              {["a_confirmar", "sim", "nao"].map((v) => (
                <option value={v} key={v}>
                  {v.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
        ))}
        {numero("comissaoVendaPct", "Comissão de venda acordada (%)")}
        {numero("primeiroAluguelPct", "Remuneração do primeiro aluguel (%)")}
        {numero("administracaoPct", "Administração mensal (%)")}
        {numero("renovacaoPct", "Renovação contratual (%)")}
        <label>
          Formas de pagamento aceitas
          <select
            multiple
            value={d.formaPagamento ?? []}
            onChange={(e) =>
              aoMudar({
                ...d,
                formaPagamento: [...e.target.selectedOptions].map(
                  (o) => o.value as NonNullable<Captacao["formaPagamento"]>[number],
                ),
              })
            }
          >
            {[
              ["a_vista", "À vista"],
              ["parcelado", "Parcelado"],
              ["financiado", "Financiado"],
              ["permuta", "Permuta"],
            ].map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </fieldset>
      {financeiro ? (
        <fieldset disabled={ocupado}>
          <legend>Repasse bancário — acesso financeiro</legend>
          {(
            [
              ["banco", "Banco"],
              ["agencia", "Agência"],
              ["conta", "Conta de repasse"],
              ["pix", "Chave Pix"],
            ] as const
          ).map(([campo, rotulo]) => (
            <label key={campo}>
              {rotulo}
              <input
                maxLength={200}
                autoComplete="off"
                value={d.financeiro?.[campo] ?? ""}
                onChange={(e) => aoMudar({ ...d, financeiro: { ...d.financeiro, [campo]: e.target.value } })}
              />
            </label>
          ))}
        </fieldset>
      ) : (
        <p>Dados bancários são preenchidos e consultados somente por quem tem acesso financeiro.</p>
      )}
    </>
  );
}
