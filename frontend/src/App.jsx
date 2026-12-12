import { useState } from 'react'
import { Plane, MapPin, Calendar, Wallet, Users, Sparkles, ListChecks, Compass, Printer, RefreshCw, Pencil, Save, Loader2, Clock, Lightbulb, Utensils, Camera } from 'lucide-react'

const IMG = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=70`
const DESTS = [
  ['Goa', 'photo-1512343879784-a960bf40e7f2'], ['Manali', 'photo-1626621341517-bbf3d9990a23'],
  ['Jaipur', 'photo-1477587458883-47145ed94245'], ['Kerala', 'photo-1602216056096-3b40cc0c9944'],
]
const INTERESTS = ['Adventure', 'Nature', 'Beaches', 'Food', 'Shopping', 'Historical places', 'Culture', 'Photography', 'Nightlife']
const STYLES = ['Budget', 'Standard', 'Luxury', 'Family', 'Solo', 'Backpacker']
const fmt = (n, c = 'INR') => new Intl.NumberFormat('en-IN', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n || 0)
const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const EMPTY = { destination: '', departure_date: '', return_date: '', budget: '', currency: 'INR', travelers: 1, interests: [], travel_style: 'Standard', notes: '' }

export default function App() {
  const [view, setView] = useState('home')
  const [form, setForm] = useState(EMPTY)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [saveMsg, setSaveMsg] = useState('')

  const generate = async () => {
    setLoading(true); setError(''); setSaveMsg('')
    try {
      const res = await fetch(`${API}/api/itinerary/generate`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, budget: Number(form.budget), travelers: Number(form.travelers) }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : data.detail?.[0]?.msg || 'Request failed')
      setResult(data); setView('result')
    } catch (e) { setError(e.message === 'Failed to fetch' ? 'Cannot reach the backend. Start it with: uvicorn main:app --reload --port 8000' : e.message) }
    setLoading(false)
  }

  const save = async () => {
    try {
      const res = await fetch(`${API}/api/trips`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination: result.destination, travel_dates: { from: form.departure_date, to: form.return_date }, preferences: form, itinerary: result }),
      })
      const data = await res.json()
      setSaveMsg(res.ok ? 'Trip saved to the cloud.' : data.detail)
    } catch { setSaveMsg('Could not reach the backend, so the trip was not saved.') }
  }

  return (
    <div className="min-h-screen">
      <nav className="no-print sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <button onClick={() => setView('home')} className="flex items-center gap-2 font-extrabold text-xl"><Plane className="text-sky" /> WanderWise AI</button>
          <div className="flex gap-6 font-semibold text-sm">
            <button onClick={() => setView('home')}>Home</button>
            <button onClick={() => setView('plan')}>Plan Your Trip</button>
            <button onClick={() => { setView('home'); setTimeout(() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' }), 50) }}>About</button>
          </div>
        </div>
      </nav>
      {view === 'home' && <Home go={() => setView('plan')} pick={(d) => { setForm({ ...form, destination: d }); setView('plan') }} />}
      {view === 'plan' && <Plan form={form} setForm={setForm} onSubmit={generate} loading={loading} error={error} />}
      {view === 'result' && result && <Result r={result} form={form} loading={loading} regenerate={generate} edit={() => setView('plan')} save={save} saveMsg={saveMsg} />}
    </div>
  )
}

function Home({ go, pick }) {
  const steps = [[ListChecks, 'Enter your preferences'], [Sparkles, 'Generate your itinerary'], [Compass, 'Explore your journey']]
  const feats = [['AI-powered planning', 'Groq models build a plan around you.'], ['Personalized recommendations', 'Matched to your interests and travel style.'], ['Smart budget estimation', 'Rough cost split across five categories.'], ['Day-wise itineraries', 'Morning, afternoon and evening for every day.']]
  return (<>
    <header className="relative h-[560px] flex items-center text-white" style={{ background: `linear-gradient(rgba(20,45,78,.55),rgba(20,45,78,.7)), url(${IMG('photo-1507525428034-b723cf961d3e')}) center/cover #142D4E` }}>
      <div className="max-w-6xl mx-auto px-4 w-full">
        <p className="mb-3 font-semibold text-accent">Your Journey. Your Preferences. Your Perfect Plan.</p>
        <h1 className="text-5xl md:text-7xl font-extrabold max-w-2xl leading-tight">Discover More. Plan Smarter.</h1>
        <p className="mt-4 text-lg max-w-xl text-white/90">Your personal AI travel companion for journeys worth remembering.</p>
        <button onClick={go} className="btn bg-accent text-navy mt-8">Start Planning <Plane size={18} /></button>
      </div>
    </header>
    <section className="max-w-6xl mx-auto px-4 py-16">
      <h2 className="text-3xl font-extrabold mb-6">Popular destinations</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        {DESTS.map(([n, id]) => (
          <button key={n} onClick={() => pick(n)} className="relative h-64 rounded-2xl overflow-hidden text-left text-white shadow-md hover:shadow-xl transition" style={{ background: `linear-gradient(transparent 40%,rgba(20,45,78,.85)), url(${IMG(id)}) center/cover #2698D6` }}>
            <span className="absolute bottom-4 left-4 text-xl font-bold flex items-center gap-1"><MapPin size={18} />{n}</span>
          </button>))}
      </div>
    </section>
    <section id="about" className="bg-white py-16"><div className="max-w-6xl mx-auto px-4">
      <h2 className="text-3xl font-extrabold mb-8">How it works</h2>
      <div className="grid md:grid-cols-3 gap-5">
        {steps.map(([I, t], i) => <div key={t} className="card p-6"><I className="text-sky mb-3" /><p className="font-bold">{i + 1}. {t}</p></div>)}
      </div>
      <h2 className="text-3xl font-extrabold mt-14 mb-8">Features</h2>
      <div className="grid md:grid-cols-4 gap-5">
        {feats.map(([t, d]) => <div key={t} className="card p-6"><p className="font-bold mb-1">{t}</p><p className="text-sm text-slate-500">{d}</p></div>)}
      </div>
    </div></section>
    <footer className="py-8 text-center text-sm text-slate-500">WanderWise AI. All prices are estimates, not live prices.</footer>
  </>)
}

