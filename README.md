# Codebase Time Machine

**Understand how a software system evolved, not just what it looks like today.**

For engineering teams and software architects.

## How it works

```mermaid
flowchart TD
    A[Repository URL and question] --> B[Express server]
    B --> C[Git history extraction]
    C --> D[Claude analysis]
    C --> E[D3 commit timeline]
    D --> F[Explanations and insights]
    E --> G[Interactive browser view]
    F --> G
```

> Use repositories you are authorized to analyze; review model output.

Navigate any codebase through time, understanding evolution of features and architectural decisions.

## Features

- 🕰️ **Git History Analysis**: Clone and analyze full git repository history
- 🤖 **AI-Powered Insights**: Uses Claude AI to understand code evolution patterns
- 📊 **Interactive Timeline**: D3.js visualization of commit history and changes
- 🎯 **Smart Questions**: Ask natural language questions about code evolution
- 🔍 **Deep Analysis**: Links commits to business features and architectural decisions

## Tech Stack

- **Frontend**: Vanilla JavaScript, D3.js, Minimalist CSS
- **Backend**: Node.js, Express
- **AI Integration**: Claude API (Anthropic)
- **Git Analysis**: simple-git library

## Setup

1. **Install Dependencies**
   ```bash
   git clone https://github.com/bivasb/codebase_time_machine.git
   cd codebase_time_machine/server
   npm install
   ```

2. **Environment Configuration**
   - Create a local, untracked `.env` file in the server directory and add your own Claude API key:
   ```
   CLAUDE_API_KEY=your_claude_api_key_here
   PORT=8004
   ```

3. **Start the Application**
   ```bash
   # From the server directory
   npm start
   
   # Frontend will be served at http://localhost:8004
   ```

## Usage

1. Enter a Git repository URL (GitHub, GitLab, etc.)
2. Ask a question about the codebase evolution:
   - "How did the authentication system evolve?"
   - "Why was this design pattern introduced?"
   - "Show me the evolution of the API layer"
   - "What drove the recent refactoring decisions?"

3. View the interactive timeline and AI analysis

## Example Questions

- **Architecture Evolution**: "How did the microservices architecture emerge?"
- **Feature Development**: "When was user authentication added and how?"
- **Code Quality**: "What refactoring patterns were applied over time?"
- **Decision Analysis**: "Why was the database layer redesigned?"
- **Pattern Recognition**: "How did error handling strategies evolve?"

## Project Structure

```
codebase-time-machine/
├── server/                  # Node.js backend
│   ├── services/
│   │   ├── gitService.js    # Git history extraction
│   │   └── claudeService.js # Claude AI integration  
│   ├── app.js               # Express server
│   └── package.json
├── client/                  # Vanilla JS frontend
│   ├── css/styles.css       # Minimalist design
│   ├── js/
│   │   ├── app.js           # Main application logic
│   │   └── timeline.js      # D3.js timeline visualization
│   └── index.html
└── .env                     # Environment variables
```

---

Explore more AI and engineering projects on [Bibhash Biswas's GitHub profile](https://github.com/bivasb).
