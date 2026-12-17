import unittest
from unittest.mock import Mock, patch
from urllib.error import HTTPError
from atualizar_mercado import FalhaColeta, SemRedirecionamento, requisitar_json, rodar

BASE = "https://nossaguimaraes.kytto.com.br"


class ColetaGerenciadaTest(unittest.TestCase):
    def test_previa_nao_acessa_rede_nem_grava_arquivo(self):
        rede = Mock()
        r = rodar(BASE, "acervo", "", requisitar=rede)
        self.assertEqual(r["modo"], "validacao_sem_coleta")
        self.assertEqual(r["gravacoesLocais"], 0)
        rede.assert_not_called()

    def test_execucao_exige_credencial_e_catalogo(self):
        rede = Mock(return_value={"fontes": ["acervo"]})
        with self.assertRaises(FalhaColeta):
            rodar(BASE, "acervo", "", True, rede)
        rede.assert_not_called()
        with self.assertRaises(FalhaColeta):
            rodar(BASE, "desconhecida", "credencial-ficticia", True, rede)
        self.assertEqual(rede.call_count, 1)

    def test_delega_ao_servidor_sem_inferir_execucao_nova(self):
        rede = Mock(side_effect=[{"fontes": ["acervo"]}, {"fonte": "acervo", "estado": "concluida", "recebidos": 12}])
        r = rodar(BASE, "acervo", "credencial-ficticia", True, rede)
        self.assertTrue(r["execucaoNovaNaoInferida"])
        self.assertEqual(r["ultimoTotalRecebido"], 12)
        self.assertEqual(rede.call_args.args, (BASE + "/mercado/coletar/acervo", "credencial-ficticia", "POST"))

    def test_destinos_e_identificadores_nao_autorizados_sao_recusados(self):
        for base in ["http://nossaguimaraes.kytto.com.br", "https://example.com", BASE + "?token=x", "https://u:p@nossaguimaraes.kytto.com.br"]:
            with self.subTest(base=base), self.assertRaises(FalhaColeta):
                rodar(base, "acervo", "")
        for fonte in ["../acervo", "acervo?x=y", "", "acervo/rotina"]:
            with self.subTest(fonte=fonte), self.assertRaises(FalhaColeta):
                rodar(BASE, fonte, "")

    def test_falha_nao_e_transformada_em_coleta_vazia(self):
        for resposta in [{"fonte": "acervo", "estado": "falha", "recebidos": 0}, {"fonte": "outra", "estado": "concluida", "recebidos": 1}]:
            rede = Mock(side_effect=[{"fontes": ["acervo"]}, resposta])
            with self.assertRaises(FalhaColeta):
                rodar(BASE, "acervo", "credencial-ficticia", True, rede)

    def test_nao_encaminha_token_em_redirecionamento(self):
        self.assertIsNone(SemRedirecionamento().redirect_request(None, None, 302, "", {}, "https://example.com"))
        erro = HTTPError(BASE, 403, "segredo-ficticio-na-resposta", {}, None)
        with patch("atualizar_mercado.build_opener") as op:
            op.return_value.open.side_effect = erro
            with self.assertRaises(FalhaColeta) as e:
                requisitar_json(BASE, "credencial-ficticia", "GET")
            self.assertNotIn("segredo-ficticio", str(e.exception))
            self.assertNotIn("credencial-ficticia", str(e.exception))


if __name__ == "__main__":
    unittest.main()
