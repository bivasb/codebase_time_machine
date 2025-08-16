async function queryClaude(question, gitData, isCommitChat = false) {
  try {
    if (!process.env.CLAUDE_API_KEY) {
      throw new Error('CLAUDE_API_KEY environment variable is required');
    }

    let content;
    
    if (isCommitChat) {
      // Handle commit-specific chat queries
      content = `You are a code evolution expert analyzing a specific Git commit. Answer the user's question about this commit with detailed insights.

QUESTION: "${question}"

COMMIT DETAILS:
- Hash: ${gitData.commit.hash}
- Message: ${gitData.commit.message}
- Author: ${gitData.commit.author}
- Date: ${gitData.commit.date}
- Files Changed: ${gitData.commit.filesChanged}
- Lines Added: ${gitData.commit.insertions}
- Lines Removed: ${gitData.commit.deletions}

FILES MODIFIED:
${JSON.stringify(gitData.commit.files, null, 2)}

${gitData.repositoryContext ? `
REPOSITORY CONTEXT:
- Repository: ${gitData.repositoryContext.name}
- Total Commits: ${gitData.repositoryContext.totalCommits}
- Project Timeframe: ${gitData.repositoryContext.timeframe.earliest} to ${gitData.repositoryContext.timeframe.latest}
` : ''}

Please provide a focused analysis of this specific commit:
1. **Direct Answer**: Answer the question about this commit
2. **Technical Analysis**: What this commit does technically
3. **Context & Purpose**: Why this change was likely made
4. **Impact Assessment**: How this commit affects the codebase
5. **Code Quality**: Assessment of the change quality and approach

Keep your response concise but insightful, focusing specifically on this commit.`;
    } else {
      // Handle repository-wide analysis
      const contextSummary = buildContextSummary(gitData);
      content = `You are a code evolution analyst. Analyze this Git repository history and answer the question with deep insights.

QUESTION: "${question}"

REPOSITORY CONTEXT:
${contextSummary}

DETAILED COMMIT HISTORY:
${JSON.stringify(gitData.history.slice(0, 20), null, 2)}

Please provide a structured analysis with:
1. **Summary**: 2-3 sentences directly answering the question
2. **Key Evidence**: Specific commits, patterns, or changes that support your answer
3. **Evolution Timeline**: How the relevant code/feature evolved over time
4. **Insights**: Architectural decisions, patterns, or business motivations you can infer
5. **Recommendations**: If applicable, suggestions based on the historical patterns

Format your response in clear markdown sections.`;
    }
    
    const requestBody = {
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 2000,
      messages: [
        {
          role: "user",
          content: content
        }
      ]
    };

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.CLAUDE_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Claude API request failed: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();

    return {
      answer: data.content[0].text,
      model: "claude-3-5-sonnet-20241022",
      tokens: data.usage?.output_tokens || 0,
      timestamp: new Date().toISOString()
    };

  } catch (error) {
    console.error('Claude API error:', error);
    throw new Error(`Claude analysis failed: ${error.message}`);
  }
}

function buildContextSummary(gitData) {
  const { repository, history, stats } = gitData;
  
  return `
Repository: ${repository.name}
Total Commits Analyzed: ${stats.totalCommits}
Contributors: ${stats.authors.join(', ')}
Date Range: ${stats.dateRange.earliest} to ${stats.dateRange.latest}
Recent Activity Summary:
${history.slice(0, 5).map(commit => 
  `- ${commit.shortHash}: ${commit.message} (${commit.author}, ${commit.filesChanged} files)`
).join('\n')}

File Change Patterns:
${getFilePatterns(history)}

Author Contribution Summary:
${getAuthorStats(history)}
`;
}

function getFilePatterns(history) {
  const fileChanges = {};
  history.forEach(commit => {
    commit.files.forEach(file => {
      fileChanges[file.name] = (fileChanges[file.name] || 0) + 1;
    });
  });
  
  const topFiles = Object.entries(fileChanges)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10)
    .map(([file, count]) => `${file} (${count} changes)`)
    .join('\n');
    
  return topFiles || 'No file patterns detected';
}

function getAuthorStats(history) {
  const authorStats = {};
  history.forEach(commit => {
    if (!authorStats[commit.author]) {
      authorStats[commit.author] = { commits: 0, insertions: 0, deletions: 0 };
    }
    authorStats[commit.author].commits++;
    authorStats[commit.author].insertions += commit.insertions;
    authorStats[commit.author].deletions += commit.deletions;
  });
  
  return Object.entries(authorStats)
    .sort(([,a], [,b]) => b.commits - a.commits)
    .slice(0, 5)
    .map(([author, stats]) => 
      `${author}: ${stats.commits} commits, +${stats.insertions}/-${stats.deletions} lines`
    )
    .join('\n');
}

module.exports = {
  queryClaude
};