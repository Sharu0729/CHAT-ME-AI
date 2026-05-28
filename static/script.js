const chatBox = document.getElementById('chat-box');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const micBtn = document.getElementById('mic-btn');
const historyList = document.getElementById('history-list');
const sidebar = document.getElementById('sidebar');
const floatingMenuBtn = document.getElementById('floating-menu-btn');

let currentChatId = null;

// ==============================
// APP INITIALIZATION
// ==============================
window.onload = () => {
    initApp();
};

function initApp() {
    loadSidebarHistory();
    chatBox.innerHTML = '';
    currentChatId = null;
}

// ==============================
// SIDEBAR TOGGLE MECHANISM
// ==============================
function toggleSidebar() {
    sidebar.classList.toggle('closed');
    
    // Manage floating bar status
    if (sidebar.classList.contains('closed')) {
        floatingMenuBtn.style.display = 'flex';
    } else {
        floatingMenuBtn.style.display = 'none';
    }
}

// ==============================
// CHATGPT STYLE MODAL CONTROLLER
// ==============================
function toggleSettings() {
    const modal = document.getElementById('settings-modal');
    modal.style.display = (modal.style.display === 'block') ? 'none' : 'block';
}

function switchTab(event, tabId) {
    // Turn off active states on tabs buttons
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    // Turn off active states on contents panes
    document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));

    // Set target state active
    event.currentTarget.classList.add('active');
    document.getElementById(tabId).classList.add('active');
}

// Delete Entire Database Log
function clearAllData() {
    if (confirm("Are you sure you want to delete ALL chat sessions? This cannot be undone.")) {
        localStorage.removeItem('chatSessions');
        initApp();
        toggleSettings();
    }
}

// ==============================
// SIDEBAR HISTORY + ACTIONS MENU
// ==============================
function loadSidebarHistory() {
    historyList.innerHTML = "";
    const allSessions = JSON.parse(localStorage.getItem('chatSessions')) || {};

    Object.keys(allSessions)
        .reverse()
        .forEach(sessionId => {

        const sessionMessages = allSessions[sessionId];
        const firstUserMsg = sessionMessages.find(m => m.role === 'user');
        const customTitle = sessionMessages.find(m => m.chatTitle)?.chatTitle;

        if (firstUserMsg || customTitle) {
            const container = document.createElement('div');
            container.classList.add('history-item-wrapper');

            let rawText = customTitle || firstUserMsg.text;
            const displayTitle = rawText.length > 22 ? rawText.substring(0, 22) + "..." : rawText;

            container.innerHTML = `
                <div class="history-item" onclick="loadFullChatSession('${sessionId}')">
                    ${displayTitle}
                </div>
                <div class="history-options">
                    <button class="dots-btn" onclick="toggleDropdownMenu(event, '${sessionId}')">
                        <i class="fas fa-ellipsis-v"></i>
                    </button>
                    <div class="options-dropdown" id="dropdown-${sessionId}">
                        <button onclick="renameChatSession(event, '${sessionId}')">Rename</button>
                        <button onclick="deleteChatSession(event, '${sessionId}')" style="color: #ff4d4d;">Delete</button>
                    </div>
                </div>
            `;

            historyList.appendChild(container);
        }
    });
}

function toggleDropdownMenu(event, sessionId) {
    event.stopPropagation();
    const activeDropdown = document.getElementById(`dropdown-${sessionId}`);
    
    document.querySelectorAll('.options-dropdown').forEach(el => {
        if(el.id !== `dropdown-${sessionId}`) el.style.display = 'none';
    });

    activeDropdown.style.display = (activeDropdown.style.display === 'flex') ? 'none' : 'flex';
}

function renameChatSession(event, sessionId) {
    event.stopPropagation();
    const allSessions = JSON.parse(localStorage.getItem('chatSessions')) || {};
    const oldTitle = allSessions[sessionId].find(m => m.chatTitle)?.chatTitle || "";
    
    const newTitle = prompt("Rename Chat Title:", oldTitle);
    if (newTitle === null || newTitle.trim() === "") return;

    allSessions[sessionId] = allSessions[sessionId].filter(m => !m.hasOwnProperty('chatTitle'));
    allSessions[sessionId].unshift({ chatTitle: newTitle.trim() });
    localStorage.setItem('chatSessions', JSON.stringify(allSessions));
    
    loadSidebarHistory();
}

