"""Grafos próprios para contratos públicos dos nós; parâmetros baseados nos exemplos oficiais MIT."""
import json
import pathlib

def no(tipo,**entradas):return {"class_type":tipo,"inputs":entradas}
def vinc(noid,entrada):return {"no":str(noid),"entrada":entrada}
def tratamento():
    p={
      "1":no("LoadImage",image="entrada.png"),
      "2":no("ImageScale",image=["1",0],upscale_method="lanczos",width=1152,height=2048,crop="disabled"),
      "3":no("UNETLoader",unet_name="qwen_image_edit_2509_fp8_e4m3fn.safetensors",weight_dtype="default"),
      "4":no("CLIPLoader",clip_name="qwen_2.5_vl_7b_fp8_scaled.safetensors",type="qwen_image",device="default"),
      "5":no("VAELoader",vae_name="qwen_image_vae.safetensors"),
      "6":no("LoraLoaderModelOnly",model=["3",0],lora_name="Qwen-Image-Edit-2509-Lightning-4steps-V1.0-bf16.safetensors",strength_model=1.0),
      "7":no("ModelSamplingAuraFlow",model=["6",0],shift=3.0),
      "8":no("CFGNorm",model=["7",0],strength=1.0),
      "9":no("TextEncodeQwenImageEditPlus",clip=["4",0],vae=["5",0],image1=["2",0],prompt="Preserve the exact architecture and improve realistic materials and lighting."),
      "10":no("TextEncodeQwenImageEditPlus",clip=["4",0],vae=["5",0],image1=["2",0],prompt=""),
      "11":no("VAEEncode",pixels=["2",0],vae=["5",0]),
      "12":no("KSampler",model=["8",0],seed=314159,steps=4,cfg=1.0,sampler_name="euler",scheduler="simple",positive=["9",0],negative=["10",0],latent_image=["11",0],denoise=1.0),
      "13":no("VAEDecode",samples=["12",0],vae=["5",0]),
      "14":no("SaveImage",images=["13",0],filename_prefix="casanova/perspectiva")}
    return {"prompt":p,"vinculos":{"imagem":vinc(1,"image"),"texto":vinc(9,"prompt"),"largura":vinc(2,"width"),"altura":vinc(2,"height")},"saida":"14","fps":24,"maxSegundos":8}

def tratamento_klein():
    p={
      "1":no("LoadImage",image="entrada.png"),
      "2":no("ImageScale",image=["1",0],upscale_method="lanczos",width=1152,height=2048,crop="disabled"),
      "3":no("UNETLoader",unet_name="flux-2-klein-base-4b-fp8.safetensors",weight_dtype="default"),
      "4":no("CLIPLoader",clip_name="qwen_3_4b.safetensors",type="flux2",device="default"),
      "5":no("VAELoader",vae_name="full_encoder_small_decoder.safetensors"),
      "6":no("CLIPTextEncode",clip=["4",0],text="Transform this architectural drawing into a professional architectural photograph. Preserve the exact building geometry."),
      "7":no("CLIPTextEncode",clip=["4",0],text=""),
      "8":no("VAEEncode",pixels=["2",0],vae=["5",0]),
      "9":no("ReferenceLatent",conditioning=["6",0],latent=["8",0]),
      "10":no("ReferenceLatent",conditioning=["7",0],latent=["8",0]),
      "11":no("CFGGuider",model=["3",0],positive=["9",0],negative=["10",0],cfg=5.0),
      "12":no("KSamplerSelect",sampler_name="euler"),
      "13":no("GetImageSize",image=["2",0]),
      "14":no("Flux2Scheduler",steps=20,width=["13",0],height=["13",1]),
      "15":no("EmptyFlux2LatentImage",width=["13",0],height=["13",1],batch_size=1),
      "16":no("RandomNoise",noise_seed=314159),
      "17":no("SamplerCustomAdvanced",noise=["16",0],guider=["11",0],sampler=["12",0],sigmas=["14",0],latent_image=["15",0]),
      "18":no("VAEDecode",samples=["17",0],vae=["5",0]),
      "19":no("SaveImage",images=["18",0],filename_prefix="casanova/fotografia")}
    return {"familia":"klein","prompt":p,"vinculos":{"imagem":vinc(1,"image"),"texto":vinc(6,"text"),"largura":vinc(2,"width"),"altura":vinc(2,"height")},"saida":"19","fps":24,"maxSegundos":8}

