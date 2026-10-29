"""Validação independente do proxy privado; não executa código de workflows."""
import hmac
import re

NOS = {"ReferenceLatent","CFGGuider","KSamplerSelect","GetImageSize","Flux2Scheduler","EmptyFlux2LatentImage","RandomNoise","SamplerCustomAdvanced","LoadImage", "ImageScale", "FluxKontextImageScale", "UNETLoader", "CLIPLoader", "VAELoader", "LoraLoaderModelOnly", "ModelSamplingAuraFlow", "CFGNorm", "TextEncodeQwenImageEditPlus", "VAEEncode", "VAEDecode", "KSampler", "KSamplerAdvanced", "CLIPTextEncode", "ModelSamplingSD3", "WanImageToVideo", "WanFirstLastFrameToVideo", "CreateVideo", "SaveVideo", "SaveImage", "ImageUpscaleWithModel", "UpscaleModelLoader"}

def autorizado(header, segredo):
    return bool(segredo) and hmac.compare_digest((header or "").encode(), ("Bearer " + segredo).encode())

def arquivo_seguro(nome):
    if not isinstance(nome, str) or not nome or len(nome)>220 or nome.startswith("/") or "\\" in nome or ":" in nome or any(ord(c)<32 for c in nome) or any(x in (".","..") for x in nome.split("/")):
        raise ValueError("Caminho não autorizado")
    return nome

def validar_prompt(d):
    nos = d.get("prompt")
    if not isinstance(nos, dict) or not 1 <= len(nos) <= 150:
        raise ValueError("Fluxo inválido")
    for no in nos.values():
        if not isinstance(no,dict) or no.get("class_type") not in NOS or not isinstance(no.get("inputs"),dict):
            raise ValueError("Nó não autorizado")
        entrada=no["inputs"]
        if no["class_type"]=="LoadImage": arquivo_seguro(entrada.get("image"))
        for chave, teto in [("steps",40),("length",193),("width",2560),("height",2560),("batch_size",1)]:
            v=entrada.get(chave)
            if isinstance(v,(int,float)) and (v<0 or v>teto): raise ValueError("Limite de inferência excedido")
        for chave in ["text","prompt"]:
            v=entrada.get(chave)
            if isinstance(v,str) and len(v)>6000:raise ValueError("Direção acima do limite")
    return d
