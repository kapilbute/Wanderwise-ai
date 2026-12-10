create table if not exists trips (
  id uuid primary key default gen_random_uuid(),
  destination text not null,
  travel_dates jsonb,
  preferences jsonb,
  itinerary jsonb,
  created_at timestamptz default now()
);
