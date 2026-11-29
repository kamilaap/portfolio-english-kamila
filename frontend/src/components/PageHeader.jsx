import React from "react";
export default function PageHeader({ title, description }) {
  return <header className="mb-7"><p className="text-xs font-bold tracking-[.2em] text-violet-500">PORTFOLIO KAMILA</p><h1 className="mt-2 text-3xl font-extrabold text-ink">{title}</h1><p className="mt-2 text-sm text-slate-500">{description}</p></header>;
}
