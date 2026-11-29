import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import PublicLayout from "./components/PublicLayout";
import AdminLayout from "./components/AdminLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import About from "./pages/About";
import ContentPage from "./pages/ContentPage";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import ManageProfile from "./pages/ManageProfile";
import ManageContent from "./pages/ManageContent";

export default function App(){
 return <Routes>
  <Route element={<PublicLayout/>}>
   <Route path="/" element={<Home/>}/>
   <Route path="/about" element={<About/>}/>
   <Route path="/materials" element={<ContentPage type="materials"/>}/>
   <Route path="/assignments" element={<ContentPage type="assignments"/>}/>
   <Route path="/group-work" element={<ContentPage type="group_work"/>}/>
   <Route path="/post-tests" element={<ContentPage type="post_tests"/>}/>
   <Route path="/reflections" element={<ContentPage type="reflections"/>}/>
   <Route path="/gallery" element={<ContentPage type="gallery"/>}/>
  </Route>
  <Route path="/admin/login" element={<AdminLogin/>}/>
  <Route element={<ProtectedRoute/>}>
   <Route path="/admin" element={<AdminLayout/>}>
    <Route index element={<AdminDashboard/>}/>
    <Route path="profile" element={<ManageProfile/>}/>
    <Route path="materials" element={<ManageContent type="materials"/>}/>
    <Route path="assignments" element={<ManageContent type="assignments"/>}/>
    <Route path="group-work" element={<ManageContent type="group_work"/>}/>
    <Route path="post-tests" element={<ManageContent type="post_tests"/>}/>
    <Route path="reflections" element={<ManageContent type="reflections"/>}/>
    <Route path="gallery" element={<ManageContent type="gallery"/>}/>
   </Route>
  </Route>
  <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes>;
}
