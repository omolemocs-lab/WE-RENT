import React, { useEffect, useMemo, useState } from "react";

// WE RENT — single-file React app
// Goal: Landlords/agents can list rentals in South Africa; tenants can browse & contact agents.
// Notes: No backend required. Data persists to localStorage. Ready for static hosting (Netlify / Vercel / GitHub Pages).

// ---------- Utilities
const provinces = [
  "Gauteng",
  "Western Cape",
  "KwaZulu-Natal",
  "Eastern Cape",
  "Free State",
  "Limpopo",
  "Mpumalanga",
  "North West",
  "Northern Cape",
];

const propertyTypes = ["Apartment", "House", "Townhouse", "Cottage", "Studio", "Loft", "Room", "Garden Flat"];

const randFmt = (n) => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(Number(n || 0));

const uid = () => Math.random().toString(36).slice(2, 10);

const saveLS = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const loadLS = (k, fallback) => {
  try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; } catch { return fallback; }
};

// ---------- Demo seed data (only used if no listings yet)
const seedListings = [
  {
    id: uid(),
    title: "Modern 3 Bed, 2 Bath in Mooikloof",
    type: "Apartment",
    price: 11500,
    deposit: 11500,
    bedrooms: 3,
    bathrooms: 2,
    parking: 2,
    furnished: false,
    pets: false,
    province: "Gauteng",
    city: "Pretoria East",
    suburb: "Mooikloof",
    address: "Mooikloof Ridge, Pretoria",
    description: "Brand-new unit with open-plan living, 24/7 security, clubhouse & pool. Prepaid electricity.",
    images: [
      "https://images.unsplash.com/photo-1501183638710-841dd1904471?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1523217582562-09d0def993a6?q=80&w=1200&auto=format&fit=crop",
    ],
    agent: {
      name: "Omolemo Segoale",
      agency: "AproPhero Realty",
      phone: "+27 65 841 9810",
      email: "omolemo.cs@gmail.com",
      whatsapp: "+27658419810",
    },
    amenities: ["Security Complex", "Pool", "Clubhouse", "Balcony"],
    availableFrom: new Date().toISOString().slice(0,10),
    createdAt: Date.now(),
  },
  {
    id: uid(),
    title: "Spacious 1 Bed in Sandton CBD",
    type: "Apartment",
    price: 9500,
    deposit: 9500,
    bedrooms: 1,
    bathrooms: 1,
    parking: 1,
    furnished: true,
    pets: false,
    province: "Gauteng",
    city: "Johannesburg",
    suburb: "Sandton",
    address: "5th Street, Sandton",
    description: "Walk to Gautrain. Generator & fibre included. Perfect for professionals.",
    images: [
      "https://images.unsplash.com/photo-1493809842364-78817add7ffb?q=80&w=1200&auto=format&fit=crop",
    ],
    agent: {
      name: "Nathi Dlamini",
      agency: "Prosper Properties",
      phone: "+27 82 555 1212",
      email: "sandton@prosper.co.za",
      whatsapp: "+27825551212",
    },
    amenities: ["Generator", "Fibre", "Concierge"],
    availableFrom: new Date(Date.now() + 86400000*7).toISOString().slice(0,10),
    createdAt: Date.now() - 86400000*3,
  },
  {
    id: uid(),
    title: "Pet-Friendly 2 Bed Townhouse",
    type: "Townhouse",
    price: 8200,
    deposit: 8200,
    bedrooms: 2,
    bathrooms: 1,
    parking: 1,
    furnished: false,
    pets: true,
    province: "Western Cape",
    city: "Cape Town",
    suburb: "Parklands",
    address: "Parklands North, CT",
    description: "Sunny garden unit close to MyCiti. Water included.",
    images: [
      "https://images.unsplash.com/photo-1574362848149-112a82b33f74?q=80&w=1200&auto=format&fit=crop",
    ],
    agent: {
      name: "Aisha Jacobs",
      agency: "Atlantic Letting",
      phone: "+27 21 555 9988",
      email: "lets@atlanticletting.co.za",
      whatsapp: "+27215559988",
    },
    amenities: ["Private Garden", "Burglar Bars", "Water Included"],
    availableFrom: new Date().toISOString().slice(0,10),
    createdAt: Date.now() - 86400000*10,
  },
];

