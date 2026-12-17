import os

VIDEOS_DIR = "/home/ubuntu/Imob_facil/apps/site-imobiliaria/public/videos"

subtitles = {
    "Guimaraes_176m2_Master_Ultra_Detalhado_92s.vtt": """WEBVTT

00:00:00.500 --> 00:00:05.500
Guimarães Imóveis apresenta este projeto arquitetônico contemporâneo com 176,90 metros quadrados.

00:00:06.000 --> 00:00:13.000
Uma residência linear planejada para unir sofisticação, conforto térmico e máxima integração familiar em Tangará da Serra.

00:00:13.500 --> 00:00:20.000
Ao chegar, a imponente fachada moderna impressiona pela composição de brises ripados em madeira nobre, iluminação em LED embutida e marquise elegante.

00:00:20.500 --> 00:00:27.000
A garagem coberta acomoda confortavelmente dois veículos, com acesso de serviço independente.

00:00:27.500 --> 00:00:34.500
Ao entrar, o living integrado convida a celebrar os melhores momentos da vida. O pé-direito alto amplia os ambientes.

00:00:35.000 --> 00:00:41.500
A sala de estar, a sala de jantar e a cozinha gourmet com ilha central e churrasqueira conectam-se harmoniosamente.

00:00:42.000 --> 00:00:48.500
Grandes esquadrias do chão ao teto inundam a casa de luz natural e abrem caminho para o quintal privativo e solário.

00:00:49.000 --> 00:00:56.000
Na área íntima, privacidade absoluta: três quartos amplos, sendo uma suíte master excepcional com closet espaçoso.

00:00:56.500 --> 00:01:03.000
Banheiro privativo refinado com pia dupla esculpida, além de banheiro social e lavabo estrategicamente posicionados.

00:01:03.500 --> 00:01:10.500
Área de serviço completa, despensa e acabamentos de altíssimo padrão com porcelanato acetinado e bancadas em quartzo.

00:01:11.000 --> 00:01:18.500
Tudo isso com a segurança, solidez e garantia de financiamento facilitado que você só encontra aqui na Guimarães Imóveis.

00:01:19.000 --> 00:01:26.000
Guimarães Imóveis · CRECI J 6949 · O lar dos seus sonhos construído com quem entende de verdade.
""",

    "Guimaraes_176m2_Efeitos_Azuis_16x9.vtt": """WEBVTT

00:00:00.500 --> 00:00:06.000
Guimarães Imóveis apresenta este projeto contemporâneo exclusivo de 176,90 m².

00:00:06.500 --> 00:00:14.000
Fachada com acabamento em madeira nobre, iluminação linear e garagem coberta para 2 veículos.

00:00:14.500 --> 00:00:21.500
Living e espaço gourmet com pé-direito alto, ilha central e bancada integrada com churrasqueira.

00:00:22.000 --> 00:00:29.000
Área íntima com 3 quartos, incluindo suíte master com closet walk-in e acabamento refinado.

00:00:29.500 --> 00:00:35.000
Guimarães Imóveis · CRECI J 6949 · WhatsApp (65) 99987-1239 · Tangará da Serra.
""",

    "Guimaraes_176m2_Instagram_Reels_9x16.vtt": """WEBVTT

00:00:00.500 --> 00:00:06.000
Guimarães Imóveis apresenta este projeto contemporâneo exclusivo de 176,90 m².

00:00:06.500 --> 00:00:14.000
Fachada com acabamento em madeira nobre, iluminação linear e garagem coberta para 2 veículos.

00:00:14.500 --> 00:00:21.500
Living e espaço gourmet com pé-direito alto, ilha central e bancada integrada com churrasqueira.

00:00:22.000 --> 00:00:29.000
Área íntima com 3 quartos, incluindo suíte master com closet walk-in e acabamento refinado.

00:00:29.500 --> 00:00:35.000
Guimarães Imóveis · CRECI J 6949 · WhatsApp (65) 99987-1239 · Tangará da Serra.
""",

    "Guimaraes_176m2_Feed_1x1.vtt": """WEBVTT

00:00:00.500 --> 00:00:06.000
Guimarães Imóveis apresenta este projeto contemporâneo exclusivo de 176,90 m².

00:00:06.500 --> 00:00:14.000
Fachada com acabamento em madeira nobre, iluminação linear e garagem coberta para 2 veículos.

00:00:14.500 --> 00:00:21.500
Living e espaço gourmet com pé-direito alto, ilha central e bancada integrada com churrasqueira.

00:00:22.000 --> 00:00:29.000
Área íntima com 3 quartos, incluindo suíte master com closet walk-in e acabamento refinado.

00:00:29.500 --> 00:00:35.000
Guimarães Imóveis · CRECI J 6949 · WhatsApp (65) 99987-1239 · Tangará da Serra.
""",

    "tour_ap2670_jardim_europa.vtt": """WEBVTT

00:00:00.500 --> 00:00:07.000
Guimarães Imóveis apresenta: excelente apartamento no Jardim Europa, código AP2670.

00:00:07.500 --> 00:00:15.000
Dois quartos aconchegantes, ambientes bem distribuídos e excelente ventilação natural em Tangará da Serra.

00:00:15.500 --> 00:00:22.000
Condomínio seguro com portaria e localização nobre próximo a comércios essenciais.

00:00:22.500 --> 00:00:29.000
Agende sua visita com a equipe Guimarães Imóveis pelo WhatsApp (65) 99987-1239.
""",

    "tour_ca2623_parque_do_bosque.vtt": """WEBVTT

00:00:00.500 --> 00:00:07.000
Guimarães Imóveis apresenta: linda residência no Parque do Bosque, código CA2623.

00:00:07.500 --> 00:00:15.000
Três quartos com uma suíte confortável, acabamento de qualidade e área de convivência acolhedora.

00:00:15.500 --> 00:00:22.000
Bairro tranquilo com excelente valorização imobiliária em Tangará da Serra.

00:00:22.500 --> 00:00:29.000
Pronta para financiar pela Caixa. Fale com a Guimarães pelo WhatsApp (65) 99987-1239.
""",

    "Guimaraes_v2_WhatsApp_23s_Oficial.vtt": """WEBVTT

00:00:00.500 --> 00:00:06.000
Procurando seu novo lar em Tangará da Serra? A Guimarães Imóveis tem as melhores oportunidades.

00:00:06.500 --> 00:00:12.000
Casas e apartamentos com documentação completa e financiamento facilitado pela Caixa.

00:00:12.500 --> 00:00:18.000
Atendimento ágil pelo WhatsApp: (65) 99987-1239.

00:00:18.500 --> 00:00:23.000
Guimarães Imóveis · CRECI J 6949 · O imóvel certo para sua família.
"""
}

for fname, content in subtitles.items():
    fpath = os.path.join(VIDEOS_DIR, fname)
    with open(fpath, "w", encoding="utf-8") as f:
        f.write(content.strip() + "\n")
    print(f"Salvo: {fpath}")
