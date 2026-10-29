/** Grafos próprios; gerados por servicos/estudio-gpu/gerar_fluxos.py. */
export const fluxosEstudio = {
  arquitetura: {
    prompt: {
      "1": {
        class_type: "LoadImage",
        inputs: {
          image: "entrada.png",
        },
      },
      "2": {
        class_type: "ImageScale",
        inputs: {
          image: ["1", 0],
          upscale_method: "lanczos",
          width: 1152,
          height: 2048,
          crop: "disabled",
        },
      },
      "3": {
        class_type: "UNETLoader",
        inputs: {
          unet_name: "qwen_image_edit_2509_fp8_e4m3fn.safetensors",
          weight_dtype: "default",
        },
      },
      "4": {
        class_type: "CLIPLoader",
        inputs: {
          clip_name: "qwen_2.5_vl_7b_fp8_scaled.safetensors",
          type: "qwen_image",
          device: "default",
        },
      },
      "5": {
        class_type: "VAELoader",
        inputs: {
          vae_name: "qwen_image_vae.safetensors",
        },
      },
      "6": {
        class_type: "LoraLoaderModelOnly",
        inputs: {
          model: ["3", 0],
          lora_name: "Qwen-Image-Edit-2509-Lightning-4steps-V1.0-bf16.safetensors",
          strength_model: 1.0,
        },
      },
      "7": {
        class_type: "ModelSamplingAuraFlow",
        inputs: {
          model: ["6", 0],
          shift: 3.0,
        },
      },
      "8": {
        class_type: "CFGNorm",
        inputs: {
          model: ["7", 0],
          strength: 1.0,
        },
      },
      "9": {
        class_type: "TextEncodeQwenImageEditPlus",
        inputs: {
          clip: ["4", 0],
          vae: ["5", 0],
          image1: ["2", 0],
          prompt: "Preserve the exact architecture and improve realistic materials and lighting.",
        },
      },
      "10": {
        class_type: "TextEncodeQwenImageEditPlus",
        inputs: {
          clip: ["4", 0],
          vae: ["5", 0],
          image1: ["2", 0],
          prompt: "",
        },
      },
      "11": {
        class_type: "VAEEncode",
        inputs: {
          pixels: ["2", 0],
          vae: ["5", 0],
        },
      },
      "12": {
        class_type: "KSampler",
        inputs: {
          model: ["8", 0],
          seed: 314159,
          steps: 4,
          cfg: 1.0,
          sampler_name: "euler",
          scheduler: "simple",
          positive: ["9", 0],
          negative: ["10", 0],
          latent_image: ["11", 0],
          denoise: 1.0,
        },
      },
      "13": {
        class_type: "VAEDecode",
        inputs: {
          samples: ["12", 0],
          vae: ["5", 0],
        },
      },
      "14": {
        class_type: "SaveImage",
        inputs: {
          images: ["13", 0],
          filename_prefix: "casanova/perspectiva",
        },
      },
    },
    vinculos: {
      imagem: {
        no: "1",
        entrada: "image",
      },
      texto: {
        no: "9",
        entrada: "prompt",
      },
      largura: {
        no: "2",
        entrada: "width",
      },
      altura: {
        no: "2",
        entrada: "height",
      },
    },
    saida: "14",
    fps: 24,
    maxSegundos: 8,
  },
  wan: {
    prompt: {
      "1": {
        class_type: "LoadImage",
        inputs: {
          image: "entrada.png",
        },
      },
      "2": {
        class_type: "UNETLoader",
        inputs: {
          unet_name: "wan2.2_i2v_high_noise_14B_fp8_scaled.safetensors",
          weight_dtype: "default",
        },
      },
      "3": {
        class_type: "UNETLoader",
        inputs: {
          unet_name: "wan2.2_i2v_low_noise_14B_fp8_scaled.safetensors",
          weight_dtype: "default",
        },
      },
      "4": {
        class_type: "CLIPLoader",
        inputs: {
          clip_name: "umt5_xxl_fp8_e4m3fn_scaled.safetensors",
          type: "wan",
          device: "default",
        },
      },
      "5": {
        class_type: "VAELoader",
        inputs: {
          vae_name: "wan_2.1_vae.safetensors",
        },
      },
      "6": {
        class_type: "LoraLoaderModelOnly",
        inputs: {
          model: ["2", 0],
          lora_name: "wan2.2_i2v_lightx2v_4steps_lora_v1_high_noise.safetensors",
          strength_model: 1.0,
        },
      },
      "7": {
        class_type: "LoraLoaderModelOnly",
        inputs: {
          model: ["3", 0],
          lora_name: "wan2.2_i2v_lightx2v_4steps_lora_v1_low_noise.safetensors",
          strength_model: 1.0,
        },
      },
      "8": {
        class_type: "ModelSamplingSD3",
        inputs: {
          model: ["6", 0],
          shift: 5.0,
        },
      },
      "9": {
        class_type: "ModelSamplingSD3",
        inputs: {
          model: ["7", 0],
          shift: 5.0,
        },
      },
      "10": {
        class_type: "CLIPTextEncode",
        inputs: {
          clip: ["4", 0],
          text: "Preserve architecture, slow stable camera motion.",
        },
      },
      "11": {
        class_type: "CLIPTextEncode",
        inputs: {
          clip: ["4", 0],
          text: "warping, flicker, changing windows, changing geometry, low quality, blurry, people, text, watermark, unstable camera, extra rooms",
        },
      },
      "12": {
        class_type: "WanImageToVideo",
        inputs: {
          positive: ["10", 0],
          negative: ["11", 0],
          vae: ["5", 0],
          width: 720,
          height: 1280,
          length: 121,
          batch_size: 1,
          start_image: ["1", 0],
        },
      },
      "13": {
        class_type: "KSamplerAdvanced",
        inputs: {
          model: ["8", 0],
          add_noise: "enable",
          noise_seed: 314159,
          steps: 4,
          cfg: 1.0,
          sampler_name: "euler",
          scheduler: "simple",
          positive: ["12", 0],
          negative: ["12", 1],
          latent_image: ["12", 2],
          start_at_step: 0,
          end_at_step: 2,
          return_with_leftover_noise: "enable",
        },
      },
      "14": {
        class_type: "KSamplerAdvanced",
        inputs: {
          model: ["9", 0],
          add_noise: "disable",
          noise_seed: 0,
          steps: 4,
          cfg: 1.0,
          sampler_name: "euler",
          scheduler: "simple",
          positive: ["12", 0],
          negative: ["12", 1],
          latent_image: ["13", 0],
          start_at_step: 2,
          end_at_step: 10000,
          return_with_leftover_noise: "disable",
        },
      },
      "15": {
        class_type: "VAEDecode",
        inputs: {
          samples: ["14", 0],
          vae: ["5", 0],
        },
      },
      "16": {
        class_type: "CreateVideo",
        inputs: {
          images: ["15", 0],
          fps: 24.0,
        },
      },
      "17": {
        class_type: "SaveVideo",
        inputs: {
          video: ["16", 0],
          filename_prefix: "casanova/clipe",
          format: {
            format: "mp4",
            codec: {
              codec: "h264",
              encoding: {
                crf: 18,
              },
            },
          },
        },
      },
    },
    vinculos: {
      imagem: {
        no: "1",
        entrada: "image",
      },
      texto: {
        no: "10",
        entrada: "text",
      },
      quadros: {
        no: "12",
        entrada: "length",
      },
      largura: {
        no: "12",
        entrada: "width",
      },
      altura: {
        no: "12",
        entrada: "height",
      },
    },
    saida: "17",
    fps: 24,
    maxSegundos: 8,
  },
  transicao: {
    prompt: {
      "1": {
        class_type: "LoadImage",
        inputs: {
          image: "entrada.png",
        },
      },
      "2": {
        class_type: "UNETLoader",
        inputs: {
          unet_name: "wan2.2_i2v_high_noise_14B_fp8_scaled.safetensors",
          weight_dtype: "default",
        },
      },
      "3": {
        class_type: "UNETLoader",
        inputs: {
          unet_name: "wan2.2_i2v_low_noise_14B_fp8_scaled.safetensors",
          weight_dtype: "default",
        },
      },
      "4": {
        class_type: "CLIPLoader",
        inputs: {
          clip_name: "umt5_xxl_fp8_e4m3fn_scaled.safetensors",
          type: "wan",
          device: "default",
        },
      },
      "5": {
        class_type: "VAELoader",
        inputs: {
          vae_name: "wan_2.1_vae.safetensors",
        },
      },
      "6": {
        class_type: "LoraLoaderModelOnly",
        inputs: {
          model: ["2", 0],
          lora_name: "wan2.2_i2v_lightx2v_4steps_lora_v1_high_noise.safetensors",
          strength_model: 1.0,
        },
      },
      "7": {
        class_type: "LoraLoaderModelOnly",
        inputs: {
          model: ["3", 0],
          lora_name: "wan2.2_i2v_lightx2v_4steps_lora_v1_low_noise.safetensors",
          strength_model: 1.0,
        },
      },
      "8": {
        class_type: "ModelSamplingSD3",
        inputs: {
          model: ["6", 0],
          shift: 5.0,
        },
      },
      "9": {
        class_type: "ModelSamplingSD3",
        inputs: {
          model: ["7", 0],
          shift: 5.0,
        },
      },
      "10": {
        class_type: "CLIPTextEncode",
        inputs: {
          clip: ["4", 0],
          text: "Preserve architecture, slow stable camera motion.",
        },
      },
      "11": {
        class_type: "CLIPTextEncode",
        inputs: {
          clip: ["4", 0],
          text: "warping, flicker, changing windows, changing geometry, low quality, blurry, people, text, watermark, unstable camera, extra rooms",
        },
      },
      "12": {
        class_type: "WanFirstLastFrameToVideo",
        inputs: {
          positive: ["10", 0],
          negative: ["11", 0],
          vae: ["5", 0],
          width: 720,
          height: 1280,
          length: 121,
          batch_size: 1,
          start_image: ["1", 0],
          end_image: ["18", 0],
        },
      },
      "13": {
        class_type: "KSamplerAdvanced",
        inputs: {
          model: ["8", 0],
          add_noise: "enable",
          noise_seed: 314159,
          steps: 4,
          cfg: 1.0,
          sampler_name: "euler",
          scheduler: "simple",
          positive: ["12", 0],
          negative: ["12", 1],
          latent_image: ["12", 2],
          start_at_step: 0,
          end_at_step: 2,
          return_with_leftover_noise: "enable",
        },
      },
      "14": {
        class_type: "KSamplerAdvanced",
        inputs: {
          model: ["9", 0],
          add_noise: "disable",
          noise_seed: 0,
          steps: 4,
          cfg: 1.0,
          sampler_name: "euler",
          scheduler: "simple",
          positive: ["12", 0],
          negative: ["12", 1],
          latent_image: ["13", 0],
          start_at_step: 2,
          end_at_step: 10000,
          return_with_leftover_noise: "disable",
        },
      },
      "15": {
        class_type: "VAEDecode",
        inputs: {
          samples: ["14", 0],
          vae: ["5", 0],
        },
      },
      "16": {
        class_type: "CreateVideo",
        inputs: {
          images: ["15", 0],
          fps: 24.0,
        },
      },
      "17": {
        class_type: "SaveVideo",
        inputs: {
          video: ["16", 0],
          filename_prefix: "casanova/clipe",
          format: {
            format: "mp4",
            codec: {
              codec: "h264",
              encoding: {
                crf: 18,
              },
            },
          },
        },
      },
      "18": {
        class_type: "LoadImage",
        inputs: {
          image: "final.png",
        },
      },
    },
    vinculos: {
      imagem: {
        no: "1",
        entrada: "image",
      },
      texto: {
        no: "10",
        entrada: "text",
      },
      quadros: {
        no: "12",
        entrada: "length",
      },
      largura: {
        no: "12",
        entrada: "width",
      },
      altura: {
        no: "12",
        entrada: "height",
      },
      imagemFinal: {
        no: "18",
        entrada: "image",
      },
    },
    saida: "17",
    fps: 24,
    maxSegundos: 8,
  },
} as const;
