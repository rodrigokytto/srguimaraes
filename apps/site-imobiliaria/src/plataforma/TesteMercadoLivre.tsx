import { type FormEvent, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { lerTokenPainel } from "../lib/api";

type Resultado = {
  referencia: string;
  coletadoEm: string;
  registro: {
    descricao: string;
    sku: string;
    marca?: string;
    valorCentavos?: number;
    unidade?: string;
    cep?: string;
    disponibilidade?: string;
    freteEstimadoCentavos?: number;
    entregaEstimada?: string;
  };
};
const moeda = (v: number | undefined) =>
  v === undefined
    ? "Não informado"
    : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v / 100);
const motivos: Record<string, string> = {
  acesso:
    "A API do Mercado Livre recusou esta consulta. A conta conectada não comprova acesso a todos os recursos; a coleta permanece desabilitada.",
  anuncio: "O anúncio não foi encontrado na API. Confira o código MLB de um anúncio ativo.",
  provedor: "O Mercado Livre não concluiu a leitura. Tente mais tarde; nenhum bloqueio será contornado.",
  formato:
    "O anúncio ou frete retornou um formato não elegível. Use item novo, ativo, em reais e sem variações; frete depende do destino.",
};
export default function TesteMercadoLivre() {
  const pode = temPermissao(useAmbiente(), "automacao.administrar");
  const [codigo, setCodigo] = useState(""),
    [cep, setCep] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [resultado, setResultado] = useState<Resultado | null>(null);
  async function testar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setOcupado(true);
    setResultado(null);
    setErro("");
    try {
      const r = await fetch("/painel/mercadolivre/testar", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${lerTokenPainel() ?? ""}` },
        body: JSON.stringify({ codigo, cep, confirmado: true }),
      });
      if (!r.ok) {
        const falha = await r.json().catch(() => null);
        const detalhe =
          typeof falha?.motivo === "string" && Object.hasOwn(motivos, falha.motivo) ? motivos[falha.motivo] : undefined;
        const etapa =
          falha?.etapa === "frete"
            ? "Etapa: estimativa de frete. "
            : falha?.etapa === "anuncio"
              ? "Etapa: leitura do anúncio. "
              : "";
        setErro(
          r.status === 429
            ? "Aguarde um minuto entre testes da empresa."
            : etapa +
                (detalhe ??
                  "Leitura não validada. Confira a conexão, o código do anúncio, ausência de variações e acesso da aplicação. A coleta continua sem homologação."),
        );
        return;
      }
      setResultado(await r.json());
    } catch {
      setErro("Não foi possível consultar a loja. Nenhuma seleção foi alterada.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section aria-label="Teste de leitura Mercado Livre">
      <h3>Conferir um anúncio antes de monitorar</h3>
      <p>
        Consulta real de um artigo e seu destino, sem salvar seleção, habilitar coleta ou comprar. Preço e frete podem
        variar; não representam o lote da obra.
      </p>
      <form onSubmit={testar} aria-label="Testar anúncio e frete Mercado Livre">
        <fieldset disabled={!pode || ocupado}>
          <label>
            Código MLB para teste
            <input
              required
              pattern="MLB[0-9]{6,14}"
              maxLength={17}
              value={codigo}
              onChange={(e) => {
                setCodigo(e.target.value.trim().toUpperCase());
                setResultado(null);
              }}
              placeholder="MLB seguido de números"
            />
          </label>
          <label>
            CEP para teste
            <input
              required
              pattern="[0-9]{8}"
              inputMode="numeric"
              maxLength={8}
              value={cep}
              onChange={(e) => {
                setCep(e.target.value.replace(/\D/g, ""));
                setResultado(null);
              }}
            />
          </label>
          <label>
            <input type="checkbox" required /> Confirmo a consulta deste anúncio e CEP, sem compra nem alteração dos
            monitoramentos.
          </label>
          <button type="submit">{ocupado ? "Consultando anúncio…" : "Testar leitura e frete"}</button>
        </fieldset>
      </form>
      {erro && <p role="alert">{erro}</p>}
      {resultado && (
        <div role="status">
          <h4>Leitura concluída · conferir cobertura</h4>
          <p>
            {resultado.registro.descricao} · {resultado.registro.sku} ·{" "}
            {resultado.registro.marca ?? "Marca não informada"}
          </p>
          <p>
            Preço anunciado: {moeda(resultado.registro.valorCentavos)} · {resultado.registro.unidade}. Disponibilidade:{" "}
            {resultado.registro.disponibilidade === "anunciada" ? "anunciada, sem reserva" : "indisponível"}.
          </p>
          <p>
            Frete estimado para um artigo: {moeda(resultado.registro.freteEstimadoCentavos)} · CEP{" "}
            {resultado.registro.cep}. Prazo:{" "}
            {resultado.registro.entregaEstimada
              ? new Date(resultado.registro.entregaEstimada).toLocaleString("pt-BR")
              : "não informado"}
            .
          </p>
          <p>
            Consultado em {new Date(resultado.coletadoEm).toLocaleString("pt-BR")}. Referência {resultado.referencia}.
            Este teste não habilita a rotina automática.
          </p>
        </div>
      )}
    </section>
  );
}
