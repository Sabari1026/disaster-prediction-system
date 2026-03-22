import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";

export default function Navbar({ session }) {
  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <nav className="flex items-center justify-between p-4 mb-6 glass sticky top-0 z-50">
      <div className="text-xl font-bold text-white flex items-center gap-2">
        🌍 AI Disaster Monitor
      </div>
      <div className="flex items-center gap-6 pr-4 text-white">
        {session && (
          <>
            <Link to="/dashboard" className="hover:text-red-400 transition-colors">Dashboard</Link>
            <Link to="/heatmap" className="hover:text-red-400 transition-colors">Heatmap</Link>
            <Link to="/map" className="hover:text-red-400 transition-colors">Live Map</Link>
            <Link to="/ai" className="hover:text-red-400 transition-colors">AI Analysis</Link>
            <Link to="/reports" className="hover:text-red-400 transition-colors">Reports</Link>
            
            <div className="h-6 w-[1px] bg-white/20 mx-2"></div>
            
            <span className="text-xs text-gray-400 bg-white/5 py-1 px-3 rounded-full border border-white/10">
              {session.user.email}
            </span>
            
            <button 
              onClick={handleLogout}
              className="bg-white/10 hover:bg-white/20 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all"
            >
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
