import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { moduloCore } from "@plataforma/mod-core";
import {
  criarModuloImobiliaria,
  imoveisDemonstracao,
  RepositorioMemoria,
  siteCasaNova,
} from "@plataforma/mod-imobiliaria";
import { ArmazemPessoasMemoria, criarModuloPessoas } from "@plataforma/mod-pessoas";
import { BarramentoOutbox, montarPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { expect, it } from "vitest";

it("pedido público chega ao Cliente 360 e recupera falha na notificação sem duplicar atendimento", async () => {
  const site = siteCasaNova();
  const repo = new RepositorioMemoria({ sites: [site], imoveis: imoveisDemonstracao() });
  const imob = criarModuloImobiliaria({ repositorio: repo });
  const pessoas = criarModuloPessoas({ armazem: new ArmazemPessoasMemoria() });
  const eventos = new BarramentoOutbox(new RegistrosMemoria());
  const servicos = new RegistroServicos();
  await montarPlataforma([moduloCore, pessoas.modulo, imob.modulo], ["core", "pessoas", "imobiliaria"], {
    db: null,
    eventos,
    servicos,
  });
  let falhar = true;
  const identificados: unknown[] = [];
  eventos.assinar("pessoas.pedido.identificado", (evento) => {
    if (falhar) throw new Error("Destino temporariamente indisponível");
    identificados.push(evento.dados);
  });
  const visitante = imob.router.createCaller({
    tenantId: null,
    usuarioId: null,
    permissoes: new Set(),
    db: null,
    eventos,
    servicos,
  });
  await visitante.publico.enviarPedido({
    site: site.chave,
    tipo: "visita",
    imovel: imoveisDemonstracao()[0]!.codigo,
    nome: faker.person.fullName(),
    telefone: `659${faker.string.numeric(8)}`,
    visita: { data: "2026-12-01", periodo: "manha" },
    consentimentoContato: true,
  });
  falhar = false;
  await eventos.reprocessar(site.tenantId);
  expect(await eventos.pendentes(site.tenantId)).toEqual([]);
  expect(identificados).toHaveLength(1);
  const lista = await pessoas.servico.listar(site.tenantId, "");
  expect(lista).toHaveLength(1);
  const perfil = await pessoas.servico.perfil(site.tenantId, lista[0]!.id, { completo: false, autor: "teste" });
  expect(perfil.cadastros).toHaveLength(1);
  expect(perfil.linhaDoTempo.filter((evento) => evento.tipo === "atendimento")).toHaveLength(1);
  expect(await repo.listarLeads(site.tenantId, site.empresaId)).toHaveLength(1);
});
