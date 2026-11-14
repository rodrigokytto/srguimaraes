import { useEffect, useId, useRef, useState } from "react";
import "./busca-cadastro.css";

export interface OpcaoCadastro {
  valor: string;
  rotulo: string;
}
interface Props {
  nome?: string;
  dicaBusca?: string;
  rotuloBusca?: string;
  vazio?: string;
  rotulo: string;
  id?: string;
  opcoes?: OpcaoCadastro[];
  carregar?: (termo: string) => Promise<OpcaoCadastro[]>;
  resolver?: (id: string) => Promise<OpcaoCadastro | null>;
  valor?: string;
  padrao?: string;
  obrigatorio?: boolean;
  desabilitado?: boolean;
  aoMudar?: (id: string) => void;
  rotuloExterno?: boolean;
  conferir?: (id: string) => string;
}
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();

/** Seleção explícita: texto de pesquisa nunca é enviado como identificador da pessoa. */
export default function BuscaCadastro(p: Props) {
  const gerado = useId(),
    id = p.id ?? gerado;
  const [termo, setTermo] = useState("");
  const [selecao, setSelecao] = useState(p.valor ?? p.padrao ?? "");
  const [referencia, setReferencia] = useState<OpcaoCadastro | null>(null);
  const [resultados, setResultados] = useState<OpcaoCadastro[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const sequencia = useRef(0),
    select = useRef<HTMLSelectElement>(null);
  const alterar = (v: string) => {
    setSelecao(v);
    p.aoMudar?.(v);
  };
  useEffect(() => {
    if (p.valor !== undefined) setSelecao(p.valor);
  }, [p.valor]);
  useEffect(() => {
    if (p.valor === undefined) {
      setSelecao(p.padrao ?? "");
      setTermo("");
    }
  }, [p.padrao, p.valor]);
  useEffect(() => {
    const form = select.current?.form;
    const reset = () => {
      sequencia.current++;
      setTermo("");
      setResultados([]);
      setReferencia(null);
      setErro("");
      setCarregando(false);
      setSelecao(p.padrao ?? p.valor ?? "");
      p.aoMudar?.(p.padrao ?? p.valor ?? "");
    };
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [p.padrao, p.valor, p.aoMudar]);
  useEffect(() => {
    if (!selecao || !p.resolver || referencia?.valor === selecao || p.opcoes?.some((o) => o.valor === selecao)) return;
    let vivo = true;
    p.resolver(selecao)
      .then((o) => {
        if (!vivo) return;
        setReferencia(o);
        if (!o) {
          setSelecao("");
          p.aoMudar?.("");
          setErro("Cadastro indisponível. Busque e selecione novamente.");
        } else if (o.valor !== selecao) {
          setSelecao(o.valor);
          p.aoMudar?.(o.valor);
        }
      })
      .catch(() => {
        if (vivo) setErro("Não foi possível conferir o cadastro selecionado.");
      });
    return () => {
      vivo = false;
    };
  }, [selecao, p.resolver, p.opcoes, p.aoMudar, referencia?.valor]);
  useEffect(() => {
    if (!p.carregar) return;
    const vez = ++sequencia.current;
    const t = termo.trim();
    setErro("");
    if (t.length < 2) {
      setResultados([]);
      setCarregando(false);
      return;
    }
    setCarregando(true);
    const timer = window.setTimeout(() => {
      p.carregar!(t)
        .then((r) => {
          if (vez === sequencia.current) setResultados(r);
        })
        .catch(() => {
          if (vez === sequencia.current) {
            setResultados([]);
            setErro("Busca indisponível ou sem permissão. Tente novamente.");
          }
        })
        .finally(() => {
          if (vez === sequencia.current) setCarregando(false);
        });
    }, 300);
    return () => {
      window.clearTimeout(timer);
      sequencia.current++;
    };
  }, [termo, p.carregar]);
  const fonte = p.opcoes ?? resultados;
  const opcoes = p.opcoes ? fonte.filter((o) => normalizar(o.rotulo).includes(normalizar(termo))) : fonte;
  const atual = fonte.find((o) => o.valor === selecao) ?? (referencia?.valor === selecao ? referencia : null);
  const visiveis = atual && !opcoes.some((o) => o.valor === atual.valor) ? [atual, ...opcoes] : opcoes;
  return (
    <div className="busca-cadastro">
      {!p.rotuloExterno && <label htmlFor={id}>{p.rotulo}</label>}
      <label className="so-leitor" htmlFor={`${id}-busca`}>
        {p.rotuloBusca ?? `Buscar ${p.rotulo.toLocaleLowerCase("pt-BR")} por nome`}
      </label>
      <input
        id={`${id}-busca`}
        type="search"
        maxLength={120}
        autoComplete="off"
        value={termo}
        disabled={p.desabilitado}
        placeholder={p.dicaBusca ?? "Digite o nome para buscar"}
        aria-describedby={`${id}-situacao`}
        onChange={(e) => {
          sequencia.current++;
          setTermo(e.target.value);
          setReferencia(null);
          setResultados([]);
          setCarregando(!!p.carregar && e.target.value.trim().length >= 2);
          if (selecao) alterar("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            select.current?.focus();
          }
        }}
      />
      <select
        ref={select}
        id={id}
        name={p.nome}
        required={p.obrigatorio}
        disabled={p.desabilitado}
        value={selecao}
        onChange={(e) => {
          setReferencia(visiveis.find((o) => o.valor === e.target.value) ?? null);
          alterar(e.target.value);
        }}
      >
        <option value="">{carregando ? "Buscando…" : (p.vazio ?? "Selecione o cadastro encontrado")}</option>
        {visiveis.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
      <small id={`${id}-situacao`} role="status">
        {erro ||
          (carregando
            ? "Buscando cadastros…"
            : p.carregar && termo.trim().length < 2
              ? "Digite pelo menos dois caracteres para buscar."
              : !visiveis.length
                ? "Nenhum cadastro encontrado. Confira o termo e tente novamente."
                : `${visiveis.length} cadastro(s) disponível(is). Escolha o correto.`)}
      </small>
      {atual && selecao && p.conferir && (
        <a href={p.conferir(selecao)} target="_blank" rel="noreferrer">
          Conferir cadastro selecionado
        </a>
      )}
    </div>
  );
}
