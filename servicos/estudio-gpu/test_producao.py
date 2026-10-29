import unittest
import tempfile
from unittest.mock import patch
from producao import validar_manifesto, planejar

class ProducaoTest(unittest.TestCase):
    def base(self):
        return {'id':'11111111-1111-4111-8111-111111111111','duracao':23,'formato':'vertical','fontes':[{'chave':'/'.join(['22222222-2222-4222-8222-222222222222']*4),'legenda':'Fachada'}],'marca':{'nome':'Casa Nova','cor':'#154c3a','chamada':'Seu sonho tem endereço.'}}
    def test_roteiro_respeita_tempo_e_clipes(self):
        for duracao in [20,23,47,120]:
            m=self.base();m['duracao']=duracao
            plano=planejar(validar_manifesto(m))
            self.assertEqual(sum(c['segundos'] for c in plano)+4,duracao)
            self.assertTrue(all(2<=c['segundos']<=8 for c in plano))
        self.assertEqual([c['segundos'] for c in planejar(self.base())],[5,5,6,3])
    def test_rejeita_chave_externa_e_tempo_fora_do_limite(self):
        m=self.base();m['fontes'][0]['chave']='../../segredo'
        with self.assertRaises(ValueError):validar_manifesto(m)
        m=self.base();m['duracao']=121
        with self.assertRaises(ValueError):validar_manifesto(m)
    def test_so_transforma_com_simulacao_explicita(self):
        m=self.base()
        self.assertNotEqual(planejar(m)[0]['tipo'],'transformacao')
        m['simularConstrucao']=True
        self.assertEqual(planejar(m)[0]['tipo'],'transformacao')

class RetomadaTest(unittest.TestCase):
    def test_nao_reenvia_cena_de_motor_reiniciado(self):
        from producao import Produtor
        with tempfile.TemporaryDirectory()as pasta:
            chamadas=[]
            def ler(path):
                chamadas.append(path)
                return {'queue_running':[],'queue_pending':[]}if path=='/queue'else{}
            produtor=Produtor(pasta,pasta,ler)
            d={'tarefas':{'imagem':{'pedido':'pedido-anterior','saida':'14'}}}
            with patch('producao.time.time',side_effect=[0,1,17]):
                with self.assertRaisesRegex(RuntimeError,'reiniciado'):
                    produtor.executar_fluxo(d,'imagem','arquitetura','entrada.png','texto')
            self.assertNotIn('/prompt',chamadas)

if __name__=='__main__':unittest.main()
