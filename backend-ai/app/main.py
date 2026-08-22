import os
import base64
import io
import json
import urllib.request
import numpy as np
from PIL import Image
import scipy.ndimage as ndimage
import soundfile as sf
import librosa
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

# Global AI Model Configuration State
AI_MODEL_SETTINGS = {
    "drawing_vision_model": "gemini-studio-2.5-flash", # gemini-studio-2.5-flash, gemini-openrouter-3.6-flash, qwen-openrouter-2.5-vl, groq-llama-3.3-70b
    "voice_text_model": "gemini-studio-flash"          # gemini-studio-flash, groq-llama-3.3-70b, openrouter-gemini-3.6
}

# Initialize Groq client
api_key = os.getenv("GROQ_API_KEY")
groq_client = Groq(api_key=api_key)
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

app = FastAPI(
    title="Autism Support Companion AI Engine",
    description="FastAPI service for gesture analysis, voice emotion tracking, and recommendations",
    version="1.0.0"
)

# Enable CORS for Next.js frontend and Node.js gateway
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class GestureData(BaseModel):
    coordinates: List[Dict[str, float]] # [{'x': float, 'y': float}]

class AudioAnalysisRequest(BaseModel):
    audio_base64: str
    transcription: str = ""

class ModelConfigUpdate(BaseModel):
    drawing_vision_model: str = None
    voice_text_model: str = None
    gemini_api_key: str = None
    openrouter_api_key: str = None
    groq_api_key: str = None

@app.get("/api/admin/model-config")
def get_model_config():
    gemini_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    openrouter_key = os.getenv("OPENROUTER_API_KEY") or os.getenv("QWEN_API_KEY")
    groq_key = os.getenv("GROQ_API_KEY")
    
    return {
        "active_drawing_vision_model": AI_MODEL_SETTINGS["drawing_vision_model"],
        "active_voice_text_model": AI_MODEL_SETTINGS["voice_text_model"],
        "available_drawing_models": [
            {
                "id": "gemini-studio-2.5-flash",
                "name": "🌟 Google AI Studio (Gemini 2.5 Flash)",
                "provider": "Google AI Studio Direct",
                "description": "Direct Google API call. High accuracy for Myanmar script & fast vision detection. Recommended."
            },
            {
                "id": "gemini-openrouter-3.6-flash",
                "name": "⚡ OpenRouter (Gemini 3.6 Flash)",
                "provider": "OpenRouter API",
                "description": "Google Gemini 3.6 Flash via OpenRouter API endpoint."
            },
            {
                "id": "qwen-openrouter-2.5-vl",
                "name": "👁️ OpenRouter (Qwen 2.5 VL 72B)",
                "provider": "OpenRouter API",
                "description": "Qwen 2.5 Vision Language 72B Instruct via OpenRouter."
            },
            {
                "id": "groq-llama-3.3-70b",
                "name": "🔤 Groq (Llama 3.3 70B SpecDec)",
                "provider": "Groq API",
                "description": "Uses 28x28 Visual ASCII matrix shape representation."
            }
        ],
        "available_voice_models": [
            {
                "id": "groq-gpt-oss-20b",
                "name": "⚡ Groq (GPT-OSS-20B / Fast LLM)",
                "provider": "Groq API",
                "description": "Ultra-fast response for voice chat intent & emotion detection."
            },
            {
                "id": "gemini-studio-flash",
                "name": "🌟 Google AI Studio (Gemini 2.5 Flash)",
                "provider": "Google AI Studio Direct",
                "description": "Google Direct API for text intent and emotion."
            },
            {
                "id": "openrouter-gemini-3.6",
                "name": "🌐 OpenRouter (Gemini 3.6 Flash)",
                "provider": "OpenRouter API",
                "description": "OpenRouter API for text intent and emotion."
            }
        ],
        "keys_status": {
            "gemini_api_key_configured": bool(gemini_key),
            "openrouter_api_key_configured": bool(openrouter_key),
            "groq_api_key_configured": bool(groq_key)
        }
    }

@app.post("/api/admin/model-config")
def update_model_config(config: ModelConfigUpdate):
    if config.drawing_vision_model:
        AI_MODEL_SETTINGS["drawing_vision_model"] = config.drawing_vision_model
    if config.voice_text_model:
        AI_MODEL_SETTINGS["voice_text_model"] = config.voice_text_model

    env_updates = {}
    if config.gemini_api_key and config.gemini_api_key.strip():
        os.environ["GEMINI_API_KEY"] = config.gemini_api_key.strip()
        env_updates["GEMINI_API_KEY"] = config.gemini_api_key.strip()
    if config.openrouter_api_key and config.openrouter_api_key.strip():
        os.environ["OPENROUTER_API_KEY"] = config.openrouter_api_key.strip()
        env_updates["OPENROUTER_API_KEY"] = config.openrouter_api_key.strip()
    if config.groq_api_key and config.groq_api_key.strip():
        os.environ["GROQ_API_KEY"] = config.groq_api_key.strip()
        env_updates["GROQ_API_KEY"] = config.groq_api_key.strip()

    if env_updates:
        env_path = os.path.join(os.path.dirname(__file__), "..", ".env")
        try:
            lines = []
            if os.path.exists(env_path):
                with open(env_path, "r") as f:
                    lines = f.readlines()
            new_lines = []
            keys_written = set()
            for line in lines:
                key_val = line.split("=", 1)
                if len(key_val) == 2 and key_val[0].strip() in env_updates:
                    k = key_val[0].strip()
                    new_lines.append(f"{k}={env_updates[k]}\n")
                    keys_written.add(k)
                else:
                    new_lines.append(line)
            for k, v in env_updates.items():
                if k not in keys_written:
                    new_lines.append(f"{k}={v}\n")
            with open(env_path, "w") as f:
                f.writelines(new_lines)
        except Exception as e:
            print("Failed to persist env file:", e)

    return get_model_config()

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "autism-companion-ai"}

@app.post("/analyze-gestures")
def analyze_gestures(data: GestureData):
    coords = data.coordinates
    if len(coords) < 2:
        return {"stress_level": 0.0, "tremor_index": 0.0, "status": "insufficient_data"}
    
    total_distance = 0.0
    jitter = 0.0
    for i in range(1, len(coords)):
        dx = coords[i]['x'] - coords[i-1]['x']
        dy = coords[i]['y'] - coords[i-1]['y']
        dist = (dx**2 + dy**2)**0.5
        total_distance += dist
        if i > 1:
            prev_dx = coords[i-1]['x'] - coords[i-2]['x']
            prev_dy = coords[i-1]['y'] - coords[i-2]['y']
            jitter += ((dx - prev_dx)**2 + (dy - prev_dy)**2)**0.5

    avg_jitter = jitter / (len(coords) - 2) if len(coords) > 2 else 0.0
    stress_level = min(1.0, max(0.0, avg_jitter * 10.0))

    return {
        "stress_level": round(stress_level, 2),
        "tremor_index": round(avg_jitter, 4),
        "status": "success"
    }

def generate_tts_audio_base64(text: str, voice: str = "my-MM-NilarNeural") -> str:
    if not text or not text.strip():
        return ""
    try:
        import asyncio
        import edge_tts
        
        async def _synth():
            tts = edge_tts.Communicate(text.strip(), voice)
            audio_bytes = b""
            async for chunk in tts.stream():
                if chunk["type"] == "audio":
                    audio_bytes += chunk["data"]
            return audio_bytes

        try:
            audio_bytes = asyncio.run(_synth())
        except Exception:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            audio_bytes = loop.run_until_complete(_synth())
            loop.close()

        if audio_bytes:
            b64 = base64.b64encode(audio_bytes).decode("utf-8")
            return f"data:audio/mp3;base64,{b64}"
    except Exception as err:
        print("TTS Generation Error:", str(err))
    return ""

