import { connect, createServer, type Socket } from "node:net";
import { describe, expect, it, vi } from "vitest";
import {
  criarNotificador,
  enviarEmailTransacional,
  enviarSmtp,
  lerConfigNotificador,
  montarMime,
} from "./notificador.ts";

const mensagem = {
  chave: "resumo:2026-10-23",
  tipo: "resumo" as const,
  assunto: "Radar de mercado 23/10/2026: 1 acima da faixa",
  texto: "*Radar de mercado · 23/10/2026*\n.linha com ponto",
  html: "<p>Olá</p>",
};

/** Servidor SMTP falso (TCP simples) que responde ao diálogo e guarda o que recebeu. */
async function servidorSmtp(rejeitarSenha = false) {
  const recebido: string[] = [];
  const srv = createServer((s: Socket) => {
    s.setEncoding("utf8");
    let emDados = false;
    let buf = "";
    s.write("220 teste\r\n");
    s.on("data", (d: string) => {
      buf += d;
      let i = buf.indexOf("\r\n");
      while (i >= 0) {
        const linha = buf.slice(0, i);
        buf = buf.slice(i + 2);
        if (emDados) {
          if (linha === ".") {
            emDados = false;
            s.write("250 aceito\r\n");
          } else recebido.push(linha);
        } else if (linha.startsWith("EHLO")) s.write("250-teste\r\n250 AUTH LOGIN\r\n");
        else if (linha === "AUTH LOGIN") s.write("334 VXNlcm5hbWU6\r\n");
        else if (linha === Buffer.from("radar@empresa.com.br").toString("base64")) s.write("334 UGFzc3dvcmQ6\r\n");
        else if (linha === Buffer.from("senha-ficticia").toString("base64"))
          s.write(rejeitarSenha ? "535 negado\r\n" : "235 ok\r\n");
        else if (linha.startsWith("MAIL FROM") || linha.startsWith("RCPT TO")) s.write("250 ok\r\n");
        else if (linha === "DATA") {
          emDados = true;
          s.write("354 envie\r\n");
        } else if (linha === "QUIT") s.end("221 tchau\r\n");
        i = buf.indexOf("\r\n");
      }
    });
  });
  await new Promise<void>((ok) => srv.listen(0, "127.0.0.1", ok));
  const porta = (srv.address() as { port: number }).port;
  return { recebido, abrir: () => connect(porta, "127.0.0.1"), fechar: () => srv.close() };
}

