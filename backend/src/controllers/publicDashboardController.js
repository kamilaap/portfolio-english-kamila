import db from "../config/db.js";
export async function getPublicDashboard(_req,res){
 try{
  const [m]=await db.query("SELECT COUNT(*) total FROM materials");
  const [a]=await db.query("SELECT COUNT(*) total FROM assignments");
  const [r]=await db.query("SELECT COUNT(*) total FROM reflections");
  res.json({materials:Number(m[0].total),assignments:Number(a[0].total),reflections:Number(r[0].total)});
 }catch(error){console.error(error);res.status(500).json({message:"Failed to load public statistics."});}
}
