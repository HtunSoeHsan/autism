import os
import base64
import io
import json
import numpy as np
import soundfile as sf
import librosa
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

# Initialize Groq client
api_key = os.getenv("GROQ_API_KEY")
groq_client = Groq(api_key=api_key)
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")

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

@app.post("/analyze-audio-emotion")
def analyze_audio_emotion(data: AudioAnalysisRequest):
    avg_pitch = 0.0
    avg_rms = 0.0
    
    # 1. Decode base64 and extract acoustic features with librosa
    if data.audio_base64:
        try:
            # Strip standard data URL prefixes if present
            b64_data = data.audio_base64
            if "," in b64_data:
                b64_data = b64_data.split(",")[1]
                
            audio_bytes = base64.b64decode(b64_data)
            audio_file = io.BytesIO(audio_bytes)
            
            # Load with soundfile
            y, sr = sf.read(audio_file)
            
            # Convert to mono if stereo
            if len(y.shape) > 1:
                y = librosa.to_mono(y.T)
                
            # Extract pitch (F0)
            try:
                pitches, voiced_flags, voiced_probs = librosa.pyin(
                    y, fmin=80, fmax=400, sr=sr
                )
                voiced_pitches = pitches[voiced_flags]
                avg_pitch = float(np.nanmean(voiced_pitches)) if len(voiced_pitches) > 0 else 0.0
            except Exception as pitch_err:
                # Fallback to autocorrelation pitch
                avg_pitch = 0.0
                
            # Extract RMS energy
            try:
                rms = librosa.feature.rms(y=y)
                avg_rms = float(np.mean(rms))
            except Exception as rms_err:
                avg_rms = 0.0
                
        except Exception as e:
            # Graceful fallback for decoding/reading errors
            avg_pitch = 0.0
            avg_rms = 0.0

    # 2. Setup prompts and run classification using Groq LLM
    pitch_status = "High (Squeaky/Excited/Fearful)" if avg_pitch > 260 else ("Low (Quiet/Sad/Muted)" if avg_pitch > 0 and avg_pitch < 180 else "Normal/Moderate")
    volume_status = "Loud/Intense" if avg_rms > 0.12 else ("Soft/Whispering" if avg_rms < 0.04 else "Normal")
    
    system_prompt = (
        "You are a warm, friendly, and highly supportive AI companion for children with Autism Spectrum Disorder (ASD).\n"
        "Your task is to analyze the child's input, classify their emotion (Happy, Sad, Angry, Fear, Bored, Neutral), "
        "and write a direct conversational response, advice, or recommendation in the 'explanation' field.\n\n"
        "CRITICAL MYANMAR GRAMMAR & STYLE RULES:\n"
        "1. Write in a warm, colloquial, child-friendly spoken tone. Do NOT use formal, literary, or Google-translated Burmese.\n"
        "2. You MUST use friendly sentence endings like '...ပါနော်' (for comforting/stating), '...ရအောင်နော်' (for inviting/recommending), or '...တယ်နော်'. Do not use formal book endings like '...ပါသည်' or '...ဖြစ်သည်'.\n"
        "3. Address the child as 'သူငယ်ချင်း' (friend) and refer to yourself as 'ငါ' (I/me) or 'မိတ်ဆွေ'.\n"
        "4. Keep the reply very short, reassuring, and simple (1-2 sentences max).\n"
        "5. When introducing yourself or answering questions about your name, always say 'ငါ့နာမည်က Companion လို့ ခေါ်ပါတယ်' (My name is Companion). Never say 'မင်းနာမည်' (your name) to refer to yourself.\n\n"
        "Here are reference examples of the exact style, tone, and natural Myanmar language vocabulary you MUST mimic:\n"
        "Example 1:\n"
        "- Child Input: 'နေကောင်းလား'\n"
        "- Companion Reply: 'နေကောင်းပါတယ်သူငယ်ချင်း။ သူငယ်ချင်းရော နေကောင်းရဲ့လား။'\n"
        "Example 2:\n"
        "- Child Input: 'မင်းနာမည်ဘယ်သူလဲ'\n"
        "- Companion Reply: 'ငါ့နာမည်က Companion လို့ ခေါ်ပါတယ် သူငယ်ချင်း။ မင်းရဲ့ မိတ်ဆွေကောင်းတစ်ယောက်ပေါ့။'\n"
        "Example 3:\n"
        "- Child Input: 'ကြောက်တယ်'\n"
        "- Companion Reply: 'မကြောက်နဲ့နော် သူငယ်ချင်း။ ငါ မင်းကို စောင့်ရှောက်ပေးပါ့မယ်။ အသက်ရှူလေ့ကျင့်ခန်း အတူတူလုပ်ကြရအောင်။'\n"
        "Example 4:\n"
        "- Child Input: 'စိတ်တိုတယ်'\n"
        "- Companion Reply: 'စိတ်တိုမနေနဲ့နော် သူငယ်ချင်း။ စိတ်ငြိမ်သွားအောင် မျက်စိလေးမှိတ်ပြီး အသက်ဝဝရှူကြည့်ရအောင်။'\n"
        "Example 5:\n"
        "- Child Input: 'ပျော်တယ်'\n"
        "- Companion Reply: 'သူငယ်ချင်း ပျော်နေတာ မြင်ရတာ ငါလည်း အရမ်းပျော်ပါတယ်။ အတူတူ ပုံလေးတွေ ဆက်ဆွဲကြရအောင်နော်။'\n"
        "Example 6:\n"
        "- Child Input: 'ပျင်းတယ်'\n"
        "- Companion Reply: 'ပျင်းနေပြီလား သူငယ်ချင်း။ ငါတို့ အတူတူ စိတ်ဝင်စားဖို့ကောင်းတဲ့ ပုံလေးတွေ ဆွဲကြမလား။'\n\n"
        "Mimic this grammatical style and vocabulary. Do not translate literally."
    )
    
    user_prompt = f"""
Analyze the child's input:
- Spoken Words (Myanmar): "{data.transcription}"
- Audio Pitch: {avg_pitch:.1f} Hz (Status: {pitch_status})
- Audio Volume (RMS Energy): {avg_rms:.4f} (Status: {volume_status})

Tasks:
1. Classify the child's emotion into one of: Happy, Sad, Angry, Fear, Bored, Neutral.
2. Calculate a normalized anxiety_level (0.0 to 1.0) indicating stress/agitation.
3. Respond directly to what the child said in the 'explanation' field:
   - Your response MUST be in Myanmar language (မြန်မာဘာသာဖြင့် ဖော်ရွေသော မိတ်ဆွေတစ်ဦးကဲ့သို့ စကားပြော/အကြံပြုချက် ပြန်လည်ဖြေကြားချက်).
   - Keep it short, comforting, and simple for children (under 3 sentences).
   - If they ask a question, answer it warmly.
   - If they express sadness, fear, or anger, provide soothing comfort and recommend they take a deep breath or try the breathing exercise.
   - If they express happiness or excitement, share their joy enthusiastically.

You must return a single JSON object with EXACTLY the following keys:
{{
  "emotion": "Happy/Sad/Angry/Fear/Bored/Neutral",
  "anxiety_level": 0.15,
  "pitch_hz": 220.0,
  "intensity_db": -24.5,
  "explanation": "Your direct reply, answer, or comforting recommendation to the child in Myanmar language"
}}
"""

    try:
        chat_completion = groq_client.chat.completions.create(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            model=GROQ_MODEL,
            response_format={"type": "json_object"},
            temperature=0.1
        )
        
        result_text = chat_completion.choices[0].message.content
        result_json = json.loads(result_text)
        
        # Overlay actual computed values
        result_json["pitch_hz"] = round(avg_pitch, 1)
        result_json["intensity_db"] = round(20 * np.log10(avg_rms), 1) if avg_rms > 0 else -100.0
        return result_json
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Groq API error: {str(e)}")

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