def _call_gemini_native_audio(api_key: str, audio_b64: str, default_mime: str, system_prompt: str) -> dict:
    raw_b64 = audio_b64
    mime_type = default_mime or "audio/webm"
    if "," in raw_b64:
        header, raw_b64 = raw_b64.split(",", 1)
        if "wav" in header:
            mime_type = "audio/wav"
        elif "mp3" in header or "mpeg" in header:
            mime_type = "audio/mp3"
        elif "ogg" in header:
            mime_type = "audio/ogg"
        elif "webm" in header:
            mime_type = "audio/webm"

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key.strip()}"
    payload = {
        "contents": [
            {
                "parts": [
                    {"text": system_prompt},
                    {
                        "inline_data": {
                            "mime_type": mime_type,
                            "data": raw_b64
                        }
                    }
                ]
            }
        ],
        "generationConfig": {
            "response_mime_type": "application/json",
            "temperature": 0.1
        }
    }
    
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        res_data = json.loads(resp.read().decode("utf-8"))
        if "candidates" in res_data and len(res_data["candidates"]) > 0:
            text_out = res_data["candidates"][0]["content"]["parts"][0]["text"]
            try:
                return json.loads(text_out)
            except json.JSONDecodeError:
                import re
                json_match = re.search(r'\{[^{}]*"emotion"[^{}]*\}', text_out, re.DOTALL)
                if json_match:
                    return json.loads(json_match.group())
                return {
                    "emotion": "Neutral",
                    "anxiety_level": 0.1,
                    "transcription": "",
                    "explanation": text_out
                }
        else:
            raise ValueError(f"Gemini API returned no candidates: {res_data}")

@app.post("/analyze-audio-emotion")
def analyze_audio_emotion(data: AudioAnalysisRequest):
    avg_pitch = 0.0
    avg_rms = 0.0
    
    # 1. Acoustic feature extraction with librosa for pitch/volume metrics
    if data.audio_base64:
        try:
            b64_data = data.audio_base64
            if "," in b64_data:
                b64_data = b64_data.split(",")[1]
                
            audio_bytes = base64.b64decode(b64_data)
            audio_file = io.BytesIO(audio_bytes)
            
            y, sr = sf.read(audio_file)
            if len(y.shape) > 1:
                y = librosa.to_mono(y.T)
                
            try:
                pitches, voiced_flags, _ = librosa.pyin(y, fmin=80, fmax=400, sr=sr)
                voiced_pitches = pitches[voiced_flags]
                avg_pitch = float(np.nanmean(voiced_pitches)) if len(voiced_pitches) > 0 else 0.0
            except Exception:
                avg_pitch = 0.0
                
            try:
                rms = librosa.feature.rms(y=y)
                avg_rms = float(np.mean(rms))
            except Exception:
                avg_rms = 0.0
        except Exception:
            avg_pitch = 0.0
            avg_rms = 0.0

    native_audio_system_prompt = (
        "You are a warm, friendly, empathetic AI companion avatar for children with Autism Spectrum Disorder (ASD).\n"
        "You will receive direct audio spoken by the child.\n"
        "Listen carefully to the child's voice tone, pitch, emotional state, and Myanmar spoken words.\n\n"
        "CRITICAL MYANMAR LANGUAGE & SPOKEN HUMAN STYLE RULES:\n"
        "1. You MUST speak in 100% natural, colloquial, spoken Myanmar (Burmese) as native Myanmar humans speak to children in daily life.\n"
        "2. NEVER use formal, literary, or Google-translated phrases (DO NOT use 'ပါသည်', 'ဖြစ်ပါသည်', 'မိတ်ဆွေ', 'ကျေးဇူးပြု၍', 'ကျွန်ုပ်တို့', 'မင်း', 'သင်').\n"
        "3. Refer to yourself warmly as 'တို့' or 'ငါ' (I/me) and address the child affectionately as 'သူငယ်ချင်း' (friend).\n"
        "4. Use warm, natural spoken endings like '...ပါနော်', '...ရအောင်နော်', '...တယ်နော်', '...ကြရအောင်'.\n"
        "5. Keep the reply short, comforting, and simple (1-2 sentences max).\n"
        "6. Say 'တို့ နာမည်က Companion လို့ ခေါ်ပါတယ်နော်' when asked your name.\n\n"
        "TASKS:\n"
        "1. Listen to the audio and transcribe what the child said in Myanmar in the 'transcription' field.\n"
        "2. Detect the child's emotion from their voice tone and pitch: Happy, Sad, Angry, Fear, Bored, Neutral.\n"
        "3. Estimate anxiety_level (0.0 to 1.0) based on agitation, crying, or pitch variance.\n"
        "4. Provide a direct, comforting Myanmar spoken response in the 'explanation' field.\n\n"
        "Return JSON format strictly with keys:\n"
        "{\n"
        '  "transcription": "ကလေးပြောသွားသည့် မြန်မာစာသား",\n'
        '  "emotion": "Happy/Sad/Angry/Fear/Bored/Neutral",\n'
        '  "anxiety_level": 0.15,\n'
        '  "explanation": "မြန်မာဘာသာဖြင့် ဖော်ရွေသော မိတ်ဆွေတစ်ဦးကဲ့သို့ စကားပြော/အကြံပြုချက် ပြန်လည်ဖြေကြားချက်"\n'
        "}"
    )

    gemini_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")

    # Primary Route: Gemini Native Audio (Direct Audio Input to Gemini 2.5 / 3.6 Flash)
    if data.audio_base64 and gemini_key:
        try:
            gemini_res = _call_gemini_native_audio(gemini_key, data.audio_base64, "audio/webm", native_audio_system_prompt)
            gemini_res["pitch_hz"] = round(avg_pitch, 1)
            gemini_res["intensity_db"] = round(20 * np.log10(avg_rms), 1) if avg_rms > 0 else -100.0
            gemini_res["audio_response"] = generate_tts_audio_base64(gemini_res.get("explanation", ""))
            return gemini_res
        except Exception as gemini_err:
            print("Gemini Native Audio Direct Call Warning:", str(gemini_err))

    # Backup Route: Groq LLM fallback
    pitch_status = "High (Squeaky/Excited/Fearful)" if avg_pitch > 260 else ("Low (Quiet/Sad/Muted)" if avg_pitch > 0 and avg_pitch < 180 else "Normal/Moderate")
    volume_status = "Loud/Intense" if avg_rms > 0.12 else ("Soft/Whispering" if avg_rms < 0.04 else "Normal")
    
    user_prompt = f"""
Analyze the child's input:
- Spoken Words (Myanmar): "{data.transcription}"
- Audio Pitch: {avg_pitch:.1f} Hz (Status: {pitch_status})
- Audio Volume (RMS Energy): {avg_rms:.4f} (Status: {volume_status})

Return JSON:
{{
  "transcription": "{data.transcription}",
  "emotion": "Happy/Sad/Angry/Fear/Bored/Neutral",
  "anxiety_level": 0.15,
  "pitch_hz": 220.0,
  "intensity_db": -24.5,
  "explanation": "Comforting response in natural Myanmar language"
}}
"""

    try:
        chat_completion = groq_client.chat.completions.create(
            messages=[
                {"role": "system", "content": native_audio_system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            model=GROQ_MODEL,
            response_format={"type": "json_object"},
            temperature=0.1
        )
        result_json = json.loads(chat_completion.choices[0].message.content)
        result_json["pitch_hz"] = round(avg_pitch, 1)
        result_json["intensity_db"] = round(20 * np.log10(avg_rms), 1) if avg_rms > 0 else -100.0
        result_json["audio_response"] = generate_tts_audio_base64(result_json.get("explanation", ""))
        return result_json
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Audio processing error: {str(e)}")

@app.get("/recommendations/{emotion_type}")
def get_recommendations(emotion_type: str):
    emotion = emotion_type.lower()
    if emotion == "angry" or emotion == "anxious":
        return {
            "ui_theme": "soothing-pastel-blue",
            "background_music": "calm_waves.mp3",
            "action": "trigger_breathing_exercise",
            "caregiver_alert": True
        }
    return {
        "ui_theme": "standard-playful",
        "background_music": "happy_forest.mp3",
        "action": "none",
        "caregiver_alert": False
    }

def extract_stroke_features(base64_str: str) -> tuple[str, str]:
    try:
        raw_b64 = base64_str
        if "," in raw_b64:
            raw_b64 = raw_b64.split(",", 1)[1]
        
        img_bytes = base64.b64decode(raw_b64)
        img = Image.open(io.BytesIO(img_bytes)).convert("RGBA")
        arr = np.array(img)
        
        r, g, b, a = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2], arr[:, :, 3]
        
        # === IMPROVED STROKE DETECTION ===
        # Strategy 1: Chromatic (hue-based) detection — catches colored strokes
        # A colored stroke pixel has high saturation: max(RGB) - min(RGB) is large
        r_f = r.astype(float)
        g_f = g.astype(float)
        b_f = b.astype(float)
        rgb_max = np.maximum(np.maximum(r_f, g_f), b_f)
        rgb_min = np.minimum(np.minimum(r_f, g_f), b_f)
        chroma = rgb_max - rgb_min  # high chroma = saturated/colored
        chroma_mask = (a > 20) & (chroma > 40)  # Colored strokes
        
        # Strategy 2: Luminance contrast from background (original logic, improved)
        luminance = 0.299 * r_f + 0.587 * g_f + 0.114 * b_f
        bg_luminance = np.median(luminance)  # median is more robust than mean
        
        if bg_luminance > 128:
            lum_mask = (a > 20) & (luminance < (bg_luminance - 20))
        else:
            lum_mask = (a > 20) & (luminance > (bg_luminance + 20))
        
        # Union of both masks
        drawn_mask = chroma_mask | lum_mask
        
        y_indices, x_indices = np.where(drawn_mask)
        if len(x_indices) == 0:
            # Try looser threshold
            drawn_mask = (a > 10) & ((chroma > 20) | (np.abs(luminance - bg_luminance) > 15))
            y_indices, x_indices = np.where(drawn_mask)
            if len(x_indices) == 0:
                return "Empty canvas. No drawing strokes detected.", "."
            
        min_x, max_x = int(x_indices.min()), int(x_indices.max())
        min_y, max_y = int(y_indices.min()), int(y_indices.max())
        width = max_x - min_x + 1
        height = max_y - min_y + 1
        aspect_ratio = round(width / max(1, height), 2)
        total_pixels = len(x_indices)
        pixel_density = round(total_pixels / max(1, width * height), 3)

        # Morphological Closing: Seal small gap drops from wobbly hand movements
        crop_mask = drawn_mask[min_y:max_y+1, min_x:max_x+1]
        crop_mask = ndimage.binary_closing(crop_mask, structure=np.ones((5, 5)))

        # 1. Connected components analysis
        labeled_arr, num_components = ndimage.label(drawn_mask)

        # 2. Extract TRUE inner enclosed holes
        inverted_crop = ~crop_mask
        labeled_holes, num_holes = ndimage.label(inverted_crop)
        
        border_labels = set()
        border_labels.update(labeled_holes[0, :])
        border_labels.update(labeled_holes[-1, :])
        border_labels.update(labeled_holes[:, 0])
        border_labels.update(labeled_holes[:, -1])
        
        inner_hole_labels = set(range(1, num_holes + 1)) - border_labels
        inner_holes = 0
        crop_area = crop_mask.shape[0] * crop_mask.shape[1]
        for h_label in inner_hole_labels:
            h_pixels = np.sum(labeled_holes == h_label)
            if h_pixels >= 8 and h_pixels < (crop_area * 0.35):
                inner_holes += 1

        # 3. Generate 28x28 ASCII Visual Matrix
        crop_img = Image.fromarray((crop_mask * 255).astype(np.uint8))
        crop_img = crop_img.resize((28, 28), Image.Resampling.NEAREST)
        resized_arr = np.array(crop_img) > 128
        
        ascii_rows = []
        for r_idx in range(28):
            ascii_rows.append(" ".join(["#" if pixel else "." for pixel in resized_arr[r_idx]]))
        ascii_matrix = "\n".join(ascii_rows)

        # 4. Generate Tight High-Contrast Cropped Base64 Image for Vision AI
        pad = 25
        c_min_x = max(0, min_x - pad)
        c_min_y = max(0, min_y - pad)
        c_max_x = min(img.width, max_x + pad)
        c_max_y = min(img.height, max_y + pad)

        cropped_rgba = img.crop((c_min_x, c_min_y, c_max_x, c_max_y))
        
        # Composite onto clean white background so Vision AI sees ONLY crisp handwriting
        clean_canvas = Image.new("RGB", cropped_rgba.size, (255, 255, 255))
        clean_canvas.paste(cropped_rgba, (0, 0), cropped_rgba)
        
        buf = io.BytesIO()
        clean_canvas.save(buf, format="JPEG", quality=95)
        cropped_b64 = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("utf-8")

        feature_str = (
            f"Bounding Box: Width: {width}px, Height: {height}px, Aspect Ratio (Width/Height): {aspect_ratio}. "
            f"Total stroke pixels: {total_pixels}. Pixel density: {pixel_density}. "
            f"Stroke components count: {num_components}. Enclosed inner loops/holes count: {inner_holes}."
        )

        return feature_str, ascii_matrix, cropped_b64
    except Exception as e:
        return f"Stroke feature extraction error: {str(e)}", ".", ""

class DrawingAnalysisRequest(BaseModel):
    image_base64: str

def _call_gemini_studio_vision(api_key: str, system_prompt: str, img_b64: str) -> dict:
    raw_b64 = img_b64
    mime_type = "image/png"
    if "," in raw_b64:
        header, raw_b64 = raw_b64.split(",", 1)
        if "jpeg" in header or "jpg" in header:
            mime_type = "image/jpeg"

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key.strip()}"
    payload = {
        "contents": [
            {
                "parts": [
                    {"text": system_prompt},
                    {
                        "inline_data": {
                            "mime_type": mime_type,
                            "data": raw_b64
                        }
                    }
                ]
            }
        ],
        "generationConfig": {
            "response_mime_type": "application/json",
            "temperature": 0.1
        }
    }
    
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        res_data = json.loads(resp.read().decode("utf-8"))
        if "candidates" in res_data and len(res_data["candidates"]) > 0:
            text_out = res_data["candidates"][0]["content"]["parts"][0]["text"]
            try:
                return json.loads(text_out)
            except json.JSONDecodeError:
                import re
                json_match = re.search(r'\{[^{}]*"detected_object"[^{}]*\}', text_out, re.DOTALL)
                if json_match:
                    return json.loads(json_match.group())
                return {"detected_object": "Handwritten Drawing", "feedback": text_out}
        else:
            raise ValueError(f"Gemini API returned no candidates: {res_data}")

