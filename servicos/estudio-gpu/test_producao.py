import unittest
import tempfile
from unittest.mock import patch
from producao import validar_manifesto, planejar, legendas_producao

class ProducaoTest(unittest.TestCase):
    def base(self):
        return {'id':'11111111-1111-4111-8111-111111111111','duracao':23,'formato':'vertical','fontes':[{'chave':'/'.join(['22222222-2222-4222-8222-222222222222']*4),'legenda':'Fachada'}],'marca':{'nome':'Guimarães','cor':'#154c3a','chamada':'Seu sonho tem endereço.'}}
    def test_roteiro_respeita_tempo_e_clipes(self):
        for duracao in [20,23,47,120]:
            m=self.base();m['duracao']=duracao
            plano=planejar(validar_manifesto(m))
            self.assertEqual(sum(c['segundos'] for c in plano)+4,duracao)
            self.assertTrue(all(2<=c['segundos']<=8 for c in plano))
        self.assertEqual([c['segundos'] for c in planejar(self.base())],[5,5,6,3])
    def test_srt_segue_tempos_e_ordem_real_das_tomadas_gpu(self):
        m=self.base();m['fontes']=[dict(m['fontes'][0],legenda=t)for t in ['Frente','Entrada','Fundos']]
        s=legendas_producao(m)
        self.assertIn('00:00:05,000 --> 00:00:10,000\nFrente',s)
        self.assertIn('00:00:10,000 --> 00:00:16,000\nFundos',s)
        self.assertIn('00:00:16,000 --> 00:00:19,000\nEntrada',s)
        self.assertIn('00:00:19,000 --> 00:00:23,000\nSeu sonho',s)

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

class RecuperacaoTest(unittest.TestCase):
    def test_camera_so_reaproveita_mesma_edicao_e_bytes_tratados(self):
        import pathlib,json
        from producao import Produtor
        with tempfile.TemporaryDirectory()as pasta:
            r=pathlib.Path(pasta);(r/'input').mkdir();(r/'output').mkdir()
            antigo='11111111-1111-4111-8111-111111111111';novo='22222222-2222-4222-8222-222222222222'
            produtor=Produtor(r,r,lambda *_:None);m=ProducaoTest().base();d={'id':novo,'manifesto':dict(m,id=novo)}
            (r/'input/atual.png').write_bytes(b'imagem-aprovada');(r/'input'/f'{antigo}-tratada-0.png').write_bytes(b'imagem-aprovada');(r/'output/cena.mp4').write_bytes(b'video-ficticio')
            produtor.caminho(antigo).write_text(json.dumps({'id':antigo,'manifesto':dict(m,id=antigo),'tarefas':{'video-1':{'arquivo':'cena.mp4'}}}))
            self.assertEqual(produtor.recuperar_camera(d,'video-1',0,'atual.png'),'cena.mp4')
            d['manifesto']['marca']=dict(d['manifesto']['marca'],chamada='Nova chamada');d['manifesto']['fontes']=[dict(f,legenda='Novo texto')for f in d['manifesto']['fontes']]
            self.assertEqual(produtor.recuperar_camera(d,'video-1',0,'atual.png'),'cena.mp4')
            (r/'input/atual.png').write_bytes(b'imagem-diferente')
            self.assertIsNone(produtor.recuperar_camera(d,'video-1',0,'atual.png'))
            (r/'input/atual.png').write_bytes(b'imagem-aprovada');d['manifesto']['duracao']=47
            self.assertIsNone(produtor.recuperar_camera(d,'video-1',0,'atual.png'))

