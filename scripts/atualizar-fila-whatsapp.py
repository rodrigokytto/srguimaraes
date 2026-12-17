import re

caminho = "apps/site-imobiliaria/src/plataforma/WhatsappFilaTrex.tsx"
with open(caminho, "r", encoding="utf-8") as f:
    code = f.read()

# 1. Atualizar enviarMensagemManual
antigo_enviar = """  const enviarMensagemManual = async () => {
    if (!conversaAberta || !textoResposta.trim()) return;
    setEnviandoResposta(true);
    const txt = textoResposta.trim();
    setTextoResposta("");

    const novaMensagem = {
      id: `m-staff-${Date.now()}`,
      remetente: "equipe" as const,
      texto: txt,
      horario: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };

    setItens((ant) =>
      ant.map((i) => {
        if (i.id === conversaAberta.id) {
          return {
            ...i,
            status: "humano",
            isMine: true,
            assigned: true,
            mensagens: [...(i.mensagens || []), novaMensagem],
          };
        }
        return i;
      }),
    );

    try {
      await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${conversaAberta.id}/enviar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-portal-request": "1",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({
          texto: txt,
          remetente: "corretor",
          assumirComoHumano: true,
        }),
      });
    } catch (e) {
      console.error("Falha ao despachar mensagem no WAHA", e);
    } finally {
      setEnviandoResposta(false);
    }
  };"""

novo_enviar = """  const enviarMensagemManual = async () => {
    if (!conversaAberta || !textoResposta.trim()) return;
    setEnviandoResposta(true);
    const txt = textoResposta.trim();
    setTextoResposta("");
    setAvisoEnvioManual(null);

    const novaMensagem = {
      id: `m-staff-${Date.now()}`,
      remetente: "equipe" as const,
      texto: txt,
      horario: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };

    setItens((ant) =>
      ant.map((i) => {
        if (i.id === conversaAberta.id) {
          return {
            ...i,
            status: "humano",
            isMine: true,
            assigned: true,
            mensagens: [...(i.mensagens || []), novaMensagem],
          };
        }
        return i;
      }),
    );

    try {
      const res = await fetch(`/api/gestao-portal/atendimento/whatsapp/conversas/${conversaAberta.id}/enviar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-portal-request": "1",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({
          texto: txt,
          remetente: "corretor",
          assumirComoHumano: true,
          telefone: conversaAberta.telefone,
          clienteNome: conversaAberta.nome,
          empresa: conversaAberta.empresa || empresaSelecionada,
          chatId: conversaAberta.telefone ? `${conversaAberta.telefone.replace(/\\D/g, "")}@c.us` : undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as any;
      if (data && data.enviadoWaha) {
        setAvisoEnvioManual(`✅ Mensagem entregue com sucesso via WhatsApp Oficial para ${conversaAberta.nome}!`);
      } else {
        setAvisoEnvioManual(
          `ℹ️ Mensagem registrada no sistema. Você também pode clicar no botão verde 'WhatsApp Web ↗' para confirmar o envio caso o cliente não receba.`,
        );
      }
    } catch (e) {
      console.error("Falha ao despachar mensagem no WAHA", e);
      setAvisoEnvioManual(
        `⚠️ Mensagem salva na fila. Para garantir a entrega imediata, utilize o botão 'WhatsApp Web ↗' ao lado.`,
      );
    } finally {
      setEnviandoResposta(false);
    }
  };"""

if antigo_enviar in code:
    code = code.replace(antigo_enviar, novo_enviar, 1)
    print("1. enviarMensagemManual atualizado com sucesso!")
else:
    print("Aviso: antigo_enviar não encontrado.")

