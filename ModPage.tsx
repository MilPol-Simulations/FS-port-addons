import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../supabase";
import type { Mod } from "../types";
import { formatDate } from "../util";

export default function ModPage() {
  const { slug } = useParams();
  const [mod, setMod] = useState<Mod | null | undefined>(undefined);

  useEffect(() => {
    supabase
      .from("mods")
      .select("*")
      .eq("slug", slug ?? "")
      .maybeSingle()
      .then(({ data }) => setMod((data as Mod) ?? null));
  }, [slug]);

  if (mod === undefined) return <p className="muted">Loading…</p>;
  if (mod === null) return <p>Mod not found. <Link to="/">Back to all mods</Link></p>;

  return (
    <article className="mod">
      <Link to="/" className="muted small">← All mods</Link>
      <h1>{mod.title}</h1>
      <div className="muted small">
        {mod.author && <>by {mod.author} · </>}
        {formatDate(mod.created_at)}
        {mod.status !== "approved" && <span className="badge">{mod.status} (only you can see this)</span>}
      </div>
      {mod.photo_url && <img className="hero-img" src={mod.photo_url} alt={mod.title} />}
      <p className="desc">{mod.description}</p>
      {mod.modsfire_url ? (
        <a className="btn" href={mod.modsfire_url} target="_blank" rel="noopener noreferrer">
          Download on ModsFire
        </a>
      ) : (
        <p className="muted">Download link coming soon.</p>
      )}
    </article>
  );
}
