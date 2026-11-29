import React, { useEffect, useState } from "react";
import { API_URL, getItems } from "../services/api";
import PageHeader from "../components/PageHeader";

const config = {
  materials: { title: "Learning Materials", description: "Explore the materials from each meeting." },
  assignments: { title: "Assignments", description: "Your English course assignments." },
  group_work: { title: "Group Projects", description: "Collaborative learning activities." },
  post_tests: { title: "Post Tests", description: "Review your post-test activities." },
  reflections: { title: "Reflections", description: "Notes from your learning journey." },
  gallery: { title: "Learning Gallery", description: "Memories and moments from class." }
};

function isPreviewable(file) {
  return file.file_type?.startsWith("image/") || file.file_type === "application/pdf";
}
function formatSize(bytes) {
  if (!bytes) return "";
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(2)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}

export default function ContentPage({ type }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => { getItems(type).then(setItems).catch((e) => setError(e.message)); }, [type]);
  const meta = config[type];

  return <>
    <PageHeader title={meta.title} description={meta.description} />
    {error && <p className="text-rose-500">{error}</p>}
    {items.length === 0 && !error && <div className="rounded-2xl border border-pink-100 bg-white p-8 text-center text-slate-400">No content has been published yet.</div>}
    <div className="grid gap-4 md:grid-cols-2">
      {items.map((item) => <article key={item.id} className="rounded-2xl border border-pink-100 bg-white p-5 shadow-soft">
        {item.image_url && <img src={`${API_URL}${item.image_url}`} className="mb-3 h-44 w-full rounded-xl object-cover" alt={item.title} />}
        <h2 className="font-bold text-ink">{item.title}</h2>
        <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-500">{item.description || item.content}</p>
        {item.meeting && <p className="mt-3 text-xs text-violet-500">{item.meeting}</p>}
        {item.due_date && <p className="mt-2 text-xs text-slate-400">Due: {String(item.due_date).slice(0, 10)}</p>}
        {item.members && <p className="mt-2 whitespace-pre-line text-xs text-slate-500">Members: {item.members}</p>}
        {item.score && <p className="mt-2 text-xs text-violet-500">Score: {item.score}</p>}

        {item.files?.length > 0 && <div className="mt-4 border-t border-pink-100 pt-4">
          <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wide text-violet-600">Attached files ({item.files.length})</h3>
          <div className="space-y-3">
            {item.files.map((file) => {
              const previewUrl = `${API_URL}${file.file_path}`;
              const downloadUrl = `${API_URL}/api/files/${file.id}/download`;
              const image = file.file_type?.startsWith("image/");
              return <div key={file.id} className="flex items-center gap-3 rounded-xl bg-pink-50/60 p-3">
                {image ? <img src={previewUrl} alt={file.file_name} className="h-12 w-12 rounded-lg object-cover" /> :
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white text-[10px] font-extrabold text-violet-600">{file.file_name.split(".").pop()?.toUpperCase()}</div>}
                <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-slate-700">{file.file_name}</p><p className="mt-1 text-[10px] text-slate-400">{formatSize(file.file_size)}</p></div>
                <div className="flex shrink-0 flex-col gap-1 text-right">
                  {isPreviewable(file) ? <a href={previewUrl} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-violet-600 hover:underline">Preview</a> : <span className="text-[11px] text-slate-400">Download to open</span>}
                  <a href={downloadUrl} className="text-[11px] font-bold text-rose-500 hover:underline">Download</a>
                </div>
              </div>;
            })}
          </div>
        </div>}
      </article>)}
    </div>
  </>;
}
