#!/usr/bin/env python3
"""
Gera o pacote ZIP completo com todos os entregáveis do Estudo Arquitetônico 3D Guimarães 176,90m².
Pode ser executado isoladamente ou no pipeline de build.
"""
import os
import zipfile

def gerar_pacote():
    raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    site_pub = os.path.join(raiz, "apps", "site-imobiliaria", "public")
    dest_dir = os.path.join(site_pub, "pacotes_estudo")
    os.makedirs(dest_dir, exist_ok=True)
    zip_path = os.path.join(dest_dir, "Guimaraes_176m2_Pacote_Completo_3D.zip")
    
    print(f"Empacotando projeto 3D em: {zip_path}")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        # 1. PDF Original do Estudo
        pdf_candidatos = [
            "/home/ubuntu/upload/ESTUDO2.pdf",
            os.path.join(raiz, "docs", "ESTUDO2.pdf"),
            os.path.join(site_pub, "ESTUDO2.pdf")
        ]
        for pdf in pdf_candidatos:
            if os.path.exists(pdf):
                z.write(pdf, "00_PROJETO_ARQUITETONICO_ESTUDO2.pdf")
                break

        # 2. Prancha de Validação Técnica
        prancha = os.path.join(site_pub, "renders_176m2", "Prancha_Validacao_Conformidade_176m2.png")
        if os.path.exists(prancha):
            z.write(prancha, "01_Prancha_Validacao_Conformidade_176m2.png")

        # 3. Renders 3D 4K
        renders_dir = os.path.join(site_pub, "renders_176m2")
        if os.path.exists(renders_dir):
            for f in sorted(os.listdir(renders_dir)):
                if f.endswith(".png") and not f.startswith("Prancha"):
                    z.write(os.path.join(renders_dir, f), f"Renders_3D_4K/{f}")

        # 4. Cards Comerciais para Redes Sociais e WhatsApp
        cards_dir = "/home/ubuntu/projeto_3d_guimaraes_176m2/cards_comerciais"
        if os.path.exists(cards_dir):
            for f in sorted(os.listdir(cards_dir)):
                if f.endswith(".png"):
                    z.write(os.path.join(cards_dir, f), f"Cards_Comerciais_WhatsApp/{f}")

        # 5. Modelo 3D Interativo GLB
        glb = os.path.join(site_pub, "modelos3d", "guimaraes_176m2.glb")
        if os.path.exists(glb):
            z.write(glb, "Modelo_3D_Interativo/guimaraes_176m2.glb")

        # 6. Audio da Narração e Trilha Sonora
        audio_candidatos = [
            "/home/ubuntu/projeto_3d_guimaraes_176m2/audio/audio_master_completo_92s.m4a",
            "/home/ubuntu/projeto_3d_guimaraes_176m2/audio/audio_completo_mixado_57s.m4a",
            os.path.join(site_pub, "videos", "narracao_guimaraes_176m2.wav")
        ]
        for a in audio_candidatos:
            if os.path.exists(a):
                z.write(a, f"Audio_Narracao/{os.path.basename(a)}")

        # 7. Video Master Ultra-Detalhado (92s)
        video_master = os.path.join(site_pub, "videos", "Guimaraes_176m2_Master_Ultra_Detalhado_92s.mp4")
        if os.path.exists(video_master):
            z.write(video_master, "Video_Master_92s/Guimaraes_176m2_Master_Ultra_Detalhado_92s.mp4")

        # 8. Filmes Realistas com Movimento de Câmera IA e Efeitos Especiais
        filmes_encantar = [
            os.path.join(site_pub, "videos", "Guimaraes_176m2_Filme_Realista_Encantar_16x9.mp4"),
            os.path.join(site_pub, "videos", "Guimaraes_176m2_Filme_Realista_Encantar_9x16.mp4"),
            os.path.join(site_pub, "videos", "Guimaraes_176m2_Construcao_Modulacao_Azul_16x9.mp4"),
            os.path.join(site_pub, "videos", "Guimaraes_176m2_Construcao_Modulacao_Azul_9x16.mp4"),
            "/home/ubuntu/projeto_3d_guimaraes_176m2/videos/clip_ia_fachada_176m2.mp4",
            "/home/ubuntu/projeto_3d_guimaraes_176m2/videos/clip_ia_living_176m2.mp4",
        ]
        for f in filmes_encantar:
            if os.path.exists(f):
                z.write(f, f"Filmes_Cinematograficos_IA/{os.path.basename(f)}")

    print(f"Pacote gerado com sucesso: {os.path.getsize(zip_path)} bytes")

if __name__ == "__main__":
    gerar_pacote()
