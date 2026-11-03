import { expect, type Locator, type Page } from "@playwright/test";
/** Coordenadas fictícias em mar aberto, jamais a localização do operador. */
export async function permitirColetaFicticia(page: Page) {
  await page.context().grantPermissions(["geolocation"]);
  await page.context().setGeolocation({ latitude: 0, longitude: 0, accuracy: 20 });
}
export async function confirmarLocalColeta(alvo: Page | Locator, aguardar = true) {
  const botao = alvo.getByRole("button", { name: "Confirmar localização para este documento", exact: true }).first();
  await botao.click();
  if (aguardar)
    await expect(botao.locator("..").getByRole("status").first()).toContainText("Localização registrada no aparelho");
}
export async function imagemDocumentoFicticio(page: Page) {
  return Buffer.from(
    await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 1200;
      c.height = 800;
      const x = c.getContext("2d")!;
      x.fillStyle = "white";
      x.fillRect(0, 0, 1200, 800);
      x.fillStyle = "black";
      x.font = "42px Arial";
      x.fillText("DOCUMENTO FICTICIO PARA HOMOLOGACAO", 40, 200);
      x.fillText("SEM DADOS DE PESSOAS REAIS", 40, 320);
      return c.toDataURL("image/png").split(",")[1]!;
    }),
    "base64",
  );
}