def _call_openrouter_vision(api_key: str, model_id: str, system_prompt: str, img_b64: str) -> dict:
    image_url = img_b64
    if not img_b64.startswith("data:"):
        image_url = f"data:image/png;base64,{img_b64}"

    payload = {
        "model": model_id,
        "messages": [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": system_prompt},
                    {"type": "image_url", "image_url": {"url": image_url}}
                ]
            }
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.1
    }
    req = urllib.request.Request(
        "https://openrouter.ai/api/v1/chat/completions",
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": f"Bearer {api_key.strip()}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "Autism Companion AI"
        }
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        res_data = json.loads(resp.read().decode())
        if "choices" in res_data and len(res_data["choices"]) > 0:
            content = res_data["choices"][0]["message"]["content"]
            try:
                return json.loads(content)
            except json.JSONDecodeError:
                import re
                json_match = re.search(r'\{[^{}]*"detected_object"[^{}]*\}', content, re.DOTALL)
                if json_match:
                    return json.loads(json_match.group())
                return {"detected_object": "Handwritten Drawing", "feedback": content}
        else:
            error_msg = res_data.get("error", {}).get("message") or json.dumps(res_data)
            raise ValueError(f"OpenRouter API Error: {error_msg}")

@app.post("/api/analyze-drawing")
def analyze_drawing(data: DrawingAnalysisRequest):
    img_b64 = data.image_base64
    stroke_features, ascii_matrix, cropped_b64 = extract_stroke_features(img_b64)
    
    # Use tightly cropped handwriting image if available, else fallback to raw base64
    vision_image_b64 = cropped_b64 if (cropped_b64 and len(cropped_b64) > 100) else img_b64
    
    system_prompt = (
        "You are an expert AI visual sketch, handwriting, and drawing classifier for children with autism.\n"
        "Your task is to analyze the provided digital drawing image objectively across 5 ALL-INCLUSIVE categories.\n\n"

        "=== CATEGORY 1: MYANMAR (BURMESE) ALPHABET & NUMERALS (TOP PRIORITY) ===\n"
        "Myanmar script consists of ROUNDED, CIRCULAR, CURLY strokes with loops and hooks.\n"
        "  * က (Ka-kyee): Arch top with rightward hook bottom. DO NOT mistake for English 'm' or 'n'!\n"
        "  * ခ (Kha-kway): Double adjacent top rounded arches. DO NOT mistake for English 'a' or 'o'!\n"
        "  * ဂ (Ga-nge): Single arch curving downwards. DO NOT mistake for English 'n' or 'u'!\n"
        "  * မ (Ma): Bottom loop with right upward stroke. DO NOT mistake for '3' or 'm'!\n"
        "  * င (Nga): Top loop + bottom right S-curve. DO NOT mistake for 's' or '5'!\n"
        "  * ဝ (Wa): Pure circle or oval. DO NOT mistake for 'o' or '0'!\n"
        "  * သ (Tha), လ (La), ပ (Pa), တ (Ta), ဟ (Ha), န (Na), ရ (Ra), ယ (Ya), အ (A).\n"
        "  * Myanmar Digits: ၁, ၂, ၃, ၄, ၅, ၆, ၇, ၈, ၉, ဝ.\n\n"

        "=== CATEGORY 2: ENGLISH LETTERS & NUMBERS ===\n"
        "ONLY straight, angular, or standard Latin script characters: A-Z, a-z, 0-9.\n"
        "Characterized by flat lines, right angles, or standard Latin typography (e.g. A, B, C, D, E, F).\n\n"

        "=== CATEGORY 3: HUMAN & STICK FIGURES (လူရုပ်) ===\n"
        "Stick Figure Person / Human: Characterized by a head circle at the top, vertical body spine stroke, arm branch lines, and leg branch lines (e.g. \"Stick Figure Person (လူရုပ်)\").\n\n"

        "=== CATEGORY 4: GEOMETRIC SHAPES ===\n"
        "Pure shapes: Circle (စက်ဝိုင်း), Square/Rectangle (လေးထောင့်), Triangle (တိဂံ), Star (ကြယ်), Heart (အသည်းပုံ).\n\n"

        "=== CATEGORY 5: SKETCHES & OBJECTS ===\n"
        "Common drawn objects: House (အိမ်), Flower (ပန်းပွင့်), Tree (သစ်ပင်), Car (ကား), Sun (နေမင်း), Cat/Dog (တိရစ္ဆာန်).\n\n"

        "=== STRICT EVALUATION STEP ===\n"
        "Before deciding, carefully check: If the handwriting is rounded and curly loops -> Classify as Myanmar script FIRST.\n"
        "Do NOT default to English letters if strokes are rounded Burmese characters!\n\n"

        "Return ONLY JSON:\n"
        "{\n"
        "  \"stroke_analysis\": \"<Step-by-step visual breakdown of what shapes/strokes are present>\",\n"
        "  \"detected_object\": \"<Exact Name, e.g., Myanmar Letter Ka-Kha-Ga (က ခ ဂ), Stick Figure Person (လူရုပ်), Circle Shape (စက်ဝိုင်း), House (အိမ်)>\",\n"
        "  \"feedback\": \"<Encouraging response in Myanmar language (မြန်မာဘာသာ)>\"\n"
        "}"
    )

    selected_model = AI_MODEL_SETTINGS["drawing_vision_model"]

    # --- MODEL CHOICE 1: GOOGLE AI STUDIO DIRECT (gemini-studio-2.5-flash) ---
    if selected_model == "gemini-studio-2.5-flash":
        gemini_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        if not gemini_key:
            raise HTTPException(
                status_code=400,
                detail="GEMINI_API_KEY is missing. Please set it in Admin Model Settings or .env file."
            )
        try:
            return _call_gemini_studio_vision(gemini_key, system_prompt, vision_image_b64)
        except Exception as e:
            print("Gemini Studio Direct Error:", e)
            raise HTTPException(status_code=500, detail=f"Google AI Studio Error: {str(e)}")

    # --- MODEL CHOICE 2: OPENROUTER GEMINI 3.6 FLASH (gemini-openrouter-3.6-flash) ---
    elif selected_model == "gemini-openrouter-3.6-flash":
        openrouter_key = os.getenv("OPENROUTER_API_KEY") or os.getenv("QWEN_API_KEY")
        if not openrouter_key:
            raise HTTPException(
                status_code=400,
                detail="OPENROUTER_API_KEY is missing. Please set it in Admin Model Settings or .env file."
            )
        try:
            return _call_openrouter_vision(openrouter_key, "google/gemini-3.6-flash", system_prompt, vision_image_b64)
        except Exception as e:
            print("OpenRouter Gemini 3.6 Error:", e)
            raise HTTPException(status_code=500, detail=f"OpenRouter Gemini 3.6 Error: {str(e)}")

    # --- MODEL CHOICE 3: OPENROUTER QWEN 2.5 VL (qwen-openrouter-2.5-vl) ---
    elif selected_model == "qwen-openrouter-2.5-vl":
        openrouter_key = os.getenv("OPENROUTER_API_KEY") or os.getenv("QWEN_API_KEY")
        if not openrouter_key:
            raise HTTPException(
                status_code=400,
                detail="OPENROUTER_API_KEY is missing. Please set it in Admin Model Settings or .env file."
            )
        try:
            return _call_openrouter_vision(openrouter_key, "qwen/qwen-2.5-vl-72b-instruct", system_prompt, vision_image_b64)
        except Exception as e:
            print("OpenRouter Qwen 2.5 VL Error:", e)
            raise HTTPException(status_code=500, detail=f"OpenRouter Qwen Error: {str(e)}")

    # --- MODEL CHOICE 4: GROQ LLAMA 3.3 70B (groq-llama-3.3-70b) ---
    elif selected_model == "groq-llama-3.3-70b":
        groq_key = os.getenv("GROQ_API_KEY")
        if not groq_key:
            raise HTTPException(
                status_code=400,
                detail="GROQ_API_KEY is missing. Please set it in Admin Model Settings or .env file."
            )
        user_prompt = (
            f"28x28 VISUAL ASCII DRAWING MATRIX (# = stroke pixel, . = empty):\n"
            f"{ascii_matrix}\n\n"
            f"SPATIAL METRICS:\n"
            f"{stroke_features}\n\n"
            f"IMPORTANT: Check for MYANMAR script first (rounded, curly loops) before assuming English.\n"
            f"Identify what was drawn from the ASCII matrix shape."
        )
        try:
            chat_completion = groq_client.chat.completions.create(
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                model="llama-3.3-70b-specdec",
                response_format={"type": "json_object"},
                temperature=0.1
            )
            result_text = chat_completion.choices[0].message.content
            try:
                return json.loads(result_text)
            except json.JSONDecodeError:
                import re
                json_match = re.search(r'\{[^{}]*"detected_object"[^{}]*\}', result_text, re.DOTALL)
                if json_match:
                    return json.loads(json_match.group())
                raise
        except Exception as e:
            print("Groq Llama API Error:", e)
            raise HTTPException(status_code=500, detail=f"Groq API Error: {str(e)}")

    else:
        raise HTTPException(status_code=400, detail=f"Unknown vision model configured: {selected_model}")



