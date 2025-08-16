const simpleGit = require('simple-git');
const fs = require('fs-extra');
const path = require('path');
const crypto = require('crypto');

const TEMP_DIR = path.join(__dirname, '../../temp_repos');
const CACHE_FILE = path.join(TEMP_DIR, 'repo_cache.json');

async function ensureTempDir() {
  await fs.ensureDir(TEMP_DIR);
}

async function getRepoCache() {
  try {
    if (await fs.exists(CACHE_FILE)) {
      return await fs.readJson(CACHE_FILE);
    }
  } catch (error) {
    console.warn('Failed to read cache file:', error.message);
  }
  return {};
}

async function saveRepoCache(cache) {
  try {
    await fs.writeJson(CACHE_FILE, cache, { spaces: 2 });
  } catch (error) {
    console.warn('Failed to save cache file:', error.message);
  }
}

function getRepoKey(repoUrl) {
  // Create a consistent key for the repository
  return crypto.createHash('md5').update(repoUrl).digest('hex');
}

async function findExistingRepoByName(repoName, cache) {
  // Check if any cached repository has this name as a substring
  for (const [key, cachedRepo] of Object.entries(cache)) {
    if (cachedRepo.name && cachedRepo.name.toLowerCase() === repoName.toLowerCase()) {
      // Check if the cached repo path still exists
      if (await fs.exists(cachedRepo.path)) {
        console.log(`Found existing repository by name match: ${cachedRepo.name} at ${cachedRepo.path}`);
        return { key, repo: cachedRepo };
      }
    }
    
    // Also check if the repo name is a substring of the cached repo directory name
    if (cachedRepo.path) {
      const dirName = path.basename(cachedRepo.path).toLowerCase();
      if (dirName.includes(repoName.toLowerCase()) && await fs.exists(cachedRepo.path)) {
        console.log(`Found existing repository by directory name match: ${dirName} contains ${repoName} at ${cachedRepo.path}`);
        return { key, repo: cachedRepo };
      }
    }
  }
  return null;
}

async function cleanupRepo(repoPath) {
  try {
    await fs.remove(repoPath);
  } catch (error) {
    console.warn(`Failed to cleanup ${repoPath}:`, error.message);
  }
}

async function isRepoUpToDate(repoPath, remoteUrl) {
  try {
    const repoGit = simpleGit(repoPath);
    
    // Check if it's a valid git repository
    if (!await fs.exists(path.join(repoPath, '.git'))) {
      console.log(`Repository ${repoPath} is not a valid git repo`);
      return false;
    }
    
    console.log(`Checking if repository ${path.basename(repoPath)} is up to date...`);
    
    // Fetch latest changes (this might be slow for large repos)
    console.log(`Fetching latest changes from remote...`);
    await repoGit.fetch();
    
    // Check if local is behind remote
    const status = await repoGit.status();
    const isUpToDate = status.behind === 0;
    
    console.log(`Repository status: ${isUpToDate ? 'up to date' : `${status.behind} commits behind`}`);
    return isUpToDate;
  } catch (error) {
    console.warn(`Failed to check repo status: ${error.message}`);
    return false;
  }
}

