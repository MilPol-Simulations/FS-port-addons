import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabase";
import type { Mod } from "../types";

export default function Home() {
  const [mods, setMods] = useState<Mod[] | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    supabase
      .from("mods")
      .select("*")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setMods(data as Mod[]);
      });
  }, []);

  const shown = (mods ?? []).filter((m) =>
    `${m.title} ${m.author ?? ""} ${m.description}`.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <>
      <section className="hero">
        <h1>MSFS 2024 add-ons</h1>
        <p>Aircraft, scenery and tweaks for Microsoft Flight Simulator 2024. Downloads are hosted on ModsFire.</p>
        <input
          className="search"
          type="search"
          placeholder="Search mods…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </section>

      {error && <p className="error">Couldn't load mods: {error}</p>}
      {!mods && !error && <p className="muted">Loading…</p>}
      {mods && shown.length === 0 && (
        <p className="muted">{mods.length === 0 ? "No mods published yet." : "No mods match your search."}</p>
      )}

      <div className="grid">
        {shown.map((m) => (
          <Link key={m.id} to={`/mod/${m.slug}`} className="card">
            <div className="thumb">
              {m.photo_url ? <img src={m.photo_url} alt={m.title} loading="lazy" /> : <span>No photo</span>}
            </div>
            <div className="card-body">
              <h3>{m.title}</h3>
              {m.author && <div className="muted small">by {m.author}</div>}
              <p>{m.description.length > 110 ? m.description.slice(0, 110) + "…" : m.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
