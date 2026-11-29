import React, { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import PageHeader from "../components/PageHeader";

const MAX_FILE_MB = 10;

const schemas = {
  materials: { title: "Manage Materials", fields: [["title", "Title"], ["meeting", "Meeting"], ["description", "Description", "textarea"]], attachments: true },
  assignments: { title: "Manage Assignments", fields: [["title", "Title"], ["due_date", "Due date", "date"], ["status", "Status"], ["description", "Description", "textarea"]], attachments: true },
  group_work: { title: "Manage Group Work", fields: [["title", "Title"], ["members", "Members", "textarea"], ["status", "Status"], ["description", "Description", "textarea"]], attachments: true },
  post_tests: { title: "Manage Post Tests", fields: [["title", "Title"], ["score", "Score"], ["completed_at", "Completed date", "date"], ["description", "Description", "textarea"]], attachments: true },
  reflections: { title: "Manage Reflections", fields: [["title", "Title"], ["meeting", "Meeting"], ["content", "Reflection", "textarea"]] },
  gallery: { title: "Manage Gallery", fields: [["title", "Title"], ["description", "Description", "textarea"], ["image_url", "Image URL"]] }
};

const mimeByExt = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif"
};

const mimeOf = (file) =>
  file.type || mimeByExt[file.name.split(".").pop().toLowerCase()] || "";

