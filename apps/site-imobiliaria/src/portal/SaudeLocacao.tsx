import { moeda, type ResumoPortal } from "./api";
import { resumirSaudeLocacao } from "./saude-locacao";

export default function SaudeLocacao({ resumo }: { resumo: ResumoPortal }) {
  const s = resumirSaudeLocacao(resumo.cobrancas);
  return (
    <section className="portal-card" aria-label="Saúde da locação">
      <h2>Saúde da locação</h2>
      <p>
        Posição da última consulta do portal. Abrange apenas mensalidades geradas por contrato; cobranças avulsas e
        repasses não entram nestes totais. Use Atualizar lista para consultar novamente.
      </p>
      <dl>
        <dt>Mensalidades internas</dt>
        <dd>{s.mensalidades}</dd>
        <dt>Liquidadas no controle interno</dt>
        <dd>{s.liquidadas}</dd>
        <dt>Com pagamento parcial</dt>
        <dd>{s.parciais}</dd>
        <dt>Vencidas sem pagamento registrado</dt>
        <dd>{s.vencidas}</dd>
        <dt>Canceladas</dt>
        <dd>{s.canceladas}</dd>
        <dt>Saldo das mensalidades a receber</dt>
        <dd>{moeda(s.saldoInternoCentavos)}</dd>
      </dl>
      {!s.mensalidades && <p>Nenhuma mensalidade gerada. Confira um contrato de locatário e use a prévia abaixo.</p>}
      <h3>Integração bancária direta</h3>
      <p>
        Sicredi/Sicoob: implementação e homologação pendentes. Os indicadores internos acima não comprovam emissão de
        boleto ou movimentação bancária.
      </p>
      <ul>
        <li>Boletos e Pix do banco: sem monitoramento direto disponível nesta entrega.</li>
        <li>
          Falhas de webhook bancário: não monitoradas; ausência de monitoramento não significa ausência de falhas.
        </li>
        <li>Repasses ao proprietário: execução bancária não integrada à jornada de locação.</li>
        <li>Custo por boleto pago: não medido; depende do convênio e das tarifas efetivas.</li>
      </ul>
      <p>
        Para ativar: contratar o convênio, configurar os acessos em canal seguro, concluir testes no banco e validar a
        operação real autorizada. Não informe senhas ou certificados nesta tela.
      </p>
    </section>
  );
}
