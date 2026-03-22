import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import axios from "axios";
import L from "leaflet";
import "leaflet.heat";

function HeatLayer({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 0) {
      const heat = L.heatLayer(points, { 
        radius: 40, 
        blur: 20, 
        maxZoom: 10,
        gradient: { 0.4: 'blue', 0.65: 'lime', 1: 'red' }
      }).addTo(map);
      return () => map.removeLayer(heat);
    }
  }, [points, map]);
  return null;
}

export default function Heatmap() {
  const [disasters, setDisasters] = useState([]);
  const [heatPoints, setHeatPoints] = useState([]);

  useEffect(() => {
    axios.get("/api/disasters")
      .then(res => {
        setDisasters(res.data);
        const points = res.data
          .filter(d => d.lat && d.lon)
          .map(d => [d.lat, d.lon, 0.8]); // High intensity for GDACS alerts
        setHeatPoints(points);
      })
      .catch(err => console.error("Error fetching disasters:", err));
  }, []);

  return (
    <div className="flex h-[calc(100vh-80px)] overflow-hidden animate-fade-in">
      {/* Sidebar for Top Alerts */}
      <div className="w-96 glass-dark p-6 overflow-y-auto border-r border-white/10 hidden md:block">
        <h2 className="text-2xl font-bold text-red-500 mb-6 flex items-center gap-2">
          🔥 Live Alerts
        </h2>
        <div className="space-y-4">
          {disasters.map((d, i) => (
            <div key={i} className="p-4 bg-white/5 rounded-xl border border-white/5 hover:border-red-500/50 transition-all cursor-pointer group">
              <p className="text-xs text-gray-400 mb-1">{d.date}</p>
              <h3 className="text-sm font-semibold group-hover:text-red-400 transition-colors">{d.title}</h3>
            </div>
          ))}
          {disasters.length === 0 && <p className="text-gray-500 italic">No recent alerts found...</p>}
        </div>
      </div>

      {/* Main Map Content */}
      <div className="flex-1 relative">
        <div className="absolute top-6 left-6 z-[1000] glass p-4 max-w-xs animate-slide-in">
          <h1 className="text-xl font-bold text-white mb-2">Global Disaster Heatmap</h1>
          <p className="text-xs text-gray-300 leading-relaxed italic">
            Visualizing high-impact disaster zones from the Global Disaster Alert and Coordination System (GDACS).
          </p>
        </div>

        <MapContainer 
          center={[20, 0]} 
          zoom={3} 
          style={{ height: "100%", width: "100%" }}
          className="z-0"
        >
          <TileLayer 
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" 
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          />
          <HeatLayer points={heatPoints} />
        </MapContainer>
      </div>
    </div>
  );
}
