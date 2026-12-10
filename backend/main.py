import os, json
from datetime import date, timedelta
from typing import List
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, model_validator, ValidationError

load_dotenv()
app = FastAPI(title="WanderWise AI")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class TripRequest(BaseModel):
    destination: str = Field(min_length=2)
    departure_date: date
    return_date: date
    budget: float = Field(gt=0)
    currency: str = "INR"
    travelers: int = Field(ge=1, le=20)
    interests: List[str] = Field(min_length=1)
    travel_style: str
    notes: str = ""

    @model_validator(mode="after")
    def check_dates(self):
        if self.return_date < self.departure_date:
            raise ValueError("Return date must be on or after the departure date")
        if self.days > 14:
            raise ValueError("Trips are limited to 14 days")
        return self

    @property
    def days(self):
        return (self.return_date - self.departure_date).days + 1


class Activity(BaseModel):
    time: str
    name: str
    description: str
    location: str
    duration: str
    estimated_cost: float = 0
    suggested_time: str = ""


class Day(BaseModel):
    day: int
    title: str
    date: str = ""
    activities: List[Activity]


class Breakdown(BaseModel):
    accommodation: float
    food: float
    transportation: float
    activities: float
    miscellaneous: float


class Itinerary(BaseModel):
    destination: str
    duration: int
    summary: str
    total_estimated_cost: float = 0
    budget_breakdown: Breakdown
    days: List[Day]
    attractions: List[str] = []
    restaurants: List[str] = []
    experiences: List[str] = []
    travel_tips: List[str] = []
    remaining_budget: float = 0
    is_demo: bool = False


def build_prompt(r: TripRequest) -> str:
    return f"""Create a {r.days}-day travel itinerary as JSON only.
Destination: {r.destination}. Travelers: {r.travelers}. Style: {r.travel_style}.
Total budget: {r.budget} {r.currency} (all travelers, whole trip). Interests: {', '.join(r.interests)}.
Extra notes: {r.notes or 'none'}.
Rules: total of budget_breakdown must not exceed the budget. All costs are rough estimates in {r.currency}.
Each day needs 3 activities with time "Morning", "Afternoon", "Evening", plus suggested_time like "9:00 AM".
Use real places in the destination only. Return exactly this shape:
{{"destination":str,"duration":{r.days},"summary":str,"total_estimated_cost":number,
"budget_breakdown":{{"accommodation":n,"food":n,"transportation":n,"activities":n,"miscellaneous":n}},
"days":[{{"day":1,"title":str,"activities":[{{"time":"Morning","suggested_time":str,"name":str,"description":str,"location":str,"duration":str,"estimated_cost":n}}]}}],
"attractions":[str],"restaurants":[str],"experiences":[str],"travel_tips":[str]}}"""


def demo_itinerary(r: TripRequest) -> dict:
    b = r.budget * 0.85
    bd = dict(accommodation=b * .35, food=b * .2, transportation=b * .2, activities=b * .15, miscellaneous=b * .1)
    per = bd["activities"] / (r.days * 3)
    slots = [("Morning", "9:00 AM"), ("Afternoon", "1:30 PM"), ("Evening", "6:30 PM")]
    days = []
    for d in range(r.days):
        acts = []
        for i, (t, st) in enumerate(slots):
            interest = r.interests[(d * 3 + i) % len(r.interests)]
            acts.append(dict(time=t, suggested_time=st, name=f"{interest} experience in {r.destination}",
                             description=f"A {r.travel_style.lower()}-style {interest.lower()} activity. Demo data: add a Groq API key for real places.",
                             location=r.destination, duration="2 hours", estimated_cost=round(per)))
        days.append(dict(day=d + 1, title=f"Day {d + 1}: {r.interests[d % len(r.interests)]} in {r.destination}", activities=acts))
    return dict(destination=r.destination, duration=r.days, summary=f"Demo itinerary for {r.destination} (no AI key configured).",
                total_estimated_cost=0, budget_breakdown=bd, days=days,
                attractions=[f"Top-rated {i.lower()} spots in {r.destination}" for i in r.interests[:3]],
                restaurants=["Ask locals for a popular regional restaurant"], experiences=["Join a local guided walk"],
                travel_tips=["Prices shown are estimates, not live prices", "Book stays early in peak season"])


def call_groq(r: TripRequest) -> dict:
    from groq import Groq
    client = Groq(api_key=os.environ["GROQ_API_KEY"])
    model = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
    last = None
    for _ in range(2):
        try:
            res = client.chat.completions.create(
                model=model, temperature=0.7, response_format={"type": "json_object"},
                messages=[{"role": "system", "content": "You are an expert travel planner. Output valid JSON only."},
                          {"role": "user", "content": build_prompt(r)}])
            data = json.loads(res.choices[0].message.content)
            Itinerary(**data)  # validate
            return data
        except (json.JSONDecodeError, ValidationError) as e:
            last = e
    raise HTTPException(502, f"AI returned an invalid itinerary. Please try again. ({type(last).__name__})")


@app.post("/api/itinerary/generate")
def generate(r: TripRequest):
    demo = not os.getenv("GROQ_API_KEY")
    if demo:
        data = demo_itinerary(r)
    else:
        try:
            data = call_groq(r)
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(502, f"Groq request failed: {e}")
    it = Itinerary(**data)
    it.duration = r.days
    for i, day in enumerate(it.days):  # attach real dates
        day.day = i + 1
        day.date = (r.departure_date + timedelta(days=i)).strftime("%a, %d %b %Y")
    bd = it.budget_breakdown
    it.total_estimated_cost = round(bd.accommodation + bd.food + bd.transportation + bd.activities + bd.miscellaneous)
    it.remaining_budget = round(r.budget - it.total_estimated_cost)
    it.is_demo = demo
    return it.model_dump()


class SaveRequest(BaseModel):
    destination: str
    travel_dates: dict
    preferences: dict
    itinerary: dict


@app.post("/api/trips")
def save_trip(s: SaveRequest):
    url, key = os.getenv("SUPABASE_URL"), os.getenv("SUPABASE_KEY")
    if not url or not key:
        raise HTTPException(503, "Cloud saving is unavailable: Supabase is not configured.")
    from supabase import create_client
    try:
        row = create_client(url, key).table("trips").insert(s.model_dump()).execute()
        return {"id": row.data[0]["id"]}
    except Exception as e:
        raise HTTPException(502, f"Could not save trip: {e}")


@app.get("/api/health")
def health():
    return {"ok": True, "ai": bool(os.getenv("GROQ_API_KEY")), "db": bool(os.getenv("SUPABASE_URL"))}