async function analyzeGitHistory(repoUrl) {
  const repoName = path.basename(repoUrl, '.git');
  const repoKey = getRepoKey(repoUrl);
  
  try {
    await ensureTempDir();
    
    // Check cache for existing repository
    const cache = await getRepoCache();
    let repoPath;
    let shouldClone = true;
    let actualRepoKey = repoKey;
    
    if (cache[repoKey]) {
      repoPath = cache[repoKey].path;
      
      // Check if the cached repo still exists
      if (await fs.exists(repoPath)) {
        console.log(`Found cached repository at ${repoPath}...`);
        
        // Check if repo was accessed recently (within last 10 minutes)
        const lastAccessed = new Date(cache[repoKey].lastAccessed || cache[repoKey].clonedAt);
        const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
        
        if (lastAccessed > tenMinutesAgo) {
          console.log(`Repository was recently accessed, skipping fetch check.`);
          shouldClone = false;
        } else {
          console.log(`Repository is older than 10 minutes, checking for updates...`);
          if (await isRepoUpToDate(repoPath, repoUrl)) {
            console.log(`Repository is up to date, using cached version.`);
            shouldClone = false;
          } else {
            console.log(`Repository is outdated, pulling latest changes...`);
            try {
              const repoGit = simpleGit(repoPath);
              await repoGit.pull();
              shouldClone = false;
            } catch (pullError) {
              console.warn(`Failed to pull updates: ${pullError.message}, will re-clone`);
              await cleanupRepo(repoPath);
              delete cache[repoKey];
            }
          }
        }
      } else {
        // Cached path doesn't exist anymore
        delete cache[repoKey];
      }
    } else {
      // If not found by exact key, try to find by repository name substring
      const existingRepo = await findExistingRepoByName(repoName, cache);
      if (existingRepo) {
        console.log(`Using existing repository found by name matching: ${existingRepo.repo.name}`);
        repoPath = existingRepo.repo.path;
        actualRepoKey = existingRepo.key;
        
        // Update the URL in case it's different but points to same repo
        cache[actualRepoKey].url = repoUrl;
        cache[actualRepoKey].lastAccessed = new Date().toISOString();
        await saveRepoCache(cache);
        shouldClone = false;
      }
    }
    
    if (shouldClone) {
      // Create new repo path
      repoPath = path.join(TEMP_DIR, `${repoName}_${repoKey}`);
      
      console.log(`Cloning repository to ${repoPath}...`);
      const git = simpleGit();
      await git.clone(repoUrl, repoPath);
      
      // Update cache
      cache[repoKey] = {
        url: repoUrl,
        name: repoName,
        path: repoPath,
        clonedAt: new Date().toISOString(),
        lastAccessed: new Date().toISOString()
      };
      await saveRepoCache(cache);
    } else {
      // Update last accessed time
      cache[actualRepoKey].lastAccessed = new Date().toISOString();
      await saveRepoCache(cache);
    }
    
    const repoGit = simpleGit(repoPath);
    
    const log = await repoGit.log({
      maxCount: 100,
      format: {
        hash: '%H',
        date: '%ai',
        message: '%s',
        author_name: '%an',
        author_email: '%ae'
      }
    });

    const commits = [];
    
    for (const commit of log.all) {
      try {
        const diffSummary = await repoGit.diffSummary([`${commit.hash}^`, commit.hash]);
        
        commits.push({
          hash: commit.hash,
          shortHash: commit.hash.substring(0, 8),
          message: commit.message,
          author: commit.author_name,
          email: commit.author_email,
          date: commit.date,
          filesChanged: diffSummary.files.length,
          insertions: diffSummary.insertions,
          deletions: diffSummary.deletions,
          files: diffSummary.files.map(file => ({
            name: file.file,
            insertions: file.insertions,
            deletions: file.deletions,
            binary: file.binary
          }))
        });
      } catch (diffError) {
        commits.push({
          hash: commit.hash,
          shortHash: commit.hash.substring(0, 8),
          message: commit.message,
          author: commit.author_name,
          email: commit.author_email,
          date: commit.date,
          filesChanged: 0,
          insertions: 0,
          deletions: 0,
          files: []
        });
      }
    }

    const branches = await repoGit.branch();
    const tags = await repoGit.tags();

    // Don't cleanup - keep repository cached for future use

    return {
      repository: {
        url: repoUrl,
        name: repoName,
        analyzedAt: new Date().toISOString(),
        cached: !shouldClone
      },
      history: commits,
      branches: branches.all,
      tags: tags.all,
      stats: {
        totalCommits: commits.length,
        authors: [...new Set(commits.map(c => c.author))],
        dateRange: {
          earliest: commits[commits.length - 1]?.date,
          latest: commits[0]?.date
        }
      }
    };
    
  } catch (error) {
    // Only cleanup on error, and remove from cache
    if (repoPath) {
      await cleanupRepo(repoPath);
      const cache = await getRepoCache();
      delete cache[actualRepoKey || repoKey];
      await saveRepoCache(cache);
    }
    throw new Error(`Failed to analyze git history: ${error.message}`);
  }
}

// Cache cleanup function - removes repositories older than 7 days
async function cleanupOldCaches(maxAgeHours = 168) { // 7 days default
  try {
    const cache = await getRepoCache();
    const now = new Date();
    const cutoffTime = new Date(now.getTime() - (maxAgeHours * 60 * 60 * 1000));
    
    const keysToRemove = [];
    
    for (const [key, repo] of Object.entries(cache)) {
      const lastAccessed = new Date(repo.lastAccessed || repo.clonedAt);
      
      if (lastAccessed < cutoffTime) {
        console.log(`Cleaning up old repository cache: ${repo.name}`);
        await cleanupRepo(repo.path);
        keysToRemove.push(key);
      }
    }
    
    // Remove cleaned up repositories from cache
    keysToRemove.forEach(key => delete cache[key]);
    
    if (keysToRemove.length > 0) {
      await saveRepoCache(cache);
      console.log(`Cleaned up ${keysToRemove.length} old repository caches`);
    }
    
    return keysToRemove.length;
  } catch (error) {
    console.warn('Failed to cleanup old caches:', error.message);
    return 0;
  }
}

// Get cache statistics
async function getCacheStats() {
  try {
    const cache = await getRepoCache();
    const repos = Object.values(cache);
    
    return {
      totalCached: repos.length,
      repositories: repos.map(repo => ({
        name: repo.name,
        url: repo.url,
        clonedAt: repo.clonedAt,
        lastAccessed: repo.lastAccessed,
        exists: fs.existsSync(repo.path)
      }))
    };
  } catch (error) {
    console.warn('Failed to get cache stats:', error.message);
    return { totalCached: 0, repositories: [] };
  }
}

module.exports = {
  analyzeGitHistory,
  cleanupOldCaches,
  getCacheStats
};