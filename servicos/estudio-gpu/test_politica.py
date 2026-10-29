import unittest
from politica import autorizado, arquivo_seguro, validar_prompt
class Politica(unittest.TestCase):
    def test_segredo_e_obrigatorio(self):
        self.assertFalse(autorizado(None,"")); self.assertFalse(autorizado("Bearer errado","teste")); self.assertTrue(autorizado("Bearer teste","teste"))
    def test_caminho_nao_escapa(self):
        for nome in ["../segredo","/etc/passwd","https://host/imagem","a\\b", "a\n"]:
            with self.assertRaises(ValueError):arquivo_seguro(nome)
        self.assertEqual(arquivo_seguro("trabalho/imagem.png"),"trabalho/imagem.png")
    def test_fluxo_e_limitado(self):
        self.assertTrue(validar_prompt({"prompt":{"1":{"class_type":"LoadImage","inputs":{"image":"ficticia.png"}}}}))
        for nome,entradas in [("ExecutarPython",{}),("WanImageToVideo",{"length":2000}),("KSampler",{"steps":1000})]:
            with self.assertRaises(ValueError):validar_prompt({"prompt":{"1":{"class_type":nome,"inputs":entradas}}})
if __name__=="__main__":unittest.main()
