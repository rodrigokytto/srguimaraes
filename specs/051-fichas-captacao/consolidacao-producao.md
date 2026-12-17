# Consolidação com a produção observada em 29/10/2026

A origem da publicação é a revisão guimaraes-teste-captacao-40c325d, digest sha256:742016ec20508ca71e5b5e3497f7514719f629e71f4b5e69caca6f0c15496c4a. Seu commit 40c325da49714dec9f2b1e84e1d12d0a2305ff27 foi recuperado do checkout local publicado e unido ao PR #72 sem descartar sua ancestralidade.

Foram preservados: captação móvel, OCR local de foto/PDF, armazenamento privado e anexos da ficha, pesquisa de cliente por POST, papel de corretor, campos estruturados bancários com acesso financeiro. A nomenclatura dos campos existentes de produção é a canônica para desktop, celular, importação, checklist e minuta, evitando duplicação. Campos complementares novos continuam opcionais para rascunhos existentes.

As tarefas do assistente e a minuta não expõem os campos bancários. Painel, retorno da gravação e histórico mantêm a remoção dos campos financeiros para perfis sem portal.financeiro. Nenhuma migration aplicada foi alterada e nenhuma tabela nova foi criada.

A falha de Playwright do PR #72 era uma expectativa da jornada de crédito: o perfil agora abre em Ficha e oportunidades. O teste passou a selecionar explicitamente Visão geral antes de consultar o andamento do crédito; o recurso e suas asserções foram preservados. As seis jornadas afetadas passaram no computador e no celular após a consolidação.
