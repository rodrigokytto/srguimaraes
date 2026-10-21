// Conventional Commits em português: "feat(crm): limita contato por grupo".
// Tipos: feat, fix, docs, style, refactor, perf, test, build, ci, chore, revert.
// Escopo sugerido: o módulo ou app (core, pessoas, crm, ia, imobiliaria, api, site, infra, esteira).
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "subject-case": [0],
    "body-max-line-length": [0],
    "footer-max-line-length": [0],
    "header-max-length": [2, "always", 100],
  },
};
