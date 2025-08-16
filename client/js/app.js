class CodebaseTimeMachine {
  constructor() {
    this.apiBaseUrl = window.location.origin;
    this.currentData = null;
    this.timeline = null;
    
    this.initializeElements();
    this.bindEvents();
    this.showExampleQuestions();
  }

  initializeElements() {
    this.elements = {
      repoUrl: document.getElementById('repoUrl'),
      question: document.getElementById('question'),
      analyzeBtn: document.getElementById('analyzeBtn'),
      btnText: document.querySelector('.btn-text'),
      loader: document.querySelector('.loader'),
      resultsSection: document.getElementById('resultsSection'),
      errorSection: document.getElementById('errorSection'),
      analysis: document.getElementById('analysis'),
      commitsCount: document.getElementById('commitsCount'),
      analysisTime: document.getElementById('analysisTime'),
      errorText: document.getElementById('errorText'),
      timelineContainer: document.getElementById('timeline')
    };
  }

  bindEvents() {
    this.elements.analyzeBtn.addEventListener('click', () => this.analyze());
    
    // Allow Enter key to trigger analysis
    [this.elements.repoUrl, this.elements.question].forEach(input => {
      input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') this.analyze();
      });
    });

    // Auto-resize question input
    this.elements.question.addEventListener('input', this.autoResize.bind(this));
  }

  showExampleQuestions() {
    const examples = [
      "How did the authentication system evolve?",
      "Why was this design pattern introduced?",
      "Show me the evolution of the API layer",
      "What drove the recent refactoring decisions?",
      "How did error handling change over time?",
      "When was dependency injection added and why?",
      "Trace the evolution of the testing strategy",
      "What architectural decisions led to the current structure?"
    ];
    
    const randomExample = examples[Math.floor(Math.random() * examples.length)];
    this.elements.question.placeholder = randomExample;
  }

  autoResize(event) {
    const textarea = event.target;
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';
  }

  async analyze() {
    const repoUrl = this.elements.repoUrl.value.trim();
    const question = this.elements.question.value.trim();

    if (!this.validateInputs(repoUrl, question)) return;

    this.setLoadingState(true);
    this.hideResults();
    
    // Reset repo chat for new analysis
    if (window.resetRepoChat) {
      window.resetRepoChat();
    }
    
    try {
      const startTime = Date.now();
      const response = await this.makeRequest('/api/analyze', {
        repoUrl,
        question
      });
      
      const endTime = Date.now();
      const analysisTime = ((endTime - startTime) / 1000).toFixed(1);
      
      this.currentData = response;
      this.displayResults(response, analysisTime);
      
    } catch (error) {
      this.displayError(error.message);
    } finally {
      this.setLoadingState(false);
    }
  }

  validateInputs(repoUrl, question) {
    if (!repoUrl) {
      this.displayError('Please enter a repository URL');
      this.elements.repoUrl.focus();
      return false;
    }

    if (!question) {
      this.displayError('Please enter a question about the codebase');
      this.elements.question.focus();
      return false;
    }

    if (!this.isValidUrl(repoUrl)) {
      this.displayError('Please enter a valid repository URL');
      this.elements.repoUrl.focus();
      return false;
    }

    return true;
  }

  isValidUrl(string) {
    try {
      const url = new URL(string);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }

  async makeRequest(endpoint, data) {
    const response = await fetch(`${this.apiBaseUrl}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();
    
    if (!response.ok) {
      throw new Error(result.error || `Request failed with status ${response.status}`);
    }

    return result;
  }

  setLoadingState(loading) {
    this.elements.analyzeBtn.disabled = loading;
    this.elements.btnText.style.display = loading ? 'none' : 'inline';
    this.elements.loader.style.display = loading ? 'inline-block' : 'none';
    
    if (loading) {
      this.elements.analyzeBtn.textContent = '';
      this.elements.analyzeBtn.appendChild(this.elements.loader);
    }
  }

  displayResults(data, analysisTime) {
    // Store current data for modal access
    this.currentData = data;
    
    // Update metadata
    this.elements.commitsCount.textContent = data.metadata.commitsAnalyzed;
    this.elements.analysisTime.textContent = `${analysisTime}s`;
    
    // Display analysis with markdown-like formatting
    this.elements.analysis.innerHTML = this.formatAnalysis(data.analysis.answer);
    
    // Store analysis content for maximize functionality
    window.currentAnalysisContent = data.analysis.answer;
    
    // Initialize timeline if we have git data
    console.log('Timeline object:', this.timeline);
    console.log('Git data:', data.gitData);
    if (this.timeline && data.gitData && data.gitData.history) {
      console.log('Updating timeline with', data.gitData.history.length, 'commits');
      this.timeline.update(data.gitData.history);
    } else {
      console.warn('Timeline not updated:', {
        hasTimeline: !!this.timeline,
        hasGitData: !!data.gitData,
        hasHistory: !!(data.gitData && data.gitData.history)
      });
    }
    
    // Initialize repo chat with git data
    if (data.gitData && window.initializeRepoChat) {
      console.log('Initializing repo chat with git data');
      window.initializeRepoChat(data.gitData);
    }
    
    // Show results with animation
    this.elements.resultsSection.style.display = 'block';
    this.elements.resultsSection.classList.add('fade-in');
    
    // Scroll to results
    this.elements.resultsSection.scrollIntoView({ 
      behavior: 'smooth', 
      block: 'start' 
    });
  }

  formatAnalysis(text) {
    // Simple markdown-like formatting
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .replace(/^### (.*$)/gm, '<h3>$1</h3>')
      .replace(/^## (.*$)/gm, '<h2>$1</h2>')
      .replace(/^# (.*$)/gm, '<h1>$1</h1>')
      .replace(/^- (.*$)/gm, '<li>$1</li>')
      .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/^(.)/gm, '<p>$1')
      .replace(/(.)$/gm, '$1</p>')
      .replace(/<p><\/p>/g, '')
      .replace(/<p>(<[h123]>)/g, '$1')
      .replace(/(<\/[h123]>)<\/p>/g, '$1')
      .replace(/<p>(<ul>)/g, '$1')
      .replace(/(<\/ul>)<\/p>/g, '$1');
  }

  displayError(message) {
    this.elements.errorText.textContent = message;
    this.elements.errorSection.style.display = 'block';
    this.elements.errorSection.classList.add('fade-in');
    
    // Auto-hide error after 5 seconds
    setTimeout(() => {
      this.hideError();
    }, 5000);
  }

  hideResults() {
    this.elements.resultsSection.style.display = 'none';
    this.elements.resultsSection.classList.remove('fade-in');
  }

  hideError() {
    this.elements.errorSection.style.display = 'none';
    this.elements.errorSection.classList.remove('fade-in');
  }

  // Public method to update timeline when timeline.js is loaded
  setTimeline(timeline) {
    this.timeline = timeline;
  }

  // Maximize Analysis Functions
  maximizeAnalysis() {
    const maximizeModal = document.getElementById('maximize-modal');
    const maximizeContent = document.getElementById('maximize-analysis-content');
    
    if (window.currentAnalysisContent) {
      maximizeContent.innerHTML = this.formatAnalysis(window.currentAnalysisContent);
      maximizeModal.classList.remove('hidden');
      maximizeModal.classList.add('fade-in');
      
      // Prevent body scroll
      document.body.style.overflow = 'hidden';
    }
  }

  closeMaximizeModal() {
    const maximizeModal = document.getElementById('maximize-modal');
    maximizeModal.classList.add('hidden');
    maximizeModal.classList.remove('fade-in');
    
    // Restore body scroll
    document.body.style.overflow = '';
  }
}

// Initialize the application
const app = new CodebaseTimeMachine();

// Expose app globally for timeline integration
window.timeMachineApp = app;

// Global functions for HTML onclick handlers
window.maximizeAnalysis = () => app.maximizeAnalysis();
window.closeMaximizeModal = () => app.closeMaximizeModal();