function deleteChatSession(event, sessionId) {
    event.stopPropagation();
    if (confirm("Delete this conversation?")) {
        let allSessions = JSON.parse(localStorage.getItem('chatSessions')) || {};
        delete allSessions[sessionId];
        localStorage.setItem('chatSessions', JSON.stringify(allSessions));
        
        if (currentChatId === sessionId) {
            clearChat();
        }
        loadSidebarHistory();
    }
}

window.addEventListener('click', () => {
    document.querySelectorAll('.options-dropdown').forEach(el => el.style.display = 'none');
});

// ==============================
// LOAD OLD CHAT
// ==============================
function loadFullChatSession(sessionId) {
    currentChatId = sessionId;
    chatBox.innerHTML = '';

    const allSessions = JSON.parse(localStorage.getItem('chatSessions')) || {};
    const messages = allSessions[sessionId] || [];

    messages.forEach(msg => {
        if(msg.role) appendMessage(msg.role, msg.text);
    });
}

// ==============================
// APPEND MESSAGE
// ==============================
function appendMessage(role, text) {
    const div = document.createElement('div');
    div.classList.add('message-row', role);

    if (role === 'user') {
        div.innerHTML = `<div class="msg-content">${text}</div>`;
    } else {
        div.innerHTML = `
            <div class="msg-content ai-message">
                <span class="ai-text">${text}</span>
                <button class="speak-btn" onclick="speakText(\`${text.replace(/`/g, '')}\`)">
                    <i class="fas fa-volume-up"></i>
                </button>
            </div>
        `;
    }

    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// ==============================
// SEND MESSAGE
// ==============================
async function sendMessage() {
    const text = userInput.value.trim();
    if (!text) return;

    if (!currentChatId) currentChatId = 'chat_' + Date.now();

    appendMessage('user', text);
    userInput.value = '';

    let allSessions = JSON.parse(localStorage.getItem('chatSessions')) || {};
    if (!allSessions[currentChatId]) allSessions[currentChatId] = [];

    allSessions[currentChatId].push({ role: 'user', text: text });
    localStorage.setItem('chatSessions', JSON.stringify(allSessions));
    loadSidebarHistory();

    const aiRow = document.createElement('div');
    aiRow.classList.add('message-row', 'ai');
    const aiContent = document.createElement('div');
    aiContent.classList.add('msg-content');
    aiContent.innerText = "Thinking...";
    aiRow.appendChild(aiContent);
    chatBox.appendChild(aiRow);
    chatBox.scrollTop = chatBox.scrollHeight;

    try {
        const response = await fetch('/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: text })
        });

        const data = await response.json();

        aiContent.innerHTML = `
            <div class="ai-message">
                <span class="ai-text">${data.response}</span>
                <button class="speak-btn" onclick="speakText(\`${data.response.replace(/`/g, '')}\`)">
                    <i class="fas fa-volume-up"></i>
                </button>
            </div>
        `;

        allSessions = JSON.parse(localStorage.getItem('chatSessions')) || {};
        allSessions[currentChatId].push({ role: 'ai', text: data.response });
        localStorage.setItem('chatSessions', JSON.stringify(allSessions));

    } catch (e) {
        aiContent.innerText = "Error connecting to server.";
    }
}

function clearChat() {
    currentChatId = null;
    chatBox.innerHTML = '';
}

function searchChats() {
    const term = document.getElementById('search-history').value.toLowerCase();
    const items = document.querySelectorAll('.history-item-wrapper');
    items.forEach(item => {
        item.style.display = item.innerText.toLowerCase().includes(term) ? "flex" : "none";
    });
}

// ==============================
// CORE UI EVENT HANDLERS
// ==============================
sendBtn.addEventListener('click', sendMessage);
userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});

// ==============================
// SPEECH ENGINE LOGIC
// ==============================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    micBtn.addEventListener('click', () => {
        recognition.start();
        micBtn.classList.add('listening');
    });

    recognition.onresult = (event) => {
        userInput.value = event.results[0][0].transcript;
        sendMessage();
    };

    recognition.onend = () => { micBtn.classList.remove('listening'); };
    recognition.onerror = () => { micBtn.classList.remove('listening'); };
}

function speakText(text) {
    const speech = new SpeechSynthesisUtterance();
    speech.text = text;
    speech.lang = "en-US";
    window.speechSynthesis.speak(speech);
}