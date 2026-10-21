/**
 * Registro de serviços entre módulos. Um módulo expõe serviços tipados (ex.: "core.consentimentos")
 * e outro módulo só pode usá-los se declarar a dependência no manifesto.
 */
export class RegistroServicos {
  private readonly servicos = new Map<string, unknown>();

  registrar<T>(nome: string, servico: T): void {
    if (this.servicos.has(nome)) {
      throw new Error(`Serviço já registrado: ${nome}`);
    }
    this.servicos.set(nome, servico);
  }

  obter<T>(nome: string): T {
    const servico = this.servicos.get(nome);
    if (servico === undefined) {
      throw new Error(`Serviço não disponível: ${nome}. O módulo que o fornece está habilitado?`);
    }
    return servico as T;
  }

  existe(nome: string): boolean {
    return this.servicos.has(nome);
  }
}
