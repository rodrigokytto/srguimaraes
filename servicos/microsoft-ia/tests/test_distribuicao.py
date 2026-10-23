import hashlib
import unittest
from types import SimpleNamespace
import importlib.metadata
import tempfile
from pathlib import Path
from verificar_distribuicao import verificar

class Distribuicao(unittest.TestCase):
    def test_bytecode_criado_pelo_pip_nao_e_tratado_como_aviso_de_licenca(self):
        with tempfile.TemporaryDirectory() as root:
            arquivos=[]
            for nome, conteudo in [("pacote-1.dist-info/licenses/LICENSE",b"MIT License"),("packaging/licenses/__pycache__/__init__.cpython-312.pyc",b"bytecode")]:
                f=Path(root)/nome;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(conteudo)
                p=importlib.metadata.PackagePath(nome);p.dist=SimpleNamespace(locate_file=lambda n:Path(root)/n);arquivos.append(p)
            d=SimpleNamespace(metadata={"Name":"pacote"},version="1",files=arquivos)
            a={"aprovacaoFinal":True,"bloqueiosConfirmados":[],"lockSHA256":hashlib.sha256(b"lock").hexdigest(),"distribuicoes":[{"pacote":"pacote","versao":"1","avisos":[{"arquivo":str(arquivos[0]),"sha256":hashlib.sha256(b"MIT License").hexdigest()}]}]}
            self.assertTrue(verificar(a,b"lock",[d])["ok"])
    def test_bloqueia_wheel_sem_aviso_e_sem_complemento(self):
        d=SimpleNamespace(metadata={"Name":"pacote"},version="1",files=[])
        a={"aprovacaoFinal":True,"bloqueiosConfirmados":[],"lockSHA256":hashlib.sha256(b"lock").hexdigest(),"distribuicoes":[{"pacote":"pacote","versao":"1","avisos":[]}]}
        with self.assertRaisesRegex(ValueError,"Pacote sem aviso"):
            verificar(a,b"lock",[d])
    def test_bloqueia_antes_de_distribuir_sem_auditoria_final(self):
        with self.assertRaisesRegex(ValueError,"auditoria final"):
            verificar({"aprovacaoFinal":False}, b"lock", [])
    def test_bloqueia_licenca_recusada_mesmo_com_flag_de_aprovacao(self):
        with self.assertRaisesRegex(ValueError,"licenças sem autorização"):
            verificar({"aprovacaoFinal":True,"bloqueiosConfirmados":[{"licenca":"LGPL-3.0"}]}, b"lock", [])
    def test_bloqueia_lock_trocado(self):
        with self.assertRaisesRegex(ValueError,"Lock diferente"):
            verificar({"aprovacaoFinal":True,"bloqueiosConfirmados":[],"lockSHA256":hashlib.sha256(b"outro").hexdigest()}, b"lock", [])
    def test_bloqueia_pacote_ausente(self):
        with self.assertRaisesRegex(ValueError,"ausentes ou não auditadas"):
            verificar({"aprovacaoFinal":True,"bloqueiosConfirmados":[],"lockSHA256":hashlib.sha256(b"lock").hexdigest(),"distribuicoes":[{"pacote":"pacote-esperado","versao":"1","avisos":[]}]},b"lock",[])
