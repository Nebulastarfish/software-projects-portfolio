import sys
import os
import io
import time
import json
import random
import logging
import threading
from typing import Optional

# GUI Imports
from PyQt5.QtCore import Qt, QPoint, QThread, pyqtSignal, QTimer, QSize
from PyQt5.QtGui import QMovie, QPixmap, QFont
from PyQt5.QtWidgets import (
    QApplication, QWidget, QLabel, QVBoxLayout, QHBoxLayout, 
    QTextEdit, QPushButton, QLineEdit, QTabWidget, QMenu, QGroupBox, QSplitter
)

# Audio & Vision Imports
import speech_recognition as sr
from PIL import ImageGrab
import matplotlib.pyplot as plt
from pydantic import BaseModel, Field

# Google GenAI SDK
from google import genai
from google.genai import types

# --- ASSET PATHS & STATES ---
class AvatarState:
    IDLE = "assets/idle.gif"
    LISTENING = "assets/listening.gif"
    THINKING = "assets/thinking.gif"
    WORKING = "assets/working.gif"
    ERROR = "assets/error.gif"
    SUCCESS = "assets/success.gif"

# --- PYDANTIC SCHEMAS ---
class InfographicSchema(BaseModel):
    title: str = Field(description="Title of the infographic diagram")
    mermaid_syntax: str = Field(description="Strict Mermaid.js diagram code (e.g. graph TD...)")
    explanation: str = Field(description="Brief summary of what the diagram represents")

# --- CUSTOM LOGGING HANDLER FOR GUI ---
class GUILogHandler(logging.Handler):
    def __init__(self, signal):
        super().__init__()
        self.signal = signal

    def emit(self, record):
        msg = self.format(record)
        self.signal.emit(msg)

# --- MODEL SELECTOR WITH STABLE FALLBACKS ---
class ModelSelector:
    @staticmethod
    def get_model(task_type: str) -> str:
        # Standard stable Gemini model strings
        routing = {
            "fast": "gemini-2.5-flash",
            "reasoning": "gemini-2.5-pro",
            "vision": "gemini-2.5-flash",
            "structured": "gemini-2.5-pro"
        }
        return routing.get(task_type, "gemini-2.5-flash")

# --- INTERACTION API CLIENT ---
class AIClient:
    def __init__(self, log_signal):
        self.log_signal = log_signal
        self.client = None
        self.init_client()

    def init_client(self):
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            self.log("ERROR: GEMINI_API_KEY environment variable is missing!", logging.ERROR)
            return
        try:
            self.client = genai.Client(api_key=api_key)
            self.log("Gemini API Client successfully initialized.", logging.INFO)
        except Exception as e:
            self.log(f"Failed to initialize Gemini Client: {e}", logging.ERROR)

    def log(self, text, level=logging.INFO):
        logging.log(level, text)

    def ask_general(self, prompt: str) -> str:
        if not self.client: return "API Client not initialized."
        model = ModelSelector.get_model("fast")
        self.log(f"Sending prompt to [{model}]: {prompt}")
        response = self.client.models.generate_content(model=model, contents=prompt)
        return response.text

    def analyze_screen(self, prompt: str) -> str:
        if not self.client: return "API Client not initialized."
        model = ModelSelector.get_model("vision")
        self.log(f"Capturing screen for [{model}]...")
        
        screenshot = ImageGrab.grab()
        temp_path = "temp_capture.png"
        screenshot.save(temp_path)
        
        try:
            uploaded_file = self.client.files.upload(file=temp_path)
            self.log(f"Screen uploaded to Files API: {uploaded_file.name}")
            response = self.client.models.generate_content(
                model=model,
                contents=[uploaded_file, prompt]
            )
            os.remove(temp_path)
            return response.text
        except Exception as e:
            if os.path.exists(temp_path): os.remove(temp_path)
            raise e

    def generate_infographic(self, prompt: str) -> InfographicSchema:
        if not self.client: raise ValueError("API Client not initialized.")
        model = ModelSelector.get_model("structured")
        self.log(f"Requesting Infographic Schema from [{model}]...")
        
        full_prompt = f"Create a structured flowchart or diagram for: {prompt}. Return strict JSON matching the schema."
        response = self.client.models.generate_content(
            model=model,
            contents=full_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=InfographicSchema
            )
        )
        data = json.loads(response.text)
        return InfographicSchema(**data)

