import os
import requests
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("GROQ_API_KEY")
print("Using API Key:", api_key[:10] + "...")

try:
    r = requests.get(
        "https://api.groq.com/openai/v1/models",
        headers={"Authorization": f"Bearer {api_key}"}
    )
    if r.status_code == 200:
        models = [m['id'] for m in r.json()['data']]
        print("Active Models:")
        for m in sorted(models):
            print(f"- {m}")
    else:
        print("Error listing models:", r.status_code, r.text)
except Exception as e:
    print("Error:", e)
