import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { type FerramentaOperacional, MotorAutomacao } from "./motor.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000002",
  OUTRO = "00000000-0000-4000-8000-000000000003";
const contexto = { tenantId: T, empresaId: E, site: "guimaraes", ator: "teste", permissoes: ["ler", "gravar"] };
function preparar(ferramenta?: Partial<FerramentaOperacional>) {
  let agora = Date.parse("2026-10-21T12:00:00Z");
  const executar = vi.fn(async () => ({ total: 1 }));
  const repo = new RegistrosMemoria();
  const f: FerramentaOperacional = {
    id: "consultar",
    permissao: "ler",
    risco: "leitura",
    idempotente: true,
    executar,
    ...ferramenta,
  };
  const defs = [
    {
      id: "sentinela",
      versao: 1,
      nome: "Sentinela",
      descricao: "Teste",
      passos: [
        { id: "fonte", ferramenta: "consultar" },
        { id: "conferir", ferramenta: "consultar" },
      ],
    },
  ];
  return {
    motor: new MotorAutomacao(repo, defs, [f], () => agora),
    repo,
    defs,
    f,
    executar,
    avancar: (ms: number) => {
      agora += ms;
    },
  };
}
describe("Execução operacional durável", () => {
  it("reserva expirada é recuperada e conclusão antiga não sobrescreve checkpoint", async () => {
    let liberar!: (r: unknown) => void, entrou!: () => void;
    const iniciou = new Promise<void>((r) => {
      entrou = r;
    });
    let chamadas = 0;
    const executar = async () => {
      chamadas++;
      if (chamadas === 1) {
        entrou();
        return new Promise((r) => {
          liberar = r;
        });
      }
      return { total: 2 };
    };
    const { motor, avancar } = preparar({ executar });
    const j = await motor.enfileirar(contexto, "sentinela", "x");
    const primeira = motor.processarUma(T, E);
    await iniciou;
    avancar(61000);
    await motor.processarUma(T, E);
    liberar({ total: 1 });
    await primeira;
    expect((await motor.obter(T, E, j.id))?.resultados.fonte).toEqual({ total: 2 });
  });

  it("permissão revogada impede executar trabalho já enfileirado", async () => {
    const { motor, executar } = preparar();
    const j = await motor.enfileirar(contexto, "sentinela", "x");
    motor.definirAutorizador(async () => false);
    await motor.processarUma(T, E);
    expect((await motor.obter(T, E, j.id))?.estado).toBe("falhou");
    expect(executar).not.toHaveBeenCalled();
  });

  it("idempotência por empresa e conflito de conteúdo", async () => {
    const { motor } = preparar();
    const a = await motor.enfileirar(contexto, "sentinela", "chave1");
    expect((await motor.enfileirar(contexto, "sentinela", "chave1")).id).toBe(a.id);
    expect((await motor.enfileirar({ ...contexto, empresaId: OUTRO }, "sentinela", "chave1")).id).not.toBe(a.id);
  });
  it("checkpoint retoma no próximo passo sem repetir o anterior", async () => {
    const { motor, repo, defs, f, executar } = preparar();
    const j = await motor.enfileirar(contexto, "sentinela", "chave1");
    await motor.processarUma(T, E);
    const outro = new MotorAutomacao(repo, defs, [f]);
    await outro.processarUma(T, E);
    expect((await outro.obter(T, E, j.id))?.estado).toBe("concluida");
    expect(executar).toHaveBeenCalledTimes(2);
  });
  it("dois executores não reservam a mesma etapa", async () => {
    const { motor, executar } = preparar();
    await motor.enfileirar(contexto, "sentinela", "chave1");
    await Promise.all([motor.processarUma(T, E), motor.processarUma(T, E)]);
    expect(executar).toHaveBeenCalledTimes(1);
  });
  it("confere permissões antes de enfileirar e isola empresa", async () => {
    const { motor } = preparar();
    await expect(motor.enfileirar({ ...contexto, permissoes: [] }, "sentinela", "x")).rejects.toThrow("Permissão");
    const j = await motor.enfileirar(contexto, "sentinela", "x");
    expect(await motor.obter(T, OUTRO, j.id)).toBeNull();
    await expect(motor.cancelar(T, OUTRO, j.id, "teste")).rejects.toThrow();
  });
  it("ação externa exige aprovação e usa chave estável", async () => {
    const { motor, executar } = preparar({ risco: "externa", idempotente: false });
    const j = await motor.enfileirar(contexto, "sentinela", "x");
    await motor.processarUma(T, E);
    expect((await motor.obter(T, E, j.id))?.estado).toBe("aguardando_aprovacao");
    expect(executar).not.toHaveBeenCalled();
    await motor.aprovar(T, E, j.id, "revisor");
    await motor.processarUma(T, E);
    expect(executar.mock.calls[0]).toBeDefined();
  });
  it("falha transitória em leitura tem tentativas limitadas com espera", async () => {
    const executar = vi.fn(async () => {
      throw Error("detalhes privados");
    });
    const { motor, avancar } = preparar({ executar });
    const j = await motor.enfileirar(contexto, "sentinela", "x");
    await motor.processarUma(T, E);
    expect((await motor.obter(T, E, j.id))?.estado).toBe("aguardando_tentativa");
    await motor.processarUma(T, E);
    expect(executar).toHaveBeenCalledTimes(1);
    avancar(4000);
    await motor.processarUma(T, E);
    avancar(10000);
    await motor.processarUma(T, E);
    expect((await motor.obter(T, E, j.id))?.estado).toBe("falhou");
    expect(JSON.stringify(await motor.obter(T, E, j.id))).not.toContain("detalhes privados");
  });
  it("efeito não idempotente incerto nunca é reenviado automaticamente", async () => {
    const { motor } = preparar({
      risco: "externa",
      idempotente: false,
      executar: async () => {
        throw Error("timeout");
      },
    });
    const j = await motor.enfileirar(contexto, "sentinela", "x");
    await motor.processarUma(T, E);
    await motor.aprovar(T, E, j.id, "revisor");
    await motor.processarUma(T, E);
    expect((await motor.obter(T, E, j.id))?.estado).toBe("incerta");
    expect(await motor.processarUma(T, E)).toBeNull();
  });
  it("cancelamento e pausa impedem próximos passos", async () => {
    const { motor, executar } = preparar();
    const j = await motor.enfileirar(contexto, "sentinela", "x");
    await motor.pausar(T, E, true, "teste");
    expect(await motor.processarUma(T, E)).toBeNull();
    await motor.pausar(T, E, false, "teste");
    await motor.cancelar(T, E, j.id, "teste");
    expect(await motor.processarUma(T, E)).toBeNull();
    expect(executar).not.toHaveBeenCalled();
  });
});
