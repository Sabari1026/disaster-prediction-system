from flask import Flask, redirect, url_for, session, render_template, request, jsonify, send_from_directory
from flask_cors import CORS
from authlib.integrations.flask_client import OAuth
from dotenv import load_dotenv
from supabase import create_client
import os
import smtplib
from email.mime.text import MIMEText
import random
import requests
from apscheduler.schedulers.background import BackgroundScheduler
import google.generativeai as genai
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta

load_dotenv()

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

supabase = create_client(
    "https://pivoqlepqvlqrofozjwn.supabase.co",
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBpdm9xbGVwcXZscXJvZm96anduIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM4NTE0MDMsImV4cCI6MjA4OTQyNzQwM30.ecGHGyg5fiEXwxJypoHxMfHRHtgKu7K4JklY_vNKLac"
)

# Configure Flask to serve React build
app = Flask(__name__, 
            static_folder='frontend/build/static', 
            template_folder='frontend/build')
app.secret_key = "super_secret_key_123"
CORS(app) # Enable CORS for all routes

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    if path != "" and os.path.exists(app.static_folder + '/' + path):
        return send_from_directory(app.static_folder, path)
    else:
        return send_from_directory(app.template_folder, 'index.html')

@app.route('/weather')
def get_weather():
    lat = request.args.get('lat')
    lon = request.args.get('lon')
    if not lat or not lon:
        return jsonify({"error": "Missing lat or lon"}), 400
    
    try:
        risks, rain, wind, temp, humidity, location_name = check_real_disaster(lat, lon)
        
        # Use the updated risk logic
        combined_risk = get_risk_score(rain, humidity, wind)

        return jsonify({
            "city": location_name,
            "temp": temp,
            "wind": wind,
            "rain": rain,
            "risks": risks,
            "risk_score": combined_risk
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/disasters')
def get_disasters():
    try:
        url = "https://www.gdacs.org/xml/rss.xml"
        res = requests.get(url, timeout=10)
        root = ET.fromstring(res.content)

        disasters = []
        last_30_days = datetime.now() - timedelta(days=30)
        
        # GDACS uses georss namespace for coordinates
        namespaces = {'georss': 'http://www.georss.org/georss'}

        for item in root.findall('.//item'):
            title = item.find('title').text
            pubDate = item.find('pubDate').text
            point = item.find('georss:point', namespaces)
            
            try:
                date_obj = datetime.strptime(pubDate, "%a, %d %b %Y %H:%M:%S %Z")
                if date_obj >= last_30_days:
                    data = {
                        "title": title,
                        "date": date_obj.strftime("%Y-%m-%d"),
                        "description": item.find('description').text if item.find('description') is not None else ""
                    }
                    
                    if point is not None and point.text:
                        coords = point.text.split()
                        if len(coords) >= 2:
                            data["lat"] = float(coords[0])
                            data["lon"] = float(coords[1])
                    
                    disasters.append(data)
            except:
                continue

        disasters.sort(key=lambda x: x["date"], reverse=True)
        return jsonify(disasters[:20]) # Increased to 20 for a better heatmap
    except Exception as e:
        return jsonify({"error": str(e)}), 500

oauth = OAuth(app)

google = oauth.register(
    name='google',
    client_id=os.getenv("GOOGLE_CLIENT_ID"),
    client_secret=os.getenv("GOOGLE_CLIENT_SECRET"),
    server_metadata_url='https://accounts.google.com/.well-known/openid-configuration',
    client_kwargs={
        'scope': 'openid email profile'
    }
)

@app.route('/')
def home():
    return '<a href="/login">Login with Google</a>'

@app.route('/login')
def login():
    return google.authorize_redirect(
        redirect_uri=url_for('callback', _external=True)
    )

@app.route('/login/callback')
def callback():
    token = google.authorize_access_token()

    resp = google.get('https://openidconnect.googleapis.com/v1/userinfo')
    user = resp.json()

    user_info = {
        "name": user['name'],
        "email": user['email'],
        "lat": 9.9252,   # temporary (Madurai)
        "lon": 78.1198
    }

    session["user"] = user_info

    # Save to Supabase
    supabase.table("users").upsert(user_info).execute()

    return redirect('/map')

def send_email(to_email, subject, message):
    sender_email = os.getenv("EMAIL")
    app_password = os.getenv("APP_PASSWORD")

    msg = MIMEText(message)
    msg["Subject"] = subject
    msg["From"] = sender_email
    msg["To"] = to_email

    try:
        server = smtplib.SMTP("smtp.gmail.com", 587)
        server.starttls()
        server.login(sender_email, app_password)
        server.sendmail(sender_email, to_email, msg.as_string())
        server.quit()

        print("Email sent successfully")

    except Exception as e:
        print("ERROR:", e)

@app.route('/test-email')
def test_email():
    send_email(
        "sabari1082005@gmail.com",
        "🚨 Test Alert",
        "This is a test disaster alert from your AI system."
    )
    return "Test email sent"

def calculate_disaster_risks(rain, wind, temp):
    risks = {}

    # 🌊 Flood Risk
    if rain > 120:
        risks["Flood"] = "HIGH"
    elif rain > 60:
        risks["Flood"] = "MEDIUM"
    else:
        risks["Flood"] = "LOW"

    # 🌪 Cyclone Risk
    if wind > 25:
        risks["Cyclone"] = "HIGH"
    elif wind > 15:
        risks["Cyclone"] = "MEDIUM"
    else:
        risks["Cyclone"] = "LOW"

    # 🔥 Heatwave Risk
    if temp > 40:
        risks["Heatwave"] = "HIGH"
    elif temp > 35:
        risks["Heatwave"] = "MEDIUM"
    else:
        risks["Heatwave"] = "LOW"

    return risks

def check_real_disaster(lat, lon):
    API_KEY = os.getenv("WEATHER_API_KEY")

    url = f"https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={API_KEY}&units=metric"

    response = requests.get(url)
    data = response.json()

    rain = data.get("rain", {}).get("1h", 0)
    wind = data.get("wind", {}).get("speed", 0)
    humidity = data.get("main", {}).get("humidity", 50)
    temp = data.get("main", {}).get("temp", 0)

    # Reverse Geocoding
    geo_url = f"https://api.openweathermap.org/geo/1.0/reverse?lat={lat}&lon={lon}&limit=1&appid={API_KEY}"
    geo_response = requests.get(geo_url)
    geo_data = geo_response.json()
    
    location_name = f"({lat}, {lon})"
    if geo_data:
        city = geo_data[0].get("name", "")
        state = geo_data[0].get("state", "")
        country = geo_data[0].get("country", "")
        parts = [p for p in [city, state, country] if p]
        location_name = ", ".join(parts)

    print("DEBUG:", rain, wind, temp, humidity, location_name)

    risks = calculate_disaster_risks(rain, wind, temp)

    return risks, rain, wind, temp, humidity, location_name

def check_disaster_risk():
    # Simulate risk (we will replace with real API later)
    risks = ["LOW", "MEDIUM", "HIGH"]
    return random.choice(risks)

@app.route('/check-disaster')
def check_disaster():
    user = session.get("user")

    if not user:
        return "User not logged in"

    risk = check_disaster_risk()

    if risk == "HIGH":
        send_email(
            user["email"],
            "🚨 HIGH DISASTER RISK ALERT",
            f"""
⚠️ ALERT!

High disaster risk detected in your area.

Risk Level: {risk}

Please take precautions immediately.

- Avoid low-lying areas
- Stay updated with local authorities
- Keep emergency kit ready
"""
        )
        return "🚨 Alert sent!"

    return f"No alert. Current risk: {risk}"

@app.route('/api/analyze', methods=['POST'])
def analyze_risk():
    data = request.json
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return jsonify({"analysis": "AI Service currently unavailable (API Key missing). Please check your .env file."})

    try:
        prompt = f"""
        Location: {data.get('location')}
        Temperature: {data.get('temp')}°C
        Humidity: {data.get('humidity')}%
        Rainfall: {data.get('rain')} mm
        Wind Speed: {data.get('wind')} m/s
        Risk Score: {data.get('risk')}/100

        Analyze the disaster risk and explain clearly in a professional report format:
        Risk Level: (High/Medium/Low)
        Reason: (Why this risk is happening based on the data)
        Possible Disaster: (Flood, storm, etc.)
        Precautions: (What people should do)
        
        Keep it concise but informative.
        """
        
        # Using gemini-2.0-flash as confirmed by check_models.py
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"
        res = requests.post(url, json={"contents": [{"parts": [{"text": prompt}]}]}, timeout=10)
        res_data = res.json()
        
        if 'candidates' in res_data and res_data['candidates']:
            analysis_text = res_data['candidates'][0]['content']['parts'][0]['text']
        else:
            error_msg = res_data.get('error', {}).get('message', 'Unknown AI Error')
            print(f"DEBUG GEMINI ERROR: {res_data}")
            analysis_text = f"Disaster Risk Analysis:\n- Current conditions: {data.get('risk')}% Risk.\n- AI Insight: {error_msg}"
            
        return jsonify({"analysis": analysis_text})
    except Exception as e:
        print(f"DEBUG EXCEPTION: {str(e)}")
        return jsonify({"analysis": f"Risk analysis generated based on weather data: {data.get('risk')}% probability. Stay alert."})

def get_risk_score(rain, humidity, wind):
    # User's suggested weights:
    # risk += rain * 10
    # risk += humidity * 0.5
    # risk += wind * 2
    risk = (rain * 10) + (humidity * 0.5) + (wind * 2)
    return min(risk, 100)

def generate_ai_explanation(risks, rain, wind, temp, location_name):
    try:
        model = genai.GenerativeModel("gemini-pro")
        
        guidelines = """
Flood:
- Move to higher ground
- Avoid walking in water

Cyclone:
- Stay indoors
- Secure loose objects

Heatwave:
- Stay hydrated
- Avoid direct sunlight
"""

        prompt = f"""
        You are an AI disaster prediction assistant.
        Location: {location_name}

        Weather Conditions:
        - Rainfall: {rain} mm
        - Wind Speed: {wind} m/s
        - Temperature: {temp} °C
        
        Risk Levels:
        {risks}

        Safety Guidelines:
        {guidelines}

        Explain in a clear and professional way:
        - What disaster might occur
        - Why this risk is happening
        - What people should do

        Also briefly confirm if these risk levels seem appropriate.
        Keep it short but informative.
        """
        
        response = model.generate_content(prompt)

        return response.text

    except Exception as e:
        return f"⚠️ Gemini Error: {str(e)}"

    except Exception as e:
        return f"⚠️ Gemini Error: {str(e)}"

def auto_check_disaster():
    print("Running auto disaster check...")

    # Fetch users from Supabase
    users = supabase.table("users").select("*").execute()

    for user in users.data:
        email = user["email"]
        lat = user["lat"]
        lon = user["lon"]

        risks, rain, wind, temp, humidity, location_name = check_real_disaster(lat, lon)

        print(f"{email} → {risks}")

        if "HIGH" in risks.values():
            explanation = generate_ai_explanation(risks, rain, wind, temp, location_name)

            send_email(
                email,
                "🚨 AI DISASTER ALERT (SMART)",
                f"""
⚠️ ALERT!
Risk Levels:
{risks}
📍 Location: {location_name}
🌧 Rain: {rain} mm
💨 Wind: {wind} m/s
🌡 Temp: {temp} °C

🧠 AI ANALYSIS:
{explanation}

Stay safe!
"""
            )
            print(f"✅ Alert sent to {email}")

scheduler = BackgroundScheduler()
scheduler.add_job(auto_check_disaster, 'interval', minutes=1)
scheduler.start()

if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
