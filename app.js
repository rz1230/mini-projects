// ===== 应用状态 =====
const state = {
    conversations: [],
    currentConversationId: null,
    isGenerating: false,
    sidebarOpen: false,
    isDarkTheme: true
};

// ===== DOM 元素 =====
const elements = {
    sidebar: document.getElementById('sidebar'),
    sidebarOverlay: null,
    menuBtn: document.getElementById('menuBtn'),
    settingsBtn: document.getElementById('settingsBtn'),
    newChatBtn: document.getElementById('newChatBtn'),
    conversationsList: document.getElementById('conversationsList'),
    assistantCount: document.getElementById('assistantCount'),
    welcomeScreen: document.getElementById('welcomeScreen'),
    messagesList: document.getElementById('messagesList'),
    chatScroll: document.getElementById('chatScroll'),
    messageInput: document.getElementById('messageInput'),
    sendBtn: document.getElementById('sendBtn'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    modelSelector: document.getElementById('modelSelector')
};

// ===== API 配置 =====
const API_CONFIG = {
    endpoint: 'https://token-plan-cn.xiaomimimo.com/v1/chat/completions',
    model: 'mimo-v2.5-pro',
    maxTokens: 4096,
    temperature: 0.7
};

// ===== 工具函数 =====
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function parseMarkdown(text) {
    let html = escapeHtml(text);

    // 代码块
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
        return `<pre><code class="language-${lang}">${code.trim()}</code></pre>`;
    });

    // 行内代码
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // 粗体
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // 斜体
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

    // 链接
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

    // 无序列表
    html = html.replace(/^\s*[-*]\s+(.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');

    // 引用
    html = html.replace(/^>\s+(.+)$/gm, '<blockquote>$1</blockquote>');

    // 换行
    html = html.replace(/\n\n/g, '</p><p>');
    html = html.replace(/\n/g, '<br>');
    html = '<p>' + html + '</p>';

    return html;
}

// ===== 本地存储 =====
const storage = {
    KEY_CONVERSATIONS: 'ai_conversations',
    KEY_CURRENT_ID: 'ai_current_id',
    KEY_THEME: 'ai_theme',

    save() {
        try {
            localStorage.setItem(this.KEY_CONVERSATIONS, JSON.stringify(state.conversations));
            localStorage.setItem(this.KEY_CURRENT_ID, state.currentConversationId || '');
            localStorage.setItem(this.KEY_THEME, state.isDarkTheme ? 'dark' : 'light');
        } catch (e) {
            console.error('保存失败:', e);
        }
    },

    load() {
        try {
            const data = localStorage.getItem(this.KEY_CONVERSATIONS);
            const currentId = localStorage.getItem(this.KEY_CURRENT_ID);
            const theme = localStorage.getItem(this.KEY_THEME);
            state.conversations = data ? JSON.parse(data) : [];
            state.currentConversationId = currentId || null;
            state.isDarkTheme = theme !== 'light'; // 默认深色
        } catch (e) {
            console.error('加载失败:', e);
            state.conversations = [];
            state.currentConversationId = null;
        }
    },

    clear() {
        localStorage.removeItem(this.KEY_CONVERSATIONS);
        localStorage.removeItem(this.KEY_CURRENT_ID);
    }
};

// ===== 主题切换 =====
function initTheme() {
    document.documentElement.setAttribute('data-theme', state.isDarkTheme ? 'dark' : 'light');
    updateThemeIcon();
}

function toggleTheme() {
    state.isDarkTheme = !state.isDarkTheme;
    document.documentElement.setAttribute('data-theme', state.isDarkTheme ? 'dark' : 'light');
    storage.save();
    updateThemeIcon();
}

function updateThemeIcon() {
    const btn = elements.themeToggleBtn;
    if (state.isDarkTheme) {
        btn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="5"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
            </svg>
        `;
        btn.title = '切换亮色主题';
    } else {
        btn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
        `;
        btn.title = '切换暗色主题';
    }
}

// ===== 会话管理 =====
function createConversation() {
    const conversation = {
        id: generateId(),
        title: '新对话',
        messages: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
    };
    state.conversations.unshift(conversation);
    state.currentConversationId = conversation.id;
    storage.save();
    renderSidebar();
    renderChat();
    closeSidebar();
    return conversation;
}

function deleteConversation(id) {
    const index = state.conversations.findIndex(c => c.id === id);
    if (index === -1) return;

    state.conversations.splice(index, 1);

    if (state.currentConversationId === id) {
        state.currentConversationId = state.conversations.length > 0
            ? state.conversations[0].id
            : null;
    }

    storage.save();
    renderSidebar();
    renderChat();
}

function renameConversation(id) {
    const conv = state.conversations.find(c => c.id === id);
    if (!conv) return;

    const item = document.querySelector(`.conversation-item[data-id="${id}"] .conv-title`);
    if (!item) return;

    // 创建输入框
    const input = document.createElement('input');
    input.type = 'text';
    input.value = conv.title;
    input.className = 'rename-input';

    // 替换标题为输入框
    item.replaceWith(input);
    input.focus();
    input.select();

    const save = () => {
        const newTitle = input.value.trim();
        if (newTitle && newTitle !== conv.title) {
            conv.title = newTitle;
            conv.updatedAt = Date.now();
            storage.save();
            if (id === state.currentConversationId) {
                // 更新顶部标题如果有的话
            }
        }
        renderSidebar();
    };

    input.addEventListener('blur', save);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            input.blur();
        }
        if (e.key === 'Escape') {
            input.value = conv.title;
            input.blur();
        }
    });
}