function F({ k, label, icon: I, errs, children }) {
  return (<label className="block"><span className="flex items-center gap-1 text-sm font-bold mb-1"><I size={15} className="text-sky" />{label}</span>{children}{errs[k] && <span className="text-sm text-red-600">{errs[k]}</span>}</label>)
}

function Plan({ form, setForm, onSubmit, loading, error }) {
  const [errs, setErrs] = useState({})
  const set = (k, v) => setForm({ ...form, [k]: v })
  const toggle = (i) => set('interests', form.interests.includes(i) ? form.interests.filter((x) => x !== i) : [...form.interests, i])
  const days = form.departure_date && form.return_date ? Math.round((new Date(form.return_date) - new Date(form.departure_date)) / 864e5) + 1 : 0
  const submit = () => {
    const e = {}
    if (form.destination.trim().length < 2) e.destination = 'Enter a destination.'
    if (!form.departure_date) e.departure_date = 'Pick a departure date.'
    if (!form.return_date) e.return_date = 'Pick a return date.'
    else if (days < 1) e.return_date = 'Return date must be on or after departure.'
    else if (days > 14) e.return_date = 'Trips are limited to 14 days.'
    if (!(Number(form.budget) > 0)) e.budget = 'Enter a budget greater than 0.'
    if (!(Number(form.travelers) >= 1)) e.travelers = 'At least 1 traveler.'
    if (!form.interests.length) e.interests = 'Choose at least one interest.'
    setErrs(e)
    if (!Object.keys(e).length) onSubmit()
  }
  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold mb-1">Plan your trip</h1>
      <p className="text-slate-500 mb-6">{days > 0 && days <= 14 ? `${days} day${days > 1 ? 's' : ''} selected` : 'Tell us what you like and we will build the plan.'}</p>
      <div className="card p-6 grid md:grid-cols-2 gap-5">
        <div className="md:col-span-2"><F errs={errs} k="destination" label="Destination" icon={MapPin}><input className="inp" placeholder="e.g. Goa" value={form.destination} onChange={(e) => set('destination', e.target.value)} /></F></div>
        <F errs={errs} k="departure_date" label="Departure date" icon={Calendar}><input type="date" className="inp" value={form.departure_date} onChange={(e) => set('departure_date', e.target.value)} /></F>
        <F errs={errs} k="return_date" label="Return date" icon={Calendar}><input type="date" className="inp" min={form.departure_date} value={form.return_date} onChange={(e) => set('return_date', e.target.value)} /></F>
        <F errs={errs} k="budget" label="Total budget" icon={Wallet}><input type="number" min="1" className="inp" placeholder="30000" value={form.budget} onChange={(e) => set('budget', e.target.value)} /></F>
        <F errs={errs} k="currency" label="Currency" icon={Wallet}><select className="inp" value={form.currency} onChange={(e) => set('currency', e.target.value)}>{['INR', 'USD', 'EUR', 'GBP'].map((c) => <option key={c}>{c}</option>)}</select></F>
        <F errs={errs} k="travelers" label="Travelers" icon={Users}><input type="number" min="1" max="20" className="inp" value={form.travelers} onChange={(e) => set('travelers', e.target.value)} /></F>
        <F errs={errs} k="travel_style" label="Travel style" icon={Compass}><select className="inp" value={form.travel_style} onChange={(e) => set('travel_style', e.target.value)}>{STYLES.map((s) => <option key={s}>{s}</option>)}</select></F>
        <div className="md:col-span-2">
          <p className="text-sm font-bold mb-2">Interests</p>
          <div className="flex flex-wrap gap-2">{INTERESTS.map((i) => <button type="button" key={i} onClick={() => toggle(i)} className={`px-4 py-2 rounded-full text-sm font-semibold border transition ${form.interests.includes(i) ? 'bg-navy text-white border-navy' : 'bg-white border-slate-200 hover:border-sky'}`}>{i}</button>)}</div>
          {errs.interests && <span className="text-sm text-red-600">{errs.interests}</span>}
        </div>
        <label className="md:col-span-2 block"><span className="text-sm font-bold">Additional preferences (optional)</span><textarea rows="3" className="inp mt-1" placeholder="Vegetarian food, travelling with a toddler..." value={form.notes} onChange={(e) => set('notes', e.target.value)} /></label>
        {error && <p className="md:col-span-2 bg-red-50 text-red-700 rounded-xl p-3 text-sm">{error}</p>}
        <button onClick={submit} disabled={loading} className="btn bg-accent text-navy md:col-span-2 disabled:opacity-60">
          {loading ? <><Loader2 className="animate-spin" size={18} /> Building your itinerary...</> : <><Sparkles size={18} /> Generate My AI Itinerary</>}
        </button>
      </div>
    </main>)
}

