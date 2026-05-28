from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
from llama_cpp import Llama
import os


app = Flask(
    __name__,
    static_folder='static',
    template_folder='templates'
)

CORS(app)


model_name = "Llama-3.2-1B-Instruct-Q4_K_M.gguf"

# Check model exists
if not os.path.exists(model_name):
    print(f"❌ Error: {model_name} file not found!")
    exit()

print("🔄 AI Model Loading... Please wait...")

# Load AI Model
llm = Llama(
    model_path=model_name,

    # Optimized settings for your laptop
    n_ctx=1024,
    n_threads=2,
    n_batch=128,

    verbose=False
)

print("✅ Local AI Ready!")

# Chat history
chat_history = []

# Home page
@app.route('/')
def index():
    return render_template('index.html')

# Ask AI
@app.route('/ask', methods=['POST'])
def ask():

    try:
        data = request.get_json()

        user_input = data.get("prompt")

        # Empty input check
        if not user_input:
            return jsonify({
                "response": "Please type something."
            })

        # Save user message
        chat_history.append(f"User: {user_input}")

        # Keep last 6 messages only
        history = "\n".join(chat_history[-6:])

        # Better prompt
        prompt = f"""
You are CHAT ME AI.
You are a helpful, smart, and friendly AI assistant.
Answer clearly and naturally.

{history}

Assistant:
"""

        # Generate response
        output = llm(
            prompt,

            max_tokens=150,
            temperature=0.7,
            top_p=0.9,
            repeat_penalty=1.1,

            stop=["User:"],

            echo=False
        )

        ai_text = output['choices'][0]['text'].strip()

        # Blank response fix
        if ai_text == "":
            ai_text = "Sorry, I didn't understand."

        # Save AI response
        chat_history.append(f"Assistant: {ai_text}")

        # Print in terminal
        print("\nUser:", user_input)
        print("AI:", ai_text)

        return jsonify({
            "response": ai_text
        })

    except Exception as e:

        print("ERROR:", str(e))

        return jsonify({
            "response": f"Error: {str(e)}"
        }), 500


if __name__ == '__main__':

    print("Server Starting...")

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=False,
        use_reloader=False
    )