# --- THREAD WORKERS ---
class VoiceListener(QThread):
    command_detected = pyqtSignal(str)
    listening_state = pyqtSignal(bool)

    def __init__(self):
        super().__init__()
        self.recognizer = sr.Recognizer()
        self.microphone = sr.Microphone()
        self.running = True

    def run(self):
        with self.microphone as source:
            self.recognizer.adjust_for_ambient_noise(source, duration=0.8)
            while self.running:
                try:
                    self.listening_state.emit(False)
                    audio = self.recognizer.listen(source, timeout=1, phrase_time_limit=4)
                    text = self.recognizer.recognize_google(audio).lower()
                    
                    if "hey tom" in text or "tom" in text or "hey jerry" in text:
                        self.listening_state.emit(True)
                        cmd = text.replace("hey tom", "").replace("tom", "").strip()
                        if cmd:
                            self.command_detected.emit(cmd)
                except (sr.WaitTimeoutError, sr.UnknownValueError):
                    continue
                except Exception as e:
                    logging.error(f"Voice Listener Error: {e}")

    def stop(self):
        self.running = False

class TaskWorker(QThread):
    state_changed = pyqtSignal(str)
    result_ready = pyqtSignal(str, str, object) # task_type, text_output, raw_object

    def __init__(self, ai_client: AIClient, task_type: str, payload: str):
        super().__init__()
        self.ai = ai_client
        self.task_type = task_type
        self.payload = payload

    def run(self):
        self.state_changed.emit(AvatarState.THINKING)
        try:
            if self.task_type == "vision":
                self.state_changed.emit(AvatarState.WORKING)
                res = self.ai.analyze_screen(self.payload)
                self.result_ready.emit("vision", res, None)

            elif self.task_type == "infographic":
                self.state_changed.emit(AvatarState.WORKING)
                schema = self.ai.generate_infographic(self.payload)
                self.result_ready.emit("infographic", schema.mermaid_syntax, schema)

            else: # General text / reasoning
                self.state_changed.emit(AvatarState.WORKING)
                res = self.ai.ask_general(self.payload)
                self.result_ready.emit("general", res, None)

            self.state_changed.emit(AvatarState.SUCCESS)
        except Exception as e:
            logging.error(f"Execution Task Error: {e}")
            self.state_changed.emit(AvatarState.ERROR)
            self.result_ready.emit("error", f"Error: {str(e)}", None)

        time.sleep(1.5)
        self.state_changed.emit(AvatarState.IDLE)