function Result({ r, form, loading, regenerate, edit, save, saveMsg }) {
  const c = form.currency
  const bd = r.budget_breakdown
  const rows = [['Accommodation', bd.accommodation], ['Food', bd.food], ['Transportation', bd.transportation], ['Activities', bd.activities], ['Miscellaneous', bd.miscellaneous]]
  const max = Math.max(...rows.map((x) => x[1]), 1)
  const recs = [[MapPin, 'Attractions', r.attractions], [Utensils, 'Restaurants', r.restaurants], [Camera, 'Local experiences', r.experiences], [Lightbulb, 'Travel tips', r.travel_tips]]
  return (
    <main className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      {r.is_demo && <p className="bg-accent/20 rounded-xl p-3 text-sm font-semibold">Demo mode: no Groq API key is set, so this plan is placeholder data.</p>}
      <section className="card p-6">
        <h1 className="text-3xl font-extrabold">{r.destination}</h1>
        <p className="text-slate-500 mt-1">{r.summary}</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">
          {[[Calendar, 'Dates', `${form.departure_date} to ${form.return_date}`], [Clock, 'Duration', `${r.duration} days`], [Users, 'Travelers', form.travelers], [Wallet, 'Estimated total', fmt(r.total_estimated_cost, c)]].map(([I, l, v]) => (
            <div key={l} className="bg-bg rounded-xl p-4"><I size={18} className="text-sky mb-1" /><p className="text-xs text-slate-500">{l}</p><p className="font-bold">{v}</p></div>))}
        </div>
        <div className="no-print flex flex-wrap gap-3 mt-5">
          <button onClick={regenerate} disabled={loading} className="btn bg-navy text-white">{loading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Regenerate Itinerary</button>
          <button onClick={edit} className="btn bg-white border border-slate-200"><Pencil size={16} /> Edit Preferences</button>
          <button onClick={() => window.print()} className="btn bg-white border border-slate-200"><Printer size={16} /> Print / Save as PDF</button>
          <button onClick={save} className="btn bg-sky text-white"><Save size={16} /> Save trip</button>
        </div>
        {saveMsg && <p className="text-sm mt-3 font-semibold text-sky">{saveMsg}</p>}
      </section>
      <section className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {r.days.map((d) => (
            <article key={d.day} className="card p-6">
              <p className="text-sm font-bold text-sky">Day {d.day} · {d.date}</p>
              <h2 className="text-xl font-extrabold mb-4">{d.title}</h2>
              <div className="space-y-4">
                {d.activities.map((a, i) => (
                  <div key={i} className="border-l-4 border-accent pl-4">
                    <p className="text-xs font-bold text-accent">{a.time}{a.suggested_time && ` at ${a.suggested_time}`}</p>
                    <p className="font-bold">{a.name}</p>
                    <p className="text-sm text-slate-600">{a.description}</p>
                    <p className="text-xs text-slate-500 mt-1 flex flex-wrap gap-x-4"><span><MapPin size={12} className="inline" /> {a.location}</span><span><Clock size={12} className="inline" /> {a.duration}</span><span>{fmt(a.estimated_cost, c)} (est.)</span></p>
                  </div>))}
              </div>
            </article>))}
        </div>
        <aside className="space-y-5">
          <div className="card p-6">
            <h2 className="text-xl font-extrabold mb-4">Budget breakdown</h2>
            {rows.map(([l, v]) => (<div key={l} className="mb-3"><div className="flex justify-between text-sm"><span>{l}</span><b>{fmt(v, c)}</b></div><div className="h-2 bg-slate-100 rounded-full"><div className="h-2 rounded-full bg-sky" style={{ width: `${(v / max) * 100}%` }} /></div></div>))}
            <div className="border-t pt-3 mt-4 text-sm space-y-1">
              <p className="flex justify-between"><span>Total estimated expenses</span><b>{fmt(r.total_estimated_cost, c)}</b></p>
              <p className="flex justify-between"><span>Remaining budget</span><b className={r.remaining_budget < 0 ? 'text-red-600' : 'text-green-600'}>{fmt(r.remaining_budget, c)}</b></p>
            </div>
            <p className="text-xs text-slate-500 mt-3">Estimates only, not verified live prices.</p>
          </div>
          {recs.map(([I, t, items]) => items?.length > 0 && (<div key={t} className="card p-6"><h3 className="font-extrabold flex items-center gap-2 mb-2"><I size={16} className="text-sky" />{t}</h3><ul className="text-sm text-slate-600 list-disc pl-5 space-y-1">{items.map((x, i) => <li key={i}>{x}</li>)}</ul></div>))}
        </aside>
      </section>
    </main>)
}
