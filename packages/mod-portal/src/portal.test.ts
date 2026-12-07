import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ServicoPortal } from "./index.ts";

const tenant = "00000000-0000-4000-8000-000000000001";
const outroTenant = "00000000-0000-4000-8000-000000000002";
const empresa = "00000000-0000-4000-8000-000000000011";
const outraEmpresa = "00000000-0000-4000-8000-000000000012";
const senha = "Senha-ficticia-teste-2026";
const escopo = { tenant, empresa, ator: "equipe-teste" };
async function preparar(agora = () => new Date()) {
  const s = new ServicoPortal(new RegistrosMemoria(), false, agora);
  const c = await s.convidar(escopo, { nome: "Cliente fictício A", login: "cliente-a", papel: "locatario" });
  await s.ativar(tenant, empresa, c.codigo, senha);
  const sessao = await s.entrar(tenant, empresa, "cliente-a", senha);
  return { s, c, sessao: sessao! };
}
describe("Portal: identidade, isolamento e financeiro", () => {
  it("ativa uma vez, não expõe segredos e revoga sessão ao recuperar acesso", async () => {
    const { s, c, sessao } = await preparar();
    await expect(s.ativar(tenant, empresa, c.codigo, senha)).rejects.toThrow();
    expect(await s.validar(`${"-".repeat(36)}.${"a".repeat(43)}`)).toBeNull();
    expect(await s.validar(sessao.token)).toMatchObject({ clienteId: c.cliente.id });
    const resumo = await s.resumo(escopo);
    expect(JSON.stringify(resumo)).not.toContain("senhaHash");
    expect(JSON.stringify(resumo)).not.toContain(c.codigo);
    await s.recuperar(escopo, c.cliente.id);
    expect(await s.validar(sessao.token)).toBeNull();
    expect(await s.entrar(tenant, empresa, "cliente-a", senha)).toBeNull();
  });
  it("isola login por empresa e dados por cliente e tenant", async () => {
    const { s, c, sessao } = await preparar();
    expect(await s.entrar(tenant, outraEmpresa, "cliente-a", senha)).toBeNull();
    const contrato = await s.contrato(escopo, {
      clienteId: c.cliente.id,
      referencia: "LOC-001",
      titulo: "Locação fictícia",
      inicio: "2026-10-01",
      fim: "2027-09-30",
      texto: "Condições contratuais fictícias.",
    });
    const outro = await s.convidar(escopo, { nome: "Cliente fictício B", login: "cliente-b", papel: "proprietario" });
    await s.ativar(tenant, empresa, outro.codigo, senha);
    const sessaoB = (await s.entrar(tenant, empresa, "cliente-b", senha))!;
    expect((await s.painel((await s.validar(sessaoB.token))!)).contratos).toEqual([]);
    expect((await s.painel((await s.validar(sessao.token))!)).contratos[0]?.id).toBe(contrato.id);
    expect((await s.resumo({ ...escopo, tenant: outroTenant })).clientes).toEqual([]);
    await expect(
      s.cobrar(
        { ...escopo, empresa: outraEmpresa },
        {
          clienteId: c.cliente.id,
          descricao: "Teste",
          valorCentavos: 10000,
          vencimento: "2026-11-01",
          natureza: "receber",
        },
      ),
    ).rejects.toThrow();
  });
  it.each([
    ["2026-11-01T12:00:00Z", "aberta"],
    ["2026-11-02T12:00:00Z", "vencida"],
  ])("concilia sem duplicar e estorna em %s para %s", async (dataAtual, situacao) => {
    const { s, c, sessao } = await preparar(() => new Date(dataAtual));
    const cobranca = await s.cobrar(escopo, {
      clienteId: c.cliente.id,
      descricao: "Aluguel fictício",
      valorCentavos: 10000,
      vencimento: "2026-11-01",
      natureza: "receber",
    });
    const evento = {
      referencia: "recebimento-teste-1",
      valorCentavos: 10000,
      data: "2026-10-21",
      evidencia: "Conferência externa fictícia",
      tipo: "liquidacao" as const,
    };
    await s.conciliar(escopo, cobranca.id, evento);
    await s.conciliar(escopo, cobranca.id, evento);
    await expect(s.conciliar(escopo, cobranca.id, { ...evento, valorCentavos: 1 })).rejects.toThrow();
    const painel = await s.painel((await s.validar(sessao.token))!);
    expect(painel.movimentos).toHaveLength(1);
    expect(painel.cobrancas[0]?.situacao).toBe("paga");
    await s.conciliar(escopo, cobranca.id, { ...evento, referencia: "estorno-teste-1", tipo: "estorno" });
    expect((await s.painel((await s.validar(sessao.token))!)).cobrancas[0]?.situacao).toBe(situacao);
  });
  it("recusa produção sem persistência", async () => {
    const s = new ServicoPortal(new RegistrosMemoria(), true);
    await expect(s.convidar(escopo, { nome: "Convidado Teste", login: "teste", papel: "comprador" })).rejects.toThrow(
      /persist/i,
    );
  });
  it("não permite autoaprovar pagamento e exige evidência de execução", async () => {
    const { s } = await preparar();
    const p = await s.solicitarPagamento(escopo, {
      favorecido: "Fornecedor fictício",
      valorCentavos: 12345,
      vencimento: "2026-11-01",
      instrucao: "Consultar dados no sistema do banco",
    });
    await expect(
      s.decidirPagamento(escopo, p.id, { acao: "aprovar", evidencia: "Revisão dos dados fictícios" }),
    ).rejects.toThrow(/outra pessoa/);
    await s.decidirPagamento({ ...escopo, ator: "revisor-teste" }, p.id, {
      acao: "aprovar",
      evidencia: "Revisão dos dados fictícios",
    });
    await expect(s.decidirPagamento(escopo, p.id, { acao: "confirmar", evidencia: "" })).rejects.toThrow();
    expect((await s.resumo(escopo)).pagamentos[0]?.situacao).toBe("aprovado_internamente");
  });
});