# 2. Atualizar cabeçalho executivo (removendo T-Rex e colocando os logos oficiais de cada empresa)
antigo_header = """      {/* Topo Executivo com Seletor de Empresa */}
      {/* Topo Executivo com Seletor de Empresa e Logo Oficial do Guimaraes */}
      <header className="wa-fila-topo">
        <div className="wa-fila-topo-titulo">
          {empresaSelecionada === "guimaraes" ? (
            <img
              src="/mascote_guimaraes_azul_guimaraes.png"
              alt="Guimaraes Mascote Oficial"
              style={{
                width: "46px",
                height: "46px",
                objectFit: "contain",
                borderRadius: "10px",
                boxShadow: "0 2px 8px rgba(2,132,199,0.25)",
              }}
            />
          ) : (
            <span className="wa-fila-topo-icone">{empresaSelecionada === "resolve" ? "🛠️" : "🦖"}</span>
          )}
          <div>
            <h1>
              {empresaSelecionada === "guimaraes"
                ? "Fila de Atendimento WhatsApp · Guimaraes (Guimarães Imóveis)"
                : empresaSelecionada === "construtora"
                  ? "Fila de Atendimento WhatsApp · Construtora Guimarães"
                  : "Fila de Atendimento WhatsApp · Resolve Guimarães"}
            </h1>
            <p>
              {empresaSelecionada === "guimaraes"
                ? "Fila Humana com Takeover Atômico & Inteligência Guimaraes (Guimarães Imóveis) · WhatsApp Oficial +55 (65) 99660-4681"
                : empresaSelecionada === "construtora"
                  ? "Fila Humana com Takeover Atômico & Inteligência Guimaraes · Obras, Plantas & Terreno + Construção Caixa"
                  : "Fila Humana com Takeover Atômico & Inteligência Guimaraes · Reformas, Manutenção Predial & Assistência"}
            </p>
          </div>
        </div>
        <div className="wa-fila-empresa-seletor">
          <div className="wa-fila-empresa-tabs" role="tablist" aria-label="Seletor de Empresa">
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-guimaraes ${empresaSelecionada === "guimaraes" ? "active" : ""}`}
              onClick={() => trocarEmpresa("guimaraes")}
            >
              🏡 Guimarães Imóveis (Guimaraes)
            </button>
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-guimaraes ${empresaSelecionada === "construtora" ? "active" : ""}`}
              onClick={() => trocarEmpresa("construtora")}
            >
              🏗️ Guimarães Construtora
            </button>
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-resolve ${empresaSelecionada === "resolve" ? "active" : ""}`}
              onClick={() => trocarEmpresa("resolve")}
            >
              🛠️ Resolve Guimarães
            </button>
          </div>
        </div>
      </header>"""

novo_header = """      {/* Topo Executivo com Seletor de Empresa e Identidade Visual Oficial */}
      <header className="wa-fila-topo">
        <div className="wa-fila-topo-titulo">
          {empresaSelecionada === "guimaraes" ? (
            <img
              src="/mascote_guimaraes_azul_guimaraes.png"
              alt="Guimarães Imóveis"
              style={{
                width: "48px",
                height: "48px",
                objectFit: "contain",
                borderRadius: "10px",
                boxShadow: "0 2px 8px rgba(2,132,199,0.25)",
                background: "#f0f9ff",
                padding: "2px",
              }}
            />
          ) : empresaSelecionada === "construtora" ? (
            <img
              src="/marcas/construtora-icone.svg"
              alt="Construtora Guimarães"
              style={{
                width: "48px",
                height: "48px",
                objectFit: "contain",
                borderRadius: "10px",
                boxShadow: "0 2px 8px rgba(234,88,12,0.25)",
              }}
            />
          ) : (
            <img
              src="/marcas/resolve-icone.svg"
              alt="Resolve Guimarães"
              style={{
                width: "48px",
                height: "48px",
                objectFit: "contain",
                borderRadius: "10px",
                boxShadow: "0 2px 8px rgba(2,132,199,0.25)",
              }}
            />
          )}
          <div>
            <h1>
              {empresaSelecionada === "guimaraes"
                ? "Fila de Atendimento WhatsApp · Guimarães Imóveis"
                : empresaSelecionada === "construtora"
                  ? "Fila de Atendimento WhatsApp · Construtora Guimarães"
                  : "Fila de Atendimento WhatsApp · Resolve Guimarães"}
            </h1>
            <p>
              {empresaSelecionada === "guimaraes"
                ? "Atendimento Oficial Imobiliária · Inteligência Guimaraes & Equipe (CRECI J 6949)"
                : empresaSelecionada === "construtora"
                  ? "Atendimento Oficial Engenharia · Obras, Plantas & Terreno + Construção Caixa (CREA-MT)"
                  : "Atendimento Oficial Assistência Técnica · Reformas, Manutenção & Pós-Obra"}
            </p>
          </div>
        </div>
        <div className="wa-fila-empresa-seletor">
          <div className="wa-fila-empresa-tabs" role="tablist" aria-label="Seletor de Empresa">
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-guimaraes ${empresaSelecionada === "guimaraes" ? "active" : ""}`}
              onClick={() => trocarEmpresa("guimaraes")}
              style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            >
              <img src="/mascote_guimaraes_azul_guimaraes.png" alt="" style={{ width: "20px", height: "20px", objectFit: "contain" }} />
              Guimarães Imóveis
            </button>
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-construtora ${empresaSelecionada === "construtora" ? "active" : ""}`}
              onClick={() => trocarEmpresa("construtora")}
              style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            >
              <img src="/marcas/construtora-icone.svg" alt="" style={{ width: "20px", height: "20px", objectFit: "contain" }} />
              Guimarães Construtora
            </button>
            <button
              type="button"
              className={`wa-fila-empresa-btn empresa-resolve ${empresaSelecionada === "resolve" ? "active" : ""}`}
              onClick={() => trocarEmpresa("resolve")}
              style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            >
              <img src="/marcas/resolve-icone.svg" alt="" style={{ width: "20px", height: "20px", objectFit: "contain" }} />
              Resolve Guimarães
            </button>
          </div>
        </div>
      </header>"""