function switchConversation(id) {
    state.currentConversationId = id;
    storage.save();
    renderSidebar();
    renderChat();
    closeSidebar();
}

function getCurrentConversation() {
    return state.conversations.find(c => c.id === state.currentConversationId);
}

function addMessage(role, content) {
    const conv = getCurrentConversation();
    if (!conv) return null;

    const message = {
        id: generateId(),
        role,
        content,
        timestamp: Date.now()
    };

    conv.messages.push(message);
    conv.updatedAt = Date.now();

    // 用户第一条消息作为标题
    if (role === 'user') {
        const userMsgCount = conv.messages.filter(m => m.role === 'user').length;
        if (userMsgCount === 1) {
            conv.title = content.substring(0, 25) + (content.length > 25 ? '...' : '');
        }
    }

    storage.save();
    return message;
}

// ===== API 调用 =====
async function sendMessage(content) {
    if (state.isGenerating) return;

    // 确保有当前会话
    if (!state.currentConversationId) {
        createConversation();
    }

    state.isGenerating = true;
    updateSendButton();

    // 添加用户消息
    const userMsg = addMessage('user', content);
    appendMessageElement('user', content);

    // 创建 AI 消息占位
    const aiMsg = addMessage('ai', '');
    const aiElement = appendMessageElement('ai', '', true);

    try {
        // 构建上下文（带记忆功能）
        const conv = getCurrentConversation();
        const contextMessages = [
            {
                role: 'system',
                content: '你是 AI智能助手，由 MiMo 大模型驱动。你具有记忆能力，能记住当前对话中的所有上下文信息。请用中文回复，保持友好专业的语气。'
            },
            ...conv.messages
                .filter(m => m.id !== aiMsg.id && m.content)
                .map(m => ({
                    role: m.role === 'ai' ? 'assistant' : 'user',
                    content: m.content
                }))
        ];

        // 调用 API
        const response = await fetch(API_CONFIG.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'
            },
            body: JSON.stringify({
                model: API_CONFIG.model,
                messages: contextMessages,
                stream: true,
                max_tokens: API_CONFIG.maxTokens,
                temperature: API_CONFIG.temperature
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `请求失败: ${response.status}`);
        }

        // 处理流式响应
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullContent = '';
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6).trim();
                    if (data === '[DONE]') continue;

                    try {
                        const json = JSON.parse(data);
                        const token = json.choices?.[0]?.delta?.content || '';
                        if (token) {
                            fullContent += token;
                            updateAIMessage(aiElement, fullContent);
                            scrollToBottom();
                        }
                    } catch (e) {
                        // 忽略解析错误
                    }
                }
            }
        }

        // 更新最终内容
        aiMsg.content = fullContent;
        storage.save();

        // 添加操作按钮
        addMessageActions(aiElement, fullContent);

    } catch (error) {
        console.error('API 错误:', error);

        // 更详细的错误信息
        let errorMsg = '请求失败';
        if (error.message === 'Failed to fetch' || error.message === 'Load failed') {
            errorMsg = '网络请求失败。请使用本地服务器运行（运行 start-server.sh）';
        } else if (error.message.includes('NetworkError')) {
            errorMsg = '网络错误，请检查网络连接';
        } else {
            errorMsg = error.message || '请求失败，请检查网络或 API Key';
        }

        // 移除失败的 AI 消息
        const conv = getCurrentConversation();
        const idx = conv.messages.findIndex(m => m.id === aiMsg.id);
        if (idx !== -1) conv.messages.splice(idx, 1);
        storage.save();

        // 移除占位元素，显示错误
        aiElement.remove();
        showError(errorMsg);

    } finally {
        state.isGenerating = false;
        updateSendButton();
        elements.messageInput.focus();
    }
}

