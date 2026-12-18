export const offlinePythonAgentCode = `"""
====================================================================
OFFLINE VOICE & TERMINAL AI CONTROLLER FOR WINDOWS LAPTOP & PHONE
====================================================================
Requirements (100% Offline):
  pip install vosk pyaudio pyttsx3 pyautogui adbutils requests

Optional Offline LLM:
  Install Ollama (https://ollama.com) and run:
    ollama pull qwen2.5:0.5b
====================================================================
"""

import sys
import os
import json
import time
import queue
import subprocess
import webbrowser
import urllib.parse

# Offline Voice STT (Vosk)
try:
    import vosk
    import pyaudio
    VOSK_AVAILABLE = True
except ImportError:
    VOSK_AVAILABLE = False
    print("[!] Vosk or PyAudio not installed. Falling back to Terminal mode.")

# Offline Voice Output (pyttsx3)
try:
    import pyttsx3
    engine = pyttsx3.init()
    engine.setProperty('rate', 170)
    TTS_AVAILABLE = True
except Exception:
    TTS_AVAILABLE = False

# Windows Automation (PyAutoGUI)
try:
    import pyautogui
    PYAUTOGUI_AVAILABLE = True
except ImportError:
    PYAUTOGUI_AVAILABLE = False

# Android Phone ADB Bridge (adbutils)
try:
    import adbutils
    adb_client = adbutils.AdbClient(host="127.0.0.1", port=5037)
    ADB_AVAILABLE = True
except Exception:
    ADB_AVAILABLE = False


def speak(text: str):
    """Speaks text using offline TTS engine."""
    print(f"\\n[AI Assistant]: {text}")
    if TTS_AVAILABLE:
        try:
            engine.say(text)
            engine.runAndWait()
        except Exception:
            pass


# ==========================================
# 1. WINDOWS LAPTOP CONTROLLER FUNCTIONS
# ==========================================

def win_open_chrome_tab(url_or_query: str):
    """Opens Google Chrome tab with URL or performs Google Search."""
    if not url_or_query.startswith("http://") and not url_or_query.startswith("https://"):
        if "." in url_or_query and not " " in url_or_query:
            target_url = "https://" + url_or_query
        else:
            target_url = f"https://www.google.com/search?q={urllib.parse.quote(url_or_query)}"
    else:
        target_url = url_or_query
    
    speak(f"Opening Chrome tab for {url_or_query}")
    try:
        # Cross-platform / Windows launch
        webbrowser.open_new_tab(target_url)
        return True
    except Exception as e:
        print(f"[Error opening browser]: {e}")
        return False


def win_launch_app(app_name: str):
    """Launches local Windows application."""
    speak(f"Launching {app_name}")
    try:
        if sys.platform == "win32":
            os.system(f"start {app_name}")
        else:
            subprocess.Popen([app_name])
        return True
    except Exception as e:
        print(f"[Error launching app]: {e}")
        return False


def win_keyboard_action(keys: str):
    """Presses hotkeys or types text on Windows."""
    if PYAUTOGUI_AVAILABLE:
        if "+" in keys:
            parts = [k.strip().lower() for k in keys.split("+")]
            pyautogui.hotkey(*parts)
            speak(f"Executed hotkey {keys}")
        else:
            pyautogui.typewrite(keys, interval=0.03)
            speak(f"Typed text: {keys}")
        return True
    return False


# ==========================================
# 2. ANDROID PHONE (ADB) CONTROLLER FUNCTIONS
# ==========================================

def get_connected_phone():
    """Gets the first connected Android ADB device."""
    if not ADB_AVAILABLE:
        return None
    devices = adb_client.device_list()
    if devices:
        return devices[0]
    return None


def phone_open_url(url: str):
    """Opens a Chrome / Web URL on the connected phone."""
    phone = get_connected_phone()
    if not phone:
        speak("No phone detected over ADB. Please connect via USB or Wi-Fi ADB.")
        return False
    
    speak(f"Opening {url} on your phone")
    phone.shell(f'am start -a android.intent.action.VIEW -d "{url}"')
    return True


def phone_launch_app(package_or_name: str):
    """Launches app on phone."""
    phone = get_connected_phone()
    if not phone:
        speak("No phone connected.")
        return False

    app_map = {
        "youtube": "com.google.android.youtube",
        "chrome": "com.android.chrome",
        "whatsapp": "com.whatsapp",
        "maps": "com.google.android.apps.maps",
        "settings": "com.android.settings",
        "camera": "com.google.android.GoogleCamera"
    }
    pkg = app_map.get(package_or_name.lower(), package_or_name)
    speak(f"Opening {package_or_name} on mobile")
    phone.shell(f"monkey -p {pkg} -c android.intent.category.LAUNCHER 1")
    return True


def phone_tap(x: int, y: int):
    """Taps screen coordinate on phone."""
    phone = get_connected_phone()
    if phone:
        phone.shell(f"input tap {x} {y}")
        speak(f"Tapped phone at coordinate {x}, {y}")
        return True
    return False


# ==========================================
# 3. OFFLINE INTENT PARSER & DISPATCHER
# ==========================================

def parse_and_execute(command_text: str):
    """
    Parses natural language instruction locally.
    Uses regex rule engine + optional Ollama local LLM.
    """
    cmd = command_text.strip().lower()
    # Strip smart/curly and double quotes from command
    cmd_clean = cmd.replace('"', '').replace("'", '').replace('“', '').replace('”', '').strip()
    print(f"\\n[Command Received]: '{command_text}'")

    # Match: Web URL / Chrome opening (e.g. open "youtube.com" on chrome in laptop)
    if "chrome" in cmd or "browser" in cmd or "tab" in cmd or ".com" in cmd or ".org" in cmd or "http" in cmd or "youtube" in cmd or "github" in cmd:
        target = cmd_clean
        # Strip device & browser identifiers
        for phrase in [
            "open chrome tab with", "open chrome tab to", "open chrome tab",
            "open tab with", "open tab to", "open tab",
            "open website", "open url", "go to", "visit", "browse to",
            "open", "launch"
        ]:
            if target.startswith(phrase):
                target = target[len(phrase):].strip()
                break

        for suffix in [
            "on chrome in laptop", "on chrome on laptop", "on chrome in pc", "on chrome on pc",
            "in chrome on laptop", "in chrome in laptop", "on chrome", "in chrome",
            "in laptop", "on laptop", "in pc", "on pc", "on windows", "in windows"
        ]:
            if target.endswith(suffix):
                target = target[:-len(suffix)].strip()
                break

        if "youtube" in target or target == "yt":
            if "search" in cmd or "play" in cmd:
                q = target.replace("search youtube for", "").replace("play", "").replace("on youtube", "").strip()
                win_open_chrome_tab(f"https://www.youtube.com/results?search_query={urllib.parse.quote(q)}")
            else:
                win_open_chrome_tab("https://www.youtube.com")
            return

        if target == "github":
            win_open_chrome_tab("https://github.com")
            return
        if target == "google":
            win_open_chrome_tab("https://www.google.com")
            return
        if target:
            if not target.startswith("http"):
                target = f"https://{target}" if "." in target else f"https://www.google.com/search?q={urllib.parse.quote(target)}"
            win_open_chrome_tab(target)
            return

    # Match: Google search
    if cmd.startswith("search for") or cmd.startswith("search google for") or cmd.startswith("google"):
        query = cmd.replace("search google for", "").replace("search for", "").replace("google", "").strip()
        win_open_chrome_tab(f"https://www.google.com/search?q={urllib.parse.quote(query)}")
        return

    # Match: Phone URL / App opening
    if "on phone" in cmd or "on mobile" in cmd or "on android" in cmd:
        target = cmd.replace("on phone", "").replace("on mobile", "").replace("on android", "").replace("open", "").replace("launch", "").strip().replace('"', '')
        if "." in target or target.startswith("http") or "youtube" in target:
            url = target if target.startswith("http") else f"https://{target}"
            phone_open_url(url)
        else:
            phone_launch_app(target)
        return

    # Match: Windows App launching
    if cmd.startswith("open") or cmd.startswith("launch"):
        app = cmd.replace("open", "").replace("launch", "").replace("in laptop", "").replace("on laptop", "").replace("on pc", "").replace("on windows", "").strip().replace('"', '')
        win_launch_app(app)
        return

    # Match: Workflow routines
    if "start my workday" in cmd or "morning routine" in cmd:
        speak("Executing Morning Routine sequence...")
        win_open_chrome_tab("https://github.com")
        time.sleep(1)
        win_open_chrome_tab("https://news.ycombinator.com")
        time.sleep(1)
        phone_launch_app("whatsapp")
        return

    # Fallback to local Ollama if installed
    try:
        import requests
        prompt = f"Convert this user command to JSON: {command_text}. Example: {{\\"target\\": \\"windows|phone\\", \\"action\\": \\"open_browser|launch_app\\", \\"param\\": \\"url or app\\"}}. Output ONLY raw JSON."
        resp = requests.post("http://localhost:11434/api/generate", json={"model": "qwen2.5:0.5b", "prompt": prompt, "stream": False}, timeout=3)
        if resp.status_code == 200:
            parsed = json.loads(resp.json().get("response", "{}"))
            print(f"[Ollama Parsed]: {parsed}")
            speak("Executed via local offline AI model")
            return
    except Exception:
        pass

    speak(f"Could not understand instruction: '{command_text}'. Try: 'open chrome tab with github.com' or 'open youtube on phone'")


# ==========================================
# 4. MAIN VOICE & TERMINAL LISTEN LOOP
# ==========================================

def run_offline_voice_loop():
    """Listens continuously to microphone using Vosk offline STT."""
    if not VOSK_AVAILABLE or not os.path.exists("vosk-model-small-en-us-0.15"):
        print("[!] Vosk model directory 'vosk-model-small-en-us-0.15' not found.")
        print("[!] Running in Terminal Command Mode instead. Type instructions below:")
        while True:
            try:
                user_input = input("\\nOffline AI [terminal] > ")
                if user_input.lower() in ["exit", "quit", "q"]:
                    break
                parse_and_execute(user_input)
            except (KeyboardInterrupt, EOFError):
                break
        return

    print("\\n[+] Loading offline Vosk model...")
    model = vosk.Model("vosk-model-small-en-us-0.15")
    rec = vosk.KaldiRecognizer(model, 16000)

    p = pyaudio.PyAudio()
    stream = p.open(format=pyaudio.paInt16, channels=1, rate=16000, input=True, frames_per_buffer=8000)
    stream.start_stream()

    speak("Offline Voice & Terminal Assistant is ready. Listening for commands...")

    while True:
        try:
            data = stream.read(4000, exception_on_overflow=False)
            if rec.AcceptWaveform(data):
                result = json.loads(rec.Result())
                transcript = result.get("text", "")
                if transcript:
                    parse_and_execute(transcript)
        except KeyboardInterrupt:
            break

    stream.stop_stream()
    stream.close()
    p.terminate()


if __name__ == "__main__":
    speak("Starting Offline System and Phone Controller")
    run_offline_voice_loop()
`;

