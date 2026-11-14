import { type FormEvent, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import BuscaImovel from "../componentes/BuscaImovel";
import BuscaPessoa from "../componentes/BuscaPessoa";
import BuscaResponsavel from "../componentes/BuscaResponsavel";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, lerTokenPainel, mensagemErro, SITE } from "../lib/api";
import { useRaizGestao } from "./gestao/rotas";
export function NovoPedido({ aoSalvar }: { aoSalvar: () => void }) {
  const ambiente = useAmbiente(),
    raiz = useRaizGestao(),
    navegar = useNavigate();
  const [parametros] = useSearchParams();
  const iniciarVisita = parametros.get("novo") === "1" && parametros.get("tipo") === "visita";
  const [aberto, setAberto] = useState(parametros.get("novo") === "1"),
    [tipo, setTipo] = useState<"contato" | "interesse" | "visita" | "proposta">(iniciarVisita ? "visita" : "contato");
  const [chave, setChave] = useState(() => crypto.randomUUID());
  const [equipe, setEquipe] = useState<{ id: string; nome: string }[]>([]);
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState("");
  useEffect(() => {
    if (!aberto) return;
    let vivo = true;
    fetch("/painel/equipe", { headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` } })
      .then((r) => {
        if (!r.ok) throw Error("Não foi possível carregar a equipe. Reabra o formulário para tentar novamente.");
        return r.json();
      })
      .then((e) => {
        if (vivo) setEquipe(e);
      })
      .catch((e: Error) => {
        if (vivo) setErro(e.message);
      });
    return () => {
      vivo = false;
    };
  }, [aberto]);
  const [contato, setContato] = useState({ nome: "", telefone: "", email: "" });
  const [pessoaId, setPessoaId] = useState("");
  const [erroCadastro, setErroCadastro] = useState("");
  const [carregandoPessoa, setCarregandoPessoa] = useState(false);
  useEffect(() => {
    if (!pessoaId) return;
    let vigente = true;
    setCarregandoPessoa(true);
    api.pessoas.clientes.perfil
      .query({ pessoaId })
      .then((perfil) => {
        if (!vigente) return;
        const telefones = new Set(perfil.identidades.filter((i) => i.tipo === "telefone").map((i) => i.valor));
        const emails = new Set(perfil.identidades.filter((i) => i.tipo === "email").map((i) => i.valor));
        setContato({
          nome: perfil.pessoa.nome,
          telefone: perfil.dadosCompletos && telefones.size === 1 ? [...telefones][0]! : "",
          email: perfil.dadosCompletos && emails.size === 1 ? [...emails][0]! : "",
        });
      })
      .catch(() => {
        if (vigente) setErroCadastro("Não foi possível abrir o cadastro. Tente novamente ou preencha os dados.");
      })
      .finally(() => {
        if (vigente) setCarregandoPessoa(false);
      });
    return () => {
      vigente = false;
    };
  }, [pessoaId]);
  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ocupado || carregandoPessoa) return;
    const formulario = e.currentTarget;
    const f = new FormData(formulario),
      valor = (k: string) => String(f.get(k) ?? "").trim();
    setOcupado(true);
    setErro("");
    try {
      const data = new Date(valor("prazo"));
      if (!Number.isFinite(data.getTime())) throw Error("Informe o prazo da próxima ação.");
      const criado = await api.imobiliaria.admin.pedidos.criar.mutate({
        site: SITE,
        chave,
        tipo,
        origem: valor("origem") as "painel" | "whatsapp" | "portal",
        nome: valor("nome"),
        telefone: valor("telefone"),
        email: valor("email") || undefined,
        imovel: valor("imovel") || undefined,
        mensagem: valor("mensagem") || undefined,
        consentimentoContato: f.has("consentimento") as true,
        consentimentoGrupo: f.has("grupo"),
        responsavelId: valor("responsavel") || null,
        proximaAcao: { descricao: valor("acao"), prazo: data.toISOString() },
        ...(tipo === "visita"
          ? { visita: { data: valor("data"), periodo: valor("periodo") as "manha" | "tarde" | "noite" } }
          : {}),
        ...(tipo === "proposta"
          ? {
              proposta: {
                valor: Number(valor("valor")),
                forma: valor("forma") as "a_vista" | "financiamento" | "permuta" | "outro",
              },
            }
          : {}),
      });
      formulario.reset();
      setContato({ nome: "", telefone: "", email: "" });
      setPessoaId("");
      setAberto(false);
      setChave(crypto.randomUUID());
      aoSalvar();
      navegar(`${raiz}/pedidos?id=${criado.id}`);
    } catch (e) {
      setErro(e instanceof Error && e.name === "Error" ? e.message : mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  if (!temPermissao(ambiente, "imobiliaria.lead.gravar")) return null;
  return (
    <section className="novo-atendimento">
      <button type="button" className="plat-botao" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        Novo atendimento
      </button>
      {
        <form hidden={!aberto} className="grupo-cartao" onSubmit={salvar}>
          <h2>Registrar atendimento recebido</h2>
          <p>Registre a origem e a autorização obtida com o cliente. Este cadastro não envia mensagens.</p>
          {erro && (
            <p role="alert" className="erro">
              {erro}
            </p>
          )}
          <fieldset disabled={ocupado} className="cadastro-atendimento">
            <legend>Dados e acompanhamento</legend>
            <label>
              Tipo
              <select name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as typeof tipo)}>
                <option value="contato">Contato</option>
                <option value="interesse">Dúvida sobre imóvel</option>
                <option value="visita">Visita</option>
                <option value="proposta">Proposta</option>
              </select>
            </label>
            <label>
              Origem
              <select name="origem">
                <option value="painel">Telefone ou balcão</option>
                <option value="whatsapp">WhatsApp recebido pela equipe</option>
                <option value="portal">Portal recebido pela equipe</option>
              </select>
            </label>
            {temPermissao(ambiente, "pessoas.ler") && (
              <div>
                <BuscaPessoa
                  rotulo="Cliente cadastrado"
                  porContato
                  valor={pessoaId}
                  aoMudar={(id) => {
                    setErroCadastro("");
                    setCarregandoPessoa(false);
                    setPessoaId(id);
                    setContato({ nome: "", telefone: "", email: "" });
                  }}
                />
                {carregandoPessoa && <small role="status">Carregando cadastro…</small>}
                {erroCadastro && <small role="alert">{erroCadastro}</small>}
              </div>
            )}
            <label>
              Nome
              <input
                name="nome"
                value={contato.nome}
                disabled={carregandoPessoa}
                onChange={(e) => setContato({ ...contato, nome: e.target.value })}
                autoComplete="name"
                minLength={2}
                maxLength={120}
                required
              />
            </label>
            <label>
              Telefone com DDD
              <input
                name="telefone"
                value={contato.telefone}
                disabled={carregandoPessoa}
                onChange={(e) => setContato({ ...contato, telefone: e.target.value })}
                type="tel"
                autoComplete="tel"
                maxLength={30}
                required
              />
            </label>
            <label>
              E-mail opcional
              <input
                name="email"
                value={contato.email}
                disabled={carregandoPessoa}
                onChange={(e) => setContato({ ...contato, email: e.target.value })}
                type="email"
                autoComplete="email"
                maxLength={120}
              />
            </label>
            <BuscaImovel
              key={tipo === "proposta" ? "proposta" : "atendimento"}
              nome="imovel"
              rotulo="Código do imóvel, se houver"
              porCodigo
              pedido={tipo === "proposta" ? "proposta" : "visita"}
              vazio="Sem imóvel vinculado"
            />
            <BuscaResponsavel nome="responsavel" rotulo="Responsável" equipe={equipe} vazio="Atribuir depois" />
            <label>
              Resumo do pedido
              <textarea name="mensagem" rows={3} maxLength={2000} />
            </label>
            {tipo === "visita" && (
              <>
                <label>
                  Dia solicitado
                  <input
                    name="data"
                    type="date"
                    defaultValue={iniciarVisita ? (parametros.get("dia") ?? "") : ""}
                    required
                  />
                </label>
                <label>
                  Período
                  <select name="periodo">
                    <option value="manha">Manhã</option>
                    <option value="tarde">Tarde</option>
                    <option value="noite">Fim de tarde</option>
                  </select>
                </label>
              </>
            )}
            {tipo === "proposta" && (
              <>
                <label>
                  Valor proposto (R$)
                  <input name="valor" type="number" min="0.01" step="0.01" required />
                </label>
                <label>
                  Forma
                  <select name="forma">
                    <option value="a_vista">À vista</option>
                    <option value="financiamento">Financiamento</option>
                    <option value="permuta">Permuta</option>
                    <option value="outro">Outra</option>
                  </select>
                </label>
              </>
            )}
            <label>
              Próxima ação
              <input name="acao" minLength={3} maxLength={200} required />
            </label>
            <label>
              Prazo da próxima ação · horário deste aparelho
              <input name="prazo" type="datetime-local" required />
            </label>
            <label className="marcar">
              <input name="consentimento" type="checkbox" required />
              Confirmo que o cliente autorizou contato sobre este pedido.
            </label>
            <label className="marcar">
              <input name="grupo" type="checkbox" />O cliente também autorizou ofertas das outras empresas do grupo.
            </label>
            <button type="submit" className="plat-botao" disabled={carregandoPessoa}>
              {ocupado ? "Registrando…" : "Registrar atendimento"}
            </button>
          </fieldset>
        </form>
      }
    </section>
  );
}
