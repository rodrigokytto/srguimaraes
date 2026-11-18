import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AgendamentoOsResolve } from "./resolveStorage";

vi.mock("./api", () => ({ fetchAutenticado: vi.fn() }));
vi.mock("./resolveStorage", () => ({ atualizarStatusWhatsappOs: vi.fn() }));

import { fetchAutenticado } from "./api";
import { atualizarStatusWhatsappOs } from "./resolveStorage";
import { dispararWhatsappConfirmacao, dispararWhatsappLembreteMatinal } from "./whatsappResolve";

// Dados exclusivamente fictícios; nenhum teste contata um provedor externo.
const os: AgendamentoOsResolve = {
  id: "os-ficticia",
  numeroOs: "OS-FICTICIA",
  protocolo: "RES-FICTICIO",
  clienteNome: "Cliente Fictício",
  clienteTelefone: "(11) 90000-0000",
  dataAgendada: "2026-11-18",
  slotHorario: "08:00 - 10:00",
  turno: "manha",
  endereco: "Rua Fictícia",
  numero: "1",
  bairro: "Bairro Fictício",
  tipoImovel: "Casa",
  urgencia: "normal",
  status: "tecnico_alocado",
  historico: [],
  servicos: [],
  valorTotal: 100,
  valorServicos: 100,
  taxaDeslocamento: 0,
  descontoPix: 0,
  valorSinalPago: 0,
  valorSaldoPendente: 100,
  modalidadePagamento: "presencial_pos_servico",
  pixStatus: "pendente",
  criadoEm: "2026-11-18T10:00:00Z",
  atualizadoEm: "2026-11-18T10:00:00Z",
  tecnicoAlocado: {
    id: "tecnico-ficticio",
    matricula: "FICTICIA",
    nome: "Técnico Fictício",
    especialidade: "Serviço Fictício",
    telefone: "(11) 90000-0001",
    fotoUrl: "",
    veiculo: "Viatura Fictícia",
    placa: "FIC0A00",
    avaliacao: 0,
    totalAtendimentos: 0,
    bairrosFrequentes: [],
    statusDisponibilidade: "disponivel",
  },
};

beforeEach(() => vi.resetAllMocks());

for (const [nome, enviar, tipo] of [
  ["lembrete", dispararWhatsappLembreteMatinal, "lembrete_matinal"],
  ["confirmação", dispararWhatsappConfirmacao, "confirmacao"],
] as const) {
  describe(nome, () => {
    it("não marca enviado quando a API recusa o disparo", async () => {
      vi.mocked(fetchAutenticado).mockResolvedValue(
        new Response(JSON.stringify({ sucesso: false, erro: "Canal indisponível." }), { status: 503 }),
      );
      const resposta = await enviar(os);
      expect(resposta.sucesso).toBe(false);
      expect(resposta.status).toBe("NAO_ENVIADO");
      expect(resposta.erro).toBe("Canal indisponível.");
      expect(atualizarStatusWhatsappOs).not.toHaveBeenCalled();
    });

    it("não marca enviado em erro de rede ou resposta inválida", async () => {
      vi.mocked(fetchAutenticado).mockRejectedValueOnce(new Error("rede"));
      expect((await enviar(os)).sucesso).toBe(false);
      vi.mocked(fetchAutenticado).mockResolvedValueOnce(new Response("não é JSON"));
      expect((await enviar(os)).sucesso).toBe(false);
      expect(atualizarStatusWhatsappOs).not.toHaveBeenCalled();
    });

    it("não aceita sucesso fictício sem identificação do envio", async () => {
      vi.mocked(fetchAutenticado).mockResolvedValue(new Response(JSON.stringify({ sucesso: true })));
      expect((await enviar(os)).sucesso).toBe(false);
      expect(atualizarStatusWhatsappOs).not.toHaveBeenCalled();
    });

    it("marca enviado somente após confirmação identificada pelo provedor", async () => {
      vi.mocked(fetchAutenticado).mockResolvedValue(
        new Response(JSON.stringify({ sucesso: true, envioId: "envio-ficticio", status: "ENVIADO" })),
      );
      const resposta = await enviar(os);
      expect(resposta.sucesso).toBe(true);
      expect(resposta.status).toBe("ENVIADO");
      expect(atualizarStatusWhatsappOs).toHaveBeenCalledWith(os.id, tipo, expect.any(String), "envio-ficticio");
    });
  });
}

it("envia contexto da OS, data e protocolo ao backend autenticado", async () => {
  vi.mocked(fetchAutenticado).mockResolvedValue(
    new Response(JSON.stringify({ sucesso: true, envioId: "envio-ficticio" })),
  );
  await dispararWhatsappLembreteMatinal(os);
  const [url, init] = vi.mocked(fetchAutenticado).mock.calls[0]!;
  expect(url).toBe("/api/erp/resolve/whatsapp/enviar-lembrete-matinal");
  expect(JSON.parse(init!.body as string)).toMatchObject({
    osId: os.id,
    dataAgendada: os.dataAgendada,
    protocolo: os.protocolo,
  });
});