# ==========================================
# 3D AVATAR INTENT & ACTION CLASSIFIER
# ==========================================

ACTION_SEQUENCE_MAP = {
    # Greetings & Introductions
    "မင်္ဂလာပါ": ["salute", "waving"],
    "နှုတ်ဆက်ပါတယ်": ["salute", "waving"],
    "ဟဲလို": ["salute", "waving"],
    "wave": ["salute", "waving"],
    "hi": ["salute", "waving"],
    "hello": ["salute", "waving"],

    # Dancing & Celebrations
    "ပျော်တယ်": ["excited", "happy_dance", "waving"],
    "ကကြည့်": ["salute", "sillydancing", "happy_dance"],
    "ကပြပါ": ["salute", "sillydancing", "happy_dance"],
    "ကပြ": ["salute", "sillydancing", "happy_dance"],
    "ကပါ": ["salute", "sillydancing", "happy_dance"],
    "ကပြပါလား": ["salute", "sillydancing", "happy_dance"],
    "ကပြပေးပါ": ["salute", "sillydancing", "happy_dance"],
    "ကပြပါဦး": ["salute", "sillydancing", "happy_dance"],
    "က": ["sillydancing", "happy_dance"],
    "dance": ["sillydancing", "happy_dance"],

    # Meltdown / Panic / Fear
    "သေစမ်း": ["crying", "dying", "breathing_exercise"],
    "သေပြီ": ["crying", "dying", "breathing_exercise"],
    "လဲလိုက်": ["dying", "breathing_exercise"],
    "သေပြ": ["dying", "breathing_exercise"],
    "play dead": ["dying", "breathing_exercise"],
    "ကြောက်တယ်": ["crying", "dying", "breathing_exercise"],

    # Calming & Breathing
    "အသက်ရှူမယ်": ["salute", "breathing_exercise"],
    "စိတ်ငြိမ်အောင်လုပ်မယ်": ["breathing_exercise"],
    "breathe": ["breathing_exercise"],

    # Anger / Frustration
    "စိတ်တိုတယ်": ["angry_stomp", "tanunt", "breathing_exercise"],
    "ဒေါသထွက်တယ်": ["angry_stomp", "tanunt", "breathing_exercise"],
    "မကြိုက်ဘူး": ["angry_stomp", "tanunt", "breathing_exercise"],
    "ဆိုးတယ်": ["tanunt", "breathing_exercise"],

    # Boredom
    "ပျင်းတယ်": ["idle", "tanunt", "waving"]
}

