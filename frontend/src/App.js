import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "./supabaseClient";
import Dashboard from "./pages/Dashboard";
import Heatmap from "./pages/Heatmap";
import LiveMap from "./pages/LiveMap";
import AIAnalysis from "./pages/AIAnalysis";
import Reports from "./pages/Reports";
import Login from "./pages/Login";
import Navbar from "./components/Navbar";

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f2027] flex items-center justify-center text-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen">
        <Navbar session={session} />
        <main className="container mx-auto px-4 pb-12">
          <Routes>
            <Route path="/" element={!session ? <Login /> : <Navigate to="/dashboard" />} />
            <Route path="/dashboard" element={session ? <Dashboard session={session} /> : <Navigate to="/" />} />
            <Route path="/heatmap" element={session ? <Heatmap /> : <Navigate to="/" />} />
            <Route path="/map" element={session ? <LiveMap session={session} /> : <Navigate to="/" />} />
            <Route path="/ai" element={session ? <AIAnalysis /> : <Navigate to="/" />} />
            <Route path="/reports" element={session ? <Reports /> : <Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
