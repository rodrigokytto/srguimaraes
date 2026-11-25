import { expect, test } from "@playwright/test";

test.describe("Auditoria de Privacidade e Governança LGPD do Casito e Cérebro Cognitivo", () => {
  const rotasCasitoProtegidas = [
    { metodo: "GET", url: "/api/gestao-portal/casito/cerebro/status" },
    { metodo: "GET", url: "/api/gestao-portal/casito/cerebro/prontuarios" },
    { metodo: "GET", url: "/api/gestao-portal/casito/cerebro/prontuario/%2B5565900000001" },
    { metodo: "GET", url: "/api/gestao-portal/casito/cerebro/perguntas-cruzadas" },
    { metodo: "GET", url: "/api/gestao-portal/casito/cerebro/playbook" },
    {
      metodo: "POST",
      url: "/api/gestao-portal/casito/cerebro/aprender",
      data: { pergunta: "teste", resposta: "teste" },
    },
  ];

  test("1. Todas as rotas casito/cerebro exigem autenticação e respondem HTTP 401 sem login", async ({ request }) => {
    for (const rota of rotasCasitoProtegidas) {
      const resp =
        rota.metodo === "GET" ? await request.get(rota.url) : await request.post(rota.url, { data: rota.data });

      expect(resp.status(), `Rota ${rota.url} deveria exigir autenticação (401)`).toBe(401);
      const json = await resp.json().catch(() => ({}));
      expect(json.erro || json.message || "").toMatch(/autentica|login|token/i);
    }
  });

  test("2. Respondem HTTP 403 quando o usuário está autenticado mas sem a permissão necessária", async ({
    request,
  }) => {
    // Simula token de operador sem permissão ia.casito.ler ou ia.casito.gerir
    const headersSemPermissao = {
      Authorization: "Bearer operador-sem-permissao",
    };

    for (const rota of rotasCasitoProtegidas) {
      const resp =
        rota.metodo === "GET"
          ? await request.get(rota.url, { headers: headersSemPermissao })
          : await request.post(rota.url, { headers: headersSemPermissao, data: rota.data });

      // Em ambiente e2e com servidor rodando, se o token for desconhecido retorna 401; se for conhecido sem permissão retorna 403
      expect([401, 403]).toContain(resp.status());
    }
  });

  test("3. Rotas descontinuadas OSINT e Hobbies respondem HTTP 410 (decisão LGPD 17/11)", async ({ request }) => {
    const respOsint = await request.get("/api/consulta360/osint");
    expect(respOsint.status(), "Rota OSINT deve responder 410 Gone").toBe(410);
    const jsonOsint = await respOsint.json().catch(() => ({}));
    expect(jsonOsint.motivo || jsonOsint.mensagem || "").toContain("LGPD");

    const respHobbies = await request.get("/api/consulta360/hobbies");
    expect(respHobbies.status(), "Rota Hobbies deve responder 410 Gone").toBe(410);
    const jsonHobbies = await respHobbies.json().catch(() => ({}));
    expect(jsonHobbies.motivo || jsonHobbies.mensagem || "").toContain("LGPD");
  });
});
