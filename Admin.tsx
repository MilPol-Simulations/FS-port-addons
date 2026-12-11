import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabase";
import { useAuth } from "../auth";
import type { Mod, ModStatus } from "../types";
import { formatDate, slugify, uploadPhoto } from "../util";

type Draft = Partial<Mod>;

function Editor({ initial, onDone, onCancel }: { initial: Draft; onDone: () => void; onCancel: () => void }) {
  const { user } = useAuth();
  const [d, setD] = useState<Draft>(initial);
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const isNew = !initial.id;

  const set = (k: keyof Mod, v: string) => setD((p) => ({ ...p, [k]: v }));

  async function downloadSubmission() {
    const { data, error } = await supabase.storage.from("submissions").createSignedUrl(d.file_path!, 3600);
    if (error) return setErr(error.message);
    window.open(data.signedUrl, "_blank");
  }

  async function save(status: ModStatus) {
    setErr("");
    if (!d.title?.trim() || !d.description?.trim()) return setErr("Title and description are required.");
    if (status === "approved" && !d.modsfire_url?.trim())
      return setErr("Add the ModsFire link before publishing.");
    setBusy(true);
    try {
      const photo_url = photo ? await uploadPhoto(photo, user!.id) : d.photo_url ?? null;
      const row = {
        title: d.title!.trim(),
        author: d.author?.trim() || null,
        description: d.description!.trim(),
        modsfire_url: d.modsfire_url?.trim() || null,
        photo_url,
        status,
      };
      const res = isNew
        ? await supabase.from("mods").insert({ ...row, slug: slugify(row.title), submitted_by: user!.id })
        : await supabase.from("mods").update(row).eq("id", d.id!);
      if (res.error) throw res.error;
      onDone();
    } catch (x: any) {
      setErr(x.message ?? "Save failed.");
    }
    setBusy(false);
  }

  async function remove() {
    if (!confirm("Delete this mod permanently?")) return;
    setBusy(true);
    const { error } = await supabase.from("mods").delete().eq("id", d.id!);
    if (error) setErr(error.message);
    else {
      if (d.file_path) await supabase.storage.from("submissions").remove([d.file_path]);
      onDone();
    }
    setBusy(false);
  }

  return (
    <form className="panel" onSubmit={(e: FormEvent) => e.preventDefault()}>
      <h3>{isNew ? "New mod page" : `Edit: ${initial.title}`}</h3>
      <label>Title
        <input value={d.title ?? ""} onChange={(e) => set("title", e.target.value)} />
      </label>
      <label>Author / credit
        <input value={d.author ?? ""} onChange={(e) => set("author", e.target.value)} />
      </label>
      <label>Description
        <textarea rows={7} value={d.description ?? ""} onChange={(e) => set("description", e.target.value)} />
      </label>
      <label>Photo
        {d.photo_url && !photo && <img className="preview" src={d.photo_url} alt="" />}
        <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
      </label>
      <label>ModsFire link
        <input type="url" placeholder="https://modsfire.com/…" value={d.modsfire_url ?? ""} onChange={(e) => set("modsfire_url", e.target.value)} />
      </label>

      {(d.file_path || d.source_link) && (
        <div className="note">
          <strong>Submitted file:</strong>{" "}
          {d.file_path && <button type="button" className="link-btn" onClick={downloadSubmission}>Download the uploaded file</button>}
          {d.source_link && <> {d.file_path && "· "}<a href={d.source_link} target="_blank" rel="noopener noreferrer">External link</a></>}
          <div className="muted small">Upload it to ModsFire, paste the ModsFire link above, then publish.</div>
        </div>
      )}

      {err && <p className="error">{err}</p>}
      <div className="row">
        <button type="button" className="btn" disabled={busy} onClick={() => save("approved")}>
          {d.status === "approved" ? "Save changes" : "Publish"}
        </button>
        {d.status !== "approved" && (
          <button type="button" className="btn ghost" disabled={busy} onClick={() => save(isNew ? "pending" : (d.status as ModStatus))}>
            Save draft
          </button>
        )}
        {!isNew && d.status === "pending" && (
          <button type="button" className="btn ghost" disabled={busy} onClick={() => save("rejected")}>Reject</button>
        )}
        {!isNew && <button type="button" className="btn danger" disabled={busy} onClick={remove}>Delete</button>}
        <button type="button" className="link-btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function Admin() {
  const { user, isAdmin, loading } = useAuth();
  const [mods, setMods] = useState<Mod[]>([]);
  const [editing, setEditing] = useState<Draft | null>(null);

  const load = () =>
    supabase
      .from("mods")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => setMods((data as Mod[]) ?? []));

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin]);

  if (loading) return <p className="muted">Loading…</p>;
  if (!user) return <p>Please <Link to="/login">sign in</Link>.</p>;
  if (!isAdmin) return <p>This page is for the site administrator.</p>;

  const group = (s: ModStatus) => mods.filter((m) => m.status === s);
  const section = (title: string, list: Mod[]) => (
    <section className="panel">
      <h2>{title} ({list.length})</h2>
      {list.length === 0 && <p className="muted">Nothing here.</p>}
      <ul className="list">
        {list.map((m) => (
          <li key={m.id}>
            <span>
              {m.title} <span className="muted small">· {formatDate(m.created_at)}</span>
            </span>
            <button className="btn small-btn" onClick={() => setEditing(m)}>
              {m.status === "pending" ? "Review" : "Edit"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <>
      <div className="row between">
        <h1>Admin</h1>
        <button className="btn" onClick={() => setEditing({ status: "approved" })}>+ New mod page</button>
      </div>

      {editing && (
        <Editor
          key={editing.id ?? "new"}
          initial={editing}
          onCancel={() => setEditing(null)}
          onDone={() => { setEditing(null); load(); }}
        />
      )}

      {section("Waiting for review", group("pending"))}
      {section("Published", group("approved"))}
      {section("Rejected", group("rejected"))}
    </>
  );
}
