/**
 * Trilhos de arquitetura (dependency-cruiser). Falham o CI quando um humano ou um agente
 * quebra as regras do monorepo descritas no README e no CLAUDE.md.
 * @type {import('dependency-cruiser').IConfiguration}
 */
module.exports = {
  forbidden: [
    {
      name: "sem-ciclos",
      severity: "error",
      comment: "Dependência circular entre arquivos.",
      from: {},
      to: { circular: true },
    },
    {
      name: "pacote-nao-importa-app",
      severity: "error",
      comment: "packages/* são bibliotecas e não podem depender de apps/*.",
      from: { path: "^packages/" },
      to: { path: "^apps/" },
    },
    {
      name: "modulo-nao-entra-no-src-de-outro",
      severity: "error",
      comment:
        "Um pacote só usa outro pela entrada pública (@plataforma/<nome>), nunca por caminho relativo para dentro dele. Módulos conversam por eventos e serviços declarados.",
      from: { path: "^packages/([^/]+)/" },
      to: { path: "^packages/([^/]+)/", pathNot: ["^packages/$1/", "^packages/[^/]+/src/index\\.ts$"] },
    },
    {
      name: "sem-dependencia-nao-declarada",
      severity: "error",
      comment: "Importou um pacote npm que não está no package.json do próprio workspace.",
      from: { pathNot: "^(e2e|playwright\\.config)" },
      to: { dependencyTypes: ["npm-no-pkg", "npm-unknown"] },
    },
    {
      name: "producao-nao-usa-devdependency",
      severity: "error",
      comment: "Código de produção importando devDependency.",
      from: { path: "^(apps|packages)/[^/]+/src/", pathNot: "\\.test\\.tsx?$" },
      to: { dependencyTypes: ["npm-dev"], dependencyTypesNot: ["type-only"] },
    },
    {
      name: "sem-modulo-inexistente",
      severity: "error",
      comment: "Import que não resolve (o alias @transporte é do Vite e fica de fora).",
      from: {},
      to: { couldNotResolve: true, pathNot: ["^@transporte$", "\\?url$"] },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "(^|/)(dist|dist-estatico|\\.turbo|vendor|prototipo|docs)/" },
    tsPreCompilationDeps: true,
    combinedDependencies: false,
    tsConfig: { fileName: "tsconfig.base.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      extensions: [".ts", ".tsx", ".js", ".mjs", ".cjs", ".json"],
    },
  },
};