// ===== UI 渲染 =====
function renderSidebar() {
    const html = state.conversations.map(conv => `
        <div class="conversation-item ${conv.id === state.currentConversationId ? 'active' : ''}"
             data-id="${conv.id}">
            <div class="conv-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
            </div>
            <span class="conv-title">${escapeHtml(conv.title)}</span>
            <button class="delete-btn" data-id="${conv.id}" title="删除">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        </div>
    `).join('');

    elements.conversationsList.innerHTML = html;
    elements.assistantCount.textContent = state.conversations.length;

    // 绑定事件
    elements.conversationsList.querySelectorAll('.conversation-item').forEach(item => {
        // 单击切换会话
        item.addEventListener('click', (e) => {
            if (!e.target.closest('.delete-btn') && !e.target.classList.contains('rename-input')) {
                switchConversation(item.dataset.id);
            }
        });
        // 双击重命名
        item.addEventListener('dblclick', (e) => {
            if (!e.target.closest('.delete-btn')) {
                e.stopPropagation();
                renameConversation(item.dataset.id);
            }
        });
    });

    elements.conversationsList.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteConversation(btn.dataset.id);
        });
    });
}

function renderChat() {
    const conv = getCurrentConversation();

    if (!conv || conv.messages.length === 0) {
        elements.welcomeScreen.classList.remove('hidden');
        elements.messagesList.innerHTML = '';
        return;
    }

    elements.welcomeScreen.classList.add('hidden');
    elements.messagesList.innerHTML = '';

    conv.messages.forEach(msg => {
        const el = appendMessageElement(msg.role, msg.content);
        if (msg.role === 'ai' && msg.content) {
            addMessageActions(el, msg.content);
        }
    });

    scrollToBottom(false);
}

function appendMessageElement(role, content, isLoading = false) {
    elements.welcomeScreen.classList.add('hidden');

    const div = document.createElement('div');
    div.className = `message ${role}`;

    const avatarText = role === 'user' ? 'U' : 'AI';

    div.innerHTML = `
        <div class="message-inner">
            <div class="avatar">${avatarText}</div>
            <div class="content">
                ${isLoading
                    ? '<div class="loading-dots"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>'
                    : parseMarkdown(content)
                }
            </div>
        </div>
    `;

    elements.messagesList.appendChild(div);
    scrollToBottom();
    return div;
}

function addMessageActions(element, content) {
    const actions = document.createElement('div');
    actions.className = 'message-actions';
    actions.innerHTML = `
        <button class="action-btn copy-btn" title="复制">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
        </button>
        <button class="action-btn" title="重新生成">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="23 4 23 10 17 10"></polyline>
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
            </svg>
        </button>
    `;
    element.querySelector('.content').appendChild(actions);

    actions.querySelector('.copy-btn').addEventListener('click', () => {
        copyToClipboard(content, actions.querySelector('.copy-btn'));
    });
}