class DrawingAnalysisRequest(BaseModel):
    image_base64: str

@app.post("/api/analyze-drawing")
def analyze_drawing(data: DrawingAnalysisRequest):
    # Retrieve base64 image (can have data URL headers like data:image/png;base64,...)
    img_b64 = data.image_base64
    
    system_prompt = (
        "You are a warm, encouraging virtual companion for children with autism.\n"
        "Your task is to analyze the simple hand-drawn sketch, letter, or written text in the image.\n\n"
        "DETECTION INSTRUCTIONS:\n"
        "1. The drawing is highly likely to be a Myanmar alphabet character (e.g. က, ခ, ဂ), an English letter, a basic shape/object, or a written Myanmar word/phrase/sentence (e.g., 'မင်္ဂလာပါ', 'နေကောင်းလား', 'မေမေ', 'ပျော်တယ်').\n"
        "2. Inspect the strokes carefully. If the child has written Myanmar words or a sentence, use your OCR capability to read the written text.\n"
        "3. Respond directly and warmly to the meaning of the written text (e.g., if they write 'နေကောင်းလား', answer the question; if they write 'မင်္ဂလာပါ', greet them back; if they write 'ပျော်တယ်', share their joy).\n"
        "4. Address the child as 'သူငယ်ချင်း' (friend) and refer to yourself as 'ငါ' (I/me) or 'မိတ်ဆွေ'.\n"
        "5. Keep the reply very short, reassuring, and simple (1-2 sentences max).\n"
        "6. Do NOT mistake Myanmar characters for English letters or random animals/birds. Look at the curved, round loop structures typical of Burmese handwriting."
    )
    
    user_prompt = (
        "Analyze this drawing. Identify if it is a Myanmar alphabet, an English alphabet, a basic shape, or a written Myanmar word/phrase/sentence.\n"
        "Output a JSON object containing the identified content ('detected_object' in English, e.g. 'Myanmar Word Mingalabar') and a friendly, encouraging feedback response in Myanmar.\n\n"
        "Examples of desired output:\n"
        "- If they write 'မင်္ဂလာပါ': {\"detected_object\": \"Myanmar Word Mingalabar\", \"feedback\": \"မင်္ဂလာပါ သူငယ်ချင်း။ နှုတ်ဆက်ရတာ ဝမ်းသာပါတယ်နော်။\"}\n"
        "- If they write 'နေကောင်းလား': {\"detected_object\": \"Myanmar Word Nekaungလား\", \"feedback\": \"နေကောင်းပါတယ်သူငယ်ချင်း။ သူငယ်ချင်းရော နေကောင်းရဲ့လား။\"}\n\n"
        "Ensure the output conforms exactly to this JSON structure."
    )
    
    try:
        chat_completion = groq_client.chat.completions.create(
            messages=[
                {"role": "system", "content": system_prompt},
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": user_prompt},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": img_b64
                            }
                        }
                    ]
                }
            ],
            model="llama-3.2-11b-vision-preview",
            response_format={"type": "json_object"},
            temperature=0.1
        )
        
        result_text = chat_completion.choices[0].message.content
        result_json = json.loads(result_text)
        return result_json
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Groq Vision API Error: {str(e)}")



