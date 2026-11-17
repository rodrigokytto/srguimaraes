import { Building, CheckCircle, Download, ShieldCheck, Tablet, Wrench } from "lucide-react";

export default function PaginaAplicativosAndroid() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Cabeçalho */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-semibold tracking-wide uppercase">
            <Tablet className="w-4 h-4" />
            Ecossistema Nativo Android · Otimizado para Tablet Samsung Galaxy
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
            Aplicativos Oficiais{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
              Casa Nova & Resolve
            </span>
          </h1>
          <p className="max-w-3xl mx-auto text-base sm:text-lg text-slate-400">
            Pacotes Android nativos (.apk) assinados digitalmente, desenvolvidos especialmente para operação de campo
            das viaturas técnicas e apresentação em alta resolução pelos corretores em tablets Samsung Galaxy (Tab S e
            Tab A).
          </p>
        </div>

        {/* Grid com os 2 Aplicativos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* APP 1: RESOLVE TÉCNICO */}
          <div className="bg-slate-900 border border-slate-800 hover:border-blue-500/50 transition-all rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-blue-500/20 transition-all" />
            <div className="space-y-6">
              <div className="flex items-start justify-between">
                <div className="w-14 h-14 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                  <Wrench className="w-7 h-7" />
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-1 rounded bg-blue-950 border border-blue-700/60 text-blue-300 text-xs font-bold">
                    v2.5.0 Release
                  </span>
                  <div className="text-[11px] text-slate-500 mt-1 font-mono">APK Assinado · 17 KB</div>
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">Resolve Técnico</h2>
                <p className="text-xs text-blue-400 font-mono mt-0.5">br.com.kytto.resolve.tecnico</p>
                <p className="text-slate-400 text-sm mt-3 leading-relaxed">
                  Destinado aos técnicos de campo e motoristas de viatura em Tangará da Serra e região. Permite abertura
                  de OS, checklists fotográficos de antes/depois, conferência do almoxarifado móvel e assinatura de
                  laudos com S-Pen.
                </p>
              </div>

              <div className="space-y-2.5 border-t border-slate-800/80 pt-4">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Modo Contingência Offline para zonas rurais sem 4G/5G</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Upload direto de fotos e laudos de vistoria pela câmera</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Emissão de Certificado de Garantia de 90 dias em PDF</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Suporte completo a telas widescreen e modo tablet paisagem</span>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <a
                href="/downloads/ResolveTecnico_SamsungGalaxyTab_v2.5.apk"
                download="ResolveTecnico_SamsungGalaxyTab_v2.5.apk"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02] active:scale-[0.99]"
              >
                <Download className="w-4 h-4" />
                Baixar APK Resolve Técnico (.apk)
              </a>
              <p className="text-center text-[11px] text-slate-500">
                Compatível com Android 8.0 até Android 14/15 · Samsung Knox OK
              </p>
            </div>
          </div>

          {/* APP 2: CASA NOVA CORRETOR */}
          <div className="bg-slate-900 border border-slate-800 hover:border-emerald-500/50 transition-all rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-emerald-500/20 transition-all" />
            <div className="space-y-6">
              <div className="flex items-start justify-between">
                <div className="w-14 h-14 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/30">
                  <Building className="w-7 h-7" />
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-1 rounded bg-emerald-950 border border-emerald-700/60 text-emerald-300 text-xs font-bold">
                    v3.2.0 Release
                  </span>
                  <div className="text-[11px] text-slate-500 mt-1 font-mono">APK Assinado · 17 KB</div>
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">Casa Nova Corretor</h2>
                <p className="text-xs text-emerald-400 font-mono mt-0.5">br.com.kytto.casanova.corretor</p>
                <p className="text-slate-400 text-sm mt-3 leading-relaxed">
                  Aplicativo de showroom e produtividade comercial para corretores e equipe da Imobiliária Casa Nova.
                  Apresentação imersiva de lançamentos, cálculo de financiamento Caixa e gestão de leads da roleta com
                  SLA.
                </p>
              </div>

              <div className="space-y-2.5 border-t border-slate-800/80 pt-4">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Modo Apresentação Showroom (Tela cheia para clientes e Samsung DeX)</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Roleta de Leads com alerta de SLA de 15 minutos e discador WhatsApp</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Simulador de Financiamento Habitacional Caixa integrado</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Espelho de lançamentos quitados com NSUs e extratos</span>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <a
                href="/downloads/CasaNovaCorretor_SamsungGalaxyTab_v3.2.apk"
                download="CasaNovaCorretor_SamsungGalaxyTab_v3.2.apk"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.02] active:scale-[0.99]"
              >
                <Download className="w-4 h-4" />
                Baixar APK Casa Nova Corretor (.apk)
              </a>
              <p className="text-center text-[11px] text-slate-500">
                Compatível com Android 8.0 até Android 14/15 · Otimizado Samsung DeX
              </p>
            </div>
          </div>
        </div>

        {/* Guia de Instalação Rápida */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-cyan-400" />
            <h3 className="text-lg font-bold text-white">Como instalar no seu Tablet Samsung Galaxy</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-4 space-y-2">
              <div className="w-7 h-7 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">
                1
              </div>
              <h4 className="font-semibold text-slate-200">1. Baixe o APK</h4>
              <p className="text-slate-400 text-xs">
                Toque no botão acima correspondente ao aplicativo desejado usando o Google Chrome ou Samsung Internet no
                tablet.
              </p>
            </div>

            <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-4 space-y-2">
              <div className="w-7 h-7 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">
                2
              </div>
              <h4 className="font-semibold text-slate-200">2. Permita a Instalação</h4>
              <p className="text-slate-400 text-xs">
                Quando solicitado pelo Android, confirme &quot;Permitir desta fonte&quot; ou abra o arquivo diretamente
                na pasta &quot;Meus Arquivos &gt; Downloads&quot;.
              </p>
            </div>

            <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-4 space-y-2">
              <div className="w-7 h-7 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">
                3
              </div>
              <h4 className="font-semibold text-slate-200">3. Pronto para o Trabalho!</h4>
              <p className="text-slate-400 text-xs">
                O ícone do app aparecerá na tela inicial e no menu do tablet, já integrado e autenticado na plataforma
                em produção.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
