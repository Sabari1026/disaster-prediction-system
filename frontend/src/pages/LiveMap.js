import { MapContainer, TileLayer, useMapEvents, Marker, Popup } from "react-leaflet";
import { useState } from "react";
import axios from "axios";
import L from 'leaflet';
import { supabase } from "../supabaseClient";
import "leaflet/dist/leaflet.css";

// Fix for default marker icons in React-Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function ClickHandler({ onMapClick, setLoading }) {
  useMapEvents({
    async click(e) {
      const { lat, lng } = e.latlng;
      setLoading(true);
      
      try {
        const res = await axios.get(`/weather?lat=${lat}&lon=${lng}`);
        const weatherData = res.data;
        const riskValue = weatherData.risk_score || 0;

        // Fetch AI Analysis from our Backend Proxy
        const analyzeRes = await axios.post("/api/analyze", {
          location: weatherData.city || `${lat.toFixed(2)}, ${lng.toFixed(2)}`,
          temp: weatherData.temp,
          humidity: weatherData.humidity || 60,
          rain: weatherData.rain,
          wind: weatherData.wind,
          risk: riskValue
        });

        const aiText = analyzeRes.data.analysis;

        // Notify Parent with AI Analysis
        onMapClick([lat, lng], { ...weatherData, analysis: aiText }, riskValue);

        // Store in Supabase
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase.from('reports').insert([
            {
              user_id: user.id,
              email: user.email,
              location: weatherData.city || `${lat.toFixed(2)},${lng.toFixed(2)}`,
              risk: riskValue,
              prediction: aiText
            }
          ]);
        }
      } catch (err) {
        console.error("Fetch error:", err);
      } finally {
        setLoading(false);
      }
    },
  });
  return null;
}

export default function LiveMap() {
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [loading, setLoading] = useState(false);

  const onMapClick = (pos, info, risk) => {
    setSelectedPoint({ pos, info, risk });
  };

  return (
    <div className="flex h-[calc(100vh-80px)] overflow-hidden animate-fade-in">
      {/* Sidebar for Analysis */}
      <div className="w-full lg:w-96 glass-dark p-8 overflow-y-auto border-r border-white/10 flex flex-col gap-6">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
            📍 Analysis
          </h2>
          <p className="text-gray-400 text-sm italic">Click on map to generate reports.</p>
        </div>

        {selectedPoint ? (
          <div className="space-y-6 animate-slide-in-bottom">
            <div className="glass-light p-4 rounded-xl border border-white/5">
              <div className="text-gray-400 text-xs uppercase mb-1">Target Location</div>
              <div className="text-xl font-bold text-white truncate">{selectedPoint.info.city || 'Custom Coordinates'}</div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="glass-light p-4 rounded-xl border border-white/5 text-center">
                <div className="text-gray-400 text-xs mb-1">Temp</div>
                <div className="text-lg font-bold text-white">{selectedPoint.info.temp}°C</div>
              </div>
              <div className="glass-light p-4 rounded-xl border border-white/5 text-center">
                <div className="text-gray-400 text-xs mb-1">Risk</div>
                <div className={`text-lg font-bold ${selectedPoint.risk > 50 ? 'text-red-500' : 'text-green-400'}`}>
                  {selectedPoint.risk}%
                </div>
              </div>
            </div>

            <div className="glass-light p-5 rounded-xl border border-white/10">
              <div className="text-red-400 text-sm font-bold flex items-center gap-2 mb-3">
                 🤖 AI Predictions
              </div>
              <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
                {selectedPoint.info.analysis}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-white/5 rounded-2xl border border-dashed border-white/10">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4">
               <span className="text-3xl text-gray-500">🖱️</span>
            </div>
            <p className="text-gray-400 font-medium">Click any point on the map to start live monitoring.</p>
          </div>
        )}
      </div>

      {/* Main Map Content */}
      <div className="flex-1 relative">
        <MapContainer 
          center={[20, 78]} 
          zoom={4} 
          style={{ height: "100%", width: "100%" }}
          className="z-0"
        >
          <TileLayer 
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" 
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          />
          <ClickHandler onMapClick={onMapClick} setLoading={setLoading} />
          {selectedPoint && (
            <Marker position={selectedPoint.pos}>
              <Popup>
                <div className="text-black font-bold">{selectedPoint.info.city}</div>
              </Popup>
            </Marker>
          )}
        </MapContainer>

        {loading && (
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] z-[1001] flex items-center justify-center">
            <div className="glass p-6 flex flex-col items-center gap-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500"></div>
              <p className="text-white font-medium">Generating Report...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
