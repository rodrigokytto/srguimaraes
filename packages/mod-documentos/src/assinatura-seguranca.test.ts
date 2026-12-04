import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { ArmazenamentoMemoria } from "./adaptadores.ts";
import { sha256 } from "./assinatura.ts";
import { gerarPdfTexto } from "./assinatura-pdf.ts";
import { type DependenciasAssinatura, type Envelope, ServicoAssinaturas } from "./assinatura-servico.ts";
import { ServicoDocumentos } from "./servico.ts";

const T = faker.string.uuid();
const rede = { ip: "203.0.113.20", navegador: "Homologacao ficticia" };
function cpfFicticio() {
  const b = Array.from({ length: 9 }, () => faker.number.int({ min: 0, max: 9 }));
  if (new Set(b).size === 1) b[0] = ((b[0] ?? 0) + 1) % 10;
  const dv = (n: number[]) => {
    const r = (n.reduce((s, v, i) => s + v * (n.length + 1 - i), 0) * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return [...b, dv(b), dv([...b, dv(b)])].join("");
}
function montar(extra: Partial<DependenciasAssinatura> = {}) {
  const repositorio = new RegistrosMemoria(),
    armazenamento = new ArmazenamentoMemoria();
  const documentos = new ServicoDocumentos({ repositorio, armazenamento });
  let agora = new Date("2026-10-29T15:00:00Z");
  const deps: DependenciasAssinatura = {
    repositorio,
    armazenamento,
    documentos,
    pimenta: "chave-de-homologacao",
    agora: () => agora,
    urlPublica: async () => "https://exemplo.invalid",
    ...extra,
  };
  const s = new ServicoAssinaturas(deps);
  const cpf = cpfFicticio();
  const entrada = {
    titulo: "Minuta fictícia",
    texto: "Somente homologação, sem validade comercial.",
    signatarios: [{ nome: "Pessoa Fictícia", cpf, papel: "Teste", canal: "presencial" as const }],
  };
  return {
    s,
    deps,
    repositorio,
    armazenamento,
    documentos,
    cpf,
    entrada,
    avancar: (ms: number) => {
      agora = new Date(agora.getTime() + ms);
    },
  };
}
const token = (l: string) => l.split("/assinar/")[1] ?? "";
async function criar(h: ReturnType<typeof montar>) {
  const r = await h.s.criar(T, "operador-ficticio", h.entrada);
  return { ...r, token: token(r.links[0]?.link ?? ""), sid: r.links[0]?.signatarioId ?? "" };
}

describe("travas de assinatura antes da publicação", () => {
  it("bloqueia preparação concorrente da mesma captação e versão, sem PDF órfão", async () => {
    const h = montar();
    const empresaId = faker.string.uuid();
    const origemCaptacao = { empresaId, pessoaId: faker.string.uuid(), fichaId: faker.string.uuid(), versao: 1 };
    const entrada = { ...h.entrada, origemCaptacao };
    const gravar = vi.spyOn(h.armazenamento, "gravar");
    const resultados = await Promise.allSettled([
      h.s.criar(T, "operador-ficticio", entrada, empresaId),
      h.s.criar(T, "operador-ficticio", entrada, empresaId),
    ]);
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const recusas = resultados.filter((r) => r.status === "rejected");
    expect(recusas).toHaveLength(1);
    expect((recusas[0] as PromiseRejectedResult).reason.message).toMatch(/já existe.*assinatura/i);
    const lista = await h.s.listar(T);
    expect(lista).toHaveLength(1);
    const objetos = await Promise.all(gravar.mock.calls.map(([chave]) => h.armazenamento.ler(chave)));
    expect(objetos.filter(Boolean)).toHaveLength(1);
    await expect(
      h.s.criar(
        T,
        "operador-ficticio",
        { ...entrada, origemCaptacao: { ...origemCaptacao, pessoaId: faker.string.uuid() } },
        empresaId,
      ),
    ).rejects.toThrow(/já existe.*assinatura/i);
    await h.s.cancelar(T, "operador-ficticio", lista[0]!.id, "Cancelamento fictício para repetir a preparação");
    const novo = await h.s.criar(T, "operador-ficticio", entrada, empresaId);
    expect(novo.envelope.id).not.toBe(lista[0]!.id);
    await expect(
      h.s.criar(T, "operador-ficticio", { ...entrada, origemCaptacao: { ...origemCaptacao, versao: 2 } }, empresaId),
    ).resolves.toBeDefined();
  });

  it("recusa documento da central sem aprovação e antivírus limpo", async () => {
    const h = montar();
    const pdf = await gerarPdfTexto("Fictício", "PDF sem aprovação", "Homologação");
    const doc = await h.documentos.enviar(
      T,
      "equipe",
      { pessoaId: faker.string.uuid(), tipo: "outros", nomeArquivo: "ficticio.pdf", mime: "application/pdf" },
      pdf,
    );
    await expect(h.s.criar(T, "equipe", { ...h.entrada, texto: null, documentoId: doc.documento.id })).rejects.toThrow(
      /aprovado|antivírus/i,
    );
  });
  it("encerra o acesso ao PDF pelo link cancelado ou expirado", async () => {
    const h = montar(),
      r = await criar(h);
    await h.s.cancelar(T, "equipe", r.envelope.id, "Cancelamento fictício");
    await expect(h.s.pdfPublico(T, r.token)).rejects.toThrow(/cancelado|indisponível/i);
    const outro = await criar(h);
    h.avancar(16 * 86400000);
    await expect(h.s.pdfPublico(T, outro.token)).rejects.toThrow(/expir|prazo/i);
  });
  it("renovar link invalida também o código emitido antes da renovação", async () => {
    const h = montar(),
      r = await criar(h),
      c = await h.s.codigoPresencial(T, "equipe", r.envelope.id, r.sid);
    const novo = await h.s.novoLink(T, "equipe", r.envelope.id, r.sid);
    await expect(
      h.s.assinar(T, token(novo.link), { cpf: h.cpf, codigo: c.codigo, aceite: true }, rede),
    ).rejects.toThrow(/código/i);
  });
  it("CPF errado também consome as cinco tentativas persistidas", async () => {
    const h = montar(),
      r = await criar(h),
      c = await h.s.codigoPresencial(T, "equipe", r.envelope.id, r.sid);
    for (let i = 0; i < 5; i++)
      await expect(
        h.s.assinar(T, r.token, { cpf: "00000000000", codigo: c.codigo, aceite: true }, rede),
      ).rejects.toThrow();
    await expect(h.s.assinar(T, r.token, { cpf: h.cpf, codigo: c.codigo, aceite: true }, rede)).rejects.toThrow(
      /tentativas/i,
    );
  });
  it("SMTP com falha não registra código enviado nem mantém código utilizável", async () => {
    const h = montar({
      enviarEmail: async () => {
        throw Error("Falha fictícia SMTP");
      },
    });
    h.entrada.signatarios = [
      { ...h.entrada.signatarios[0]!, canal: "email", email: "pessoa@example.invalid" },
    ] as never;
    const r = await criar(h);
    await expect(h.s.enviarCodigo(T, r.token)).rejects.toThrow();
    const e = await h.repositorio.transacao(T, (tx) => tx.obter<Envelope>("envelope", r.envelope.id));
    expect(e?.signatarios[0]?.codigo).toBeNull();
    expect(e?.eventos.some((x) => x.tipo === "codigo_enviado")).toBe(false);
  });
  it("falha de finalização é explícita e o original não se passa pelo PDF assinado; retoma uma vez", async () => {
    const h = montar(),
      r = await criar(h),
      c = await h.s.codigoPresencial(T, "equipe", r.envelope.id, r.sid);
    const gravar = h.armazenamento.gravar.bind(h.armazenamento);
    let falhar = true;
    h.armazenamento.gravar = async (chave, bytes) => {
      if (falhar && chave.includes("/final")) throw Error("Falha fictícia de armazenamento");
      await gravar(chave, bytes);
    };
    const resposta = await h.s.assinar(T, r.token, { cpf: h.cpf, codigo: c.codigo, aceite: true }, rede);
    expect(resposta).toMatchObject({ assinado: true, pdfPronto: false });
    await expect(h.s.pdfPublico(T, r.token)).rejects.toThrow(/finaliza|prepara/i);
    falhar = false;
    await Promise.all([h.s.finalizar(T, r.envelope.id), h.s.finalizar(T, r.envelope.id)]);
    const final = await h.s.pdfPublico(T, r.token),
      d = await h.s.detalhar(T, r.envelope.id);
    expect(sha256(final.bytes)).toBe(d.sha256Final);
    expect(d.eventos.filter((e) => e.tipo === "finalizado")).toHaveLength(1);
    expect(h.armazenamento.quantidade).toBe(2);
  });
  it("chave dedicada nova mantém envelope da chave anterior e impede criação quando bloqueada", async () => {
    const h = montar({ chaveId: "v1" }),
      r = await criar(h),
      c = await h.s.codigoPresencial(T, "equipe", r.envelope.id, r.sid);
    const s2 = new ServicoAssinaturas({
      ...h.deps,
      pimenta: "outra-chave-ficticia",
      chaveId: "v2",
      pimentasAnteriores: { v1: h.deps.pimenta },
    });
    expect((await s2.assinar(T, r.token, { cpf: h.cpf, codigo: c.codigo, aceite: true }, rede)).assinado).toBe(true);
    const semChave = new ServicoAssinaturas({ ...h.deps, permitirNovos: false });
    await expect(semChave.criar(T, "equipe", h.entrada)).rejects.toThrow(/chave dedicada/i);
  });
});

it("assina o PDF da ficha de campo com código pelo canal escolhido e registra a localização consentida", async () => {
  const mensagens: { canal: string; destino: string; texto: string }[] = [];
  const { s, cpf, repositorio } = montar({
    emailDisponivel: async () => true,
    whatsappDisponivel: async (tenant, empresa) => tenant === T && empresa === "empresa-ficticia",
    enviarEmail: async (_tenant, destino, _assunto, texto) => {
      mensagens.push({ canal: "email", destino, texto });
    },
    enviarWhatsapp: async (_tenant, _empresa, destino, texto) => {
      mensagens.push({ canal: "whatsapp", destino, texto });
    },
  });
  const pdf = await gerarPdfTexto("Ficha fictícia", "Anexo sintético, para ensaio.", "Homologação");
  for (const canal of ["email", "whatsapp"] as const) {
    const fichaId = faker.string.uuid();
    const email = "signatario@example.invalid";
    const telefoneWhatsapp = "5565990000000";
    const entrada = {
      titulo: "Ficha fictícia",
      fichaCampo: { id: fichaId, pdf },
      signatarios: [{ nome: "Pessoa de teste", papel: "Acompanhante", cpf, canal, email, telefoneWhatsapp }],
    };
    const criado = await s.criar(T, "corretor-ficticio", entrada, "empresa-ficticia");
    expect(criado.envelope.sha256Original).toBe(sha256(pdf));
    expect(await s.porFichaCampo(T, "outra-empresa", fichaId)).toBeNull();
    expect(await s.porFichaCampo(T, "empresa-ficticia", fichaId)).toMatchObject({ estado: "enviado" });
    await expect(s.criar(T, "corretor-ficticio", entrada, "empresa-ficticia")).rejects.toThrow("Já existe");

    const token = criado.links[0]?.link.split("/").pop() ?? "";
    const entrega = await s.enviarCodigo(T, token);
    const msg = mensagens.at(-1);
    expect(msg).toMatchObject({ canal, destino: canal === "email" ? email : telefoneWhatsapp });
    if (canal === "whatsapp") {
      expect(entrega).toMatchObject({ emailMascarado: null, contatoMascarado: "•••• 0000" });
      expect((await s.abrir(T, token, rede)).voce.contatoMascarado).toBe("•••• 0000");
    }
    const codigo = msg?.texto.match(/\b\d{6}\b/)?.[0] ?? "";
    const posicao = { latitude: -14.5, longitude: -57.5, precisaoMetros: 10 };
    await expect(s.assinar(T, token, { cpf, codigo, aceite: true, posicao }, rede)).resolves.toMatchObject({
      assinado: true,
      concluido: true,
      pdfPronto: true,
    });
    const assinado = await s.porFichaCampo(T, "empresa-ficticia", fichaId);
    expect(assinado?.sha256Final).toMatch(/^[a-f0-9]{64}$/);
    expect(assinado?.sha256Final).not.toBe(assinado?.sha256Original);
    const salvo = await repositorio.transacao(T, (tx) => tx.obter<Envelope>("envelope", criado.envelope.id));
    expect(salvo?.eventos.find((ev) => ev.tipo === "assinado")?.detalhes).toMatchObject({ posicao });
    expect(sha256((await s.arquivoInterno(T, criado.envelope.id, "final")).bytes)).toBe(assinado?.sha256Final);
  }
});