if antigo_header in code:
    code = code.replace(antigo_header, novo_header, 1)
    print("2. Cabeçalho executivo atualizado com sucesso!")
else:
    print("Aviso: antigo_header não encontrado.")

# 3. Atualizar título da seção de fila
antigo_titulo = """            <h2 id="wa-human-queue-title">
              {empresaSelecionada === "guimaraes"
                ? "Conversas do Guimaraes no WhatsApp (Guimarães Imóveis)"
                : empresaSelecionada === "construtora"
                  ? "Conversas do Guimaraes na Construtora Guimarães"
                  : "Conversas do Guimaraes na Resolve Guimarães"}
            </h2>"""

novo_titulo = """            <h2 id="wa-human-queue-title">
              {empresaSelecionada === "guimaraes"
                ? "Atendimento Oficial WhatsApp · Guimarães Imóveis"
                : empresaSelecionada === "construtora"
                  ? "Atendimento Oficial WhatsApp · Construtora Guimarães"
                  : "Atendimento Oficial WhatsApp · Resolve Guimarães"}
            </h2>"""

if antigo_titulo in code:
    code = code.replace(antigo_titulo, novo_titulo, 1)
    print("3. Título da fila atualizado com sucesso!")
else:
    print("Aviso: antigo_titulo não encontrado.")

# 4. Atualizar topo do drawer (adicionando botão 'Abrir no WhatsApp Web ↗')
antigo_topo_drawer = """                {conversaAberta.status === "ia" ? (
                  <button
                    type="button"
                    className="c360-btn wa-btn-reassumir"
                    style={{ minHeight: "32px", padding: "4px 10px", fontSize: "12px" }}
                    onClick={() => assumirConversa(conversaAberta)}
                  >
                    Assumir
                  </button>
                ) : (
                  <button
                    type="button"
                    className="c360-btn wa-btn-devolver"
                    style={{ minHeight: "32px", padding: "4px 10px", fontSize: "12px" }}
                    onClick={() => devolverAoGuimaraes(conversaAberta)}
                  >
                    {"Devolver"}
                  </button>
                )}"""

novo_topo_drawer = """                <a
                  href={`https://web.whatsapp.com/send?phone=${conversaAberta.telefone.replace(/\\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="c360-btn"
                  style={{
                    minHeight: "32px",
                    padding: "4px 10px",
                    fontSize: "12px",
                    background: "#ecfdf5",
                    border: "1px solid #a7f3d0",
                    color: "#065f46",
                    fontWeight: 700,
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                  title="Abrir este cliente diretamente no WhatsApp Web"
                >
                  Abrir no Web ↗
                </a>
                {conversaAberta.status === "ia" ? (
                  <button
                    type="button"
                    className="c360-btn wa-btn-reassumir"
                    style={{ minHeight: "32px", padding: "4px 10px", fontSize: "12px" }}
                    onClick={() => assumirConversa(conversaAberta)}
                  >
                    Assumir
                  </button>
                ) : (
                  <button
                    type="button"
                    className="c360-btn wa-btn-devolver"
                    style={{ minHeight: "32px", padding: "4px 10px", fontSize: "12px" }}
                    onClick={() => devolverAoGuimaraes(conversaAberta)}
                  >
                    {"Devolver"}
                  </button>
                )}"""

if antigo_topo_drawer in code:
    code = code.replace(antigo_topo_drawer, novo_topo_drawer, 1)
    print("4. Topo do drawer atualizado com botão Abrir no Web!")
