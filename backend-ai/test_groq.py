import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()
api_key = os.getenv("GROQ_API_KEY")
model = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")

print(f"API Key: {api_key[:10]}...{api_key[-5:] if api_key else ''}")
print(f"Model: {model}")

client = Groq(api_key=api_key)
try:
    completion = client.chat.completions.create(
        messages=[{"role": "user", "content": "Hello"}],
        model=model,
    )
    print("Success! Response:")
    print(completion.choices[0].message.content)
except Exception as e:
    print("Error calling Groq API:")
    print(type(e), str(e))
