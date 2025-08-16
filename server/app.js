require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { analyzeGitHistory, cleanupOldCaches, getCacheStats } = require('./services/gitService');
const { queryClaude } = require('./services/claudeService');

const app = express();
const PORT = process.env.PORT || 8004;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(express.static(path.join(__dirname, '../client')));

app.post('/api/analyze', async (req, res) => {
  try {
    const { repoUrl, question } = req.body;
    
    if (!repoUrl || !question) {
      return res.status(400).json({ 
        error: 'Repository URL and question are required' 
      });
    }

    console.log(`Analyzing repository: ${repoUrl}`);
    console.log(`Question: ${question}`);

    const gitData = await analyzeGitHistory(repoUrl);
    const analysis = await queryClaude(question, gitData);
    
    res.json({
      success: true,
      analysis: analysis,
      gitData: gitData,
      metadata: {
        commitsAnalyzed: gitData.history.length,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ 
      error: error.message || 'Failed to analyze repository'
    });
  }
});

app.post('/api/commit-chat', async (req, res) => {
  try {
    const { question, commit, gitData } = req.body;
    
    if (!question || !commit) {
      return res.status(400).json({ 
        error: 'Question and commit data are required' 
      });
    }

    console.log(`Commit chat query: ${question} for commit ${commit.shortHash}`);

    // Build focused context for the specific commit
    const commitContext = {
      commit: commit,
      repositoryContext: gitData ? {
        name: gitData.repository?.name,
        totalCommits: gitData.history?.length,
        timeframe: {
          earliest: gitData.stats?.dateRange?.earliest,
          latest: gitData.stats?.dateRange?.latest
        }
      } : null
    };

    const analysis = await queryClaude(question, commitContext, true);
    
    res.json({
      success: true,
      answer: analysis.answer,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Commit chat error:', error);
    res.status(500).json({ 
      error: error.message || 'Failed to process commit chat query'
    });
  }
});

app.post('/api/repo-chat', async (req, res) => {
  try {
    const { question, gitData } = req.body;
    
    if (!question || !gitData) {
      return res.status(400).json({ 
        error: 'Question and repository data are required' 
      });
    }

    console.log(`Repo chat query: ${question} for repository ${gitData.repository?.name || 'unknown'}`);

    // Use the original gitData structure that Claude service expects
    const analysis = await queryClaude(question, gitData, false);
    
    res.json({
      success: true,
      answer: analysis.answer,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Repo chat error:', error);
    res.status(500).json({ 
      error: error.message || 'Failed to process repository chat query'
    });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.get('/api/cache/stats', async (req, res) => {
  try {
    const stats = await getCacheStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/cache/cleanup', async (req, res) => {
  try {
    const { maxAgeHours = 168 } = req.body; // Default 7 days
    const cleanedUp = await cleanupOldCaches(maxAgeHours);
    res.json({ 
      success: true, 
      message: `Cleaned up ${cleanedUp} old repository caches`,
      cleanedUp 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

app.listen(PORT, async () => {
  console.log(`🚀 Codebase Time Machine server running on port ${PORT}`);
  console.log(`📊 Frontend available at http://localhost:${PORT}`);
  
  // Cleanup old repository caches on startup
  try {
    const cleanedUp = await cleanupOldCaches();
    if (cleanedUp > 0) {
      console.log(`🧹 Cleaned up ${cleanedUp} old repository caches`);
    } else {
      console.log(`🗂️  Repository cache is clean`);
    }
  } catch (error) {
    console.warn(`⚠️  Failed to cleanup old caches: ${error.message}`);
  }
});