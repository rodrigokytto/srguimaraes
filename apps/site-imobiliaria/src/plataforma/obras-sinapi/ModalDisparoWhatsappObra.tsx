import { useState } from "react";
import type { ItemEapNivel10, ObraConstrucao } from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  itemEap?: ItemEapNivel10 | null;
  onFechar: () => void;
}

export default function ModalDisparoWhatsappObra({ obra, itemEap, onFechar }: Props) {
  const [telefone, setTelefone] = useState("");
  const [confirmado, setConfirmado] = useState(false);
  const numero = telefone.replace(/\D/g, "");
  const numeroValido = /^[1-9]\d{7,14}$/.test(numero);
  const mensagem = [
    `Obra: ${obra.nome}`,
    obra.localizacao && `Local: ${obra.localizacao}`,
    itemEap && `Serviço: ${itemEap.codigo} · ${itemEap.titulo}`,
    Number.isFinite(obra.percentualConcluido) && `Avanço registrado: ${obra.percentualConcluido}%`,
  ]
    .filter(Boolean)
    .join("\n");

  const abrirWhatsapp = () => {
    if (!confirmado || !numeroValido) return;
    window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener,noreferrer");
    setConfirmado(false);
  };

  return (
    <dialog open aria-labelledby="titulo-whatsapp-obra">
      <h2 id="titulo-whatsapp-obra">Compartilhar atualização da obra</h2>
      <label>
        Telefone verificado do destinatário, com código do país
        <input
          type="tel"
          value={telefone}
          onChange={(evento) => {
            setTelefone(evento.target.value);
            setConfirmado(false);
          }}
        />
      </label>
      <label>
        Prévia da mensagem
        <textarea readOnly value={mensagem} rows={5} />
      </label>
      <label>
        <input type="checkbox" checked={confirmado} onChange={(evento) => setConfirmado(evento.target.checked)} />
        Conferi o destinatário e autorizo compartilhar esta mensagem.
      </label>
      <div>
        <button type="button" onClick={onFechar}>
          Cancelar
        </button>
        <button type="button" disabled={!confirmado || !numeroValido} onClick={abrirWhatsapp}>
          Abrir WhatsApp com a mensagem
        </button>
      </div>
    </dialog>
  );
}
