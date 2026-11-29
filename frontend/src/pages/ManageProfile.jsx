import React, { useEffect, useState } from "react";
import { apiRequest, assetUrl } from "../services/api";
import PageHeader from "../components/PageHeader";

const fields = [
  ["full_name", "Full name"],
  ["student_id", "Student ID"],
  ["class", "Class"],
  ["study_program", "Study program"],
  ["campus", "Campus"],
  ["bio", "Bio"],
  ["interests", "Interests"],
  ["skills", "Skills"],
  ["learning_goals", "Learning goals"],
];

const longFields = ["bio", "interests", "skills", "learning_goals"];

const inputClass =
  "mt-2 w-full rounded-xl border border-pink-100 p-3 font-normal outline-none focus:border-pink-300";

export default function ManageProfile() {
  const [form, setForm] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const data = await apiRequest("/api/about");
    setForm(data);
  }

  useEffect(() => {
    load().catch((e) => setMessage(e.message));
  }, []);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await apiRequest("/api/about", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setMessage("Profile saved successfully.");
      await load();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function upload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const body = new FormData();
    body.append("photo", file);

    setBusy(true);
    try {
      await apiRequest("/api/about/photo", { method: "POST", body });
      setMessage("Profile photo uploaded.");
      await load();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  return (
    <>
      <PageHeader
        title="Manage Profile"
        description="Update the profile shown on your public About Me page."
      />
      <form
        onSubmit={save}
        className="max-w-3xl rounded-3xl border border-pink-100 bg-white p-6 shadow-soft"
      >
        {message && (
          <p className="mb-4 rounded-xl bg-pink-50 p-3 text-sm text-violet-700">
            {message}
          </p>
        )}

        <div className="mb-6 flex items-center gap-4">
          {form.photo && (
            <img
              src={assetUrl(form.photo)}
              className="h-20 w-20 rounded-full object-cover"
              alt="Profile"
            />
          )}
          <label className="cursor-pointer rounded-xl border border-pink-200 px-4 py-3 text-sm font-bold text-violet-600">
            Upload profile photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={upload}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(([name, label]) => {
            const isLong = longFields.includes(name);
            return (
              <label
                key={name}
                className={
                  isLong
                    ? "sm:col-span-2 text-sm font-semibold"
                    : "text-sm font-semibold"
                }
              >
                {label}
                {isLong ? (
                  <textarea
                    name={name}
                    rows="3"
                    value={form[name] || ""}
                    onChange={change}
                    className={inputClass}
                  />
                ) : (
                  <input
                    name={name}
                    value={form[name] || ""}
                    onChange={change}
                    className={inputClass}
                  />
                )}
              </label>
            );
          })}
        </div>

        <button
          disabled={busy}
          className="mt-6 rounded-xl bg-violet-500 px-6 py-3 font-bold text-white disabled:opacity-60"
        >
          {busy ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </>
  );
}