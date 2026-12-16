"""Offline graph construction. Extracted from the local engine without its network client."""
import re
from pathlib import PurePosixPath

JOB_ID = re.compile(r"^[0-9a-f]{32}$")
MODELS = {
    "base": ("checkpoints", "v1-5-pruned-emaonly-fp16.safetensors"),
    "clipVision": ("clip_vision", "CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors"),
    "ipAdapter": ("ipadapter", "ip-adapter-plus_sd15.safetensors"),
    "controlNet": ("controlnet", "control_v11p_sd15_canny_fp16.safetensors"),
    "personalLora": ("loras", "p3_style_step120_comfy.safetensors"),
}

def ensure(b,msg):
 if not b:raise ValueError(msg)

def input_name(value):
    if not isinstance(value,str) or not value or "\\" in value or "\x00" in value:
        raise ValueError("ComfyUI 输入文件名无效。")
    path=PurePosixPath(value)
    if path.is_absolute() or any(p in (".","..") for p in path.parts):
        raise ValueError("ComfyUI 输入文件名越界。")
    return value


def generation_graph(request, uploaded, job_id):
    """Construct only the allowlisted graph; uploaded filenames are not paths on host."""
    if not JOB_ID.fullmatch(job_id):
        raise ValueError("生成任务编号无效。")
    if set(uploaded)!=set(request["inputs"]):
        raise ValueError("上传文件与已验证来源不一致。")
    uploaded={k:input_name(v) for k,v in uploaded.items()}
    s=request["settings"]
    graph={
        "1":{"class_type":"CheckpointLoaderSimple","inputs":{"ckpt_name":MODELS["base"][1]}},
        "2":{"class_type":"CLIPTextEncode","inputs":{"text":request["prompt"],"clip":["1",1]}},
        "3":{"class_type":"CLIPTextEncode","inputs":{"text":request["negativePrompt"],"clip":["1",1]}},
        "4":{"class_type":"EmptyLatentImage","inputs":{"width":s["width"],"height":s["height"],"batch_size":1}},
    }
    latent=["4",0]
    if request["operation"]=="digitize":
        if "source" not in uploaded or "digitizeCanvas" not in uploaded or request["denoise"]!=0.35:
            raise ValueError("数字化路径缺少原画、派生画布或固定图生图强度。")
        del graph["4"]
        graph["21"]={"class_type":"LoadImage","inputs":{"image":uploaded["digitizeCanvas"]}}
        graph["22"]={"class_type":"VAEEncode","inputs":{"pixels":["21",0],"vae":["1",2]}}
        latent=["22",0]
    elif "digitizeCanvas" in uploaded or request["denoise"]!=1.0:
        raise ValueError("横纵及自由生成不使用数字化画布或图生图降噪参数。")
    model=["1",0]
    if request["entryMode"]=="sophia_style":
        graph["20"]={"class_type":"LoraLoaderModelOnly","inputs":{"model":model,"lora_name":MODELS["personalLora"][1],"strength_model":0.6}}
        model=["20",0]
    if "source" in uploaded:
        graph.update({
            "5":{"class_type":"LoadImage","inputs":{"image":uploaded["source"]}},
            "6":{"class_type":"PrepImageForClipVision","inputs":{"image":["5",0],"interpolation":"LANCZOS","crop_position":"pad","sharpening":0.0}},
            "7":{"class_type":"CLIPVisionLoader","inputs":{"clip_name":MODELS["clipVision"][1]}},
            "8":{"class_type":"IPAdapterModelLoader","inputs":{"ipadapter_file":MODELS["ipAdapter"][1]}},
            "9":{"class_type":"IPAdapterAdvanced","inputs":{"model":model,"ipadapter":["8",0],"image":["6",0],
                "weight":s["ipAdapterWeight"],"weight_type":s["ipAdapterMode"],"combine_embeds":"average", "start_at":0.0,
                "end_at":s["ipAdapterEnd"],"embeds_scaling":"V only","clip_vision":["7",0]}}})
        model=["9",0]
    positive,negative=["2",0],["3",0]
    if "guide" in uploaded and s["controlStrength"]>0:
        graph.update({
            "10":{"class_type":"LoadImage","inputs":{"image":uploaded["guide"]}},
            "11":{"class_type":"Canny","inputs":{"image":["10",0],"low_threshold":s["cannyLow"],"high_threshold":s["cannyHigh"]}},
            "12":{"class_type":"ControlNetLoader","inputs":{"control_net_name":MODELS["controlNet"][1]}},
            "13":{"class_type":"ControlNetApplyAdvanced","inputs":{"positive":positive,"negative":negative,"control_net":["12",0],
                "image":["11",0],"strength":s["controlStrength"],"start_percent":0.0,"end_percent":s["controlEnd"]}}})
        positive,negative=["13",0],["13",1]
    graph["14"]={"class_type":"KSampler","inputs":{"model":model,"seed":request["seed"],"steps":s["steps"],"cfg":s["cfg"],
        "sampler_name":"euler","scheduler":"normal","positive":positive,"negative":negative,"latent_image":latent,"denoise":request["denoise"]}}
    graph["15"]={"class_type":"VAEDecode","inputs":{"samples":["14",0],"vae":["1",2]}}
    graph["16"]={"class_type":"SaveImage","inputs":{"images":["15",0],"filename_prefix":"P3_WORKBENCH_GENERATION/"+job_id}}
    return graph
