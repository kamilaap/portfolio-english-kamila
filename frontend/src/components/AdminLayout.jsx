import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, UserRound, BookOpen, FileCheck, Users, ClipboardCheck, NotebookPen, Images, LogOut, ExternalLink } from "lucide-react";
const links = [
  ["/admin","Overview",LayoutDashboard,true], ["/admin/profile","Profile",UserRound], ["/admin/materials","Materials",BookOpen],
  ["/admin/assignments","Assignments",FileCheck], ["/admin/group-work","Group Work",Users],
  ["/admin/post-tests","Post Tests",ClipboardCheck], ["/admin/reflections","Reflections",NotebookPen], ["/admin/gallery","Gallery",Images]
];
export default function AdminLayout() {
  const navigate = useNavigate();
  function logout(){ localStorage.removeItem("admin_token"); localStorage.removeItem("admin_user"); navigate("/admin/login"); }
  return <div className="min-h-screen md:flex bg-[#fffafd]">
    <aside className="w-full md:w-64 md:min-h-screen bg-[#302943] p-5 text-white">
      <div className="mb-7 text-xl font-black">🌷 Admin Panel</div>
      <nav className="flex flex-wrap gap-1 md:flex-col">{links.map(([to,label,Icon,end])=><NavLink key={to} to={to} end={!!end} className={({isActive})=>`flex items-center gap-3 rounded-xl px-3 py-3 text-sm ${isActive?"bg-white/15 text-white":"text-violet-200 hover:bg-white/10"}`}><Icon size={17}/>{label}</NavLink>)}</nav>
      <a href="/" className="mt-7 flex items-center gap-2 text-sm text-violet-200"><ExternalLink size={16}/> View Website</a>
      <button onClick={logout} className="mt-4 flex items-center gap-2 text-sm text-pink-200"><LogOut size={16}/> Logout</button>
    </aside>
    <main className="min-w-0 flex-1 p-5 sm:p-8"><Outlet/></main>
  </div>;
}
