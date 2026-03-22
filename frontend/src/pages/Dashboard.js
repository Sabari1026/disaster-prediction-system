import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import axios from "axios";

export default function Dashboard({ session }) {
  const [disasters, setDisasters] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDisasters = async () => {
      try {
        const res = await axios.get("/api/disasters");
        setDisasters(res.data);
      } catch (err) {
        console.error("Error fetching disasters:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDisasters();
  }, []);

  const dummyRisks = [
    { city: "Mumbai", risk: 65, status: "Moderate Flood Risk" },
    { city: "Kolkata", risk: 42, status: "Low Cyclone Risk" },
    { city: "Delhi", risk: 85, status: "High Heatwave Alert" },
  ];

  return (
    <div className="p-6">
      <div className="text-center mb-12">
        <motion.h1 
          className="text-5xl font-extrabold text-white mb-4 tracking-tight"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          🌍 Global Disaster Dashboard
        </motion.h1>
        {session && (
          <div className="inline-block bg-white/5 backdrop-blur-md px-6 py-2 rounded-full border border-white/10">
            <span className="text-gray-400">Welcome, </span>
            <span className="text-red-400 font-bold text-lg">{session.user.email}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Recent Disasters (GDACS) */}
        <div className="lg:col-span-2 glass p-8 border border-white/10">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <span className="text-red-500 text-3xl">⚠️</span> Recent Global Disasters (GDACS)
          </h2>
          {loading ? (
            <div className="animate-pulse space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="h-16 bg-white/5 rounded-xl"></div>)}
            </div>
          ) : (
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
              {disasters.length > 0 ? disasters.map((d, i) => (
                <motion.div
                  key={i}
                  className="bg-white/5 p-4 rounded-xl border border-white/5 hover:border-red-500/30 transition-all cursor-default"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <div className="flex justify-between items-start">
                    <h3 className="text-lg font-semibold text-white/90">{d.title}</h3>
                    <span className="text-sm font-mono text-red-400 bg-red-400/10 px-3 py-1 rounded-full">{d.date}</span>
                  </div>
                  <p className="text-gray-400 text-sm mt-2 line-clamp-2">{d.description}</p>
                </motion.div>
              )) : (
                <p className="text-gray-500 text-center py-10">No recent disasters found in the last 30 days.</p>
              )}
            </div>
          )}
        </div>

        {/* Right: Risk Summary & History */}
        <div className="space-y-8">
          <div className="glass p-8 border border-white/10">
            <h2 className="text-2xl font-bold mb-6">📍 My Risk Summary</h2>
            <div className="space-y-4">
              {dummyRisks.map((r, i) => (
                <div key={i} className="bg-white/5 p-4 rounded-xl border border-white/5 group hover:bg-white/10 transition-all">
                  <div className="flex justify-between mb-2">
                    <span className="font-semibold text-white/90">{r.city}</span>
                    <span className={`font-bold ${r.risk > 70 ? 'text-red-500' : 'text-yellow-500'}`}>{r.risk}%</span>
                  </div>
                  <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                    <motion.div 
                      className={`h-full ${r.risk > 70 ? 'bg-red-500' : 'bg-yellow-500'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${r.risk}%` }}
                      transition={{ duration: 1, delay: 0.5 }}
                    />
                  </div>
                  <p className="text-gray-500 text-xs mt-2 uppercase tracking-widest">{r.status}</p>
                </div>
              ))}
            </div>
            
            <button className="w-full mt-6 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-400 font-bold rounded-xl border border-red-500/20 transition-all">
              Generate AI Analysis Report
            </button>
          </div>

          <div className="glass p-8 border border-white/10 bg-red-500/5">
              <h2 className="text-xl font-bold mb-3 flex items-center gap-2">
                  <span className="text-red-400 text-2xl">⚡</span> Quick Safety Tip
              </h2>
              <p className="text-gray-400 text-sm leading-relaxed">
                  High disaster risk detected in the Northern hemisphere. Ensure your emergency response plan is up to date and check your local alerts frequently.
              </p>
          </div>
        </div>
      </div>
    </div>
  );
}
