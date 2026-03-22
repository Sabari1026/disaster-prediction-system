import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, AreaChart, Area } from "recharts";

export default function Reports() {
  const data = [
    { name: "Jan", flood: 2, cyclone: 1 },
    { name: "Feb", flood: 5, cyclone: 3 },
    { name: "Mar", flood: 3, cyclone: 2 },
    { name: "Apr", flood: 8, cyclone: 4 },
    { name: "May", flood: 6, cyclone: 5 },
  ];

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">📊 Historical Reports & Analytics</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass p-6 border border-white/10">
          <h2 className="text-xl mb-4 text-gray-400 uppercase text-sm tracking-widest">Disaster Frequency (Last 5 Months)</h2>
          <div className="h-[300px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" stroke="#666" fontSize={12} />
                <YAxis stroke="#666" fontSize={12} />
                <Tooltip 
                  contentStyle={{ background: 'rgba(0,0,0,0.8)', border: 'none', borderRadius: '8px' }}
                />
                <Line type="monotone" dataKey="flood" stroke="#ff4b4b" strokeWidth={3} dot={{ r: 6 }} />
                <Line type="monotone" dataKey="cyclone" stroke="#3b82f6" strokeWidth={3} dot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass p-6 border border-white/10">
           <h2 className="text-xl mb-4 text-gray-400 uppercase text-sm tracking-widest">Risk Mitigation Progress</h2>
           <div className="h-[300px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                    <linearGradient id="colorFlood" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff4b4b" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ff4b4b" stopOpacity={0}/>
                    </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#666" fontSize={12} />
                <Tooltip contentStyle={{ background: 'rgba(0,0,0,0.8)', border: 'none', borderRadius: '8px' }} />
                <Area type="monotone" dataKey="flood" stroke="#ff4b4b" fillOpacity={1} fill="url(#colorFlood)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
