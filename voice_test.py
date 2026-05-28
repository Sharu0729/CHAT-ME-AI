from faster_whisper import WhisperModel
from llama_cpp import Llama

import sounddevice as sd
from scipy.io.wavfile import write

import pyttsx3

# -------------------------
# LOAD WHISPER MODEL
# -------------------------

print("Loading Whisper Model...")

whisper_model = WhisperModel(
    "small",
    device="cpu",
    compute_type="int8"
)

print("Whisper Ready!")

# -------------------------
# LOAD AI MODEL
# -------------------------

print("Loading AI Model...")

llm = Llama(
    model_path="Llama-3.2-1B-Instruct-Q4_K_M.gguf",

    # Optimized for your laptop
    n_ctx=1024,
    n_threads=2,
    n_batch=128,

    verbose=False
)

print("AI Ready!")

# -------------------------
# TEXT TO SPEECH
# -------------------------

engine = pyttsx3.init()

# Voice speed
engine.setProperty('rate', 165)

# -------------------------
# CHAT HISTORY
# -------------------------

chat_history = []

# -------------------------
# MAIN LOOP
# -------------------------

while True:

    print("\n🎤 Speak now...")

    duration = 5
    sample_rate = 44100

    # -------------------------
    # RECORD VOICE
    # -------------------------

    audio = sd.rec(
        int(duration * sample_rate),
        samplerate=sample_rate,
        channels=1
    )

    sd.wait()

    write("voice.wav", sample_rate, audio)

    print("✅ Voice Recorded!")

    # -------------------------
    # SPEECH TO TEXT
    # -------------------------

    segments, info = whisper_model.transcribe(
        "voice.wav"
    )

    user_text = ""

    for segment in segments:
        user_text += segment.text

    user_text = user_text.strip()

    print("\n🧑 You Said:")
    print(user_text)

    # -------------------------
    # EMPTY INPUT CHECK
    # -------------------------

    if user_text == "":
        print("⚠ No voice detected.")
        continue

    # -------------------------
    # EXIT COMMAND
    # -------------------------

    if "exit" in user_text.lower():

        print("👋 Goodbye!")

        break

    # -------------------------
    # SAVE CHAT HISTORY
    # -------------------------

    chat_history.append(f"User: {user_text}")

    history = "\n".join(chat_history[-6:])

    # -------------------------
    # AI PROMPT
    # -------------------------

    prompt = f"""
You are CHAT ME AI.

You are a smart, friendly, and helpful AI assistant.

RULES:
- If the user speaks in Tamil, reply in Tamil.
- If the user speaks in English, reply in English.
- If the user speaks in Tanglish, reply naturally in Tanglish.
- Keep replies short and clear.
- Be friendly and conversational.

{history}

Assistant:
"""

    # -------------------------
    # AI GENERATION
    # -------------------------

    output = llm(
        prompt,

        max_tokens=150,
        temperature=0.5,
        top_p=0.9,
        repeat_penalty=1.1,

        stop=["User:"],

        echo=False
    )

    ai_response = output['choices'][0]['text'].strip()

    # -------------------------
    # EMPTY RESPONSE FIX
    # -------------------------

    if ai_response == "":
        ai_response = "Sorry, I didn't understand."

    # -------------------------
    # SAVE AI RESPONSE
    # -------------------------

    chat_history.append(f"Assistant: {ai_response}")

    # -------------------------
    # SHOW RESPONSE
    # -------------------------

    print("\n🤖 AI:")
    print(ai_response)

    # -------------------------
    # MANUAL SPEAK OPTION
    # -------------------------

    speak = input("\n🔊 Do you want AI voice reply? (yes/no): ")

    if speak.lower() == "yes":

        engine.say(ai_response)

        engine.runAndWait()

