/**
 * Imóvel avançado: análise de crédito do pretendente (birô), tour 360° com planta, relatório de investimento,
 * gêmeo digital do bairro e assistente de condomínio. Tudo vem do servidor; sem configuração ou sem dado, a tela
 * mostra a resposta honesta do servidor.
 */
import { useState } from "react";
import Bairro from "./imovel-avancado/Bairro";
import CondominioAssistente from "./imovel-avancado/Condominio";
import CreditoLocatario from "./imovel-avancado/CreditoLocatario";
import Investimento from "./imovel-avancado/Investimento";
import Tour360 from "./imovel-avancado/Tour360";
import "./operacao/operacao.css";

type Aba = "credito" | "tour" | "investimento" | "bairro" | "condominio";
const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "credito", rotulo: "Crédito do pretendente" },
  { id: "tour", rotulo: "Tour 360°" },
  { id: "investimento", rotulo: "Investimento" },
  { id: "bairro", rotulo: "Bairro" },
  { id: "condominio", rotulo: "Condomínio" },
];

export default function ImovelAvancado() {
  const [aba, setAba] = useState<Aba>("credito");
  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Imóvel avançado</h1>
          <p>Crédito, tour 360°, investimento, bairro e condomínio com dados gravados e fontes oficiais.</p>
        </div>
      </div>
      <div className="op-acoes">
        {ABAS.map((a) => (
          <button
            key={a.id}
            type="button"
            className={`op-botao ${aba === a.id ? "" : "sec"}`}
            onClick={() => setAba(a.id)}
          >
            {a.rotulo}
          </button>
        ))}
      </div>
      {aba === "credito" && <CreditoLocatario />}
      {aba === "tour" && <Tour360 />}
      {aba === "investimento" && <Investimento />}
      {aba === "bairro" && <Bairro />}
      {aba === "condominio" && <CondominioAssistente />}
    </div>
  );
}