const emptyForm = (schema) => Object.fromEntries((schema?.fields || []).map(([key]) => [key, ""]));
const readableSize = (bytes) => `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

export default function ManageContent({ type }) {
  const schema = schemas[type];
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({});
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [editId, setEditId] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() { setItems(await apiRequest(`/api/${type}`)); }
  useEffect(() => {
    setForm(emptyForm(schema)); setEditId(null); setSelectedFiles([]);
    load().catch((error) => setMessage(error.message));
  }, [type]);

  function edit(item) {
    setEditId(item.id);
    setForm(Object.fromEntries(schema.fields.map(([key]) => [key, item[key] ?? ""])));
    setSelectedFiles([]);
    setMessage("");
  }

  function reset() { setEditId(null); setForm(emptyForm(schema)); setSelectedFiles([]); }

  function chooseFiles(event) {
    const incoming = Array.from(event.target.files || []);
    const existingCount = editingItem?.files?.length || 0;
    const combined = [...selectedFiles, ...incoming];

    if (existingCount + combined.length > 10) {
      setMessage("A maximum of 10 files is allowed per content item.");
      event.target.value = "";
      return;
    }

    const tooLarge = incoming.find((file) => file.size > MAX_FILE_MB * 1024 * 1024);
    if (tooLarge) {
      setMessage(`${tooLarge.name} exceeds the ${MAX_FILE_MB} MB limit (${readableSize(tooLarge.size)}). Please compress it first.`);
      event.target.value = "";
      return;
    }

    const allowed = /\.(pdf|doc|docx|jpg|jpeg|png|webp|gif)$/i;
    const invalid = incoming.find((file) => !allowed.test(file.name));
    if (invalid) {
      setMessage(`${invalid.name} is not a supported format.`);
      event.target.value = "";
      return;
    }

    setSelectedFiles(combined);
    setMessage("");
    event.target.value = "";
  }

  async function removeExistingFile(fileId) {
    if (!window.confirm("Delete this attachment?")) return;
    try {
      await apiRequest(`/api/${type}/${editId}/files/${fileId}`, { method: "DELETE" });
      await load(); setMessage("Attachment deleted.");
    } catch (error) { setMessage(error.message); }
  }

  async function uploadToCloudinary(files) {
    const sign = await apiRequest("/api/uploads/sign", { method: "POST" });
    const results = [];

    for (const file of files) {
      const body = new FormData();
      body.append("file", file);
      body.append("api_key", sign.apiKey);
      body.append("timestamp", sign.timestamp);
      body.append("signature", sign.signature);
      body.append("folder", sign.folder);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${sign.cloudName}/auto/upload`,
        { method: "POST", body }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || `Failed to upload ${file.name}.`);
      }

      results.push({
        file_name: file.name,
        file_path: data.secure_url,
        file_type: mimeOf(file),
        file_size: file.size,
        public_id: data.public_id,
        resource_type: data.resource_type,
      });
    }

    return results;
  }

  async function submit(event) {
    event.preventDefault(); setMessage(""); setBusy(true);
    try {
      let attachments = [];
      if (schema.attachments && selectedFiles.length) {
        setMessage("Uploading files...");
        attachments = await uploadToCloudinary(selectedFiles);
      }
      await apiRequest(editId ? `/api/${type}/${editId}` : `/api/${type}`, {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, attachments }),
      });
      setMessage("Content saved successfully."); reset(); await load();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  async function remove(id) {
    if (!window.confirm("Delete this entry and its attachments?")) return;
    try { await apiRequest(`/api/${type}/${id}`, { method: "DELETE" }); await load(); }
    catch (error) { setMessage(error.message); }
  }

  if (!schema) return <p>Unknown content type.</p>;
  const editingItem = items.find((item) => item.id === editId);

  return <>
    <PageHeader title={schema.title} description="Create, edit, and manage content displayed on your public website." />
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(300px,440px)]">
      <section className="space-y-3">
        {message && <p className="rounded-xl bg-pink-50 p-3 text-sm text-violet-700">{message}</p>}
        {items.map((item) => <article key={item.id} className="flex items-start justify-between gap-3 rounded-2xl border border-pink-100 bg-white p-4 shadow-soft">
          <div className="min-w-0"><h3 className="font-bold">{item.title}</h3><p className="mt-1 line-clamp-2 text-sm text-slate-500">{item.description || item.content || item.meeting || ""}</p>
            {item.files?.length > 0 && <p className="mt-2 text-xs font-semibold text-violet-600">{item.files.length} attachment(s)</p>}
          </div>
          <div className="flex shrink-0 gap-2"><button onClick={() => edit(item)} className="rounded-lg bg-violet-100 px-3 py-2 text-xs font-bold text-violet-700">Edit</button><button onClick={() => remove(item.id)} className="rounded-lg bg-rose-100 px-3 py-2 text-xs font-bold text-rose-600">Delete</button></div>
        </article>)}
        {!items.length && <p className="rounded-xl bg-white p-5 text-sm text-slate-400">No entries yet.</p>}
      </section>

      <form onSubmit={submit} className="h-fit rounded-2xl border border-pink-100 bg-white p-5 shadow-soft">
        <h2 className="mb-4 font-extrabold">{editId ? "Edit entry" : "Add new entry"}</h2>
        {schema.fields.map(([key, label, inputType]) => <label key={key} className="mb-3 block text-xs font-bold text-slate-500">{label}
          {inputType === "textarea" ? <textarea rows="3" value={form[key] || ""} onChange={(event) => setForm({ ...form, [key]: event.target.value })} className="mt-2 w-full rounded-xl border border-pink-100 p-3 text-sm font-normal" /> :
            <input type={inputType || "text"} value={form[key] || ""} onChange={(event) => setForm({ ...form, [key]: event.target.value })} className="mt-2 w-full rounded-xl border border-pink-100 p-3 text-sm font-normal" />}
        </label>)}

        {schema.attachments && <div className="mb-4 rounded-xl border border-dashed border-violet-300 bg-violet-50/50 p-4">
          <label className="block text-xs font-bold text-slate-600">Upload attachments <span className="font-normal">(max. 10 files, {MAX_FILE_MB} MB each)</span>
            <input type="file" multiple accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp,.gif" onChange={chooseFiles} className="mt-2 block w-full text-xs" />
          </label>
          <p className="mt-2 text-[11px] text-slate-500">Supported: PDF, DOC, DOCX, JPG, PNG, WEBP, GIF.</p>
          {editingItem?.files?.length > 0 && <div className="mt-3 space-y-2"><p className="text-xs font-bold text-slate-600">Existing files</p>
            {editingItem.files.map((file) => <div key={file.id} className="flex items-center justify-between gap-2 rounded-lg bg-white p-2 text-xs"><span className="min-w-0 truncate">{file.file_name}</span><button type="button" onClick={() => removeExistingFile(file.id)} className="shrink-0 font-bold text-rose-600">Remove</button></div>)}
          </div>}
          {selectedFiles.length > 0 && <div className="mt-3 space-y-2"><p className="text-xs font-bold text-slate-600">Selected files ({selectedFiles.length})</p>
            {selectedFiles.map((file, index) => <div key={`${file.name}-${index}`} className="flex items-center justify-between gap-2 rounded-lg bg-white p-2 text-xs"><span className="min-w-0 truncate">{file.name} · {readableSize(file.size)}</span><button type="button" onClick={() => setSelectedFiles(selectedFiles.filter((_, i) => i !== index))} className="shrink-0 font-bold text-rose-600">Remove</button></div>)}
          </div>}
        </div>}
        <div className="flex gap-2"><button disabled={busy} className="rounded-xl bg-violet-500 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Saving..." : editId ? "Save changes" : "Add content"}</button>{editId && <button type="button" onClick={reset} className="rounded-xl border px-4 py-3 text-sm">Cancel</button>}</div>
      </form>
    </div>
  </>;
}