#!/bin/bash

# =============================================
# Autism Companion AI - Backend Runner Script
# =============================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Activate virtual environment
if [ -d "venv" ]; then
    echo "✅ Activating virtual environment..."
    source venv/bin/activate
else
    echo "⚠️  venv not found. Creating one..."
    python3 -m venv venv
    source venv/bin/activate
    echo "📦 Installing dependencies..."
    pip install -r requirements.txt
fi

# Check for .env file
if [ ! -f ".env" ]; then
    echo "❌ ERROR: .env file not found!"
    echo "   Please create a .env file with your GROQ_API_KEY."
    exit 1
fi

echo ""
echo "🚀 Starting Autism Companion AI Backend..."
echo "   URL: http://localhost:8002"
echo "   Docs: http://localhost:8002/docs"
echo "   Press CTRL+C to stop."
echo ""

uvicorn app.main:app --host 0.0.0.0 --port 8002 --reload
