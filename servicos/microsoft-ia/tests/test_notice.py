import hashlib
import importlib.metadata
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from gerar_notice import gerar

class Notice(unittest.TestCase):
    def test_agrega_aviso_original_e_falha_se_alterado(self):
        with tempfile.TemporaryDirectory() as root:
            root = Path(root)
            f = root / 'pacote-1.dist-info/licenses/LICENSE'
            f.parent.mkdir(parents=True)
            f.write_text('MIT License\nCopyright exemplo')
            p = importlib.metadata.PackagePath('pacote-1.dist-info/licenses/LICENSE')
            p.dist = SimpleNamespace(locate_file=lambda n: root / n)
            d = SimpleNamespace(metadata={'Name': 'pacote'}, version='1', files=[p], locate_file=lambda n: root / n)
            a = {'aprovacaoFinal': True, 'bloqueiosConfirmados': [], 'lockSHA256': hashlib.sha256(b'lock').hexdigest(), 'distribuicoes': [{'pacote':'pacote','versao':'1','avisos':[{'arquivo':str(p),'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}]}]}
            destino = root / 'NOTICE.txt'
            r = gerar(a, b'lock', [d], destino, root)
            self.assertEqual(r['avisos'], 1)
            self.assertIn(f.read_text(), destino.read_text())
            destino.unlink()
            f.write_text('alterado')
            with self.assertRaisesRegex(ValueError, 'Conteúdo de licença'):
                gerar(a, b'lock', [d], destino, root)
            self.assertFalse(destino.exists())
