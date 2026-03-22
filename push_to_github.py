"""
Creates a GitHub repo and pushes the disaster prediction project.
Requires a GitHub Personal Access Token.
"""
import subprocess
import os
import sys
import requests
import json

GIT = r"C:\Users\sabari kumar\Desktop\mingit\cmd\git.exe"
PROJECT_DIR = r"C:\Users\sabari kumar\Desktop\diseaster prediction"

def run_git(args, cwd=PROJECT_DIR):
    result = subprocess.run([GIT] + args, cwd=cwd, capture_output=True, text=True)
    print(f"$ git {' '.join(args)}")
    if result.stdout:
        print(result.stdout.strip())
    if result.stderr:
        print(result.stderr.strip())
    return result.returncode

TOKEN = sys.argv[1] if len(sys.argv) > 1 else ""
USERNAME = sys.argv[2] if len(sys.argv) > 2 else ""
REPO_NAME = "disaster-prediction-system"

if not TOKEN or not USERNAME:
    print("Usage: python push_to_github.py <TOKEN> <GITHUB_USERNAME>")
    sys.exit(1)

# 1. Create GitHub repo via API
print("\n--- Creating GitHub Repository ---")
headers = {
    "Authorization": f"token {TOKEN}",
    "Accept": "application/vnd.github.v3+json"
}
payload = {
    "name": REPO_NAME,
    "description": "AI-Powered Disaster Prediction System with GDACS Heatmap and Gemini AI",
    "private": False,
    "auto_init": False
}
r = requests.post("https://api.github.com/user/repos", headers=headers, json=payload)

if r.status_code in (201, 422):
    if r.status_code == 422:
        print("Repository already exists, continuing with push...")
    else:
        print(f"Repository created: https://github.com/{USERNAME}/{REPO_NAME}")
else:
    print(f"Failed to create repo: {r.status_code} - {r.text}")
    sys.exit(1)

REPO_URL = f"https://{TOKEN}@github.com/{USERNAME}/{REPO_NAME}.git"

# 2. Initialize git repo
print("\n--- Initializing Git Repository ---")
run_git(["init"])
run_git(["config", "user.email", "deploy@disaster-predict.ai"])
run_git(["config", "user.name", "Disaster Predictor"])

# 3. Stage all files
print("\n--- Staging Files ---")
run_git(["add", "."])

# 4. Commit
print("\n--- Creating Commit ---")
run_git(["commit", "-m", "Initial deployment: AI Disaster Prediction System with GDACS Heatmap"])

# 5. Push
print("\n--- Pushing to GitHub ---")
run_git(["branch", "-M", "main"])
# Remove existing remote if any
run_git(["remote", "remove", "origin"])
run_git(["remote", "add", "origin", REPO_URL])
code = run_git(["push", "-u", "origin", "main"])

if code == 0:
    print(f"\n✅ SUCCESS! Your code is live at:\nhttps://github.com/{USERNAME}/{REPO_NAME}")
else:
    print("\n❌ Push failed. Check your token and try again.")
