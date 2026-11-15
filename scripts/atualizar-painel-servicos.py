#!/usr/bin/env python3
import re

caminho = "/home/ubuntu/repos/Imob_facil/apps/site-imobiliaria/src/plataforma/PainelServicosPrecosErpKytto.tsx"
with open(caminho, "r", encoding="utf-8") as f:
    conteudo = f.read()

# 1. Garantir imports
if "History," not in conteudo:
    conteudo = conteudo.replace("  FileCheck,\n", "  FileCheck,\n  History,\n")

if "decomporTributosMaoDeObra," not in conteudo:
    conteudo = conteudo.replace("  reajustarPrecosLote,\n", "  reajustarPrecosLote,\n  decomporTributosMaoDeObra,\n")

# 2. Adicionar estados adicionais
alvo_estados = '  const [tipoPrecoRapido, setTipoPrecoRapido] = useState<ServicoResolve["tipoPreco"]>("fixo");'
novos_estados = '''  const [tipoPrecoRapido, setTipoPrecoRapido] = useState<ServicoResolve["tipoPreco"]>("fixo");
  const [motivoRapidoInput, setMotivoRapidoInput] = useState("Revisão periódica de tabela de mão de obra TGA");
  const [responsavelRapidoInput, setResponsavelRapidoInput] = useState("Diretoria Comercial");
  const [modalHistoricoServico, setModalHistoricoServico] = useState<ServicoResolve | null>(null);
  const [formMateriaisSugeridosTexto, setFormMateriaisSugeridosTexto] = useState("");'''

if "const [motivoRapidoInput" not in conteudo:
    conteudo = conteudo.replace(alvo_estados, novos_estados, 1)

# 3. Atualizar abrirAlterarValor
alvo_abrir = '''  const abrirAlterarValor = (srv: ServicoResolve) => {
    setModalAlterarValor(srv);
    setValorRapidoInput(srv.preco);
    setTipoPrecoRapido(srv.tipoPreco);
  };'''

novo_abrir = '''  const abrirAlterarValor = (srv: ServicoResolve) => {
    setModalAlterarValor(srv);
    setValorRapidoInput(srv.preco);
    setTipoPrecoRapido(srv.tipoPreco);
    setMotivoRapidoInput("Revisão de tabela de mão de obra TGA");
    setResponsavelRapidoInput("Diretoria Comercial");
  };'''

conteudo = conteudo.replace(alvo_abrir, novo_abrir, 1)

# 4. Atualizar salvarAlteracaoValorRapida
alvo_salvar = '''    const novos = alterarValorServico(modalAlterarValor.id, valorRapidoInput, tipoPrecoRapido);'''
novo_salvar = '''    const novos = alterarValorServico(
      modalAlterarValor.id,
      valorRapidoInput,
      tipoPrecoRapido,
      responsavelRapidoInput || "Diretoria Comercial",
      motivoRapidoInput || "Revisão de tabela no ERP",
    );'''

conteudo = conteudo.replace(alvo_salvar, novo_salvar, 1)

# 5. Atualizar abrirNovoServico e abrirEditarServico para suportar materiaisSugeridos
if 'setFormMateriaisSugeridosTexto("MAT-001, MAT-003");' not in conteudo:
    conteudo = conteudo.replace(
        'setFormPopular(false);',
        'setFormPopular(false);\n    setFormMateriaisSugeridosTexto("MAT-001, MAT-003");',
        1
    )

if 'setFormMateriaisSugeridosTexto(srv.materiaisSugeridos ? srv.materiaisSugeridos.join(", ") : "");' not in conteudo:
    conteudo = conteudo.replace(
        'setFormPopular(Boolean(srv.popular));',
        'setFormPopular(Boolean(srv.popular));\n    setFormMateriaisSugeridosTexto(srv.materiaisSugeridos ? srv.materiaisSugeridos.join(", ") : "");',
        1
    )

# 6. Atualizar salvarEdicaoCompleta para gravar materiaisSugeridos
alvo_salvar_completo = '''    const servicoFinal: ServicoResolve = {
      id: formId,
      titulo: formTitulo.trim(),
      categoria: formCategoria,
      categoriaNome: formCategoriaNome,
      descricao: formDescricao.trim() || "Serviço executado por técnicos certificados do Resolve Casa Nova.",
      preco: Number(formPreco),
      tipoPreco: formTipoPreco,
      tempoEstimado: formTempoEstimado.trim() || "1h",
      garantiaDias: Number(formGarantiaDias) || 90,
      incluso: itensInclusos.length > 0 ? itensInclusos : ["Garantia formal de 90 dias", "Técnicos certificados"],
      lc116: formLc116.trim() || "14.01",
      cnae: formCnae.trim() || "4321-5/00",
      cfop: formCfop.trim() || "5.933",
      issqn: Number(formIssqn) || 2.0,
      destaque: formDestaque,
      popular: formPopular,
      status: "ATIVO",
    };'''

novo_salvar_completo = '''    const listaMateriais = formMateriaisSugeridosTexto
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);

    const servicoFinal: ServicoResolve = {
      id: formId,
      titulo: formTitulo.trim(),
      categoria: formCategoria,
      categoriaNome: formCategoriaNome,
      descricao: formDescricao.trim() || "Serviço executado por técnicos certificados do Resolve Casa Nova.",
      preco: Number(formPreco),
      tipoPreco: formTipoPreco,
      tempoEstimado: formTempoEstimado.trim() || "1h",
      garantiaDias: Number(formGarantiaDias) || 90,
      incluso: itensInclusos.length > 0 ? itensInclusos : ["Garantia formal de 90 dias", "Técnicos certificados"],
      lc116: formLc116.trim() || "14.01",
      cnae: formCnae.trim() || "4321-5/00",
      cfop: formCfop.trim() || "5.933",
      issqn: Number(formIssqn) || 2.0,
      destaque: formDestaque,
      popular: formPopular,
      status: "ATIVO",
      materiaisSugeridos: listaMateriais.length > 0 ? listaMateriais : undefined,
    };'''

conteudo = conteudo.replace(alvo_salvar_completo, novo_salvar_completo, 1)

with open(caminho, "w", encoding="utf-8") as f:
    f.write(conteudo)

print("PainelServicosPrecosErpKytto.tsx atualizado com sucesso no backend do componente.")