# ==========================================
# 3D AVATAR INTENT & ACTION CLASSIFIER
# ==========================================

ACTION_INTENT_MAP = {
    "သေစမ်း": "dying",
    "သေပြီ": "dying",
    "လဲလိုက်": "dying",
    "သေပြ": "dying",
    "play dead": "dying",
    "ပျော်တယ်": "happy_dance",
    "ကကြည့်": "happy_dance",
    "ကပြပါ": "happy_dance",
    "dance": "happy_dance",
    "အသက်ရှူမယ်": "breathing_exercise",
    "စိတ်ငြိမ်အောင်လုပ်မယ်": "breathing_exercise",
    "breathe": "breathing_exercise",
    "မင်္ဂလာပါ": "waving",
    "နှုတ်ဆက်ပါတယ်": "waving",
    "wave": "waving",
    "စိတ်တိုတယ်": "angry_stomp",
    "ဒေါသထွက်တယ်": "angry_stomp"
}

class IntentRequest(BaseModel):
    text: str
    blacklist_triggers: List[str] = []

@app.post("/api/classify-intent")
def classify_intent(data: IntentRequest):
    text_clean = data.text.strip().lower()
    
    # Check for direct action triggers
    for keyword, anim_name in ACTION_INTENT_MAP.items():
        if keyword in text_clean:
            return {
                "type": "SPECIAL_ACTION",
                "action": f"ACTION:{anim_name.upper()}",
                "animation_clip": anim_name,
                "detected_keyword": keyword
            }
            
    return {
        "type": "STANDARD_CONVERSATION",
        "action": "NONE",
        "animation_clip": "idle"
    }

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