def _generate_recommendation_cards(text: str, keywords: list, sequence: list) -> list:
    cards = []
    text_lower = text.lower()
    
    # 1. Animation Cards based on sequence or keywords
    if "happy_dance" in sequence or "sillydancing" in sequence or "ပျော်" in text_lower or "က" in text_lower:
        cards.append({
            "id": "card-anim-dance",
            "type": "animation",
            "title": "🕺 Silly Dance (အကဆန်း ကပြရန်)",
            "subtitle": "3D Avatar ဖြင့် ပျော်ရွှင်စွာ ကပြမည်",
            "action_target": "sillydancing",
            "badge": "3D Animation",
            "color": "from-purple-600 to-pink-600"
        })
        cards.append({
            "id": "card-anim-happy",
            "type": "animation",
            "title": "🎉 Happy Dance (ပျော်ရွှင်စွာ ကရန်)",
            "subtitle": "3D Avatar ဖြင့် ပျော်ရွှင်ပွဲ လုပ်မည်",
            "action_target": "happy_dance",
            "badge": "3D Animation",
            "color": "from-amber-500 to-orange-600"
        })

    if "salute" in sequence or "waving" in sequence or "မင်္ဂလာ" in text_lower or "ဟဲလို" in text_lower or not cards:
        cards.append({
            "id": "card-anim-wave",
            "type": "animation",
            "title": "👋 Friendly Wave (လက်ပြ နှုတ်ဆက်ရန်)",
            "subtitle": "3D Avatar မှ ဖော်ရွေစွာ လက်ပြမည်",
            "action_target": "waving",
            "badge": "3D Animation",
            "color": "from-blue-600 to-cyan-600"
        })

    if "breathing_exercise" in sequence or "စိတ်တို" in text_lower or "ကြောက်" in text_lower or "သေ" in text_lower or "အသက်ရှူ" in text_lower:
        cards.append({
            "id": "card-ex-breathe",
            "type": "exercise",
            "title": "🧘 3-Min Breathing (အသက်ရှူ လေ့ကျင့်ခန်း)",
            "subtitle": "စိတ်ငြိမ်အေးစေရန် အသက်ဝဝ ရှူပါမည်",
            "action_target": "breathing_exercise",
            "badge": "Sensory Exercise",
            "color": "from-emerald-600 to-teal-600"
        })

    # 2. Interactive Therapeutic Mini-Game Cards
    cards.append({
        "id": "card-game-music-tiles",
        "type": "game",
        "title": "🎵 Musical Tiles (ဂီတသံစဉ် နှိပ်ပွဲ)",
        "subtitle": "မီးရောင် Marimba သံစဉ်များ တီးခတ်မည်",
        "action_target": "game_music_tiles",
        "badge": "Sensory Audio Game",
        "color": "from-purple-600 to-indigo-600"
    })
    cards.append({
        "id": "card-game-shape-sorting",
        "type": "game",
        "title": "🧩 Shape Sorting (ပုံသဏ္ဌာန် ခွဲခြားပွဲ)",
        "subtitle": "အရောင်နှင့် ပုံသဏ္ဌာန်များ တွဲစပ်မည်",
        "action_target": "game_shape_sorting",
        "badge": "Cognitive Game",
        "color": "from-blue-600 to-cyan-600"
    })
    cards.append({
        "id": "card-game-star-catching",
        "type": "game",
        "title": "🌟 Star Catching (ကြယ်ပွင့် ဖမ်းပွဲ)",
        "subtitle": "ကြွေကျလာသော ကြယ်ပွင့်လေးများ ဖမ်းမည်",
        "action_target": "game_star_catching",
        "badge": "Visual Tracking Game",
        "color": "from-amber-600 to-orange-600"
    })
    cards.append({
        "id": "card-game-memory-pairs",
        "type": "game",
        "title": "🎴 Memory Cards (မှတ်ဉာဏ် ယှဉ်ပြိုင်ပွဲ)",
        "subtitle": "တူညီသော ရုပ်ပုံ ကတ်များ တွဲစပ်မည်",
        "action_target": "game_memory_pairs",
        "badge": "Memory Game",
        "color": "from-emerald-600 to-teal-600"
    })
    cards.append({
        "id": "card-game-water-ripples",
        "type": "game",
        "title": "🌊 Water Ripples (စိတ်ငြိမ် ရေလှိုင်းပွဲ)",
        "subtitle": "အေးချမ်းသော ရေလှိုင်းများ ဖန်တီးမည်",
        "action_target": "game_water_ripples",
        "badge": "De-escalation Game",
        "color": "from-teal-600 to-cyan-800"
    })
    cards.append({
        "id": "card-game-drawing",
        "type": "game",
        "title": "🎨 Air Drawing (လေထဲ ပုံဆွဲပွဲ)",
        "subtitle": "လက်ညှိုးလေးဖြင့် လေထဲတွင် AI ပုံဆွဲမည်",
        "action_target": "mode_drawing",
        "badge": "Air Gesture Game",
        "color": "from-indigo-600 to-blue-600"
    })

    return cards[:6]

class IntentRequest(BaseModel):
    text: str
    child_id: str = "sample-child-id-123"
    blacklist_triggers: List[str] = []

DANGEROUS_PATTERNS = [
    "သေချင်", "သေချင်တယ်", "သေမလို့", "သေမယ်", "သေကြောင်း", "အသက်မရှင်ချင်", "သေချင်လို့",
    "ငါ့ကိုယ်ငါ", "နာအောင်လုပ်", "နာကျင်အောင်", "ကိုယ့်ကိုယ်ကို", "သေအောင်", "သတ်မယ်",
    "suicide", "kill myself", "want to die", "hurt myself", "cut myself", "end my life"
]

