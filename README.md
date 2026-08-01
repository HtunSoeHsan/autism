# Autism Support Companion - Execution Guide

This project is structured as a monorepo containing three main modules:
1. `frontend/` (Next.js client)
2. `backend-node/` (Express & Socket.io server gateway)
3. `backend-ai/` (FastAPI Python machine learning engine)

---

## 1. Prerequisites
Ensure you have the following installed on your system:
* **Node.js** (v18 or higher) & **npm**
* **Python** (v3.10 or higher) & **pip**
* **PostgreSQL** database running

---

## 2. Running the Node.js Backend Gateway (`backend-node`)

1. Navigate to the backend directory:
   ```bash
   cd backend-node
   ```
2. Install dependencies (if not already done):
   ```bash
   npm install
   ```
3. Run Prisma database migrations to create PostgreSQL tables:
   ```bash
   npx prisma migrate dev --name init
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
   * The server runs on **`http://localhost:4001`** and Socket.io listening is active.

---

## 3. Running the Next.js Frontend (`frontend`)

1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   * Open **`http://localhost:3001`** in your browser.

---

## 4. Running the Python AI Engine (`backend-ai`)

1. Navigate to the AI engine directory:
   ```bash
   cd ../backend-ai
   ```
2. Initialize and activate a Python virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Spin up the FastAPI server:
   ```bash
   uvicorn app.main:app --reload --port 8001
   ```
   * Swagger documentation is available at **`http://localhost:8001/docs`**.

# ## run backend ai
# source venv/bin/activate && uvicorn app.main:app --reload --port 8001