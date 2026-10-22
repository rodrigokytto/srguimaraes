import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { type Banco, RegistrosPostgres } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type AdaptadorWhatsApp, criarModuloCanais, PERMISSOES_CANAIS, RoteamentoPostgres } from "./index.ts";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const EMPRESA = "00000000-0000-4000-8000-0000000000e1";
const SEGREDOS: Record<string, string> = { WHATSAPP_APP_SECRET: "segredo-app", WHATSAPP_TOKEN_IMOB: "token-imob" };

class AdaptadorFalso implements AdaptadorWhatsApp {
  n = 0;
  async enviar() {
    this.n += 1;
    return { ok: true as const, wamid: `wamid.PG-${this.n}` };
  }
}

describe("persistência do atendimento no schema canais (PGlite + RLS)", () => {
  let pg: PGlite;
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(readFileSync(new URL("../migrations/0001_canais.sql", import.meta.url), "utf8"));
    // Papel sem privilégio: superusuário ignora RLS, então os testes rodam como a aplicação rodaria.
    await pg.exec(`
      CREATE ROLE app_canais;
      GRANT USAGE ON SCHEMA canais TO app_canais;
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA canais TO app_canais;
      SET ROLE app_canais;
    `);
  }, 30_000);
  afterAll(async () => {
    await pg?.close();
  });

  const montar = () => {
    const banco = drizzle(pg) as unknown as Banco;
    const adaptador = new AdaptadorFalso();
    const m = criarModuloCanais({
      repositorio: new RegistrosPostgres(banco, "canais"),
      roteamento: new RoteamentoPostgres(banco),
      adaptador,
      segredo: (n) => SEGREDOS[n],
      agora: () => new Date("2026-10-21T15:00:00Z"),
    });
    const ctx = (tenantId: string): ContextoPlataforma => ({
      tenantId,
      usuarioId: "atendente",
      permissoes: new Set(PERMISSOES_CANAIS),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
    return { m, adaptador, chamar: (t: string) => m.router.createCaller(ctx(t)) };
  };
  const corpo = (waId: string, wamid: string) => {
    const bruto = Buffer.from(
      JSON.stringify({
        object: "whatsapp_business_account",
        entry: [
          {
            changes: [
              {
                field: "messages",
                value: {
                  metadata: { phone_number_id: "100000000001" },
                  contacts: [{ wa_id: waId, profile: { name: faker.person.firstName() } }],
                  messages: [{ from: waId, id: wamid, timestamp: "1792594800", type: "text", text: { body: "Oi" } }],
                },
              },
            ],
          },
        ],
      }),
    );
    return {
      bruto,
      assinatura: `sha256=${createHmac("sha256", SEGREDOS.WHATSAPP_APP_SECRET ?? "")
        .update(bruto)
        .digest("hex")}`,
    };
  };

  it("roteia o webhook pelo número, não duplica por wamid e isola tenants pelo RLS", async () => {
    const { m, chamar, adaptador } = montar();
    const canal = await chamar(A).configuracao.salvarCanal({
      empresaId: EMPRESA,
      empresaTipo: "imobiliaria",
      empresaNome: "Imobiliária",
      nome: "Plantão",
      phoneNumberId: "100000000001",
      numeroExibicao: "+55 65 0000-0000",
      tokenRef: "WHATSAPP_TOKEN_IMOB",
      botAtivo: false,
      ativo: true,
      siteChave: null,
    });
    const waId = `55659${faker.string.numeric(8)}`;
    const { bruto, assinatura } = corpo(waId, "wamid.PG-ENTRADA-1");
    expect((await m.http.receber(bruto, assinatura)).corpo).toMatchObject({ recebidas: 1 });
    // A Meta reentrega: outra instância (outro processo) também reconhece a repetição.
    const outra = montar();
    expect((await outra.m.http.receber(bruto, assinatura)).corpo).toMatchObject({ recebidas: 0, duplicadas: 1 });
    const lista = await outra.chamar(A).conversas.listar();
    expect(lista).toHaveLength(1);
    const enviado = await outra.chamar(A).conversas.responder({
      id: lista[0]?.id ?? "",
      chave: "pg-resposta-1",
      conteudo: { tipo: "texto", texto: "Olá!" },
    });
    expect(enviado.estado).toBe("enviado");
    expect(outra.adaptador.n + adaptador.n).toBe(1);

    // Tenant B não vê nada de A e não consegue tomar o número de A.
    expect(await chamar(B).conversas.listar()).toEqual([]);
    expect(await chamar(B).envios.listar()).toEqual([]);
    await expect(
      chamar(B).configuracao.salvarCanal({
        empresaId: EMPRESA,
        empresaTipo: "imobiliaria",
        empresaNome: "Outra",
        nome: "Outro",
        phoneNumberId: "100000000001",
        numeroExibicao: "+55 65 0000-0000",
        tokenRef: "WHATSAPP_TOKEN_IMOB",
        botAtivo: false,
        ativo: true,
        siteChave: null,
      }),
    ).rejects.toThrow("outra instalação");
    expect(await new RoteamentoPostgres(drizzle(pg) as unknown as Banco).tenantDoNumero("100000000001")).toEqual({
      tenantId: A,
      canalId: canal.id,
    });

    await pg.query("select set_config('app.tenant_id', $1, false)", [B]);
    expect((await pg.query("select * from canais.registro")).rows).toHaveLength(0);
    expect((await pg.query("select * from canais.roteamento")).rows).toHaveLength(0);
    await expect(
      pg.query("insert into canais.registro (tenant_id,tipo,id,payload) values ($1,'conversa','invasao','{}')", [A]),
    ).rejects.toThrow();
    await pg.query("select set_config('app.tenant_id', $1, false)", [A]);
    const tipos = (await pg.query<{ tipo: string }>("select distinct tipo from canais.registro")).rows.map(
      (r) => r.tipo,
    );
    expect(tipos).toEqual(expect.arrayContaining(["canal", "conversa", "wamid", "envio"]));
    // Segredo nunca no banco: só a referência.
    const tudo = JSON.stringify((await pg.query("select payload from canais.registro")).rows);
    expect(tudo).toContain("WHATSAPP_TOKEN_IMOB");
    expect(tudo).not.toContain("token-imob");
    expect(tudo).not.toContain("segredo-app");
    await expect(
      pg.query("insert into canais.registro (tenant_id,tipo,id,payload) values ($1,'receita','x','{}')", [A]),
    ).rejects.toThrow();
  });
});
