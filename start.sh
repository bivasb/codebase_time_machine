#!/bin/bash

# Codebase Time Machine - Start Script
# This script starts the backend server which serves both API and frontend

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# ASCII Art Banner
echo -e "${BLUE}"
echo "  ╔═══════════════════════════════════════════════════════════╗"
echo "  ║                                                           ║"
echo "  ║    🕰️  CODEBASE TIME MACHINE  🕰️                         ║"
echo "  ║                                                           ║"
echo "  ║    Navigate any codebase through time                     ║"
echo "  ║    Understanding evolution of features & decisions        ║"
echo "  ║                                                           ║"
echo "  ╚═══════════════════════════════════════════════════════════╝"
echo -e "${NC}"

echo -e "${YELLOW}🚀 Starting Codebase Time Machine...${NC}"
echo ""

# Check if we're in the right directory
if [ ! -f "server/package.json" ]; then
    echo -e "${RED}❌ Error: Please run this script from the codebase-time-machine directory${NC}"
    echo -e "${YELLOW}💡 Current directory: $(pwd)${NC}"
    echo -e "${YELLOW}💡 Expected files: server/package.json${NC}"
    exit 1
fi

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo -e "${RED}❌ Error: .env file not found${NC}"
    echo -e "${YELLOW}💡 Please create a .env file with your Claude API key:${NC}"
    echo ""
    echo "CLAUDE_API_KEY=your_claude_api_key_here"
    echo "PORT=8004"
    echo "NODE_ENV=development"
    echo ""
    exit 1
fi

# Check if Claude API key is set
if ! grep -q "CLAUDE_API_KEY=sk-" .env; then
    echo -e "${YELLOW}⚠️  Warning: Claude API key might not be properly set${NC}"
    echo -e "${YELLOW}💡 Make sure your .env file contains: CLAUDE_API_KEY=sk-ant-...${NC}"
    echo ""
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Error: Node.js is not installed${NC}"
    echo -e "${YELLOW}💡 Please install Node.js from https://nodejs.org/${NC}"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ Error: npm is not installed${NC}"
    echo -e "${YELLOW}💡 Please install npm (usually comes with Node.js)${NC}"
    exit 1
fi

echo -e "${BLUE}📋 System Check:${NC}"
echo -e "   ✅ Node.js: $(node --version)"
echo -e "   ✅ npm: $(npm --version)"
echo -e "   ✅ .env file: Found"
echo ""

# Change to server directory
cd server

# Check if node_modules exists, if not run npm install
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}📦 Installing dependencies...${NC}"
    npm install --cache /tmp/.npm
    echo -e "${GREEN}✅ Dependencies installed${NC}"
    echo ""
fi

# Create temp_repos directory if it doesn't exist
if [ ! -d "../temp_repos" ]; then
    mkdir -p ../temp_repos
    echo -e "${GREEN}✅ Created temp_repos directory${NC}"
fi

echo -e "${GREEN}🎯 Starting server...${NC}"
echo ""
echo -e "${BLUE}🌐 Application URLs:${NC}"
echo -e "   • Frontend: ${GREEN}http://localhost:8004${NC}"
echo -e "   • API Health: ${GREEN}http://localhost:8004/api/health${NC}"
echo ""
echo -e "${YELLOW}💡 Usage:${NC}"
echo -e "   1. Open http://localhost:8004 in your browser"
echo -e "   2. Enter a Git repository URL"
echo -e "   3. Ask questions about the codebase evolution"
echo ""
echo -e "${YELLOW}📝 Example repositories to try:${NC}"
echo -e "   • https://github.com/facebook/react"
echo -e "   • https://github.com/microsoft/vscode"
echo -e "   • https://github.com/nodejs/node"
echo ""
echo -e "${YELLOW}❓ Example questions:${NC}"
echo -e "   • How did the authentication system evolve?"
echo -e "   • Why was this design pattern introduced?"
echo -e "   • Show me the evolution of the API layer"
echo ""
echo -e "${BLUE}Press Ctrl+C to stop the server${NC}"
echo ""
echo -e "${GREEN}🚀 Server starting...${NC}"
echo ""

# Start the server (run from parent directory to load .env file)
cd ..
node server/app.js