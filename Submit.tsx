import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabase";
import { useAuth } from "../auth";
import type { Mod } from "../types";
import { MAX_FILE_MB, slugify, uploadPhoto, uploadSubmission } from "../util";

export default function Submit() {
  const { user, loading } = useAuth();
  const [mine, setMine] = useState<Mod[]>([]);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadMine = () => {
    if (!user) return;
    supabase
      .from("mods")
      .select("*")
      .eq("submitted_by", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setMine((data as Mod[]) ?? []));
  };
  useEffect(loadMine, [user]);

  if (loading) return <p className="muted">Loading…</p>;
  if (!user) {
    return (
      <div className="panel narrow">
        <h2>Submit a mod</h2>
        <p>You need an account to submit a mod for review.</p>
        <Link className="btn" to="/login">Sign in or sign up</Link>
      </div>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    if (!file && !link.trim()) return setErr("Attach your mod file or paste a download link.");
    if (file && file.size > MAX_FILE_MB * 1024 * 1024)
      return setErr(`File is over ${MAX_FILE_MB} MB. Please paste a download link instead.`);
    if (photo && photo.size > 8 * 1024 * 1024) return setErr("Photo must be under 8 MB.");

    setBusy(true);
    try {
      const photo_url = photo ? await uploadPhoto(photo, user!.id) : null;
      const file_path = file ? await uploadSubmission(file, user!.id) : null;
      const { error } = await supabase.from("mods").insert({
        slug: slugify(title),
        title: title.trim(),
        author: author.trim() || null,
        description: description.trim(),
        photo_url,
        file_path,
        source_link: link.trim() || null,
        status: "pending",
        submitted_by: user!.id,
      });
      if (error) throw error;
      setMsg("Thanks! Your mod has been sent for review.");
      setTitle(""); setAuthor(""); setDescription(""); setPhoto(null); setFile(null); setLink("");
      (e.target as HTMLFormElement).reset();
      loadMine();
    } catch (x: any) {
      setErr(x.message ?? "Something went wrong.");
    }
    setBusy(false);
  }

  return (
    <>
      <form className="panel" onSubmit={onSubmit}>
        <h2>Submit a mod</h2>
        <p className="muted">
          Submissions are reviewed by the site admin before being uploaded to ModsFire and published here.
        </p>
        <label>Mod name
          <input required maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>Author / credit
          <input maxLength={100} value={author} onChange={(e) => setAuthor(e.target.value)} />
        </label>
        <label>Description
          <textarea required rows={6} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label>Photo (screenshot of the mod)
          <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
        </label>
        <label>Mod file (.zip, up to {MAX_FILE_MB} MB)
          <input type="file" accept=".zip,.rar,.7z" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <label>…or a download link for larger files
          <input type="url" placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} />
        </label>
        {err && <p className="error">{err}</p>}
        {msg && <p className="ok">{msg}</p>}
        <button className="btn" disabled={busy}>{busy ? "Uploading…" : "Send for review"}</button>
      </form>

      {mine.length > 0 && (
        <section className="panel">
          <h2>Your submissions</h2>
          <ul className="list">
            {mine.map((m) => (
              <li key={m.id}>
                <span>{m.status === "approved" ? <Link to={`/mod/${m.slug}`}>{m.title}</Link> : m.title}</span>
                <span className={`badge ${m.status}`}>{m.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