# --- DEBUG CONTROL PANEL & PLATFORM ---
class ControlPanel(QWidget):
    log_signal = pyqtSignal(str)

    def __init__(self, pet_widget, ai_client):
        super().__init__()
        self.pet = pet_widget
        self.ai = ai_client
        self.log_signal.connect(self.append_log)
        
        # Attach handler to root logger
        handler = GUILogHandler(self.log_signal)
        logging.getLogger().addHandler(handler)
        logging.getLogger().setLevel(logging.INFO)
        
        self.initUI()

    def initUI(self):
        self.setWindowTitle("Desktop AI Pet - Control Center & Debugger")
        self.resize(850, 550)

        main_layout = QHBoxLayout()
        splitter = QSplitter(Qt.Horizontal)

        # LEFT PANEL: Controls & Input Simulation
        left_widget = QWidget()
        left_layout = QVBoxLayout()

        # Command Simulator Box
        cmd_box = QGroupBox("Voice & Command Tester")
        cmd_layout = QVBoxLayout()

        self.input_field = QLineEdit()
        self.input_field.setPlaceholderText("Type a command (e.g., 'draw a flowchart for an FSM' or 'look at screen')")
        self.input_field.returnPressed.connect(self.run_custom_command)

        btn_layout = QHBoxLayout()
        self.btn_send = QPushButton("Run Command")
        self.btn_send.clicked.connect(self.run_custom_command)

        self.btn_vision = QPushButton("Test Screen Vision")
        self.btn_vision.clicked.connect(lambda: self.trigger_task("vision", "Analyze the active screen."))

        self.btn_info = QPushButton("Test Infographic")
        self.btn_info.clicked.connect(lambda: self.trigger_task("infographic", "Create a process flow for CPU instruction execution."))

        btn_layout.addWidget(self.btn_send)
        btn_layout.addWidget(self.btn_vision)
        btn_layout.addWidget(self.btn_info)

        cmd_layout.addWidget(self.input_field)
        cmd_layout.addLayout(btn_layout)
        cmd_box.setLayout(cmd_layout)

        # Pet Controls Box
        pet_box = QGroupBox("Pet Behaviour Controls")
        pet_layout = QHBoxLayout()

        self.btn_reposition = QPushButton("Force Reposition Pet")
        self.btn_reposition.clicked.connect(self.pet.reposition_randomly)

        self.btn_toggle_move = QPushButton("Auto-Move: ON")
        self.btn_toggle_move.setCheckable(True)
        self.btn_toggle_move.setChecked(True)
        self.btn_toggle_move.clicked.connect(self.toggle_auto_move)

        pet_layout.addWidget(self.btn_reposition)
        pet_layout.addWidget(self.btn_toggle_move)
        pet_box.setLayout(pet_layout)

        left_layout.addWidget(cmd_box)
        left_layout.addWidget(pet_box)
        left_widget.setLayout(left_layout)

        # RIGHT PANEL: Output Inspector & Tabs
        right_widget = QWidget()
        right_layout = QVBoxLayout()

        self.tabs = QTabWidget()

        # Tab 1: Live Logs
        self.log_display = QTextEdit()
        self.log_display.setReadOnly(True)
        self.log_display.setFont(QFont("Consolas", 9))
        self.tabs.addTab(self.log_display, "System Logs")

        # Tab 2: Output Viewer
        self.output_display = QTextEdit()
        self.output_display.setReadOnly(True)
        self.output_display.setFont(QFont("Consolas", 10))
        self.tabs.addTab(self.output_display, "AI Response Inspector")

        # Tab 3: Mermaid Syntax Inspector
        self.mermaid_display = QTextEdit()
        self.mermaid_display.setReadOnly(True)
        self.mermaid_display.setFont(QFont("Consolas", 10))
        self.tabs.addTab(self.mermaid_display, "Mermaid Diagram Code")

        right_layout.addWidget(self.tabs)
        right_widget.setLayout(right_layout)

        splitter.addWidget(left_widget)
        splitter.addWidget(right_widget)
        splitter.setSizes([380, 470])

        main_layout.addWidget(splitter)
        self.setLayout(main_layout)

    def append_log(self, text):
        self.log_display.append(text)

    def toggle_auto_move(self):
        enabled = self.btn_toggle_move.isChecked()
        self.pet.auto_move_enabled = enabled
        self.btn_toggle_move.setText(f"Auto-Move: {'ON' if enabled else 'OFF'}")
        logging.info(f"Pet auto-repositioning set to: {enabled}")

    def run_custom_command(self):
        cmd = self.input_field.text().strip()
        if not cmd: return
        self.input_field.clear()

        if "screen" in cmd.lower() or "look" in cmd.lower():
            self.trigger_task("vision", cmd)
        elif "infographic" in cmd.lower() or "diagram" in cmd.lower() or "flowchart" in cmd.lower():
            self.trigger_task("infographic", cmd)
        else:
            self.trigger_task("general", cmd)

    def trigger_task(self, task_type: str, payload: str):
        logging.info(f"Triggering manual task [{task_type}]: {payload}")
        self.pet.start_task(task_type, payload)

    def display_results(self, task_type: str, text_output: str, raw_obj: object):
        self.output_display.setPlainText(text_output)
        if task_type == "infographic" and raw_obj:
            info: InfographicSchema = raw_obj
            formatted_mermaid = f"%% {info.title}\n%% {info.explanation}\n\n{info.mermaid_syntax}"
            self.mermaid_display.setPlainText(formatted_mermaid)
            self.tabs.setCurrentWidget(self.mermaid_display)
        else:
            self.tabs.setCurrentWidget(self.output_display)