function updateAIMessage(element, content) {
    const contentDiv = element.querySelector('.content');
    if (contentDiv) {
        const actions = contentDiv.querySelector('.message-actions');
        contentDiv.innerHTML = parseMarkdown(content);
        if (actions) contentDiv.appendChild(actions);
    }
}

function showError(message) {
    const div = document.createElement('div');
    div.className = 'message ai';
    div.innerHTML = `
        <div class="message-inner">
            <div class="avatar">AI</div>
            <div class="content">
                <div class="error-message">${escapeHtml(message)}</div>
            </div>
        </div>
    `;
    elements.messagesList.appendChild(div);
    scrollToBottom();
}

async function copyToClipboard(text, button) {
    try {
        await navigator.clipboard.writeText(text);
    } catch (e) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
    }

    button.classList.add('copied');
    button.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
    `;
    setTimeout(() => {
        button.classList.remove('copied');
        button.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
        `;
    }, 2000);
}

function scrollToBottom(smooth = true) {
    requestAnimationFrame(() => {
        elements.chatScroll.scrollTo({
            top: elements.chatScroll.scrollHeight,
            behavior: smooth ? 'smooth' : 'auto'
        });
    });
}

function updateSendButton() {
    const hasContent = elements.messageInput.value.trim().length > 0;
    elements.sendBtn.disabled = !hasContent || state.isGenerating;
}

// ===== 侧边栏控制 =====
function initOverlay() {
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    overlay.id = 'sidebarOverlay';
    document.body.appendChild(overlay);
    elements.sidebarOverlay = overlay;

    overlay.addEventListener('click', closeSidebar);
}

function toggleSidebar() {
    state.sidebarOpen = !state.sidebarOpen;
    elements.sidebar.classList.toggle('open', state.sidebarOpen);
    elements.sidebarOverlay.classList.toggle('active', state.sidebarOpen);
}

function closeSidebar() {
    state.sidebarOpen = false;
    elements.sidebar.classList.remove('open');
    if (elements.sidebarOverlay) {
        elements.sidebarOverlay.classList.remove('active');
    }
}

// ===== 快捷操作 =====
function initQuickActions() {
    document.querySelectorAll('.quick-action-card').forEach(card => {
        card.addEventListener('click', () => {
            const prompt = card.dataset.prompt;
            if (prompt) {
                elements.messageInput.value = prompt;
                updateSendButton();
                elements.messageInput.focus();
            }
        });
    });
}

// ===== 事件绑定 =====
function bindEvents() {
    // 发送消息
    elements.sendBtn.addEventListener('click', () => {
        const content = elements.messageInput.value.trim();
        if (content && !state.isGenerating) {
            elements.messageInput.value = '';
            elements.messageInput.style.height = 'auto';
            sendMessage(content);
        }
    });

    // 输入框
    elements.messageInput.addEventListener('input', () => {
        elements.messageInput.style.height = 'auto';
        elements.messageInput.style.height = Math.min(elements.messageInput.scrollHeight, 200) + 'px';
        updateSendButton();
    });

    elements.messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            elements.sendBtn.click();
        }
    });

    // 侧边栏
    elements.menuBtn.addEventListener('click', toggleSidebar);
    elements.newChatBtn.addEventListener('click', createConversation);

    // 主题切换
    elements.themeToggleBtn.addEventListener('click', toggleTheme);
}

// ===== 初始化 =====
function init() {
    storage.load();
    initTheme();
    initOverlay();
    bindEvents();
    initQuickActions();

    if (state.conversations.length === 0) {
        state.currentConversationId = null;
    } else if (!state.currentConversationId ||
               !state.conversations.find(c => c.id === state.currentConversationId)) {
        state.currentConversationId = state.conversations[0].id;
    }

    renderSidebar();
    renderChat();
    updateSendButton();
    elements.messageInput.focus();
}

init();
