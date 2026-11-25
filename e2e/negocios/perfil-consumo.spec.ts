import { randomInt, randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

/** CPF fictício com dígitos válidos (mesma regra de cpfFicticio em mod-pessoas/exemplo.ts). */
function cpfFicticio(base: string) {
  const dig = (s: string, p: number) => {
    let soma = 0;
    for (let i = 0; i < s.length; i++) soma += Number(s[i]) * (p - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  const d1 = dig(base, 10);
  return `${base}${d1}${dig(`${base}${d1}`, 11)}`;
}

test("perfil de consumo: autorização própria antes de qualquer leitura do Open Finance", async ({
  page,
  request,
}, info) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBeTruthy();
  const sessao = await r.json();
  // Pessoa fictícia com CPF de dígitos válidos, criada pelo próprio cadastro do Cliente 360.
  const cpf = cpfFicticio(String(randomInt(100_000_000, 999_999_999)));
  const cadastro = await request.post("/trpc/pessoas.clientes.identificar", {
    headers: { authorization: `Bearer ${sessao.token}` },
    data: {
      empresaId: randomUUID(),
      empresaTipo: "imobiliaria",
      empresaNome: "Imobiliária Fictícia",
      sistema: "crm_ficticio",
      idExterno: randomUUID(),
      nome: `Pessoa Fictícia Consumo ${randomUUID().slice(0, 6)}`,
      documento: cpf,
    },
  });
  expect(cadastro.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto("/plataforma/consulta-cpf");
  const consulta = page.getByRole("region", { name: "Consulta por CPF ou CNPJ — dados reais" });
  await consulta.getByLabel("CPF ou CNPJ").fill(cpf);
  await consulta.getByRole("button", { name: "Consultar", exact: true }).click();

  const painel = page.getByRole("region", { name: "Perfil de consumo (Open Finance)" });
  await expect(painel).toBeVisible({ timeout: 30000 });
  await expect(painel).toContainText("Sem autorização da pessoa para perfil de consumo");
  const registrar = painel.getByRole("button", { name: "Registrar autorização" });
  await expect(registrar).toBeDisabled();
  await painel.getByLabel("A pessoa leu este texto e autorizou").check();
  await registrar.click();
  // Sem PLUGGY_CLIENT_ID/SECRET no e2e: com a autorização registrada, o painel mostra que falta contratar.
  await expect(painel).toContainText("Open Finance não contratado", { timeout: 15000 });
  await painel.screenshot({ path: info.outputPath("perfil-consumo.png") });
});
