"""Integridade da correção MIT: código upstream idêntico e contrato verificável."""
import base64
import csv
import hashlib
import io
import json
from pathlib import Path
import unittest
import zipfile

from preparar_graphrag import derivar

RAIZ = Path(__file__).resolve().parents[1]

class DistribuicaoGraphRAG(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.receita = json.loads((RAIZ / 'correcoes/graphrag.json').read_text())
        cls.original = (RAIZ / 'vendor/graphrag-3.3.0-py3-none-any.whl').read_bytes()

    def test_preserva_todos_os_modulos_e_avisos_upstream(self):
        corrigida = derivar(self.original, self.receita)
        self.assertEqual(hashlib.sha256(corrigida).hexdigest(), self.receita['sha256Derivada'])
        with zipfile.ZipFile(io.BytesIO(self.original)) as a, zipfile.ZipFile(io.BytesIO(corrigida)) as b:
            modulos = {n for n in a.namelist() if n.startswith('graphrag/')}
            self.assertGreater(len(modulos), 100)
            self.assertEqual(modulos, {n for n in b.namelist() if n.startswith('graphrag/')})
            for n in modulos:
                self.assertEqual(a.read(n), b.read(n), n)
            self.assertEqual(a.read('graphrag-3.3.0.dist-info/licenses/LICENSE'), b.read('graphrag-3.3.0+nossaguimaraes.1.dist-info/licenses/LICENSE'))
            meta = b.read('graphrag-3.3.0+nossaguimaraes.1.dist-info/METADATA').decode()
            self.assertIn('Requires-Dist: nltk>=3.10.4,<3.11\n', meta)
            self.assertIn('Version: 3.3.0+nossaguimaraes.1\n', meta)
            for n, h, tamanho in csv.reader(io.StringIO(b.read('graphrag-3.3.0+nossaguimaraes.1.dist-info/RECORD').decode())):
                if not h: continue
                valor = b.read(n)
                self.assertEqual(int(tamanho), len(valor))
                self.assertEqual(h, 'sha256='+base64.urlsafe_b64encode(hashlib.sha256(valor).digest()).decode().rstrip('='))

    def test_rejeita_artefato_original_alterado(self):
        with self.assertRaisesRegex(ValueError, 'hash oficial'):
            derivar(self.original+b'alterado', self.receita)

    def test_rejeita_receita_derivada_alterada(self):
        with self.assertRaisesRegex(ValueError, 'hash revisado'):
            derivar(self.original, {**self.receita, 'sha256Derivada':'0'*64})
