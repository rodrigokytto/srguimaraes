import json
import hashlib
import io
from unittest.mock import patch
import pathlib
import tempfile
import unittest
from modelos_locais import ModelosLocais
class ModelosTest(unittest.TestCase):
    def test_divide_pesos_dentro_do_limite_por_fase_sem_duplicar_familias(self):
        m=json.loads((pathlib.Path(__file__).parent/'modelos.json').read_text())
        with tempfile.TemporaryDirectory()as p:
            c=ModelosLocais(p,m,lambda:None)
            q=c.selecionar('qwen');w=c.selecionar('wan');k=c.selecionar('klein')
            self.assertEqual(len(q)+len(w)+len(k),13)
            self.assertLess(sum(a['bytes']for a in q),40*1024**3)
            self.assertLess(sum(a['bytes']for a in w),40*1024**3)
            self.assertFalse({a['destino']for a in q}&{a['destino']for a in w})
            self.assertLess(sum(a['bytes']for a in k),40*1024**3)
            with self.assertRaises(ValueError):c.preparar('outra')
    def test_verifica_bytes_e_sha_e_reusa_fase_sem_tocar_arquivos_do_projeto(self):
        dados=b'modelo-publico-ficticio'
        manifesto=[{'destino':'pesos/vae/qwen.safetensors','bytes':len(dados),'sha256':hashlib.sha256(dados).hexdigest()}]
        class Resposta(io.BytesIO):status=206
        liberacoes=[]
        with tempfile.TemporaryDirectory()as pasta:
            raiz=pathlib.Path(pasta);(raiz/'projeto.txt').write_text('preservar')
            c=ModelosLocais(raiz/'pesos',manifesto,lambda:liberacoes.append(1))
            with patch.object(c,'token',return_value='ficticio'),patch('modelos_locais.urllib.request.urlopen',side_effect=lambda *_args,**_kwargs:Resposta(dados))as http:
                c.preparar('qwen');c.preparar('qwen')
                self.assertEqual(http.call_count,1)
            self.assertEqual((raiz/'pesos/vae/qwen.safetensors').read_bytes(),dados)
            self.assertEqual((raiz/'projeto.txt').read_text(),'preservar')
            self.assertEqual(len(liberacoes),1)

if __name__=='__main__':unittest.main()