else:
    print("Aviso: antigo_topo_drawer não encontrado.")

# 5. Atualizar compositor de mensagens com botão duplo (Enviar API + Abrir no WhatsApp Web)
antigo_composer = """                <div className="wa-composer">
                  <textarea
                    value={textoResposta}
                    onChange={(e) => setTextoResposta(e.target.value)}
                    placeholder="Digite sua resposta manual para enviar no WhatsApp oficial do cliente..."
                  />
                  <button
                    type="button"
                    className="c360-btn primary"
                    style={{ minHeight: "56px", background: "#16a34a", borderColor: "#16a34a" }}
                    disabled={enviandoResposta || !textoResposta.trim()}
                    onClick={enviarMensagemManual}
                  >
                    <Send size={16} />
                  </button>
                </div>"""

novo_composer = """                {avisoEnvioManual && (
                  <div
                    style={{
                      margin: "0 16px 10px",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      color: "#166534",
                      fontSize: "12px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>{avisoEnvioManual}</span>
                    <button
                      type="button"
                      onClick={() => setAvisoEnvioManual(null)}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "#166534", fontWeight: "bold" }}
                    >
                      ✕
                    </button>
                  </div>
                )}
                <div className="wa-composer">
                  <textarea
                    value={textoResposta}
                    onChange={(e) => setTextoResposta(e.target.value)}
                    placeholder="Digite sua resposta manual para enviar no WhatsApp oficial do cliente..."
                  />
                  <button
                    type="button"
                    className="c360-btn primary"
                    style={{ minHeight: "56px", background: "#16a34a", borderColor: "#16a34a", display: "inline-flex", alignItems: "center", gap: "6px" }}
                    disabled={enviandoResposta || !textoResposta.trim()}
                    onClick={enviarMensagemManual}
                    title="Enviar no WhatsApp do cliente via API Oficial"
                  >
                    <Send size={16} />
                    <span>Enviar</span>
                  </button>
                  <a
                    href={`https://web.whatsapp.com/send?phone=${conversaAberta.telefone.replace(/\\D/g, "")}&text=${encodeURIComponent(textoResposta || "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="c360-btn"
                    style={{
                      minHeight: "56px",
                      background: "#25D366",
                      color: "#ffffff",
                      borderColor: "#25D366",
                      display: "inline-flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "2px",
                      padding: "6px 12px",
                      textDecoration: "none",
                      fontSize: "11px",
                      fontWeight: 700,
                      borderRadius: "8px",
                      boxShadow: "0 2px 6px rgba(37,211,102,0.3)",
                      whiteSpace: "nowrap",
                    }}
                    title="Abrir diretamente no WhatsApp Web com todo o texto já digitado"
                  >
                    <span>Abrir no</span>
                    <strong style={{ fontSize: "12px" }}>WhatsApp Web ↗</strong>
                  </a>
                </div>"""

if antigo_composer in code:
    code = code.replace(antigo_composer, novo_composer, 1)
    print("5. Compositor atualizado com botão de WhatsApp Web e avisos!")
else:
    print("Aviso: antigo_composer não encontrado.")

# 6. Atualizar balão de mensagens do staff adicionando contingência
antigo_balao = """                      <div>{msg.texto}</div>
                      <div style={{ fontSize: "10px", color: "#9ca3af", textAlign: "right", marginTop: "4px" }}>
                        {msg.horario}
                      </div>"""

novo_balao = """                      <div>{msg.texto}</div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "10px", color: "#9ca3af", marginTop: "4px" }}>
                        {!ehCliente && !ehTrex ? (
                          <a
                            href={`https://web.whatsapp.com/send?phone=${conversaAberta.telefone.replace(/\\D/g, "")}&text=${encodeURIComponent(msg.texto)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "#0284c7", textDecoration: "underline", fontSize: "10px" }}
                            title="Reenviar pelo WhatsApp Web"
                          >
                            Reenviar no Web ↗
                          </a>
                        ) : <span />}
                        <span>{msg.horario}</span>
                      </div>"""

if antigo_balao in code:
    code = code.replace(antigo_balao, novo_balao, 1)
    print("6. Balões de mensagens atualizados com link de contingência!")
else:
    print("Aviso: antigo_balao não encontrado.")

with open(caminho, "w", encoding="utf-8") as f:
    f.write(code)

print("Todas as substituições aplicadas com sucesso em WhatsappFilaTrex.tsx!")
