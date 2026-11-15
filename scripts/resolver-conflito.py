#!/usr/bin/env python3
caminho = "/home/ubuntu/repos/Imob_facil/apps/site-imobiliaria/src/lib/catalogoServicosStorage.ts"
with open(caminho, "r", encoding="utf-8") as f:
    c = f.read()

bloco_nossa_versao = '''export const SERVICOS_RESOLVE_PADRAO: ServicoResolve[] = ITENS_RAW.map((s, idx) => ({
  id: (s.id as string) || `srv-${String(idx + 1).padStart(3, "0")}`,
  categoria: (s.categoria as CategoriaResolve) || "outros",
  categoriaNome: (s.categoriaNome as string) || "Geral",
  titulo: (s.titulo as string) || "Serviço Padrão",
  descricao: (s.descricao as string) || "",
  incluso: Array.isArray(s.incluso) ? (s.incluso as string[]) : [],
  tempoEstimado: (s.tempoEstimado as string) || "1h",
  preco: typeof s.preco === "number" ? s.preco : 100,
  tipoPreco: (s.tipoPreco as "fixo") || "fixo",
  destaque: !!s.destaque,
  popular: !!s.popular,
  iconeRegional: s.iconeRegional as string | undefined,
  ncm: (s.ncm as string) || "8413.70.10",
  lc116: (s.lc116 as string) || "14.01",
  cnae:
    (s.cnae as string) ||
    (s.categoria === "eletrica"
      ? "4321-5/00"
      : s.categoria === "hidraulica" || s.categoria === "poco_bomba"
        ? "4322-3/01"
        : s.categoria === "climatizacao"
          ? "4322-3/02"
          : s.categoria === "pintura"
            ? "4330-4/04"
            : s.categoria === "alvenaria"
              ? "4399-1/03"
              : "4330-4/99"),
  cfop: (s.cfop as string) || "5.933",
  issqn: typeof s.issqn === "number" ? s.issqn : 2.0,
  unidade: (s.unidade as string) || "UN",
  garantiaDias: (s.garantiaDias as number) || 90,
  status: (s.status as "ATIVO") || "ATIVO",
  tags: Array.isArray(s.tags) ? (s.tags as string[]) : [],
  materiaisSugeridos: Array.isArray(s.materiaisSugeridos) ? (s.materiaisSugeridos as string[]) : [],
  historicoPrecos: Array.isArray(s.historicoPrecos) ? (s.historicoPrecos as RegistroHistoricoPreco[]) : [],
}));'''

import re
padrao_conflito = re.compile(r'<<<<<<< HEAD.*?>>>>>>> 9ed124e4 \(feat\(resolve\): gestao de servicos, materiais, auditoria e tributos TGA\)', re.DOTALL)
c_resolvido = padrao_conflito.sub(bloco_nossa_versao, c)

with open(caminho, "w", encoding="utf-8") as f:
    f.write(c_resolvido)

print("Conflito resolvido com sucesso!")