def video(final=False):
    p={
      "1":no("LoadImage",image="entrada.png"),
      "2":no("UNETLoader",unet_name="wan2.2_i2v_high_noise_14B_fp8_scaled.safetensors",weight_dtype="default"),
      "3":no("UNETLoader",unet_name="wan2.2_i2v_low_noise_14B_fp8_scaled.safetensors",weight_dtype="default"),
      "4":no("CLIPLoader",clip_name="umt5_xxl_fp8_e4m3fn_scaled.safetensors",type="wan",device="default"),
      "5":no("VAELoader",vae_name="wan_2.1_vae.safetensors"),
      "6":no("LoraLoaderModelOnly",model=["2",0],lora_name="wan2.2_i2v_lightx2v_4steps_lora_v1_high_noise.safetensors",strength_model=1.0),
      "7":no("LoraLoaderModelOnly",model=["3",0],lora_name="wan2.2_i2v_lightx2v_4steps_lora_v1_low_noise.safetensors",strength_model=1.0),
      "8":no("ModelSamplingSD3",model=["6",0],shift=5.0),
      "9":no("ModelSamplingSD3",model=["7",0],shift=5.0),
      "10":no("CLIPTextEncode",clip=["4",0],text="Preserve architecture, slow stable camera motion."),
      "11":no("CLIPTextEncode",clip=["4",0],text="warping, flicker, changing windows, changing geometry, low quality, blurry, people, text, watermark, unstable camera, extra rooms"),
      "12":no("WanFirstLastFrameToVideo"if final else"WanImageToVideo",positive=["10",0],negative=["11",0],vae=["5",0],width=720,height=1280,length=121,batch_size=1,start_image=["1",0]),
      "13":no("KSamplerAdvanced",model=["8",0],add_noise="enable",noise_seed=314159,steps=4,cfg=1.0,sampler_name="euler",scheduler="simple",positive=["12",0],negative=["12",1],latent_image=["12",2],start_at_step=0,end_at_step=2,return_with_leftover_noise="enable"),
      "14":no("KSamplerAdvanced",model=["9",0],add_noise="disable",noise_seed=0,steps=4,cfg=1.0,sampler_name="euler",scheduler="simple",positive=["12",0],negative=["12",1],latent_image=["13",0],start_at_step=2,end_at_step=10000,return_with_leftover_noise="disable"),
      "15":no("VAEDecode",samples=["14",0],vae=["5",0]),
      "16":no("CreateVideo",images=["15",0],fps=24.0),
      "17":no("SaveVideo",video=["16",0],filename_prefix="casanova/clipe",format="mp4")}
    v={"imagem":vinc(1,"image"),"texto":vinc(10,"text"),"quadros":vinc(12,"length"),"largura":vinc(12,"width"),"altura":vinc(12,"height")}
    if final:p["18"]=no("LoadImage",image="final.png");p["12"]["inputs"]["end_image"]=["18",0];v["imagemFinal"]=vinc(18,"image")
    return {"prompt":p,"vinculos":v,"saida":"17","fps":24,"maxSegundos":8}

if __name__=="__main__":
    raiz=pathlib.Path(__file__).resolve().parent
    fluxos={"arquitetura":tratamento_klein(),"arquitetura_qwen":tratamento(),"wan":video(),"transicao":video(True)}
    for nome,f in fluxos.items():(raiz/"fluxos"/(nome+".json")).write_text(json.dumps(f,ensure_ascii=False,indent=2)+"\n")
    destino=raiz.parent.parent/"apps/api/src/estudio-fluxos.ts"
    destino.write_text('/** Grafos próprios; gerados por servicos/estudio-gpu/gerar_fluxos.py. */\nexport const fluxosEstudio = '+json.dumps(fluxos,ensure_ascii=False,indent=2)+' as const;\n')
