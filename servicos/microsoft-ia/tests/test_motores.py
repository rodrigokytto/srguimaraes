import asyncio
import unittest
from motores import executar_equipe, indexar, consultar, validar_entrada, resolver_citacoes, configuracao

DOCS = [
    {"id": "mercado", "titulo": "Mercado imobiliário", "texto": "Casa Nova Imóveis atua em Tangará da Serra. Tangará da Serra tem 524 anúncios no radar. Casa Nova Imóveis usa o radar para revisão comercial. 423 anúncios têm menos de três comparáveis. Não são vendas comprovadas.", "fonte": "Radar autorizado da plataforma"},
    {"id": "economia", "titulo": "Contexto econômico", "texto": "O Banco Central publica a meta Selic. A meta Selic é referência anual de juros para análises de Casa Nova Imóveis em Tangará da Serra. A Selic não é taxa contratada e não aprova financiamento.", "fonte": "Banco Central SGS432"},
]
class Motores(unittest.IsolatedAsyncioTestCase):
    def test_pipeline_oferecido_usa_extracao_llm_sem_nlp(self):
        cfg = configuracao("/tmp/microsoft-teste-configuracao")
        self.assertIn("extract_graph", cfg.workflows)
        self.assertNotIn("extract_graph_nlp", cfg.workflows)

    def test_cache_em_memoria_nao_escreve_no_diretorio_da_aplicacao(self):
        from unittest.mock import patch
        from graphrag_cache import create_cache
        cfg = configuracao("/tmp/microsoft-cache-isolado")
        with patch("pathlib.Path.mkdir", side_effect=PermissionError("diretório da aplicação somente leitura")):
            cache = create_cache(cfg.cache)
        self.assertIsNotNone(cache)

    async def test_equipe_real_com_tres_papeis(self):
        chamadas = []
        async def modelo(prompt, formato=None):
            chamadas.append(prompt)
            return "Análise para revisão com base nos documentos [mercado]. Nenhuma ação executada."
        r = await executar_equipe(DOCS, "Quais dados merecem revisão?", modelo)
        self.assertEqual(r["motor"], "Microsoft Agent Framework")
        self.assertEqual(r["etapas"], ["analista", "revisor", "sintese"])
        self.assertEqual(len(chamadas), 3)
        self.assertFalse(r["efeitosExecutados"])
    async def test_papeis_separam_analise_revisao_e_entrega_final(self):
        prompts = []
        async def modelo(prompt, formato=None):
            prompts.append(prompt)
            return "Conclusão com fonte [mercado]."
        await executar_equipe(DOCS, "Quais dados exigem revisão?", modelo)
        self.assertNotIn("Análise anterior:", prompts[0])
        self.assertIn("Confira cada afirmação", prompts[1])
        self.assertIn("Entregue somente a resposta final", prompts[2])
        self.assertIn("Não reproduza o debate interno", prompts[2])

    async def test_equipe_recusa_fonte_ausente(self):
        async def modelo(prompt, formato=None): return "Conclusão sem citação comprovável."
        with self.assertRaises(ValueError): await executar_equipe(DOCS, "Dados?", modelo)
    async def test_indexacao_e_consulta_reais(self):
        import json
        prompts = []
        async def modelo(prompt, formato=None):
            prompts.append(prompt)
            baixo = prompt.lower()
            if formato:
                return json.dumps({"title":"Casa Nova em Tangará", "summary":"Radar imobiliário autorizado.", "rating":1.0, "rating_explanation":"Base limitada.", "findings":[{"summary":"Radar autorizado", "explanation":"Casa Nova atua em Tangará [Data: Entities (0, 1); Relationships (0)]."}]})
            if "points" in baixo and "json" in baixo:
                return json.dumps({"points":[{"description":"O radar contém anúncios para revisão [Data: Reports (0)].", "score":80}]})
            if "-real data-" in baixo or "entity_types" in baixo or "entity_name" in baixo:
                return '("entity"<|>"CASA NOVA"<|>"organization"<|>"Empresa que atua em Tangará")##("entity"<|>"TANGARÁ"<|>"geo"<|>"Cidade com anúncios")##("relationship"<|>"CASA NOVA"<|>"TANGARÁ"<|>"Empresa atua na cidade"<|>8)<|COMPLETE|>'
            if "json" in baixo and "findings" in baixo:
                return json.dumps({"title":"Casa Nova em Tangará", "summary":"Radar imobiliário autorizado.", "rating":1.0, "rating_explanation":"Base limitada.", "findings":[{"summary":"Radar autorizado", "explanation":"Casa Nova atua em Tangará [Data: Entities (0, 1); Relationships (0)]."}]})
            return "O radar contém anúncios para revisão [Data: Reports (0)]."
        indice = await indexar(DOCS, modelo)
        self.assertTrue(indice["artefatos"])
        r = await consultar(indice["artefatos"], DOCS, "O que consta no radar?", modelo)
        self.assertEqual(r["motor"], "Microsoft GraphRAG")
        self.assertTrue(any("Documentos originais autorizados" in p and DOCS[0]["texto"] in p for p in prompts))
        self.assertTrue(r["citacoes"])
        self.assertFalse(r["efeitosExecutados"])
    def test_entrada_e_citacoes(self):
        with self.assertRaises(ValueError): validar_entrada([{**DOCS[0], "id":"../outro"}])
        with self.assertRaises(ValueError): validar_entrada([{**DOCS[0], "texto":"Contato pessoa@exemplo.test"}])
        with self.assertRaises(ValueError): resolver_citacoes("Resposta [Data: Reports (999)]", {0:["mercado"]}, DOCS)
        with self.assertRaises(ValueError): resolver_citacoes("Sem fontes", {0:["mercado"]}, DOCS)

if __name__ == "__main__":
    unittest.main()
