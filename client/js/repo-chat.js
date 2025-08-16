class RepoChat {
  constructor() {
    this.chatVisible = false;
    this.currentGitData = null;
    
    this.bindEvents();
  }

  bindEvents() {
    // Enter key in chat input
    const chatInput = document.getElementById('repo-chat-input');
    if (chatInput) {
      chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          this.sendChat();
        }
      });
    }
  }

  initialize(gitData) {
    this.currentGitData = gitData;
  }

  toggle() {
    const chatContainer = document.getElementById('repo-chat-container');
    const chatToggleBtn = document.getElementById('repo-chat-toggle-btn');
    
    this.chatVisible = !this.chatVisible;
    
    if (this.chatVisible) {
      chatContainer.classList.remove('hidden');
      chatToggleBtn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
        Close chat
      `;
      
      // Focus on chat input
      setTimeout(() => {
        document.getElementById('repo-chat-input').focus();
      }, 100);
    } else {
      chatContainer.classList.add('hidden');
      chatToggleBtn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"></path>
        </svg>
        Ask about this repo
      `;
    }
  }

  async sendChat() {
    const chatInput = document.getElementById('repo-chat-input');
    const message = chatInput.value.trim();
    
    if (!message) return;
    
    // Check if we have repo data
    if (!this.currentGitData) {
      this.addChatMessage('Please analyze a repository first before asking questions.', 'assistant', true);
      return;
    }
    
    // Add user message to chat
    this.addChatMessage(message, 'user');
    
    // Clear input and disable send button
    chatInput.value = '';
    const sendBtn = document.getElementById('repo-chat-send');
    sendBtn.disabled = true;
    
    // Show typing indicator
    this.showTypingIndicator();
    
    try {
      // Create optimized payload with repo context
      const repoContext = {
        repository: this.currentGitData.repository,
        stats: this.currentGitData.stats,
        history: this.currentGitData.history?.slice(0, 50), // Limit to recent commits
        summary: {
          totalCommits: this.currentGitData.history?.length,
          authors: this.currentGitData.stats?.authors?.slice(0, 10),
          dateRange: this.currentGitData.stats?.dateRange,
          technologies: this.currentGitData.technologies
        }
      };

      const response = await fetch('/api/repo-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: message,
          gitData: repoContext
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        this.addChatMessage(result.answer, 'assistant');
      } else {
        let errorMessage = `Server error (${response.status})`;
        try {
          const errorResult = await response.json();
          errorMessage = errorResult.error || errorMessage;
        } catch (jsonError) {
          if (response.status === 413) {
            errorMessage = 'Request too large. Please try a shorter question.';
          } else {
            errorMessage = `Server returned ${response.status}: ${response.statusText}`;
          }
        }
        this.addChatMessage(`Error: ${errorMessage}`, 'assistant', true);
      }
    } catch (error) {
      console.error('Repo chat error:', error);
      let userMessage = 'Sorry, I encountered an error. Please try again.';
      
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        userMessage = 'Network error. Please check your connection and try again.';
      } else if (error.message.includes('JSON')) {
        userMessage = 'Server response error. Please try again.';
      }
      
      this.addChatMessage(userMessage, 'assistant', true);
    } finally {
      // Hide typing indicator and re-enable send button
      this.hideTypingIndicator();
      sendBtn.disabled = false;
      chatInput.focus();
    }
  }

  addChatMessage(message, sender, isError = false) {
    const chatMessages = document.getElementById('repo-chat-messages');
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${sender}`;
    
    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = `message-bubble ${sender}`;
    if (isError) bubbleDiv.style.background = '#fee2e2';
    if (isError) bubbleDiv.style.color = '#991b1b';
    
    // Format message if it's from assistant
    if (sender === 'assistant') {
      bubbleDiv.innerHTML = this.formatMessage(message);
    } else {
      bubbleDiv.textContent = message;
    }
    
    messageDiv.appendChild(bubbleDiv);
    chatMessages.appendChild(messageDiv);
    
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  formatMessage(text) {
    // Simple markdown-like formatting for assistant messages
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code style="background: #f3f4f6; padding: 2px 4px; border-radius: 3px; font-family: monospace;">$1</code>')
      .replace(/\n/g, '<br>');
  }

  showTypingIndicator() {
    const chatMessages = document.getElementById('repo-chat-messages');
    
    const typingDiv = document.createElement('div');
    typingDiv.className = 'chat-message assistant';
    typingDiv.id = 'repo-typing-indicator';
    
    typingDiv.innerHTML = `
      <div class="message-bubble assistant">
        <div class="typing-indicator">
          <span>Git whisperer is thinking</span>
          <div class="typing-dots">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
          </div>
        </div>
      </div>
    `;
    
    chatMessages.appendChild(typingDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  hideTypingIndicator() {
    const typingIndicator = document.getElementById('repo-typing-indicator');
    if (typingIndicator) {
      typingIndicator.remove();
    }
  }

  reset() {
    // Clear chat messages when analyzing a new repo
    const chatMessages = document.getElementById('repo-chat-messages');
    if (chatMessages) {
      chatMessages.innerHTML = '';
    }
    
    // Reset chat state
    this.chatVisible = false;
    const chatContainer = document.getElementById('repo-chat-container');
    const chatToggleBtn = document.getElementById('repo-chat-toggle-btn');
    if (chatContainer && chatToggleBtn) {
      chatContainer.classList.add('hidden');
      chatToggleBtn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"></path>
        </svg>
        Ask about this repo
      `;
    }
  }
}

// Initialize repo chat
const repoChat = new RepoChat();

// Global functions
window.toggleRepoChat = () => {
  repoChat.toggle();
};

window.sendRepoChat = () => {
  repoChat.sendChat();
};

// Initialize repo chat when git data is available
window.initializeRepoChat = (gitData) => {
  repoChat.initialize(gitData);
};

// Reset repo chat when starting new analysis
window.resetRepoChat = () => {
  repoChat.reset();
};