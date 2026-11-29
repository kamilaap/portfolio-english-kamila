import React,{useEffect,useState} from "react";
import {apiRequest} from "../services/api";
import PageHeader from "../components/PageHeader";
const labels={materials:"Materials",assignments:"Assignments",group_work:"Group Work",post_tests:"Post Tests",reflections:"Reflections",gallery:"Gallery"};
export default function AdminDashboard(){
 const [counts,setCounts]=useState({});
 useEffect(()=>{apiRequest("/api/dashboard").then(setCounts).catch(console.error);},[]);
 return <><PageHeader title="Dashboard Overview" description="Manage your learning portfolio content in one place."/><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Object.entries(labels).map(([key,label])=><div key={key} className="rounded-2xl border border-pink-100 bg-white p-6 shadow-soft"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-extrabold text-violet-600">{counts[key]??"—"}</p><p className="mt-1 text-xs text-slate-400">Published entries</p></div>)}</div></>;
}
