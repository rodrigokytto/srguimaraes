import { useRef, useState } from "react";
import { centavos, dia, moeda, type ResumoPortal, requisicao } from "./api";
import { Formulario } from "./comum";

type Entrada = {
  contratoId: string;
  revisaoContrato: number;
  competenciaInicial: string;
  quantidade: number;
  diaVencimento: number;
  valorCentavos: number;
};
type Previa = {
  parcelas: { competencia: string; vencimento: string; valorCentavos: number; existente: boolean }[];
  totalCentavos: number;
};
export default function CobrancasMensais({
  resumo,
  atualizar,
}: {
  resumo: ResumoPortal;
  atualizar: () => Promise<void>;
}) {
  const [previa, setPrevia] = useState<{ entrada: Entrada; dados: Previa } | null>(null);
  const [ultima, setUltima] = useState<Entrada | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const enviando = useRef(false);
  const locatarios = new Set(resumo.clientes.filter((c) => c.ativo && c.papel === "locatario").map((c) => c.id));
  const contratos = resumo.contratos.filter((c) => c.confirmacao && locatarios.has(c.clienteId));
  return (
    <div className="portal-card">
      <h2>Cobranças mensais de locação</h2>
      <p>
        Confira o período e o valor acordado. Esta ação cria cobranças internas; boleto/Pix e repasse são etapas
        separadas. Não aplica reajuste nem valor proporcional automaticamente.
      </p>
      {mensagem && <p role="status">{mensagem}</p>}
      {!contratos.length ? (
        <p>Cadastre um locatário e confira seu contrato na aba Contratos para gerar mensalidades.</p>
      ) : !previa ? (
        <Formulario
          botao="Conferir mensalidades"
          limparAoEnviar={false}
          campos={[
            {
              nome: "contratoId",
              valor: ultima?.contratoId,
              rotulo: "Contrato de locação conferido",
              tipo: "select",
              opcoes: contratos.map((c) => ({ valor: c.id, rotulo: `${c.referencia} · ${c.titulo}` })),
            },
            {
              nome: "competenciaInicial",
              valor: ultima?.competenciaInicial,
              rotulo: "Primeira competência (AAAA-MM)",
              min: 7,
              max: 7,
              ajuda: "Exemplo: 2026-11. O vencimento ocorre no mesmo mês.",
            },
            {
              valor: ultima ? String(ultima.quantidade) : "1",
              nome: "quantidade",
              rotulo: "Quantidade de meses",
              tipo: "number",
              min: 1,
              max: 24,
            },
            {
              nome: "diaVencimento",
              valor: ultima ? String(ultima.diaVencimento) : "10",
              rotulo: "Dia de vencimento",
              tipo: "number",
              min: 1,
              max: 31,
              ajuda: "Em meses mais curtos, usa o último dia do mês.",
            },
            {
              valor: ultima ? String(ultima.valorCentavos / 100) : undefined,
              nome: "valor",
              rotulo: "Aluguel mensal (R$)",
              tipo: "number",
              min: 0.01,
              max: 10000000000,
            },
          ]}
          enviar={async (f) => {
            setMensagem("");
            const contratoId = String(f.get("contratoId"));
            const contrato = contratos.find((c) => c.id === contratoId);
            if (!contrato) throw Error("Atualize a lista de contratos.");
            const entrada = {
              contratoId,
              revisaoContrato: contrato.revisao ?? 1,
              competenciaInicial: String(f.get("competenciaInicial")),
              quantidade: Number(f.get("quantidade")),
              diaVencimento: Number(f.get("diaVencimento")),
              valorCentavos: centavos(f.get("valor")),
            };
            setUltima(entrada);
            const dados = await requisicao<Previa>("/locacao/previa", entrada, true);
            setPrevia({ entrada, dados });
          }}
        />
      ) : (
        <section aria-label="Prévia das mensalidades">
          <p>
            {contratos.find((c) => c.id === previa.entrada.contratoId)?.referencia} · revisão{" "}
            {previa.entrada.revisaoContrato}
          </p>
          <ul>
            {previa.dados.parcelas.map((p) => (
              <li key={p.competencia}>
                {p.competencia} · {dia(p.vencimento)} · {moeda(p.valorCentavos)} ·{" "}
                {p.existente ? "Já registrada; será preservada" : "Nova cobrança interna"}
              </li>
            ))}
          </ul>
          <p>
            Total do período: <strong>{moeda(previa.dados.totalCentavos)}</strong>
          </p>
          <button type="button" className="portal-botao secundario" disabled={ocupado} onClick={() => setPrevia(null)}>
            Alterar prévia
          </button>{" "}
          <button
            type="button"
            className="portal-botao"
            disabled={ocupado}
            onClick={async () => {
              if (enviando.current) return;
              enviando.current = true;
              setOcupado(true);
              setMensagem("");
              try {
                await requisicao("/locacao/gerar", previa.entrada, true);
                setPrevia(null);
                setMensagem("Mensalidades registradas. Nenhum boleto foi emitido ou pagamento executado.");
                try {
                  await atualizar();
                } catch {
                  setMensagem("Mensalidades registradas, mas a lista não foi atualizada. Use Atualizar lista.");
                }
              } catch (e) {
                setMensagem(
                  e instanceof Error ? e.message : "Não foi possível registrar. Confira antes de tentar novamente.",
                );
              } finally {
                enviando.current = false;
                setOcupado(false);
              }
            }}
          >
            {ocupado ? "Registrando…" : "Confirmar cobranças internas"}
          </button>
        </section>
      )}
    </div>
  );
}