class PersistenciaTest(unittest.TestCase):
    def test_upload_estado_repete_erro_transitorio_sem_repetir_inferencia(self):
        import io,urllib.error
        from producao import Produtor
        id='11111111-1111-4111-8111-111111111111'
        with tempfile.TemporaryDirectory()as pasta,patch.dict('os.environ',{'ESTUDIO_DADOS_GCS':'1'}),patch('modelos_locais.ModelosLocais.token',return_value='ficticio'),patch('producao.time.sleep'),patch('producao.urllib.request.urlopen',side_effect=[urllib.error.HTTPError('ficticio',503,'indisponivel',{},None),io.BytesIO(b'{}')])as enviar:
            produtor=Produtor(pasta,pasta,lambda *_:self.fail('Não pode executar inferência'))
            produtor.salvar({'id':id,'estado':'aguardando'})
            self.assertEqual(enviar.call_count,2)
            self.assertEqual(produtor.consultar(id)['estado'],'aguardando')

    def test_gcs_publica_sem_remover_objeto_e_consulta_aguarda_upload(self):
        import io,threading,json
        from producao import Produtor
        id='11111111-1111-4111-8111-111111111111';abriu=threading.Event();concluir=threading.Event();leu=threading.Event();resultado=[];pedidos=[]
        def upload(q,**_):
            pedidos.append(q)
            if len(pedidos)>1:abriu.set();concluir.wait(3)
            return io.BytesIO(b'{}')
        with tempfile.TemporaryDirectory()as pasta,patch.dict('os.environ',{'ESTUDIO_DADOS_GCS':'1'}),patch('modelos_locais.ModelosLocais.token',return_value='ficticio'),patch('producao.urllib.request.urlopen',side_effect=upload):
            produtor=Produtor(pasta,pasta,lambda *_:None)
            produtor.salvar({'id':id,'estado':'aguardando'})
            escrita=threading.Thread(target=lambda:produtor.salvar({'id':id,'estado':'pronto'}));escrita.start();self.assertTrue(abriu.wait(2))
            def ler():resultado.append(produtor.consultar(id));leu.set()
            leitura=threading.Thread(target=ler);leitura.start();self.assertFalse(leu.wait(.05));concluir.set();escrita.join(3);leitura.join(3)
            self.assertFalse(produtor.caminho(id).exists())
            self.assertEqual(resultado[0]['estado'],'pronto')
            self.assertEqual(json.loads(pedidos[-1].data)['estado'],'pronto')
            self.assertTrue(pedidos[-1].full_url.startswith('https://storage.googleapis.com/upload/storage/v1/b/'))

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

class CinemaTest(unittest.TestCase):
    def test_cinema_preserva_ordem_tempo_e_repeticoes_editoriais(self):
        m=ProducaoTest().base();m['acabamento']='cinema';m['simularConstrucao']=True
        m['fontes']=[dict(m['fontes'][0],segundos=s,legenda=t)for s,t in [(5,'Entrada'),(7,'Sala'),(7,'Detalhe')]]
        plano=planejar(validar_manifesto(m))
        self.assertEqual([c['fonte']for c in plano],[0,1,2])
        self.assertEqual([c['segundos']for c in plano],[5,7,7])
        self.assertEqual(plano[0]['tipo'],'transformacao')
        self.assertIn('00:00:05,000 --> 00:00:12,000\nSala',legendas_producao(m))
    def test_cinema_rejeita_duracao_incoerente_e_cena_longa_antes_de_inferir(self):
        for tempos in [[5,5],[10,9],[float('nan'),19]]:
            m=ProducaoTest().base();m['acabamento']='cinema';m['fontes']=[dict(m['fontes'][0],segundos=s)for s in tempos]
            with self.assertRaises(ValueError):validar_manifesto(m)


class EntregaTest(unittest.TestCase):
    def test_nao_aprova_container_com_video_ou_audio_incorretos(self):
        import json,subprocess
        from montagem import validar_entrega
        meta={'streams':[{'codec_type':'video','codec_name':'h264','width':1080,'height':1920,'avg_frame_rate':'30/1'},{'codec_type':'audio','codec_name':'aac'}],'format':{'duration':'23.0'}}
        with patch('montagem.subprocess.run',return_value=subprocess.CompletedProcess([],0,stdout=json.dumps(meta))):
            self.assertEqual(validar_entrega('ficticio.mp4',{'formato':'vertical','duracao':23})['video'],'h264')
        meta['streams'][1]['codec_name']='opus'
        with patch('montagem.subprocess.run',return_value=subprocess.CompletedProcess([],0,stdout=json.dumps(meta))):
            with self.assertRaises(RuntimeError):validar_entrega('ficticio.mp4',{'formato':'vertical','duracao':23})