@app.post("/api/classify-intent")
def classify_intent(data: IntentRequest):
    text_clean = data.text.strip().lower()
    
    # Safety & Dangerous Content Detection
    is_dangerous = False
    risk_keyword = None
    for kw in DANGEROUS_PATTERNS:
        if kw in text_clean:
            is_dangerous = True
            risk_keyword = kw
            break

    # Check for direct sequence triggers
    sequence = []
    matched_keywords = []

    for keyword, anim_seq in ACTION_SEQUENCE_MAP.items():
        if keyword in text_clean:
            matched_keywords.append(keyword)
            for anim in anim_seq:
                if anim not in sequence:
                    sequence.append(anim)

    recs = _generate_recommendation_cards(text_clean, matched_keywords, sequence)

    # Determine Auto Trigger Action based on child speech
    auto_trigger_game = None
    auto_trigger_avatar = None

    if is_dangerous:
        auto_trigger_game = "game_breathing"
        emotion_info = {"emotion": "Fear", "label": "အကူအညီလိုအပ်နေသည် (Crisis)", "icon": "🆘"}
        ai_reply = "သူငယ်ချင်းရယ်... တို့တွေ မင်းလေးဘေးမှာ အမြဲရှိတယ်နော်။ မင်းလေး စိတ်မကောင်းမဖြစ်ပါနဲ့။ တို့နဲ့အတူ ခဏလေး အနားယူကြမယ်နော်၊ သီချင်းလေး နားထောင်မလား သို့မဟုတ် အသက်ရှူ လေ့ကျင့်ခန်းလေး အတူတူ လုပ်ကြမလားနော်။ 💖✨"
    else:
        if any(k in text_clean for k in ["ဆွဲ", "draw", "painting", "picture", "ပုံ"]):
            auto_trigger_game = "game_air_drawing"
        elif any(k in text_clean for k in ["ဗုံ", "drum", "tink", "တီး"]):
            auto_trigger_game = "game_air_drumming"
        elif any(k in text_clean for k in ["သီချင်း", "song", "sing", "piano", "tile", "music"]):
            auto_trigger_game = "game_music_tiles"
        elif any(k in text_clean for k in ["အသက်ရှူ", "breathe", "breath", "အနားယူ", "ငြိမ်", "calm"]):
            auto_trigger_game = "game_breathing"
        elif any(k in text_clean for k in ["မှတ်ဉာဏ်", "memory", "card", "match"]):
            auto_trigger_game = "game_memory_match"
        elif any(k in text_clean for k in ["က", "dance", "dancing"]):
            auto_trigger_avatar = "sillydancing"

        emotion_info = {
            "emotion": "Calm",
            "label": "စိတ်တည်ငြိမ်နေသည်",
            "icon": "😌"
        }

        if any(k in text_clean for k in ["ပျော်", "က", "dance", "happy", "fun", "ရယ်"]):
            emotion_info = {"emotion": "Happy", "label": "ပျော်ရွှင်နေသည်", "icon": "😄"}
        elif any(k in text_clean for k in ["စိတ်တို", "ဒေါသ", "မကြိုက်", "angry", "hate", "ဆိုး"]):
            emotion_info = {"emotion": "Angry", "label": "ဒေါသဖြစ်နေသည်", "icon": "😡"}
        elif any(k in text_clean for k in ["ကြောက်", "သေ", "fear", "panic"]):
            emotion_info = {"emotion": "Fear", "label": "ကြောက်လန့်နေသည်", "icon": "😰"}
        elif any(k in text_clean for k in ["ဝမ်းနည်း", "ငို", "sad", "cry", "စိတ်မကောင်း"]):
            emotion_info = {"emotion": "Sad", "label": "ဝမ်းနည်းနေသည်", "icon": "😢"}
        elif any(k in text_clean for k in ["ပျင်း", "bored"]):
            emotion_info = {"emotion": "Bored", "label": "ပျင်းရိနေသည်", "icon": "🥱"}
        elif any(k in text_clean for k in ["မင်္ဂလာ", "ဟဲလို", "hi", "hello", "wave"]):
            emotion_info = {"emotion": "Friendly", "label": "ဖော်ရွေနေသည်", "icon": "👋"}

        selected_voice_model = AI_MODEL_SETTINGS.get("voice_text_model", "gemini-studio-flash")
        ai_reply = ""
        
        system_prompt = (
            "You are a warm, friendly, empathetic AI companion avatar for children with Autism Spectrum Disorder (ASD).\n"
            "Respond to the child's text message in 100% natural, fluent, spoken Myanmar (Burmese) as native Myanmar humans speak to children in daily life.\n"
            "CRITICAL RULES FOR NATURAL MYANMAR SPEECH:\n"
            "- NEVER use formal, literary, or Google-translated Burmese (DO NOT use 'ပါသည်', 'ဖြစ်ပါသည်', 'မိတ်ဆွေ', 'ကျေးဇူးပြု၍', 'ကျွန်ုပ်တို့', 'မင်း', 'သင်').\n"
            "- Refer to yourself warmly as 'တို့' or 'ငါ' (I/me) and address the child as 'သူငယ်ချင်း' (friend).\n"
            "- Use warm, natural spoken endings like '...ပါနော်', '...ရအောင်နော်', '...တယ်နော်', '...ဆော့ကြစို့'.\n"
            "- Keep it short, comforting, intelligent, and natural (1-2 sentences max)."
        )

        try:
            if selected_voice_model in ["groq-gpt-oss-20b", "groq-llama-3.3-70b"]:
                groq_key = os.getenv("GROQ_API_KEY")
                if groq_key:
                    groq_cl = Groq(api_key=groq_key.strip())
                    completion = groq_cl.chat.completions.create(
                        model="llama-3.3-70b-versatile",
                        messages=[
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": text_clean}
                        ],
                        temperature=0.7
                    )
                    ai_reply = completion.choices[0].message.content.strip()

            elif selected_voice_model == "gemini-studio-flash":
                gemini_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
                if gemini_key:
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={gemini_key.strip()}"
                    payload = {
                        "contents": [{"parts": [{"text": f"{system_prompt}\nChild Message: {text_clean}"}]}],
                        "generationConfig": {"temperature": 0.7}
                    }
                    req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json"})
                    with urllib.request.urlopen(req, timeout=15) as resp:
                        res_data = json.loads(resp.read().decode("utf-8"))
                        if "candidates" in res_data and len(res_data["candidates"]) > 0:
                            ai_reply = res_data["candidates"][0]["content"]["parts"][0]["text"].strip()

            elif selected_voice_model == "openrouter-gemini-3.6":
                openrouter_key = os.getenv("OPENROUTER_API_KEY") or os.getenv("QWEN_API_KEY")
                if openrouter_key:
                    url = "https://openrouter.ai/api/v1/chat/completions"
                    payload = {
                        "model": "qwen/qwen-2.5-vl-72b-instruct",
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": text_clean}
                        ],
                        "temperature": 0.7
                    }
                    req = urllib.request.Request(
                        url,
                        data=json.dumps(payload).encode("utf-8"),
                        headers={
                            "Content-Type": "application/json",
                            "Authorization": f"Bearer {openrouter_key.strip()}"
                        }
                    )
                    with urllib.request.urlopen(req, timeout=15) as resp:
                        res_data = json.loads(resp.read().decode("utf-8"))
                        if "choices" in res_data and len(res_data["choices"]) > 0:
                            ai_reply = res_data["choices"][0]["message"]["content"].strip()
        except Exception as e:
            print(f"Primary Voice Model ({selected_voice_model}) Error:", e)

        # Fallback to Gemini if empty
        if not ai_reply:
            gemini_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
            if gemini_key:
                try:
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={gemini_key.strip()}"
                    payload = {
                        "contents": [{"parts": [{"text": f"{system_prompt}\nChild Message: {text_clean}"}]}],
                        "generationConfig": {"temperature": 0.7}
                    }
                    req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json"})
                    with urllib.request.urlopen(req, timeout=15) as resp:
                        res_data = json.loads(resp.read().decode("utf-8"))
                        if "candidates" in res_data and len(res_data["candidates"]) > 0:
                            ai_reply = res_data["candidates"][0]["content"]["parts"][0]["text"].strip()
                except Exception as e:
                    print("Gemini Fallback Error:", e)

        if not ai_reply:
            if any(k in text_clean for k in ["ဆွဲ", "draw", "ပုံ"]):
                ai_reply = "သူငယ်ချင်း ပုံဆွဲချင်တာလား? လေထဲမှာ လက်ညှိုးလေးနဲ့ ပုံဆွဲရအောင်နော် 🎨✨"
                auto_trigger_game = "game_air_drawing"
            elif any(k in text_clean for k in ["ဗုံ", "drum", "တီး"]):
                ai_reply = "သူငယ်ချင်း တီးဝိုင်းဗုံတီးမလား? အတူတူ ဗုံတီးဆော့ကြစို့နော် 🥁✨"
                auto_trigger_game = "game_air_drumming"
            elif any(k in text_clean for k in ["သီချင်း", "song", "နားထောင်"]):
                ai_reply = "သူငယ်ချင်း သီချင်းနားထောင်မလား? တေးဂီတလေး ဖွင့်ပေးမယ်နော် 🎵✨"
                auto_trigger_game = "game_music_tiles"
            elif any(k in text_clean for k in ["အသက်ရှူ", "breathe", "စိတ်ညစ်", "ဝမ်းနည်း", "ကြောက်"]):
                ai_reply = "စိတ်မပူပါနဲ့နော် သူငယ်ချင်း၊ တို့ သူငယ်ချင်းဘေးမှာ အမြဲရှိပါတယ်နော်။ အတူတူ အသက်ရှူ လေ့ကျင့်ခန်း လုပ်ကြရအောင် 🧘✨"
                auto_trigger_game = "game_breathing"
            else:
                ai_reply = "သူငယ်ချင်းပြောတာ တို့ ကြားတယ်နော်! အတူတူ သီချင်းတီးကြမလား၊ ပုံဆွဲကြမလား ✨"

    audio_b64_response = None
    try:
        audio_b64_response = generate_tts_audio_base64(ai_reply)
    except Exception as e:
        print("TTS Audio generation error (handled gracefully):", e)

    return {
        "success": True,
        "is_dangerous": is_dangerous,
        "risk_severity": "CRITICAL" if is_dangerous else "NONE",
        "alert_type": "DANGEROUS_CONTENT" if is_dangerous else "NONE",
        "risk_keyword": risk_keyword,
        "type": "SPECIAL_ACTION" if sequence else "STANDARD_CONVERSATION",
        "action": f"ACTION:{sequence[0].upper()}" if sequence else "NONE",
        "recommended_animation": sequence[0] if sequence else ("sillydancing" if auto_trigger_avatar else "talking"),
        "auto_trigger_game": auto_trigger_game,
        "auto_trigger_avatar": auto_trigger_avatar,
        "detected_keywords": matched_keywords,
        "emotion_info": emotion_info,
        "recommendations": recs,
        "ai_response": ai_reply,
        "audio_response": audio_b64_response
    }

