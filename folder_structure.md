# Proposed Folder Structure: Autism Support Companion

Below is the updated monorepo-style structure containing web and dual-backend components (mobile deferred to Phase 2).

```
/home/hsh/Documents/ME/Autism/
├── frontend/                     # Next.js Web Application
│   ├── public/                   # Static assets (images, audio files)
│   ├── src/
│   │   ├── app/                  # Next.js App Router
│   │   │   ├── layout.tsx        
│   │   │   ├── page.tsx          
│   │   │   ├── child-dashboard/  # Specialized Web UI for children
│   │   │   └── caregiver-portal/ # Caregiver portal (web admin/charts)
│   │   ├── components/           # Reusable UI components
│   │   │   ├── companion/        # Companion web representations
│   │   │   ├── canvas/           # MediaPipe gesture tracking canvas
│   │   │   └── charts/           # Emotion trends & activity charts
│   │   ├── hooks/                
│   │   └── utils/
│   ├── package.json
│   └── tsconfig.json
│
├── mobile/                       # [DEFERRED TO PHASE 2] React Native Mobile App
│
├── backend-node/                 # Express Gateway & Database Manager (Node.js)
│   ├── prisma/
│   │   ├── schema.prisma         # PostgreSQL DB Schema via Prisma
│   │   └── seed.ts               
│   ├── src/
│   │   ├── controllers/          
│   │   ├── routes/               
│   │   ├── services/             
│   │   ├── sockets/              # Socket.io listeners (meltdown alert dispatch)
│   │   └── index.ts              
│   ├── package.json
│   └── tsconfig.json
│
└── backend-ai/                   # Python FastAPI Machine Learning Engines
    ├── app/
    │   ├── main.py               # FastAPI router and startup sequence
    │   ├── gesture_engine/       # Gesture analysis (tremor & stress level check)
    │   ├── emotion_engine/       # Pitch, tone, and speech NLP pipeline
    │   └── recommendation_engine/# Decision matrix & de-escalation actions
    ├── requirements.txt
    └── Dockerfile
```
