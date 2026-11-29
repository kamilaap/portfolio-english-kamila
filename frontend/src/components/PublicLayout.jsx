
import React from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  BookOpen,
  House,
  UserRound,
  FileCheck,
  Users,
  Images,
  NotebookPen,
  ClipboardCheck,
  LayoutDashboard,
  ArrowUpRight,
} from "lucide-react";

const links = [
  ["/", "Home", House],
  ["/about", "About Me", UserRound],
  ["/materials", "Materials", BookOpen],
  ["/assignments", "Assignments", FileCheck],
  ["/group-work", "Group Work", Users],
  ["/post-tests", "Post Tests", ClipboardCheck],
  ["/reflections", "Reflections", NotebookPen],
  ["/gallery", "Gallery", Images],
];

export default function PublicLayout() {
  return (
    <div className="min-h-screen md:flex">

      {/* Sidebar */}
      <aside className="bg-white border-b md:border-b-0 md:border-r border-pink-100 md:w-60 md:min-h-screen md:h-screen md:sticky md:top-0 p-4 md:p-5 flex flex-col">

        {/* Logo */}
        <div className="mb-5 text-lg font-black text-violet-600">
          🌷 PORTFOLIO KAMILA
        </div>

        {/* Navigation */}
        <nav className="flex gap-2 overflow-x-auto md:flex-col md:flex-1">

          {links.map(([to, label, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-pink-100 text-violet-700"
                    : "text-slate-500 hover:bg-pink-50 hover:text-violet-600"
                }`
              }
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}

        </nav>

        {/* Admin Dashboard */}
        <div className="hidden md:block mt-auto pt-4 border-t border-pink-100">

          <NavLink
            to="/admin/login"
            className="group flex items-center gap-3 rounded-xl border border-purple-100 bg-gradient-to-r from-purple-50 to-pink-50 p-3 transition-all duration-200 hover:border-purple-200 hover:shadow-md hover:shadow-purple-100 hover:-translate-y-0.5"
          >

            {/* Icon */}
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm group-hover:bg-violet-100 transition-colors">
              <LayoutDashboard size={19} />
            </div>

            {/* Text */}
            <div className="flex flex-col">
              <span className="text-sm font-bold text-violet-700">
                Admin Dashboard
              </span>

              <span className="text-[11px] text-purple-400">
                Manage your portfolio
              </span>
            </div>

            {/* Arrow */}
            <ArrowUpRight
              size={16}
              className="ml-auto text-purple-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />

          </NavLink>

        </div>

      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-5 sm:p-8">
        <Outlet />
      </main>

    </div>
  );
}