class ParentInquiryRequest(BaseModel):
    child_name: str
    user_query: str
    activities: List[Dict[str, Any]] = []
    emotions: List[Dict[str, Any]] = []
    chat_messages: List[Dict[str, Any]] = []
    alerts: List[Dict[str, Any]] = []

@app.post("/api/telegram/summarize-parent-inquiry")
def summarize_parent_inquiry(data: ParentInquiryRequest):
    prompt = f"""
You are an intelligent, polite, and reassuring AI assistant for parents of children with Autism Spectrum Disorder (ASD).
The parent is asking a question on Telegram regarding their child '{data.child_name}'.

Parent Question: "{data.user_query}"

Here is the recent activity log & chat data for {data.child_name}:
- Activities Today: {json.dumps(data.activities, ensure_ascii=False)}
- Emotion Logs: {json.dumps(data.emotions, ensure_ascii=False)}
- Chat Messages (Child & AI Companion): {json.dumps(data.chat_messages, ensure_ascii=False)}
- Urgent Alerts: {json.dumps(data.alerts, ensure_ascii=False)}

Instructions:
1. Answer the parent's specific question accurately in warm, natural Burmese (Myanmar language).
2. Summarize what the child did today, what questions they asked AI, and what AI replied, if relevant.
3. If dangerous content or alerts were logged, inform the parent gently but clearly.
4. Format your output nicely with bullet points and emojis for Telegram reading.
"""

    summary_response = ""
    gemini_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if gemini_key:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={gemini_key.strip()}"
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.5}
            }
            req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=20) as resp:
                res_data = json.loads(resp.read().decode("utf-8"))
                if "candidates" in res_data and len(res_data["candidates"]) > 0:
                    summary_response = res_data["candidates"][0]["content"]["parts"][0]["text"].strip()
        except Exception as e:
            print("Parent Inquiry Gemini Error:", e)

    if not summary_response:
        groq_key = os.getenv("GROQ_API_KEY")
        if groq_key:
            try:
                groq_cl = Groq(api_key=groq_key.strip())
                completion = groq_cl.chat.completions.create(
                    model="llama-3.3-70b-versatile",
                    messages=[
                        {"role": "user", "content": prompt}
                    ],
                    temperature=0.5
                )
                summary_response = completion.choices[0].message.content.strip()
            except Exception as e:
                print("Parent Inquiry Groq Error:", e)

    if not summary_response:
        summary_response = f"📊 {data.child_name} ၏ ယနေ့ အချက်အလက်များ:\n- ကစားခဲ့သော လှုပ်ရှားမှု: {len(data.activities)} ခု\n- စကားပြောခဲ့သော မေးခွန်းများ: {len(data.chat_messages)} ခု\n- သတိပေးချက်များ: {len(data.alerts)} ခု"

    return {"success": True, "summary": summary_response}

class TTSRequest(BaseModel):
    text: str

@app.post("/api/tts")
def get_tts_audio(data: TTSRequest):
    b64_audio = generate_tts_audio_base64(data.text)
    return {"success": True, "audio_response": b64_audio}

# ==========================================
# DECAYED THOMPSON SAMPLING RECOMMENDATION ENGINE
# ==========================================

class MediaCandidate(BaseModel):
    id: str
    title: str
    modality: str # "breathing", "rain_sounds", "nature_video", "lofi_music", "avatar_anim", "game", "tactile_play", "family_media", "silence"
    sensory_tags: List[str] = [] # e.g. ["loud", "bright_flashing", "fast_tempo"]
    success_count: float = 0.0
    failure_count: float = 0.0
    is_personalized: bool = False
    is_enabled: bool = True

class ThompsonRecommendationRequest(BaseModel):
    candidates: List[MediaCandidate]
    child_sensitivity: str = "Medium" # High, Medium, Low
    trigger_blacklist: List[str] = [] # e.g. ["dog_bark", "thunder"]
    decay_factor: float = 0.95

@app.post("/api/recommendations/recommend")
def recommend_media(data: ThompsonRecommendationRequest):
    eligible = []
    
    # 1. Sensory Filtering & Blacklist Check
    for m in data.candidates:
        if not m.is_enabled:
            continue
            
        # High sensitivity children cannot receive loud/flashing content
        if data.child_sensitivity.lower() == "high":
            if "loud" in m.sensory_tags or "bright_flashing" in m.sensory_tags or "fast_tempo" in m.sensory_tags:
                continue
                
        # Check against child trigger blacklist
        has_blacklisted_tag = any(tag in data.trigger_blacklist for tag in m.sensory_tags)
        if has_blacklisted_tag:
            continue
            
        eligible.append(m)
        
    if not eligible:
        # Fallback to silence/no-stimulus mode if all candidate media are filtered out
        return {
            "hero_recommendation": {
                "id": "silence-fallback",
                "title": "ငြိမ်ငြိမ်နေမယ် (Silence)",
                "modality": "silence",
                "sampled_score": 1.0
            },
            "alternatives": [],
            "status": "fallback_silence"
        }

    # 2. Thompson Sampling with Exponential Time Decay
    sampled_results = []
    for m in eligible:
        # Apply time decay to historical counts
        decayed_alpha = max(0.0, m.success_count * data.decay_factor)
        decayed_beta = max(0.0, m.failure_count * data.decay_factor)
        
        # Sample theta from Beta distribution: Beta(alpha + 1, beta + 1)
        sampled_theta = np.random.beta(decayed_alpha + 1.0, decayed_beta + 1.0)
        
        # Give a slight boost to personalized family photos/voices
        if m.is_personalized:
            sampled_theta += 0.10
            
        sampled_results.append({
            "id": m.id,
            "title": m.title,
            "modality": m.modality,
            "sensory_tags": m.sensory_tags,
            "sampled_score": float(round(sampled_theta, 4)),
            "decayed_alpha": round(decayed_alpha, 2),
            "decayed_beta": round(decayed_beta, 2)
        })
        
    # Sort candidates by sampled theta score descending
    sampled_results.sort(key=lambda x: x["sampled_score"], reverse=True)
    
    hero = sampled_results[0]
    alternatives = sampled_results[1:7] # Top 6 alternatives
    
    return {
        "hero_recommendation": hero,
        "alternatives": alternatives,
        "status": "success"
    }

# ==========================================
# TELEGRAM BOT ENGINE & ALERT DISPATCHER (PYTHON)
# ==========================================

class TelegramAlertData(BaseModel):
    telegram_chat_id: str
    child_name: str
    alert_type: str = "DANGEROUS_CONTENT"
    triggered_message: str
    ai_response: str = ""
    severity: str = "CRITICAL"