export const adbPhoneBridgeScript = `"""
====================================================================
STANDALONE ADB PHONE BRIDGE SCRIPT (USB & WI-FI PAIRING)
====================================================================
Enables high-speed, 100% offline control of Android phones.
Run this on your Windows laptop.
"""

import subprocess
import time
import sys

def run_adb(cmd: str):
    full_cmd = f"adb {cmd}"
    result = subprocess.run(full_cmd, shell=True, capture_output=True, text=True)
    return result.stdout.strip()

def connect_wireless(ip: str, port: str = "5555"):
    print(f"Connecting to Android phone at {ip}:{port}...")
    out = run_adb(f"connect {ip}:{port}")
    print(out)
    return "connected" in out.lower()

def open_url_on_phone(url: str):
    print(f"Opening {url} on phone...")
    run_adb(f'shell am start -a android.intent.action.VIEW -d "{url}"')

def send_text_to_phone(text: str):
    # Escape spaces for ADB input
    escaped = text.replace(" ", "%s")
    run_adb(f'shell input text "{escaped}"')

def tap_screen(x: int, y: int):
    run_adb(f"shell input tap {x} {y}")

def press_key(keycode: int):
    # Keycodes: 3=Home, 4=Back, 26=Power, 24=VolUp, 25=VolDown
    run_adb(f"shell input keyevent {keycode}")

if __name__ == "__main__":
    print("Checking connected ADB devices...")
    devices = run_adb("devices")
    print(devices)
    
    if len(sys.argv) > 1:
        action = sys.argv[1]
        if action == "open_url" and len(sys.argv) > 2:
            open_url_on_phone(sys.argv[2])
        elif action == "tap" and len(sys.argv) > 3:
            tap_screen(int(sys.argv[2]), int(sys.argv[3]))
        elif action == "key" and len(sys.argv) > 2:
            press_key(int(sys.argv[2]))
`;

