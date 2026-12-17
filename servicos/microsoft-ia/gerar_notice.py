"""Gera o NOTICE agregado somente depois de conferir o inventário auditado."""
import hashlib
import importlib.metadata
import json
import sys
from pathlib import Path
from verificar_distribuicao import verificar


def gerar(auditoria, lock, distribuicoes, destino, complementos):
    distribuicoes = list(distribuicoes)
    verificar(auditoria, lock, distribuicoes, complementos)
    presentes = {d.metadata['Name'].lower().replace('_', '-'): d for d in distribuicoes}
    partes = ['AVISOS DE TERCEIROS — MICROSOFT IA\n\n'
              'Agent Framework 1.23.0 e GraphRAG 3.3.0 (derivação de metadados +nossaguimaraes.1).\n'
              'Os textos abaixo conservam as condições originais; este arquivo não as substitui.\n'
              'A autorização do responsável não altera as obrigações de cada licença.\n'
              'LICENSE/NOTICE originais permanecem em /opt/runtime; avisos complementares em /app/avisos-complementares.\n'
              'Avisos da distribuição Linux permanecem em /usr/share/doc.\n'
              'A derivação GraphRAG altera somente o requisito NLTK, conforme correcoes/graphrag.json.\n']
    arquivos = []
    for pacote in sorted(auditoria['distribuicoes'], key=lambda d: d['pacote']):
        d = presentes[pacote['pacote'].lower().replace('_', '-')]
        for aviso in pacote['avisos']:
            caminho = Path(d.locate_file(aviso['arquivo']))
            conteudo = caminho.read_bytes()
            partes.append(f"\n\n===== {pacote['pacote']} {pacote['versao']} — {aviso['arquivo']} =====\n")
            partes.append(conteudo.decode('utf-8', errors='replace'))
            arquivos.append({'pacote': pacote['pacote'], 'arquivo': aviso['arquivo'], 'sha256': hashlib.sha256(conteudo).hexdigest()})
    for aviso in auditoria.get('avisosComplementares', []):
        conteudo = (Path(complementos) / aviso['arquivoLocal']).read_bytes()
        partes.append(f"\n\n===== {aviso['pacote']} {aviso['versao']} — {aviso['arquivoLocal']} =====\n")
        partes.append(conteudo.decode('utf-8', errors='replace'))
        arquivos.append({'pacote': aviso['pacote'], 'arquivo': aviso['arquivoLocal'], 'sha256': hashlib.sha256(conteudo).hexdigest()})
    destino = Path(destino)
    destino.write_text(''.join(partes), encoding='utf-8')
    return {'distribuicoes': len(distribuicoes), 'avisos': len(arquivos), 'sha256Notice': hashlib.sha256(destino.read_bytes()).hexdigest(), 'arquivos': arquivos}


if __name__ == '__main__':
    auditoria, lock, destino = map(Path, sys.argv[1:])
    r = gerar(json.loads(auditoria.read_text()), lock.read_bytes(), importlib.metadata.distributions(), destino, Path(__file__).parent / 'avisos-complementares')
    destino.with_suffix('.manifesto.json').write_text(json.dumps(r, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({k: v for k, v in r.items() if k != 'arquivos'}))
