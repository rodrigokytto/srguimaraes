import importlib.util,pathlib,tempfile,unittest
from montagem import preparar_referencia

@unittest.skipUnless(importlib.util.find_spec('PIL'),'Pillow disponível no runtime de mídia')
class EnquadramentoTest(unittest.TestCase):
    def test_imagem_inteira_preserva_formas_sem_esticar(self):
        from PIL import Image,ImageDraw
        with tempfile.TemporaryDirectory()as pasta:
            p=pathlib.Path(pasta)/'foto.png';i=Image.new('RGB',(800,400),'white');ImageDraw.Draw(i).rectangle((300,100,499,299),fill='red');i.save(p)
            preparar_referencia(p,'vertical','inteiro')
            with Image.open(p)as o:
                self.assertEqual(o.size,(1152,2048));r=o.convert('RGB');pts=[(x,y)for y in range(r.height)for x in range(r.width)if r.getpixel((x,y))[0]>200 and r.getpixel((x,y))[1]<50]
                largura=max(x for x,y in pts)-min(x for x,y in pts)+1;altura=max(y for x,y in pts)-min(y for x,y in pts)+1
                self.assertLessEqual(abs(largura-altura),1)
    def test_vertical_pronta_nao_muda_bytes_ou_cache(self):
        from PIL import Image
        with tempfile.TemporaryDirectory()as pasta:
            p=pathlib.Path(pasta)/'foto.png';Image.new('RGB',(1152,2048),'white').save(p);antes=p.read_bytes();preparar_referencia(p,'vertical','preencher');self.assertEqual(antes,p.read_bytes())
