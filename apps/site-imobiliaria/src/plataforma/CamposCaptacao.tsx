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
    <label>
      {rotulo}
      <input
        maxLength={max}
        value={String(c[campo] ?? "")}
        onChange={(e) => mudar({ ...c, [campo]: e.target.value })}
      />
    </label>
  );
  const area = (campo: keyof Captacao, rotulo: string, max = 2000) => (
    <label>
      {rotulo}
      <textarea
        maxLength={max}
        value={String(c[campo] ?? "")}
        onChange={(e) => mudar({ ...c, [campo]: e.target.value })}
      />
    </label>
  );
  const escolha = (campo: keyof Captacao, rotulo: string) => (
    <label>
      {rotulo}
      <select value={String(c[campo] ?? "a_confirmar")} onChange={(e) => mudar({ ...c, [campo]: e.target.value })}>
        {["a_confirmar", "sim", "nao"].map((x) => (
          <option key={x} value={x}>
            {x.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="captacao-campos">
      <p>
        Modelo de {d.objetivo === "vender" ? "venda" : "locação"}. As seções de identificação e negociação usam os
        mesmos campos da captação móvel, sem duplicação. Identidade e texto privado não são enviados à IA de
        prioridades.
      </p>
      <details>
        <summary>Complementos do modelo e conferência</summary>
        {escolha("possuiConjuge", "Possui cônjuge ou companheiro?")}
        {c.possuiConjuge === "sim" && area("conjugeResidencia", "Residência do cônjuge", 500)}
        {texto("bairroImovel", "Bairro do imóvel")}
        {texto("referenciaImovel", "Referência do imóvel")}
        {d.objetivo === "locar" && escolha("cobraPintura", "Será cobrada pintura do inquilino?")}
        <label>
          <input
            type="checkbox"
            checked={c.encargosConfirmados ?? false}
            onChange={(e) => mudar({ ...c, encargosConfirmados: e.target.checked })}
          />
          Encargos conferidos pela equipe
        </label>
      </details>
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
                  "A Casa Nova Imóveis esclarece que, devido à implantação da Lei Geral de Proteção de Dados (LGPD) e suas normas determinadas no art. 6º, somos responsáveis pela forma e extensão do tratamento dos seus dados pessoais coletados e mantidos em virtude da sua relação conosco. A Lei Geral de Proteção de Dados também assegura que você possa exercer uma série de direitos, inclusive a revogação sem custo e a qualquer momento. Ao assinar o presente TERMO DE AUTORIZAÇÃO, você consente e concorda que a Casa Nova Imóveis tome decisões referentes ao tratamento de seus dados pessoais, com a finalidade do cadastro para execução dos nossos serviços imobiliários, bem como realize o tratamento destes, como a coleta, produção, recepção, utilização, reprodução, compartilhamento com parceiros e fornecedores caso necessário, processamento e arquivamento, sendo certo que o armazenamento das informações será pelo prazo de 180 dias, quando então serão eliminados.",
                comissaoVendaPct: d.objetivo === "vender" ? (c.comissaoVendaPct ?? 5) : c.comissaoVendaPct,
                autorizacaoModeloRevisado: false,
              })
            }
          >
            Aplicar dados do modelo Casa Nova para revisão
          </button>
        )}

        <p>
          Confira as porcentagens e as formas de pagamento na seção de negociação abaixo. O modelo de venda sugere 5%
          negociáveis; locação exige os valores efetivamente acordados.
        </p>
        {area("condicoesRemuneracao", "Condições negociadas de remuneração", 1000)}
        {area("qualificacaoIntermediadora", "Qualificação da intermediadora para a autorização")}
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
          O prazo de 180 dias do modelo não altera a retenção configurada do sistema. A geração da minuta não comprova
          assinatura.
        </p>
      </details>
    </div>
  );
}
