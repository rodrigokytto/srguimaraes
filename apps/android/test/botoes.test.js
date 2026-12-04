import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Todo botão da tela precisa ter ação: um ouvinte no app.js, o envio de um formulário ou um dos grupos
// ligados em lote (menu, atalhos de ambiente, Captação | Cliente). Botão sem ação é o defeito que se quer evitar.
const html = readFileSync(new URL("../campo-tablet/www/index.html", import.meta.url), "utf8");
const js = readFileSync(new URL("../campo-tablet/www/app.js", import.meta.url), "utf8");

const ocr = readFileSync(new URL("../campo-tablet/www/ocr-campo.js", import.meta.url), "utf8");

const botoes = [...html.matchAll(/<button\b([^>]*)>/g)].map((m) => m[1]);
const attr = (a, nome) => a.match(new RegExp(`${nome}="([^"]*)"`))?.[1];

describe("botões do app de campo", () => {
  it("há botões na tela", () => {
    expect(botoes.length).toBeGreaterThan(15);
  });

  it("cada botão tem ação", () => {
    const semAcao = botoes.filter((a) => {
      if (attr(a, "type") === "submit") return false;
      if (a.includes("data-aba=")) return !js.includes('querySelectorAll("#abas .aba")');
      if (a.includes("data-ambiente=")) return !js.includes("#chips-ambiente [data-ambiente]");
      if (a.includes("data-cadastro=")) return !js.includes('querySelectorAll("[data-cadastro]")');
      for (const acao of ["ler", "cancelar"]) {
        if (attr(a, "class")?.split(" ").includes(`ocr-${acao}`))
          return (
            !js.includes("ligarLeituraDocumento(form") ||
            !ocr.includes(`painel.querySelector(".ocr-${acao}")`) ||
            !ocr.includes(`${acao}.addEventListener("click"`)
          );
      }
      const id = attr(a, "id");
      return !id || !js.includes(`$("#${id}").addEventListener("click"`);
    });
    expect(semAcao).toEqual([]);
  });

  it("cada formulário tem envio tratado", () => {
    const forms = [...html.matchAll(/<form\b[^>]*id="([^"]+)"/g)].map((m) => m[1]);
    expect(forms.length).toBeGreaterThanOrEqual(8);
    for (const f of forms) expect(js, f).toContain(`$("#${f}").addEventListener("submit"`);
  });

  it("menu inferior com 5 destinos, cada um com seu painel", () => {
    const abas = [...html.matchAll(/data-aba="([^"]+)"/g)].map((m) => m[1]);
    expect(abas).toEqual(["rota", "vistoria", "cadastro", "simulador", "sincronizacao"]);
    for (const a of abas) expect(html).toContain(`id="aba-${a}"`);
  });

  it("textos em português e sem 'tablet' fixo (o app também roda no celular)", () => {
    expect(js).not.toMatch(/\btablet\b/);
    expect(html).not.toMatch(/\btablet\b/);
  });
});
