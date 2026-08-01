import requests
import base64

# A minimal valid silent WAV file header and dummy data
wav_bytes = b'RIFF$\x00\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00\x11+\x00\x00\x22V\x00\x00\x02\x00\x10\x00data\x00\x00\x00\x00'
b64_audio = base64.b64encode(wav_bytes).decode('utf-8')

payload = {
    "audio_base64": b64_audio,
    "transcription": "မင်းနာမည်ဘယ်သူလဲ"
}

print("Sending test request to http://localhost:8001/analyze-audio-emotion...")
try:
    r = requests.post("http://127.0.0.1:8001/analyze-audio-emotion", json=payload)
    print("Status code:", r.status_code)
    print("Response text:", r.text)
except Exception as e:
    print("Error connecting to server:", e)
