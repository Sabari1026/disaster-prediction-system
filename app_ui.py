import streamlit as st
import folium
from streamlit_folium import st_folium
import os
import requests
from streamlit_lottie import st_lottie
from app import generate_ai_explanation

st.set_page_config(page_title="AI Disaster Monitor", layout="wide", page_icon="🌍")

# ✨ Add Custom CSS (Glass UI)
st.markdown("""
<style>
.main {
    background: linear-gradient(135deg, #0f2027, #203a43, #2c5364);
    color: white;
}
.stMetric {
    background: rgba(255,255,255,0.1);
    padding: 15px;
    border-radius: 15px;
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255,255,255,0.2);
}
.stButton>button {
    background-color: #ff4b4b;
    color: white;
    border-radius: 10px;
    height: 3em;
    width: 100%;
    font-weight: bold;
    border: none;
}
.stButton>button:hover {
    background-color: #ff3333;
    border: none;
}
</style>
""", unsafe_allow_html=True)

# 🎞️ Add Animations
def load_lottie(url):
    try:
        return requests.get(url).json()
    except:
        return None

lottie_url = "https://assets2.lottiefiles.com/packages/lf20_jmBauI.json"
lottie_data = load_lottie(lottie_url)

if lottie_data:
    st_lottie(lottie_data, height=200, key="main_animation")

st.title("🌍 Real-Time AI Disaster Prediction System")

# Initialize session state for lat and lon if not exists
if "lat" not in st.session_state:
    st.session_state.lat = 9.92
    st.session_state.lon = 78.12

# Function to calculate risks based on thresholds
def calculate_disaster_risks(rain, wind, temp):
    risks = {}
    # 🌊 Flood Risk
    if rain > 120: risks["Flood"] = "HIGH"
    elif rain > 60: risks["Flood"] = "MEDIUM"
    else: risks["Flood"] = "LOW"
    # 🌪 Cyclone Risk
    if wind > 25: risks["Cyclone"] = "HIGH"
    elif wind > 15: risks["Cyclone"] = "MEDIUM"
    else: risks["Cyclone"] = "LOW"
    # 🔥 Heatwave Risk
    if temp > 40: risks["Heatwave"] = "HIGH"
    elif temp > 35: risks["Heatwave"] = "MEDIUM"
    else: risks["Heatwave"] = "LOW"
    return risks

# Function to fetch real weather data from OpenWeather
def get_weather(lat, lon):
    try:
        API_KEY = os.getenv("WEATHER_API_KEY")
        url = f"https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={API_KEY}&units=metric"
        response = requests.get(url)
        data = response.json()
        
        rain = data.get("rain", {}).get("1h", 0)
        wind = data.get("wind", {}).get("speed", 0)
        temp = data.get("main", {}).get("temp", 0)
        city = data.get("name", "Unknown Location")
        
        return rain, wind, temp, city
    except Exception as e:
        st.error(f"Error fetching weather: {e}")
        return 0, 0, 0, "Unknown Location"

col1, col2 = st.columns([2, 1])

# Fetch real weather for the current coordinates
rain, wind, temp, city = get_weather(st.session_state.lat, st.session_state.lon)
risks = calculate_disaster_risks(rain, wind, temp)

# ---------------- MAP (LEFT) ----------------
with col1:
    st.subheader("🗺 Monitoring Point")
    
    m = folium.Map(location=[st.session_state.lat, st.session_state.lon], zoom_start=8)
    
    def get_color(level):
        return "red" if level == "HIGH" else "orange" if level == "MEDIUM" else "green"

    # Color-code by highest risk
    max_risk = "LOW"
    if "HIGH" in risks.values():
        max_risk = "HIGH"
    elif "MEDIUM" in risks.values():
        max_risk = "MEDIUM"

    folium.CircleMarker(
        location=[st.session_state.lat, st.session_state.lon],
        radius=15,
        popup=f"Risk: {max_risk}\nRain: {rain}mm\nWind: {wind}m/s\nTemp: {temp}C",
        color=get_color(max_risk),
        fill=True,
        fill_opacity=0.7
    ).add_to(m)

    map_data = st_folium(m, height=500, width=700, key="disaster_map")

    if map_data and map_data.get("last_clicked"):
        st.session_state.lat = map_data["last_clicked"]["lat"]
        st.session_state.lon = map_data["last_clicked"]["lng"]
        # Trigger rerun to update weather data instantly
        st.rerun()

# Fetch real weather (redundant call removed if already fetched above, but for clarity:)
# rain, wind, temp, city = get_weather(st.session_state.lat, st.session_state.lon)


# ---------------- DASHBOARD (RIGHT) ----------------
with col2:
    st.subheader(f"🌦 Current Weather: {city}")
    st.write(f"📍 Coordinates: `{st.session_state.lat:.4f}, {st.session_state.lon:.4f}`")

    # Metrics Layout
    c1, c2, c3 = st.columns(3)
    c1.metric("🌊 Flood Risk", risks["Flood"])
    c2.metric("🌪 Cyclone Risk", risks["Cyclone"])
    c3.metric("🔥 Heatwave Risk", risks["Heatwave"])

    st.markdown("---")
    st.subheader("⚠️ Multi-Disaster Risk Status")
    
    for disaster, level in risks.items():
        if level == "HIGH":
            st.error(f"🚨 {disaster}: {level} RISK")
        elif level == "MEDIUM":
            st.warning(f"⚠️ {disaster}: {level} RISK")
        else:
            st.success(f"✅ {disaster}: {level} RISK")

    if st.button("🧠 Generate AI Explanation", use_container_width=True):
        with st.spinner("Consulting AI Disaster Analyst..."):
            explanation = generate_ai_explanation(
                risks=risks,
                rain=rain,
                wind=wind,
                temp=temp,
                location_name=city
            )
            st.markdown("---")
            st.subheader("🎓 AI Analysis Report")
            st.write(explanation)
            
st.success("System monitoring active. Current data sourced from OpenWeather API. ✅")