// ---------- Components
function Header({ active, setActive }) {
  return (
    <header className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-black text-white grid place-items-center font-bold">WR</div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">WE RENT</h1>
            <p className="text-xs text-neutral-500 -mt-1">South Africa’s free rental hub</p>
          </div>
        </div>
        <nav className="flex items-center gap-1 text-sm">
          {[
            { key: "browse", label: "Browse" },
            { key: "list", label: "List a Property" },
            { key: "mine", label: "My Listings" },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setActive(t.key)}
              className={`px-3 py-2 rounded-xl transition border ${
                active === t.key ? "bg-black text-white" : "hover:bg-neutral-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

function SearchBar({ q, setQ, onClear }) {
  return (
    <div className="flex flex-col md:flex-row gap-2 md:items-center">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search suburb, city, keyword…"
        className="flex-1 rounded-2xl border px-4 py-3"
      />
      {q && (
        <button onClick={onClear} className="px-4 py-3 rounded-2xl border hover:bg-neutral-100">Clear</button>
      )}
    </div>
  );
}

function Filters({ filters, setFilters, sort, setSort }) {
  const update = (k, v) => setFilters((f) => ({ ...f, [k]: v }));
  return (
    <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
      <select className="rounded-2xl border px-3 py-3" value={filters.province} onChange={(e)=>update("province", e.target.value)}>
        <option value="">All Provinces</option>
        {provinces.map(p => <option key={p} value={p}>{p}</option>)}
      </select>
      <input className="rounded-2xl border px-3 py-3" placeholder="City" value={filters.city} onChange={(e)=>update("city", e.target.value)} />
      <select className="rounded-2xl border px-3 py-3" value={filters.type} onChange={(e)=>update("type", e.target.value)}>
        <option value="">Any Type</option>
        {propertyTypes.map(t => <option key={t} value={t}>{t}</option>)}
      </select>
      <input className="rounded-2xl border px-3 py-3" type="number" placeholder="Min Price" value={filters.minPrice} onChange={(e)=>update("minPrice", e.target.value)} />
      <input className="rounded-2xl border px-3 py-3" type="number" placeholder="Max Price" value={filters.maxPrice} onChange={(e)=>update("maxPrice", e.target.value)} />
      <select className="rounded-2xl border px-3 py-3" value={sort} onChange={(e)=>setSort(e.target.value)}>
        <option value="new">Newest</option>
        <option value="low">Price: Low to High</option>
        <option value="high">Price: High to Low</option>
      </select>
    </div>
  );
}

function Card({ item, onView, onContact }) {
  return (
    <div className="rounded-2xl border overflow-hidden hover:shadow-md transition bg-white">
      <div className="aspect-video w-full bg-neutral-100 overflow-hidden">
        <img src={item.images?.[0]} alt={item.title} className="w-full h-full object-cover" />
      </div>
      <div className="p-4 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold leading-tight">{item.title}</h3>
          <div className="text-right">
            <div className="font-extrabold">{randFmt(item.price)}<span className="text-xs font-normal">/mo</span></div>
            <div className="text-xs text-neutral-500">Deposit {randFmt(item.deposit)}</div>
          </div>
        </div>
        <div className="text-sm text-neutral-600 flex flex-wrap gap-2">
          <span>{item.suburb}, {item.city}</span>
          <span>•</span>
          <span>{item.bedrooms} bd</span>
          <span>•</span>
          <span>{item.bathrooms} ba</span>
          {item.parking ? (<><span>•</span><span>{item.parking} parking</span></>) : null}
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={() => onView(item)} className="px-4 py-2 rounded-xl border hover:bg-neutral-100">Details</button>
          <button onClick={() => onContact(item)} className="px-4 py-2 rounded-xl bg-black text-white">Contact Agent</button>
        </div>
      </div>
    </div>
  );
}

function Modal({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/40">
      <div className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl">
        <div className="flex justify-end p-3">
          <button onClick={onClose} className="px-3 py-1 rounded-lg border hover:bg-neutral-100">Close</button>
        </div>
        <div className="px-6 pb-6 -mt-2">{children}</div>
      </div>
    </div>
  );
}

function ListingDetails({ item }) {
  const [img, setImg] = useState(0);
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div>
        <div className="aspect-video w-full overflow-hidden rounded-2xl bg-neutral-100">
          <img src={item.images?.[img]} alt="" className="w-full h-full object-cover" />
        </div>
        <div className="flex gap-2 mt-2 overflow-x-auto">
          {item.images?.map((src, i) => (
            <button key={i} onClick={()=>setImg(i)} className={`h-16 aspect-video rounded-xl overflow-hidden border ${i===img?"ring-2 ring-black":""}`}>
              <img src={src} alt="thumb" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold leading-tight">{item.title}</h2>
        <div className="text-neutral-600">{item.address} • {item.suburb}, {item.city}, {item.province}</div>
        <div className="text-3xl font-extrabold">{randFmt(item.price)}<span className="text-sm font-normal">/mo</span></div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-xl border p-3">Bedrooms: <b>{item.bedrooms}</b></div>
          <div className="rounded-xl border p-3">Bathrooms: <b>{item.bathrooms}</b></div>
          <div className="rounded-xl border p-3">Parking: <b>{item.parking || 0}</b></div>
          <div className="rounded-xl border p-3">Furnished: <b>{item.furnished?"Yes":"No"}</b></div>
          <div className="rounded-xl border p-3">Pets: <b>{item.pets?"Allowed":"No"}</b></div>
          <div className="rounded-xl border p-3">Available: <b>{item.availableFrom}</b></div>
        </div>
        {item.amenities?.length ? (
          <div>
            <div className="text-sm font-semibold mb-1">Amenities</div>
            <div className="flex flex-wrap gap-2">
              {item.amenities.map((a, i) => (
                <span key={i} className="text-xs border rounded-xl px-2 py-1">{a}</span>
              ))}
            </div>
          </div>
        ) : null}
        <p className="text-sm leading-relaxed text-neutral-700 whitespace-pre-wrap">{item.description}</p>
        <div className="rounded-2xl border p-4">
          <div className="text-sm text-neutral-500">Listed by</div>
          <div className="font-semibold">{item.agent?.name} — {item.agent?.agency}</div>
          <div className="text-sm">{item.agent?.phone} • {item.agent?.email}</div>
        </div>
      </div>
    </div>
  );
}

function ContactAgent({ item, onLead }) {
  const [form, setForm] = useState({ name: "", phone: "", email: "", message: `Hi, I'm interested in ${item.title} in ${item.suburb}. Is it still available?` });
  const canSubmit = form.name && (form.phone || form.email);
  const waLink = item.agent?.whatsapp ? `https://wa.me/${item.agent.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(form.message)}` : null;
  return (
    <div className="grid md:grid-cols-5 gap-6">
      <div className="md:col-span-3">
        <h3 className="text-lg font-semibold mb-2">Send an enquiry</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input className="rounded-xl border px-3 py-3" placeholder="Your full name" value={form.name} onChange={(e)=>setForm({...form, name:e.target.value})} />
          <input className="rounded-xl border px-3 py-3" placeholder="Phone (optional)" value={form.phone} onChange={(e)=>setForm({...form, phone:e.target.value})} />
          <input className="rounded-xl border px-3 py-3 md:col-span-2" placeholder="Email (optional)" value={form.email} onChange={(e)=>setForm({...form, email:e.target.value})} />
          <textarea className="rounded-xl border px-3 py-3 md:col-span-2" rows={4} value={form.message} onChange={(e)=>setForm({...form, message:e.target.value})} />
        </div>
        <div className="flex gap-2 mt-3">
          <button
            disabled={!canSubmit}
            onClick={() => { onLead({ ...form, id: uid(), listingId: item.id, when: Date.now() }); setForm({ ...form, message: "Thanks! Your enquiry has been sent." }); }}
            className={`px-4 py-3 rounded-xl ${canSubmit?"bg-black text-white":"bg-neutral-200 text-neutral-500 cursor-not-allowed"}`}
          >
            Email Agent
          </button>
          {waLink && (
            <a href={waLink} target="_blank" rel="noreferrer" className="px-4 py-3 rounded-xl border hover:bg-neutral-100">Chat on WhatsApp</a>
          )}
          <a href={`tel:${item.agent?.phone?.replace(/\s/g, "")}`} className="px-4 py-3 rounded-xl border hover:bg-neutral-100">Call</a>
        </div>
        <p className="text-xs text-neutral-500 mt-2">* "Email Agent" stores this enquiry locally as a lead for the agent to view in "My Listings". For real email delivery, connect a form backend later (e.g. Formspree, Netlify Forms).</p>
      </div>
      <div className="md:col-span-2">
        <div className="rounded-2xl border p-4">
          <div className="text-sm text-neutral-500">Agent</div>
          <div className="font-semibold">{item.agent?.name}</div>
          <div className="text-sm">{item.agent?.agency}</div>
          <div className="text-sm mt-2">Phone: {item.agent?.phone}</div>
          <div className="text-sm">Email: {item.agent?.email}</div>
        </div>
        <div className="rounded-2xl border p-4 mt-3">
          <div className="text-sm font-semibold mb-1">Tips</div>
          <ul className="text-sm list-disc ml-4 space-y-1 text-neutral-700">
            <li>Never pay a viewing fee. Meet at the property.</li>
            <li>Verify the agent’s company and fidelity fund certificate (FFC).</li>
            <li>Use EFT and keep proof of payment for deposits/rent.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function ListForm({ onSave }) {
  const [data, setData] = useState({
    title: "",
    type: "Apartment",
    price: "",
    deposit: "",
    bedrooms: 1,
    bathrooms: 1,
    parking: 0,
    furnished: false,
    pets: false,
    province: "",
    city: "",
    suburb: "",
    address: "",
    description: "",
    images: "",
    agentName: "",
    agency: "",
    phone: "",
    email: "",
    whatsapp: "",
    availableFrom: new Date().toISOString().slice(0,10),
    amenities: "",
  });
  const canSubmit = data.title && data.price && data.deposit && data.province && data.city && data.suburb && data.address && (data.phone || data.email || data.whatsapp) && data.agentName;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    const item = {
      id: uid(),
      title: data.title.trim(),
      type: data.type,
      price: Number(data.price),
      deposit: Number(data.deposit),
      bedrooms: Number(data.bedrooms),
      bathrooms: Number(data.bathrooms),
      parking: Number(data.parking),
      furnished: Boolean(data.furnished),
      pets: Boolean(data.pets),
      province: data.province,
      city: data.city.trim(),
      suburb: data.suburb.trim(),
      address: data.address.trim(),
      description: data.description.trim(),
      images: data.images.split(/\s*,\s*/).filter(Boolean),
      agent: { name: data.agentName.trim(), agency: data.agency.trim(), phone: data.phone.trim(), email: data.email.trim(), whatsapp: data.whatsapp.trim() },
      amenities: data.amenities.split(/\s*,\s*/).filter(Boolean),
      availableFrom: data.availableFrom,
      createdAt: Date.now(),
    };
    onSave(item);
    setData({ ...data, title: "", price: "", deposit: "", city: "", suburb: "", address: "", description: "", images: "", agentName: "", agency: "", phone: "", email: "", whatsapp: "", amenities: "" });
  };

  return (
    <form onSubmit={handleSubmit} className="grid md:grid-cols-2 gap-4">
      <div className="md:col-span-2">
        <label className="text-sm font-semibold">Listing title</label>
        <input className="w-full rounded-xl border px-3 py-3" placeholder="e.g. Sunny 2 Bed in Parklands" value={data.title} onChange={(e)=>setData({...data, title:e.target.value})} />
      </div>
      <div>
        <label className="text-sm font-semibold">Type</label>
        <select className="w-full rounded-xl border px-3 py-3" value={data.type} onChange={(e)=>setData({...data, type:e.target.value})}>
          {propertyTypes.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div>
        <label className="text-sm font-semibold">Available from</label>
        <input type="date" className="w-full rounded-xl border px-3 py-3" value={data.availableFrom} onChange={(e)=>setData({...data, availableFrom:e.target.value})} />
      </div>
      <div>
        <label className="text-sm font-semibold">Monthly Rent (ZAR)</label>
        <input type="number" className="w-full rounded-xl border px-3 py-3" value={data.price} onChange={(e)=>setData({...data, price:e.target.value})} />
      </div>
      <div>
        <label className="text-sm font-semibold">Deposit (ZAR)</label>
        <input type="number" className="w-full rounded-xl border px-3 py-3" value={data.deposit} onChange={(e)=>setData({...data, deposit:e.target.value})} />
      </div>
      <div>
        <label className="text-sm font-semibold">Bedrooms</label>
        <input type="number" className="w-full rounded-xl border px-3 py-3" min={0} value={data.bedrooms} onChange={(e)=>setData({...data, bedrooms:e.target.value})} />
      </div>
      <div>
        <label className="text-sm font-semibold">Bathrooms</label>
        <input type="number" className="w-full rounded-xl border px-3 py-3" min={0} value={data.bathrooms} onChange={(e)=>setData({...data, bathrooms:e.target.value})} />
      </div>
      <div>
        <label className="text-sm font-semibold">Parking Bays</label>
        <input type="number" className="w-full rounded-xl border px-3 py-3" min={0} value={data.parking} onChange={(e)=>setData({...data, parking:e.target.value})} />
      </div>
      <div className="flex items-center gap-3">
        <label className="text-sm font-semibold">Furnished</label>
        <input type="checkbox" checked={data.furnished} onChange={(e)=>setData({...data, furnished:e.target.checked})} />
        <label className="text-sm font-semibold ml-6">Pets Allowed</label>
        <input type="checkbox" checked={data.pets} onChange={(e)=>setData({...data, pets:e.target.checked})} />
      </div>
      <div>
        <label className="text-sm font-semibold">Province</label>
        <select className="w-full rounded-xl border px-3 py-3" value={data.province} onChange={(e)=>setData({...data, province:e.target.value})}>
          <option value="">Select…</option>
          {provinces.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div>
        <label className="text-sm font-semibold">City/Town</label>
        <input className="w-full rounded-xl border px-3 py-3" value={data.city} onChange={(e)=>setData({...data, city:e.target.value})} />
      </div>
      <div>
        <label className="text-sm font-semibold">Suburb</label>
        <input className="w-full rounded-xl border px-3 py-3" value={data.suburb} onChange={(e)=>setData({...data, suburb:e.target.value})} />
      </div>
      <div className="md:col-span-2">
        <label className="text-sm font-semibold">Street Address</label>
        <input className="w-full rounded-xl border px-3 py-3" value={data.address} onChange={(e)=>setData({...data, address:e.target.value})} />
      </div>
      <div className="md:col-span-2">
        <label className="text-sm font-semibold">Description</label>
        <textarea rows={4} className="w-full rounded-xl border px-3 py-3" value={data.description} onChange={(e)=>setData({...data, description:e.target.value})} />
      </div>
      <div className="md:col-span-2">
        <label className="text-sm font-semibold">Image URLs (comma-separated)</label>
        <input className="w-full rounded-xl border px-3 py-3" placeholder="https://… , https://…" value={data.images} onChange={(e)=>setData({...data, images:e.target.value})} />
      </div>
      <div className="md:col-span-2">
        <label className="text-sm font-semibold">Amenities (comma-separated)</label>
        <input className="w-full rounded-xl border px-3 py-3" placeholder="Pool, Fibre, Balcony" value={data.amenities} onChange={(e)=>setData({...data, amenities:e.target.value})} />
      </div>

      <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-neutral-50 rounded-2xl border">
        <div className="md:col-span-2 text-sm font-semibold">Agent / Landlord Contact</div>
        <input className="rounded-xl border px-3 py-3" placeholder="Full name" value={data.agentName} onChange={(e)=>setData({...data, agentName:e.target.value})} />
        <input className="rounded-xl border px-3 py-3" placeholder="Agency (optional)" value={data.agency} onChange={(e)=>setData({...data, agency:e.target.value})} />
        <input className="rounded-xl border px-3 py-3" placeholder="Phone" value={data.phone} onChange={(e)=>setData({...data, phone:e.target.value})} />
        <input className="rounded-xl border px-3 py-3" placeholder="Email" type="email" value={data.email} onChange={(e)=>setData({...data, email:e.target.value})} />
        <input className="rounded-xl border px-3 py-3" placeholder="WhatsApp e.g. +2782…" value={data.whatsapp} onChange={(e)=>setData({...data, whatsapp:e.target.value})} />
      </div>

      <div className="md:col-span-2 flex justify-end gap-2">
        <button type="reset" onClick={()=>window.scrollTo({top:0, behavior:"smooth"})} className="px-4 py-3 rounded-xl border">Reset</button>
        <button disabled={!canSubmit} className={`px-4 py-3 rounded-xl ${canSubmit?"bg-black text-white":"bg-neutral-200 text-neutral-500 cursor-not-allowed"}`}>Save Listing</button>
      </div>
    </form>
  );
}

function EmptyState({ title, subtitle, action }) {
  return (
    <div className="text-center py-16 border rounded-3xl">
      <div className="text-2xl font-bold">{title}</div>
      <div className="text-neutral-600 mt-2">{subtitle}</div>
      {action}
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("browse");
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState({ province: "", city: "", type: "", minPrice: "", maxPrice: "" });
  const [sort, setSort] = useState("new");
  const [listings, setListings] = useState(() => loadLS("werent:listings", null) || seedListings);
  const [leads, setLeads] = useState(() => loadLS("werent:leads", []));

  const [view, setView] = useState(null); // listing in modal
  const [contact, setContact] = useState(null);

  useEffect(() => saveLS("werent:listings", listings), [listings]);
  useEffect(() => saveLS("werent:leads", leads), [leads]);

  const onSaveListing = (item) => {
    setListings((prev) => [item, ...prev]);
    setTab("mine");
  };

  const onNewLead = (lead) => {
    setLeads((prev) => [lead, ...prev]);
    alert("Enquiry captured for agent. (See My Listings → Leads)");
  };

  const filtered = useMemo(() => {
    let arr = [...listings];
    // text search
    if (q) {
      const t = q.toLowerCase();
      arr = arr.filter((i) => [i.title, i.description, i.city, i.suburb, i.address].join(" ").toLowerCase().includes(t));
    }
    if (filters.province) arr = arr.filter(i => i.province === filters.province);
    if (filters.city) arr = arr.filter(i => i.city.toLowerCase().includes(filters.city.toLowerCase()));
    if (filters.type) arr = arr.filter(i => i.type === filters.type);
    if (filters.minPrice) arr = arr.filter(i => i.price >= Number(filters.minPrice));
    if (filters.maxPrice) arr = arr.filter(i => i.price <= Number(filters.maxPrice));

    if (sort === "low") arr.sort((a,b)=>a.price-b.price);
    else if (sort === "high") arr.sort((a,b)=>b.price-a.price);
    else arr.sort((a,b)=>b.createdAt - a.createdAt);

    return arr;
  }, [q, filters, sort, listings]);

  const myListings = listings.filter(l => l.agent?.email || l.agent?.phone || l.agent?.name);

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <Header active={tab} setActive={setTab} />

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 pt-8">
        <div className="rounded-3xl p-6 md:p-10 bg-gradient-to-br from-neutral-900 to-black text-white">
          <div className="grid md:grid-cols-2 gap-6 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-extrabold leading-tight">Find your next home — or list it for free.</h2>
              <p className="mt-3 text-neutral-300">WE RENT connects tenants with landlords & property agents across South Africa. No sign-up needed to browse or list.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <button onClick={()=>setTab("browse")} className="px-4 py-3 rounded-xl bg-white text-black">Start Browsing</button>
                <button onClick={()=>setTab("list")} className="px-4 py-3 rounded-xl border border-white/30">List a Property</button>
              </div>
            </div>
            <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
              <div className="text-sm mb-2">Quick Search</div>
              <SearchBar q={q} setQ={setQ} onClear={()=>setQ("")} />
              <div className="mt-3"><Filters filters={filters} setFilters={setFilters} sort={sort} setSort={setSort} /></div>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {tab === "browse" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-neutral-600">{filtered.length} result(s)</div>
              <button onClick={()=>{ setQ(""); setFilters({ province:"", city:"", type:"", minPrice:"", maxPrice:"" }); setSort("new"); }} className="text-sm underline">Reset filters</button>
            </div>
            {filtered.length === 0 ? (
              <EmptyState
                title="No properties found"
                subtitle="Try clearing filters or searching a different area."
                action={<button onClick={()=>setTab("list")} className="mt-4 px-4 py-3 rounded-xl bg-black text-white">List a Property</button>}
              />
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((item) => (
                  <Card key={item.id} item={item} onView={setView} onContact={setContact} />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "list" && (
          <div className="space-y-6">
            <div>
              <h3 className="text-2xl font-bold">List a Property</h3>
              <p className="text-neutral-600">Free for landlords and agents. Your listing goes live immediately and is visible to all visitors.</p>
            </div>
            <ListForm onSave={onSaveListing} />
          </div>
        )}

        {tab === "mine" && (
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold">My Listings</h3>
                <button onClick={()=>setTab("list")} className="px-3 py-2 rounded-xl border">+ New Listing</button>
              </div>
              {myListings.length === 0 ? (
                <EmptyState
                  title="No listings yet"
                  subtitle="Create your first property listing to get enquiries."
                  action={<button onClick={()=>setTab("list")} className="mt-4 px-4 py-3 rounded-xl bg-black text-white">Create Listing</button>}
                />
              ) : (
                <div className="grid gap-3">
                  {myListings.map((l) => (
                    <div key={l.id} className="rounded-2xl border p-3 flex gap-3 items-center bg-white">
                      <img src={l.images?.[0]} alt="" className="w-28 h-20 object-cover rounded-xl border" />
                      <div className="flex-1">
                        <div className="font-semibold">{l.title}</div>
                        <div className="text-sm text-neutral-600">{l.suburb}, {l.city} • {randFmt(l.price)}/mo • {l.bedrooms} bd</div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={()=>setView(l)} className="px-3 py-2 rounded-xl border">Preview</button>
                        <button onClick={()=>setContact(l)} className="px-3 py-2 rounded-xl bg-black text-white">Share Contact</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-4">
              <div className="rounded-2xl border p-4 bg-white">
                <div className="font-semibold mb-2">Leads ({leads.length})</div>
                {leads.length === 0 ? (
                  <div className="text-sm text-neutral-600">No enquiries yet. When tenants use the contact form, they’ll appear here.</div>
                ) : (
                  <ul className="space-y-3">
                    {leads.map((lead) => (
                      <li key={lead.id} className="rounded-xl border p-3">
                        <div className="text-sm"><b>{lead.name}</b> — {lead.phone || lead.email || "No contact given"}</div>
                        <div className="text-xs text-neutral-500">{new Date(lead.when).toLocaleString()}</div>
                        <div className="text-sm mt-1 whitespace-pre-wrap">{lead.message}</div>
                      </li>
                    ))}
                  </ul>
                )}
                {leads.length > 0 && (
                  <button onClick={()=>{ if(confirm("Clear all leads?")) setLeads([]); }} className="mt-3 text-xs underline">Clear leads</button>
                )}
              </div>
              <div className="rounded-2xl border p-4 bg-white">
                <div className="font-semibold mb-2">How to share your listing</div>
                <ol className="text-sm list-decimal ml-4 space-y-1 text-neutral-700">
                  <li>Open the listing preview and copy the page URL.</li>
                  <li>Share on WhatsApp, Facebook Marketplace, or Instagram.</li>
                  <li>Ask tenants to enquire via the contact form.</li>
                </ol>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="max-w-7xl mx-auto px-4 pb-10">
        <div className="rounded-3xl border p-6 bg-white">
          <div className="grid md:grid-cols-4 gap-6 text-sm">
            <div>
              <div className="font-bold">WE RENT</div>
              <div className="text-neutral-600 mt-1">Free rentals marketplace for South Africa. Created to help landlords, agents & tenants connect quickly.</div>
            </div>
            <div>
              <div className="font-semibold">Popular Searches</div>
              <ul className="mt-2 space-y-1 text-neutral-700">
                <li>Sandton apartments</li>
                <li>Pretoria East 3 beds</li>
                <li>Cape Town pet-friendly</li>
              </ul>
            </div>
            <div>
              <div className="font-semibold">For Landlords & Agents</div>
              <ul className="mt-2 space-y-1 text-neutral-700">
                <li>List your property</li>
                <li>Capture & manage leads</li>
                <li>Share on social media</li>
              </ul>
            </div>
            <div>
              <div className="font-semibold">Legal</div>
              <ul className="mt-2 space-y-1 text-neutral-700">
                <li>Beware of scams</li>
                <li>POPIA-friendly contact forms</li>
                <li>Terms coming soon</li>
              </ul>
            </div>
          </div>
          <div className="text-xs text-neutral-500 mt-6">© {new Date().getFullYear()} WE RENT • Built with ❤️</div>
        </div>
      </footer>

      {/* Modals */}
      <Modal open={!!view} onClose={()=>setView(null)}>
        {view && <ListingDetails item={view} />}
      </Modal>
      <Modal open={!!contact} onClose={()=>setContact(null)}>
        {contact && <ContactAgent item={contact} onLead={(l)=>{ setLeads((prev)=>[l, ...prev]); }} />}
      </Modal>
    </div>
  );
}
