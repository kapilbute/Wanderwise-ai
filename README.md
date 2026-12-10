# WanderWise AI

AI travel planner: React + Vite + Tailwind frontend, FastAPI backend, Groq for itineraries, Supabase for saving trips.

## Run the backend
```
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env    # add GROQ_API_KEY (and optionally SUPABASE_URL / SUPABASE_KEY)
uvicorn main:app --reload --port 8000
```
## Run the frontend
```
cd frontend
npm install
npm run dev     # http://localhost:5173 (proxies /api to port 8000)
```
## Notes
- **Demo mode:** with no `GROQ_API_KEY`, the API returns placeholder data and the UI shows a demo banner.
- **Supabase:** run `backend/schema.sql` in the Supabase SQL editor, then set `SUPABASE_URL` and `SUPABASE_KEY` in `.env`. Without them, Save shows that cloud saving is unavailable.
- Change the model with `GROQ_MODEL`. All prices are AI estimates, not live prices.
