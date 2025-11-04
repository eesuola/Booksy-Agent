# 📚 Booksy Agent — Your AI Reading Companion

An intelligent reading companion built with [Mastra](https://mastra.ai) that helps you track books, manage reading progress, and stay motivated with your reading goals.

## 🌟 Features

### 📖 Book Management
- Add books to your personal library
- Track reading progress by chapter
- Search books by title, author, or genre
- Organize books by status (reading, completed, want-to-read)

### ✍️ Smart Note-Taking
- Take chapter-specific notes
- Tag notes for easy organization
- Search through all your reading notes
- Reference specific pages

### 🔥 Reading Streak Tracking
- Monitor daily reading streaks
- Track weekly and monthly reading stats
- Get motivational feedback
- Maintain reading habits

### 🤖 AI-Powered Features
- Auto-summarization of chapters (short/medium/long)
- Key takeaways generation
- Personalized book recommendations
- Conversational interface for all interactions

## 🚀 Quick Start

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd booksy-agent

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Add your API keys to .env
```

### Configuration

Create a `.env` file with:

```env
# AI Model Configuration
# GOOGLE_AI_API_KEY=your_google_key
# GOOGLE_BOOKS_API_KEY=your_key

# Database (optional, defaults to in-memory)
DATABASE_URL=file:./booksy.db
```

### Running the Agent

```bash
# Development mode with hot reload
npm run dev

# Production build
npm run build
npm start
```

## 💬 Usage Examples

### Chat with the Agent

```
You: Add "Atomic Habits" by James Clear to my library
Agent: Successfully added "Atomic Habits" by James Clear to your library!

You: I just finished chapter 5
Agent: Progress updated! You're on chapter 5 of Atomic Habits. Want a 2-minute recap?

You: Yes, give me a summary
Agent: [Provides AI-generated chapter summary with key takeaways]

You: What's my reading streak?
Agent: You're on a 7-day reading streak! 🔥 That's amazing consistency!
```

### Using the API

The agent exposes an A2A (Agent-to-Agent) compatible API:

```bash
curl -X POST http://localhost:4111/a2a/agent/booksyAgent \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": "1",
    "method": "execute",
    "params": {
      "message": {
        "role": "user",
        "parts": [{ "kind": "text", "text": "Show me my reading list" }]
      }
    }
  }'
```

## 🛠️ Project Structure

```
booksy-agent/
├── src/
│   ├── agents/
│   │   └── booksy-agent.ts                 # Main AI agent
│   │   └── enhanced-booksy-agent.ts        # Enhanced Books
│   ├── services/
│   │   └── ai-summary-services.ts          # Main AI agent
│   │   └── book-api-services.ts            # Enhanced Books
│   ├── tools/
│   │   ├── book-tools.ts                   # Book management tools
│   │   └── reading-tools.ts                # Progress & streak tools
│   │   └── enhanced-books-tools.ts         # Progress & streak tools
│   ├── routes/
│   │   └── a2a-routes.ts                   # API endpoints
│   ├── utils/
│   │   ├── definitions.ts                  # TypeScript types
│   │   └── storage.ts                      # In-memory storage
│   └── index.ts                            # Mastra configuration
├── package.json
├── tsconfig.json
└── README.md
```

## 🔧 Available Tools

### Book Management Tool
- **Actions**: add, update, get, list
- **Use cases**: Adding new books, updating progress, retrieving book details

### Book Search Tool
- **Fields**: title, author, genre, all
- **Use cases**: Finding books in your library

### Book Summary Tool
- **Lengths**: short (2-min), medium (5-min), long (10-min)
- **Use cases**: Chapter recaps and key takeaways

### Reading Progress Tool
- **Tracks**: Current chapter, pages read, time spent
- **Use cases**: Updating your reading progress

### Reading Streak Tool
- **Stats**: Current streak, longest streak, weekly/monthly counts
- **Use cases**: Tracking reading consistency

### Reading Notes Tool
- **Actions**: add, get, search
- **Use cases**: Taking and retrieving chapter notes

## 🎯 Roadmap

- [ ] Integration with Goodreads API
- [ ] Export notes to Markdown/Notion
- [ ] Reading goals and challenges
- [ ] Social features (share progress)
- [ ] Mobile app companion
- [ ] Audio book support
- [ ] Reading analytics dashboard

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

MIT License - see LICENSE file for details

## 🙋‍♀️ Support

For questions and support, please open an issue on GitHub.

---

Built with ❤️ using [Mastra](https://mastra.ai)