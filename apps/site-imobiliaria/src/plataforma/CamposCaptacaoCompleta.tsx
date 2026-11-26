import type { api } from "../lib/api";
import CampoComSugestoes from "./CampoComSugestoes";

type Dados = Parameters<typeof api.crm.fichas.salvar.mutate>[0]["dados"];
type Captacao = NonNullable<Dados["captacao"]>;
export default function CamposCaptacaoCompleta({
  dados: d,
  aoMudar,
  financeiro,
  objetivo,
  ocupado = false,
  responsaveis = [],
}: {
  dados: Captacao;
  aoMudar: (d: Captacao) => void;
  financeiro: boolean;
  objetivo: "vender" | "locar";
  ocupado?: boolean;
  responsaveis?: string[];
}) {
  const sugestoes: Partial<Record<keyof Captacao, string[]>> = {
    estadoCivil: [
      "Solteiro(a)",
      "Casado(a)",
      "União estável",
      "Divorciado(a)",
      "Viúvo(a)",
      "Separado(a)",
      "Não informado",
    ],
    profissao: [
      "Autônomo(a)",
      "Empresário(a)",
      "Servidor(a) público(a)",
      "Empregado(a)",
      "Aposentado(a)",
      "Estudante",
      "Não informado",
    ],
    conjugeProfissao: [
      "Autônomo(a)",
      "Empresário(a)",
      "Servidor(a) público(a)",
      "Empregado(a)",
      "Aposentado(a)",
      "Estudante",
      "Não informado",
    ],
    captadorId: responsaveis,
    condominioForma: ["Mensal", "Boleto", "Incluído no aluguel", "Não se aplica", "A confirmar"],
    iptuForma: ["Cota única", "Parcelado", "Incluído no aluguel", "A confirmar"],
  };
  const texto = (campo: keyof Captacao, rotulo: string, max = 200) =>
    sugestoes[campo] ? (
      <CampoComSugestoes
        key={campo}
        rotulo={rotulo}
        valor={String(d[campo] ?? "")}
        opcoes={sugestoes[campo] ?? []}
        maxLength={max}
        aoMudar={(v) => aoMudar({ ...d, [campo]: v })}
      />
    ) : (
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
  const medida = (campo: keyof Captacao, rotulo: string, step = 1) => (
    <label key={campo}>
      {rotulo}
      <input
        type="number"
        min="0"
        step={step}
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
        {texto("codigoImovel", "Código do imóvel no site", 30)}
        {texto("chaves", "Chave nº / Claviculário", 60)}
        {texto("cpf", "CPF informado", 20)}
        {texto("rg", "RG informado", 30)}
        {texto("estadoCivil", "Estado civil")}
        {texto("profissao", "Profissão")}
        {texto("enderecoProprietario", "Endereço do proprietário", 500)}
        {texto("bairroProprietario", "Bairro do proprietário")}
        {texto("referenciaProprietario", "Referência da residência do proprietário")}
        {d.possuiConjuge !== "nao" && (
          <>
            {texto("conjugeNome", "Nome do cônjuge")}
            {texto("conjugeCpf", "CPF do cônjuge", 20)}
            {texto("conjugeRg", "RG do cônjuge", 30)}
            {texto("conjugeProfissao", "Profissão do cônjuge")}
            {texto("conjugeTelefone", "Contato do cônjuge")}
          </>
        )}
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
        <div className="c360-medidas" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          {medida("areaTerreno", "Terreno (m²)")}
          {medida("areaConstruida", "Benfeitoria / Construção (m²)")}
        </div>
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
        {objetivo === "locar" && (
          <>
            <div
              className="c360-contas-consumo"
              style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}
            >
              {texto("energiaUc", "ENERGISA · Nº UC", 50)}
              {texto("samaeUc", "SAMAE Tangará · Nº UC", 50)}
            </div>
            {medida("condominio", "Valor do condomínio (R$)", 0.01)}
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
            <label>
              Será cobrada pintura do inquilino?
              <select
                value={d.cobraPintura ?? "a_confirmar"}
                onChange={(e) => aoMudar({ ...d, cobraPintura: e.target.value as Captacao["cobraPintura"] })}
              >
                {["a_confirmar", "sim", "nao"].map((v) => (
                  <option key={v} value={v}>
                    {v.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            {d.cobraPintura === "sim" && texto("pintura", "Forma de cobrança / Condições da pintura", 500)}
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
          </>
        )}
        {objetivo === "vender" && numero("comissaoVendaPct", "Comissão de venda acordada (%)")}
        {objetivo === "locar" && (
          <>
            {numero("primeiroAluguelPct", "Remuneração do primeiro aluguel (%)")}
            {numero("administracaoPct", "Administração mensal (%)")}
            {numero("renovacaoPct", "Renovação contratual (%)")}
          </>
        )}
        {objetivo === "vender" && (
          <fieldset className="c360-pagamentos">
            <legend>Formas de pagamento aceitas</legend>
            {(
              [
                ["a_vista", "À vista"],
                ["parcelado", "Parcelado"],
                ["financiado", "Financiado"],
                ["permuta", "Permuta"],
              ] as const
            ).map(([v, n]) => (
              <label key={v}>
                <input
                  type="checkbox"
                  checked={(d.formaPagamento ?? []).includes(v)}
                  onChange={(e) =>
                    aoMudar({
                      ...d,
                      formaPagamento: e.target.checked
                        ? [...(d.formaPagamento ?? []), v]
                        : (d.formaPagamento ?? []).filter((x) => x !== v),
                    })
                  }
                />
                {n}
              </label>
            ))}
          </fieldset>
        )}
      </fieldset>
      {objetivo === "locar" &&
        (financeiro ? (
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
        ))}
    </>
  );
}
