class CommitModal {
  constructor() {
    this.modal = document.getElementById('commit-modal');
    this.currentCommit = null;
    this.currentGitData = null;
    this.chatVisible = false;
    
    this.bindEvents();
  }

  bindEvents() {
    // Escape key to close modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.modal.classList.contains('hidden')) {
        this.hide();
      }
    });

    // Enter key in chat input
    const chatInput = document.getElementById('commit-chat-input');
    if (chatInput) {
      chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          this.sendChat();
        }
      });
    }
  }

  show(commit, gitData) {
    try {
      console.log('Modal show() called with commit:', commit);
      console.log('Modal element:', this.modal);
      
      this.currentCommit = commit;
      this.currentGitData = gitData;
      
      this.populateModal(commit);
      this.modal.classList.remove('hidden');
      this.modal.classList.add('fade-in');
      
      // Prevent body scroll
      document.body.style.overflow = 'hidden';
      
      console.log('Modal should now be visible');
    } catch (error) {
      console.error('Error showing modal:', error);
    }
  }

  hide() {
    this.modal.classList.add('hidden');
    this.modal.classList.remove('fade-in');
    
    // Restore body scroll
    document.body.style.overflow = '';
    
    // Reset chat state
    this.chatVisible = false;
    const chatContainer = document.getElementById('commit-chat-container');
    const chatToggleBtn = document.getElementById('chat-toggle-btn');
    if (chatContainer && chatToggleBtn) {
      chatContainer.classList.add('hidden');
      chatToggleBtn.textContent = 'Ask about this commit';
    }
    
    // Clear chat messages
    const chatMessages = document.getElementById('commit-chat-messages');
    if (chatMessages) {
      chatMessages.innerHTML = '';
    }
  }

  populateModal(commit) {
    // Update header
    document.getElementById('modal-commit-hash').textContent = commit.shortHash;
    document.getElementById('modal-commit-title').textContent = commit.message;
    document.getElementById('modal-commit-author').textContent = commit.author;
    document.getElementById('modal-commit-date').textContent = this.formatDate(commit.date);
    document.getElementById('modal-commit-stats').textContent = 
      `${commit.filesChanged} files, +${commit.insertions}/-${commit.deletions}`;

    // Update commit message
    document.getElementById('modal-commit-message').textContent = commit.message;

    // Update files changed
    this.populateFiles(commit.files);

    // Update impact analysis
    this.populateImpact(commit);
  }

  populateFiles(files) {
    const filesContainer = document.getElementById('modal-commit-files');
    const filesCountBadge = document.getElementById('files-count-badge');
    
    if (!files || files.length === 0) {
      filesContainer.innerHTML = '<p class="text-muted">No file changes available</p>';
      filesCountBadge.textContent = '0';
      return;
    }

    // Update the count badge
    filesCountBadge.textContent = files.length;

    filesContainer.innerHTML = files.map(file => `
      <div class="file-item">
        <span class="file-name">${file.name}</span>
        <div class="file-stats">
          ${file.insertions > 0 ? `<span class="insertions">+${file.insertions}</span>` : ''}
          ${file.deletions > 0 ? `<span class="deletions">-${file.deletions}</span>` : ''}
          ${file.binary ? '<span class="binary-indicator">binary</span>' : ''}
        </div>
      </div>
    `).join('');
  }

  populateImpact(commit) {
    const impactContainer = document.getElementById('modal-commit-impact');
    
    const complexity = this.calculateComplexity(commit);
    const riskLevel = this.calculateRisk(commit);
    
    impactContainer.innerHTML = `
      <div class="impact-metric">
        <div class="impact-value">${commit.filesChanged}</div>
        <div class="impact-label">Files Changed</div>
      </div>
      <div class="impact-metric">
        <div class="impact-value">${commit.insertions + commit.deletions}</div>
        <div class="impact-label">Lines Modified</div>
      </div>
      <div class="impact-metric">
        <div class="impact-value">${complexity}</div>
        <div class="impact-label">Complexity</div>
      </div>
      <div class="impact-metric">
        <div class="impact-value">${riskLevel}</div>
        <div class="impact-label">Risk Level</div>
      </div>
    `;
  }

  calculateComplexity(commit) {
    const totalChanges = commit.insertions + commit.deletions;
    const filesChanged = commit.filesChanged;
    
    if (totalChanges < 10 && filesChanged <= 2) return 'Low';
    if (totalChanges < 50 && filesChanged <= 5) return 'Medium';
    return 'High';
  }

  calculateRisk(commit) {
    const filesChanged = commit.filesChanged;
    const totalChanges = commit.insertions + commit.deletions;
    
    // Check for risky file patterns
    const riskyFiles = commit.files?.filter(file => 
      file.name.includes('config') || 
      file.name.includes('security') ||
      file.name.includes('auth') ||
      file.name.endsWith('.sql') ||
      file.name.includes('migration')
    ).length || 0;
    
    if (riskyFiles > 0 || totalChanges > 100 || filesChanged > 10) return 'High';
    if (totalChanges > 30 || filesChanged > 5) return 'Medium';
    return 'Low';
  }

  formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  toggleChat() {
    const chatContainer = document.getElementById('commit-chat-container');
    const chatToggleBtn = document.getElementById('chat-toggle-btn');
    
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
        document.getElementById('commit-chat-input').focus();
      }, 100);
    } else {
      chatContainer.classList.add('hidden');
      chatToggleBtn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"></path>
        </svg>
        Ask about this commit
      `;
    }
  }

  async sendChat() {
    const chatInput = document.getElementById('commit-chat-input');
    const message = chatInput.value.trim();
    
    if (!message) return;
    
    // Add user message to chat
    this.addChatMessage(message, 'user');
    
    // Clear input and disable send button
    chatInput.value = '';
    const sendBtn = document.getElementById('commit-chat-send');
    sendBtn.disabled = true;
    
    // Show typing indicator
    this.showTypingIndicator();
    
    try {
      // Create optimized payload with only essential data
      const optimizedGitData = this.currentGitData ? {
        repository: this.currentGitData.repository,
        stats: {
          totalCommits: this.currentGitData.stats?.totalCommits,
          authors: this.currentGitData.stats?.authors?.slice(0, 10), // Limit to top 10 authors
          dateRange: this.currentGitData.stats?.dateRange
        }
      } : null;

      const response = await fetch('/api/commit-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: message,
          commit: this.currentCommit,
          gitData: optimizedGitData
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
          // If response isn't JSON, likely an HTML error page
          if (response.status === 413) {
            errorMessage = 'Request too large. Please try a shorter question.';
          } else {
            errorMessage = `Server returned ${response.status}: ${response.statusText}`;
          }
        }
        this.addChatMessage(`Error: ${errorMessage}`, 'assistant', true);
      }
    } catch (error) {
      console.error('Chat error:', error);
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
    const chatMessages = document.getElementById('commit-chat-messages');
    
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
    const chatMessages = document.getElementById('commit-chat-messages');
    
    const typingDiv = document.createElement('div');
    typingDiv.className = 'chat-message assistant';
    typingDiv.id = 'typing-indicator';
    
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
    const typingIndicator = document.getElementById('typing-indicator');
    if (typingIndicator) {
      typingIndicator.remove();
    }
  }
}

// Initialize commit modal
const commitModal = new CommitModal();

// Global functions
window.showCommitModal = (commit) => {
  console.log('showCommitModal called with:', commit);
  console.log('timeMachineApp:', window.timeMachineApp);
  console.log('currentData:', window.timeMachineApp?.currentData);
  commitModal.show(commit, window.timeMachineApp?.currentData?.gitData);
};

window.hideCommitModal = () => {
  commitModal.hide();
};

window.toggleCommitChat = () => {
  commitModal.toggleChat();
};

window.sendCommitChat = () => {
  commitModal.sendChat();
};

window.toggleFilesSection = () => {
  const filesContainer = document.getElementById('modal-commit-files');
  const dropdownArrow = document.getElementById('files-dropdown-arrow');
  
  if (filesContainer && dropdownArrow) {
    const isCollapsed = filesContainer.classList.contains('collapsed');
    
    if (isCollapsed) {
      filesContainer.classList.remove('collapsed');
      dropdownArrow.classList.remove('rotated');
    } else {
      filesContainer.classList.add('collapsed');
      dropdownArrow.classList.add('rotated');
    }
  }
};