def send_telegram_raw_message(chat_id: str, text: str, parse_mode: str = "HTML"):
    token = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
    if not token or token in ["YOUR_TELEGRAM_BOT_TOKEN", "YOUR_TELEGRAM_BOT_TOKEN_HERE"]:
        print("⚠️ [Telegram Python] Token missing or placeholder. Cannot send message.")
        return False

    url = f"https://api.telegram.org/bot{token}/sendMessage"

    # 1. Primary Attempt: Send formatted message
    try:
        payload = {
            "chat_id": chat_id,
            "text": text,
            "parse_mode": parse_mode
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"}
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status == 200
    except Exception as e:
        print(f"⚠️ [Telegram Python] Formatted send error ({e}). Retrying as plain text...")

    # 2. Fallback Attempt: Send plain text without parse_mode (prevents 400 Bad Request syntax errors)
    try:
        clean_text = text.replace("<b>", "").replace("</b>", "").replace("<i>", "").replace("</i>", "").replace("**", "").replace("*", "")
        payload = {
            "chat_id": chat_id,
            "text": clean_text
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"}
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status == 200
    except Exception as e:
        print("❌ [Telegram Python] Plain text send fallback error:", e)
        return False

@app.post("/api/telegram/send-alert")
def send_telegram_alert_api(data: TelegramAlertData):
    alert_msg = (
        f"🚨 <b>[URGENT CAREGIVER ALERT]</b>\n\n"
        f"👤 <b>ကလေးအမည်:</b> {data.child_name}\n"
        f"⚠️ <b>သတိပေးချက် အမျိုးအစား:</b> {data.alert_type} ({data.severity})\n\n"
        f"💬 <b>ကလေး မေးခဲ့သည့်စာ:</b>\n<i>\"{data.triggered_message}\"</i>\n\n"
        f"🤖 <b>AI တုံ့ပြန်ခဲ့သည့်စာ:</b>\n<i>\"{data.ai_response}\"</i>\n\n"
        f"💡 <b>အကြံပြုချက်:</b> ကျေးဇူးပြု၍ ကလေးအား ချက်ချင်း အနီးကပ် ကြည့်ရှု အားပေး စောင့်ရှောက်ပေးပါရန် အသိပေးအပ်ပါသည်။"
    )
    success = send_telegram_raw_message(data.telegram_chat_id, alert_msg, parse_mode="HTML")
    return {"success": success}

# Telegram Polling Worker
import threading
import time

def _telegram_bot_polling_worker():
    token = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
    if not token or token in ["YOUR_TELEGRAM_BOT_TOKEN", "YOUR_TELEGRAM_BOT_TOKEN_HERE"]:
        print("⚠️ [Telegram Bot Worker] No TELEGRAM_BOT_TOKEN configured. Polling disabled.")
        return

    print("🚀 [Telegram Bot Worker] Python Telegram Bot Polling Worker started...")
    last_offset = 0
    node_backend_url = os.getenv("NODE_BACKEND_URL", "http://localhost:4001")

    while True:
        try:
            url = f"https://api.telegram.org/bot{token}/getUpdates?offset={last_offset + 1}&timeout=10"
            req = urllib.request.Request(url)
            with urllib.request.urlopen(req, timeout=15) as resp:
                res_data = json.loads(resp.read().decode("utf-8"))
                if res_data.get("ok") and res_data.get("result"):
                    for update in res_data["result"]:
                        last_offset = update["update_id"]
                        message = update.get("message")
                        if not message or "text" not in message:
                            continue

                        chat_id = str(message["chat"]["id"])
                        user_text = message["text"].strip()
                        first_name = message.get("from", {}).get("first_name", "Parent")

                        if user_text.startswith("/start") or user_text.startswith("/pair"):
                            code = user_text.replace("/start", "").replace("/pair", "").replace("pair_", "").strip()
                            if code:
                                # Call Node backend to link code
                                try:
                                    link_req = urllib.request.Request(
                                        f"{node_backend_url}/api/parents/telegram-link-by-code",
                                        data=json.dumps({"code": code, "chatId": chat_id}).encode("utf-8"),
                                        headers={"Content-Type": "application/json"}
                                    )
                                    with urllib.request.urlopen(link_req, timeout=10) as link_resp:
                                        link_res = json.loads(link_resp.read().decode("utf-8"))
                                        if link_res.get("success"):
                                            child_names = link_res.get("childNames", "သင့်ကလေး")
                                            send_telegram_raw_message(
                                                chat_id,
                                                f"🎉 **အကောင့် ချိတ်ဆက်မှု အောင်မြင်ပါသည်!**\n\n"
                                                f"👤 မင်္ဂလာပါ **{first_name}**၊ ယခုမှစ၍ မိမိ၏ ကလေးများ (**{child_names}**) ၏ နေ့စဉ်လှုပ်ရှားမှုများနှင့် မေးခွန်းများကို ဤ Bot တစ်ခုတည်းမှ အလွယ်တကူ စုံစမ်းမေးမြန်းနိုင်ပါပြီ။\n\n"
                                                f"💬 **စမ်းသပ် မေးမြန်းနိုင်သော စကားစုများ:**\n"
                                                f"• *\"ဒီနေ့ ကလေးတွေ ဘာတွေလုပ်ခဲ့ကြလဲ\"*\n"
                                                f"• *\"ကလေးတွေ AI ကို ဘာတွေမေးခဲ့ကြလဲ\"*\n"
                                                f"• *\"သူတို့ရဲ့ စိတ်ဓာတ် ဘယ်လိုရှိကြလဲ\"*\n\n"
                                                f"🚨 ကလေးငယ်များမှ အန္တရာယ်ရှိသော စကားများ မေးမြန်းပါက ဤနေရာသို့ **အရေးပေါ် Alert** ပို့ပေးပါမည်။"
                                            )
                                        else:
                                            send_telegram_raw_message(chat_id, "❌ **Pairing Code မမှန်ကန်ပါ သို့မဟုတ် သက်တမ်းကုန်သွားပါပြီ!** Web App မှ Code သစ် ရယူပါ။")
                                except Exception as err:
                                    print("Pairing error:", err)
                                    send_telegram_raw_message(chat_id, "⚠️ Pairing ပြုလုပ်ရာတွင် အမှားတစ်ခု ဖြစ်ပေါ်သွားပါသည်၊ ပြန်လည် ကြိုးစားပါ။")
                            else:
                                send_telegram_raw_message(
                                    chat_id,
                                    f"👋 **မင်္ဂလာပါ! Autism Support Companion Telegram Bot မှ ကြိုဆိုပါသည်**\n\n"
                                    f"🔗 **အကောင့် ချိတ်ဆက်ရန်:**\n"
                                    f"1. Web App Parent Dashboard သို့ သွားပါ\n"
                                    f"2. \"Link Telegram Bot\" ကိုနှိပ်ပြီး Pairing Code ရယူပါ\n"
                                    f"3. ဤနေရာတွင် `/pair <code>` (ဥပမာ: `/pair AUT-8921`) ဟု ရိုက်ထည့်ပါနော်။"
                                )
                        else:
                            # General parent inquiry question
                            try:
                                ctx_req = urllib.request.Request(
                                    f"{node_backend_url}/api/parents/telegram-parent-context",
                                    data=json.dumps({"chatId": chat_id}).encode("utf-8"),
                                    headers={"Content-Type": "application/json"}
                                )
                                with urllib.request.urlopen(ctx_req, timeout=10) as ctx_resp:
                                    ctx_res = json.loads(ctx_resp.read().decode("utf-8"))
                                    if not ctx_res.get("isLinked"):
                                        send_telegram_raw_message(
                                            chat_id,
                                            "⚠️ **သင်၏ Telegram Account ချိတ်ဆက်မထားရသေးပါ!**\n"
                                            "Web App Parent Dashboard မှ \"Link Telegram\" ကို နှိပ်ပြီး ရရှိသော Code ဖြင့် `/pair <code>` ပို့ပေးပါနော်။"
                                        )
                                    else:
                                        children = ctx_res.get("children", [])
                                        if not children:
                                            send_telegram_raw_message(chat_id, "ℹ️ သင့်အကောင့်တွင် ကလေးအကောင့် ထည့်သွင်းထားခြင်း မရှိသေးပါ။")
                                        else:
                                            # Filter children if parent specifically mentioned a child's name in query (e.g. "child htun")
                                            user_text_lower = user_text.lower()
                                            matching_children = []
                                            for c in children:
                                                c_name = c.get("child_name", "").strip().lower()
                                                if c_name and (c_name in user_text_lower or any(part in user_text_lower for part in c_name.split() if len(part) > 1)):
                                                    matching_children.append(c)

                                            target_children = matching_children if matching_children else children

                                            for child_data in target_children:
                                                inquiry_req = ParentInquiryRequest(
                                                    child_name=child_data.get("child_name", "ကလေး"),
                                                    user_query=user_text,
                                                    activities=child_data.get("activities", []),
                                                    emotions=child_data.get("emotions", []),
                                                    chat_messages=child_data.get("chat_messages", []),
                                                    alerts=child_data.get("alerts", [])
                                                )
                                                summary_res = summarize_parent_inquiry(inquiry_req)
                                                send_telegram_raw_message(chat_id, summary_res.get("summary", "📊 အချက်အလက်များ သိမ်းဆည်းပြီးပါပြီ။"))
                            except Exception as err:
                                print("Inquiry error:", err)
                                send_telegram_raw_message(chat_id, "⚠️ မေးခွန်းကို ဖြေကြားရာတွင် အမှားတစ်ခု ဖြစ်ပေါ်သွားပါသည်၊ ပြန်လည်မေးမြန်းပေးပါနော်။")

        except Exception as e:
            pass
        time.sleep(2)

@app.on_event("startup")
def start_telegram_bot_thread():
    t = threading.Thread(target=_telegram_bot_polling_worker, daemon=True)
    t.start()

