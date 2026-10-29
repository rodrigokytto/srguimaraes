import unittest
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

if __name__=='__main__':unittest.main()
