import React, { useEffect, useState } from "react";
import { API_URL, apiRequest } from "../services/api";
import PageHeader from "../components/PageHeader";
import { Camera, UserRound, Heart, Target, Sparkles } from "lucide-react";
const blank={full_name:"",student_id:"",class:"",study_program:"",campus:"",bio:"",photo:"",interests:"",skills:"",learning_goals:""};
export default function About(){
 const [profile,setProfile]=useState(blank);
 useEffect(()=>{apiRequest("/api/about").then(setProfile).catch(console.error);},[]);
 const photo=profile.photo?`${API_URL}${profile.photo}`:"";
 return <><PageHeader title="About Me" description="A little introduction about the student behind this learning portfolio."/>
 <div className="grid gap-5 md:grid-cols-[260px_1fr]">
  <section className="rounded-3xl bg-pastel-lavender p-6 text-center">{photo?<img src={photo} className="mx-auto h-28 w-28 rounded-full border-4 border-white object-cover" alt="Profile"/>:<div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-pastel-pink text-4xl">🌷</div>}<h2 className="mt-4 text-xl font-extrabold">{profile.full_name||"Your Name"}</h2><p className="mt-1 text-sm text-slate-500">{profile.study_program}</p><p className="mt-4 rounded-xl bg-white/70 p-3 text-xs text-slate-500">{profile.bio}</p></section>
  <section className="space-y-4 rounded-3xl border border-pink-100 bg-white p-6 shadow-soft">
   <Info icon={UserRound} title="Education" value={[profile.campus,profile.study_program,profile.class,profile.student_id].filter(Boolean).join(" • ")}/>
   <Info icon={Heart} title="Interests" value={profile.interests}/><Info icon={Sparkles} title="Skills" value={profile.skills}/><Info icon={Target} title="Learning Goals" value={profile.learning_goals}/>
  </section></div></>;
}
function Info({icon:Icon,title,value}){return <div><h3 className="flex items-center gap-2 font-bold"><Icon size={18}/>{title}</h3><p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-500">{value||"Content will be updated soon."}</p></div>}