describe("Portal: sem login mestre", () => {
  it("login de equipe com a senha do painel não cria cliente nem abre sessão no portal", async () => {
    const anterior = process.env.IMOB_SENHA_PAINEL;
    process.env.IMOB_SENHA_PAINEL = "senha-painel-ficticia-de-teste";
    try {
      const s = new ServicoPortal(new RegistrosMemoria(), false);
      for (const login of ["admin", "administrador.teste@exemplo.invalid"]) {
        expect(await s.entrar(tenant, empresa, login, "senha-painel-ficticia-de-teste")).toBeNull();
      }
      expect((await s.resumo(escopo)).clientes).toHaveLength(0);
    } finally {
      if (anterior === undefined) delete process.env.IMOB_SENHA_PAINEL;
      else process.env.IMOB_SENHA_PAINEL = anterior;
    }
  });

  it("garante cliente para homologação ou integração direta e permite autenticar", async () => {
    const s = new ServicoPortal(new RegistrosMemoria(), false);
    const senhaHomolog = "senha-ficticia-exclusiva-do-teste";
    const c = await s.garantirCliente(tenant, empresa, {
      nome: "Cliente Homologação Apple",
      login: "cliente.apple@casanova.com.br",
      papel: "cliente",
      senha: senhaHomolog,
    });
    expect(c.login).toBe("cliente.apple@casanova.com.br");
    expect(c.ativo).toBe(true);
    const sessao = await s.entrar(tenant, empresa, "cliente.apple@casanova.com.br", senhaHomolog);
    expect(sessao).not.toBeNull();
    expect(sessao?.cliente.login).toBe("cliente.apple@casanova.com.br");
    expect(await s.validar(sessao?.token)).toMatchObject({ clienteId: c.id });
  });
});

it("recusa o login e a sessão anterior de um cliente descontinuado", async () => {
  const repo = new RegistrosMemoria();
  const portal = new ServicoPortal(repo, false);
  const tenant = "00000000-0000-4000-8000-000000000001";
  const empresa = "00000000-0000-4000-8000-000000000002";
  const login = "demo-descontinuada";
  const senha = "senha-ficticia-da-conta-descontinuada";
  await portal.garantirCliente(tenant, empresa, { nome: "Cliente fictício", login, papel: "cliente", senha });
  const anterior = await portal.entrar(tenant, empresa, login, senha);
  expect(anterior).not.toBeNull();

  const atual = new ServicoPortal(repo, false, undefined, (valor) => valor === login);
  expect(await atual.entrar(tenant, empresa, login, senha)).toBeNull();
  expect(await atual.validar(anterior?.token)).toBeNull();
});