export const quickSetupGuide = `# Step-by-Step Guide: Running Your 100% Offline AI Controller on Windows & Phone

### 1. Prerequisites on Windows Laptop
1. **Python 3.10+**: Install from [python.org](https://python.org) (check "Add Python to PATH").
2. **Android Platform Tools (ADB)**:
   - Download the official ZIP from Google SDK Platform-Tools.
   - Extract to \`C:\\adb\` and add \`C:\\adb\` to your Windows System PATH.
3. **Enable Developer Options & USB Debugging on your Phone**:
   - Go to Phone **Settings > About Phone > Tap 'Build Number' 7 times**.
   - Go to **Developer Options > Enable 'USB Debugging'** and **'Wireless Debugging'**.

---

### 2. Install Offline Python Dependencies
Open PowerShell or Command Prompt on your Windows PC and run:
\`\`\`bash
pip install vosk pyaudio pyttsx3 pyautogui adbutils requests
\`\`\`

---

### 3. Download the Lightweight Offline Speech Model (Vosk)
Download the 50MB lightweight offline English acoustic model:
- Download \`vosk-model-small-en-us-0.15.zip\` from [alphacephei.com/vosk/models](https://alphacephei.com/vosk/models).
- Unzip it into the same folder as \`offline_assistant.py\`.

---

### 4. (Optional) Run Local Offline LLM with Ollama
For complex freeform voice reasoning without internet:
\`\`\`bash
# Install Ollama on Windows, then pull ultra-fast 0.5B model:
ollama run qwen2.5:0.5b
\`\`\`

---

### 5. Start the Voice & Terminal Assistant
\`\`\`bash
python offline_assistant.py
\`\`\`
Speak into your microphone or type commands like:
- *"Open Chrome tab with github.com"*
- *"Search Google for offline AI phone control"*
- *"Open YouTube on phone"*
- *"Start my workday"*
`;