# --- FLOATING DESKTOP PET WINDOW ---
class DesktopPet(QWidget):
    def __init__(self):
        super().__init__()
        self.current_state = AvatarState.IDLE
        self.current_movie = None
        self.auto_move_enabled = True
        
        self.ai_client = AIClient(ControlPanel.log_signal)
        self.control_panel = ControlPanel(self, self.ai_client)
        
        self.initUI()
        self.init_reposition_timer()
        self.init_voice()

        self.control_panel.show()

    def initUI(self):
        self.setWindowFlags(Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool)
        self.setAttribute(Qt.WA_TranslucentBackground)

        self.layout = QVBoxLayout()
        self.image_label = QLabel(self)
        self.layout.addWidget(self.image_label)
        self.setLayout(self.layout)

        self.update_avatar(AvatarState.IDLE)
        self.resize(160, 160)
        self.reposition_randomly()

    def update_avatar(self, state_path: str):
        self.current_state = state_path
        if self.current_movie:
            self.current_movie.stop()
            self.current_movie.deleteLater()

        if not os.path.exists(state_path):
            self.image_label.setText(f"[{os.path.basename(state_path)}]")
            self.image_label.setStyleSheet("color: yellow; font-weight: bold; background: rgba(0,0,0,180); padding: 8px; border-radius: 8px;")
            return

        self.current_movie = QMovie(state_path)
        self.current_movie.setScaledSize(QSize(150, 150))
        self.image_label.setMovie(self.current_movie)
        self.current_movie.start()

    def init_reposition_timer(self):
        # Timer fires every 15-30 seconds randomly
        self.move_timer = QTimer(self)
        self.move_timer.setSingleShot(True)
        self.move_timer.timeout.connect(self.on_reposition_trigger)
        self.schedule_next_move()

    def schedule_next_move(self):
        interval_ms = random.randint(15000, 30000) # 15 to 30 seconds
        self.move_timer.start(interval_ms)

    def on_reposition_trigger(self):
        # Reposition only if pet is idling
        if self.auto_move_enabled and self.current_state == AvatarState.IDLE:
            self.reposition_randomly()
        self.schedule_next_move()

    def reposition_randomly(self):
        screen = QApplication.primaryScreen().geometry()
        margin = 50
        max_x = max(0, screen.width() - self.width() - margin)
        max_y = max(0, screen.height() - self.height() - margin)
        
        new_x = random.randint(margin, max_x)
        new_y = random.randint(margin, max_y)
        self.move(new_x, new_y)
        logging.info(f"Pet relocated to screen coordinates: ({new_x}, {new_y})")

    def init_voice(self):
        self.voice_thread = VoiceListener()
        self.voice_thread.listening_state.connect(self.on_voice_listening)
        self.voice_thread.command_detected.connect(self.on_voice_command)
        self.voice_thread.start()

    def on_voice_listening(self, active: bool):
        if active and self.current_state == AvatarState.IDLE:
            self.update_avatar(AvatarState.LISTENING)

    def on_voice_command(self, cmd: str):
        logging.info(f"Voice Command Detected: '{cmd}'")
        if "screen" in cmd or "look" in cmd:
            self.start_task("vision", cmd)
        elif "infographic" in cmd or "diagram" in cmd or "flowchart" in cmd:
            self.start_task("infographic", cmd)
        else:
            self.start_task("general", cmd)

    def start_task(self, task_type: str, payload: str):
        self.worker = TaskWorker(self.ai_client, task_type, payload)
        self.worker.state_changed.connect(self.update_avatar)
        self.worker.result_ready.connect(self.on_task_finished)
        self.worker.start()

    def on_task_finished(self, task_type: str, text_output: str, raw_obj: object):
        self.control_panel.display_results(task_type, text_output, raw_obj)

    # --- DRAG & CONTEXT MENU ---
    def mousePressEvent(self, event):
        if event.button() == Qt.LeftButton:
            self.oldPos = event.globalPos()

    def mouseMoveEvent(self, event):
        if event.buttons() == Qt.LeftButton:
            delta = QPoint(event.globalPos() - self.oldPos)
            self.move(self.x() + delta.x(), self.y() + delta.y())
            self.oldPos = event.globalPos()

    def contextMenuEvent(self, event):
        menu = QMenu(self)
        act_panel = menu.addAction("Open Control Panel")
        act_move = menu.addAction("Reposition Pet")
        menu.addSeparator()
        act_exit = menu.addAction("Exit Assistant")

        action = menu.exec_(self.mapToGlobal(event.pos()))
        if action == act_panel:
            self.control_panel.show()
            self.control_panel.raise_()
        elif action == act_move:
            self.reposition_randomly()
        elif action == act_exit:
            self.voice_thread.stop()
            QApplication.quit()

if __name__ == "__main__":
    app = QApplication(sys.argv)
    if not os.path.exists("assets"):
        os.makedirs("assets")

    pet = DesktopPet()
    sys.exit(app.exec_())