describe("notificador da equipe", () => {
  it("lê a configuração e descarta endereço ou número inválido", () => {
    const c = lerConfigNotificador({
      EQUIPE_EMAILS: "a@empresa.com.br, invalido, b@empresa.com.br",
      EQUIPE_WHATSAPP: "+55 (65) 90000-0001; 123",
      SMTP_HOST: "smtp.gmail.com",
      SMTP_USUARIO: "radar@empresa.com.br",
      SMTP_SENHA: "x",
      WAHA_URL: "https://waha.exemplo.com.br/",
      WAHA_CHAVE: "k",
    });
    expect(c.emails).toEqual(["a@empresa.com.br", "b@empresa.com.br"]);
    expect(c.whatsapp).toEqual(["5565999990000"]);
    expect(c.smtp).toMatchObject({ porta: 465, remetente: "radar@empresa.com.br" });
    expect(c.waha).toMatchObject({ url: "https://waha.exemplo.com.br", sessao: "default" });
    expect(criarNotificador(lerConfigNotificador({})).canais()).toEqual([]);
    // Canais configurados, mas sem MERCADO_AVISOS=ligado: nada sai.
    expect(c.ligado).toBe(false);
    expect(criarNotificador(c).canais()).toEqual([]);
    expect(lerConfigNotificador({ MERCADO_AVISOS: "ligado" }).ligado).toBe(true);
  });

  it("MIME com assunto acentuado em RFC 2047 e corpo em base64", () => {
    const mime = montarMime({
      de: "radar@empresa.com.br",
      para: ["a@empresa.com.br"],
      assunto: "Atenção",
      texto: "olá",
      html: "<p>olá</p>",
      agora: new Date("2026-10-23T10:00:00Z"),
    });
    expect(mime).toMatch(/Subject: =\?UTF-8\?B\?/);
    expect(mime).toContain(Buffer.from("olá").toString("base64"));
    expect(mime).toContain("multipart/alternative");
  });

  it("SMTP: autentica, envia e duplica o ponto no início de linha; senha recusada vira erro", async () => {
    const s = await servidorSmtp();
    await enviarSmtp(
      {
        usuario: "radar@empresa.com.br",
        senha: "senha-ficticia",
        de: "radar@empresa.com.br",
        para: ["a@empresa.com.br"],
        mime: "Subject: x\r\n\r\n.linha",
      },
      s.abrir,
    );
    expect(s.recebido).toContain("..linha");
    s.fechar();
    const r = await servidorSmtp(true);
    await expect(
      enviarSmtp(
        {
          usuario: "radar@empresa.com.br",
          senha: "senha-ficticia",
          de: "radar@empresa.com.br",
          para: ["a@empresa.com.br"],
          mime: "x",
        },
        r.abrir,
      ),
    ).rejects.toThrow(/535/);
    r.fechar();
  });

  it("envia por e-mail e WAHA, conta falhas por número e não expõe endereços no resultado", async () => {
    const s = await servidorSmtp();
    const requisitar = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("{}", { status: 201 }))
      .mockResolvedValueOnce(new Response("erro", { status: 500 }));
    const n = criarNotificador(
      {
        emails: ["a@empresa.com.br"],
        whatsapp: ["5565999990000", "5565999990001"],
        smtp: {
          host: "x",
          porta: 465,
          usuario: "radar@empresa.com.br",
          senha: "senha-ficticia",
          remetente: "radar@empresa.com.br",
        },
        waha: { url: "https://waha.exemplo.com.br", chave: "chave-ficticia", sessao: "default" },
      },
      { abrirSmtp: s.abrir, requisitar },
    );
    expect(n.canais()).toEqual(["email", "whatsapp"]);
    const r = await n.enviar(mensagem);
    expect(r).toEqual([
      { canal: "email", ok: true, detalhe: "Enviado para 1 endereço(s) da equipe." },
      { canal: "whatsapp", ok: true, detalhe: "Enviado para 1 de 2 número(s) da equipe." },
    ]);
    const [url, init] = requisitar.mock.calls[0]!;
    expect(url).toBe("https://waha.exemplo.com.br/api/sendText");
    expect(JSON.parse(String(init!.body))).toEqual({
      session: "default",
      chatId: "5565999990000@c.us",
      text: mensagem.texto,
    });
    expect((init!.headers as Record<string, string>)["x-api-key"]).toBe("chave-ficticia");
    expect(JSON.stringify(r)).not.toMatch(/@empresa|55659999/);
    s.fechar();
  });
});

it("convite transacional tem link HTTPS clicável e texto escapado", async () => {
  const s = await servidorSmtp();
  try {
    await enviarEmailTransacional(
      {
        host: "smtp.example.test",
        porta: 465,
        usuario: "radar@empresa.com.br",
        senha: "senha-ficticia",
        remetente: "radar@empresa.com.br",
      },
      {
        para: "fornecedor@example.test",
        nomeRemetente: "Empresa fictícia",
        assunto: "Convite",
        texto: "<script>não executar</script>",
        urlAcao: "https://example.test/fornecedor/cotacao#acesso=convite-ficticio",
      },
      { abrirSmtp: s.abrir },
    );
    const html = s.recebido
      .join("\n")
      .split("\n")
      .filter((l) => /^[A-Za-z0-9+/=]+$/.test(l))
      .map((l) => Buffer.from(l, "base64").toString("utf8"))
      .join("");
    expect(html).toContain('href="https://example.test/fornecedor/cotacao#acesso=convite-ficticio"');
    expect(html).toContain("&lt;script&gt;");
  } finally {
    s.fechar();
  }
});
