import { expect, test } from "@playwright/test";

const protocolo = "OS-FICTICIA-870";
const ordem = {
  protocolo,
  status: "em_execucao",
  cliente: { nome: "Pessoa Fictícia", endereco: "Rua de Teste", bairro: "Bairro Exemplo", cidade: "Cidade Exemplo" },
  itens: [{ codigo: "SERVICO-TESTE", nome: "Serviço de teste", quantidade: 1 }],
  agendamento: { data: "2026-12-10", faixa: "manha" },
};
const foto = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAFElEQVR4nGM0y9vEAANMDEgANwcAQ1QBXuF+sC8AAAAASUVORK5CYII=",
  "base64",
);

test.use({ serviceWorkers: "block" });

test("Resolve Técnico recupera a lista e reenvia foto sem apagar o laudo em edição", async ({ page }) => {
  let listaDisponivel = false;
  let tentativasFoto = 0;
  let envioId: string | undefined;
  let laudo = { diagnostico: "Diagnóstico antigo", solucao: "", recomendacoes: "" };
  await page.route("**/api/resolve/tecnico/**", async (rota) => {
    const { pathname } = new URL(rota.request().url());
    if (pathname.endsWith("/ordens")) {
      if (!listaDisponivel) return rota.fulfill({ status: 503, json: { erro: "Instabilidade de teste." } });
      return rota.fulfill({ json: { ordens: [ordem] } });
    }
    if (pathname.endsWith("/materiais")) return rota.fulfill({ json: { materiais: [] } });
    if (pathname.endsWith("/fotos")) {
      tentativasFoto++;
      const fotoEnviada = rota.request().postDataJSON();
      if (tentativasFoto === 1) envioId = fotoEnviada.envioId;
      else expect(fotoEnviada.envioId).toBe(envioId);
      if (tentativasFoto === 1) return rota.fulfill({ status: 503, json: { erro: "Envio interrompido no teste." } });
      expect(rota.request().postDataJSON()).toMatchObject({ legenda: "Foto fictícia", tipo: "depois" });
      return rota.fulfill({ json: { fotos: [] } });
    }
    if (pathname.endsWith("/laudo")) laudo = rota.request().postDataJSON();
    return rota.fulfill({
      json: {
        ordem,
        execucao: { checklist: [], fotos: [], materiais: [], laudo, assinatura: null, garantias: [] },
      },
    });
  });
  await page.goto("/resolve/tecnico");
  await expect(page.getByRole("heading", { name: "Resolve · App do técnico" })).toBeVisible();
  await expect(page.getByText("Instabilidade de teste.")).toBeVisible();
  listaDisponivel = true;
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await page.getByRole("button", { name: new RegExp(protocolo) }).click();
  const diagnostico = page.getByRole("textbox", { name: "Diagnóstico", exact: true });
  await expect(diagnostico).toHaveValue("Diagnóstico antigo");
  await diagnostico.fill("Diagnóstico digitado no celular");
  await page.getByLabel("Legenda").fill("Foto fictícia");
  await page
    .getByLabel("Foto", { exact: true })
    .setInputFiles({ name: "foto-teste.png", mimeType: "image/png", buffer: foto });
  await expect(page.getByText("Envio interrompido no teste.")).toBeVisible();
  await expect(page.getByLabel("Legenda")).toHaveValue("Foto fictícia");
  await page.getByRole("button", { name: "Reenviar foto selecionada" }).click();
  await expect(page.getByText("Foto enviada.")).toBeVisible();
  await expect(diagnostico).toHaveValue("Diagnóstico digitado no celular");
  await page.getByRole("button", { name: "Salvar laudo" }).click();
  await expect(page.getByText("Laudo salvo.")).toBeVisible();
  expect(laudo.diagnostico).toBe("Diagnóstico digitado no celular");
  expect(tentativasFoto).toBe(2);
  expect(envioId).toMatch(/^[a-f0-9-]{36}$/i);
});
