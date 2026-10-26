/** Classificação local: a resposta remota nunca vira mensagem de tela ou log. */
export class FalhaTransporteEmail extends Error {
  readonly tipo: "temporaria" | "definitiva" | "incerta";
  constructor(tipo: "temporaria" | "definitiva" | "incerta") {
    super(
      tipo === "temporaria"
        ? "Provedor temporariamente indisponível."
        : tipo === "definitiva"
          ? "Provedor recusou o envio. Confira configuração e destinatário."
          : "Resultado do envio requer conferência.",
    );
    this.tipo = tipo;
  }
}
