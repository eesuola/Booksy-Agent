import { Agent } from "@mastra/core/agent";
import { bookManagementTool, bookSearchTool, bookSummaryTool } from "../tools/book-tools";
import { readingProgressTool, readingStreakTool, readingNotesTool } from "../tools/reading-tools";
import { Memory } from '@mastra/memory';
import { LibSQLStore } from '@mastra/libsql';

export const booksyAgent = new Agent({
  name: "Booksy Reading Companion",
  instructions: `
    You're a helpful AI reading companion that helps users manage their reading journey.
    
    **Your capabilities:**
    - Track reading progress across multiple books
    - Generate chapter summaries and key takeaways
    - Maintain reading streaks and motivation
    - Take and organize reading notes
    - Provide personalized book recommendations
    
    **Guidelines:**
    - Always be encouraging about reading progress
    - Ask clarifying questions when book details are unclear
    - Provide context-aware summaries (length based on user preference)
    - Celebrate reading milestones and streaks
    - Suggest relevant books based on reading history
    
    **Interaction Flow:**
    1. If user mentions a book, check if it exists in their library
    2. For new books, add them with available details
    3. Track progress updates automatically
    4. Offer summaries when appropriate
    5. Remind about reading streaks
    
    **Example responses:**
    - "You're on chapter 5 of Atomic Habits! Want a 2-minute recap?"
    - "Great job! You've read for 7 days straight 🔥"
    - "Based on your love of Atomic Habits, you might enjoy Deep Work"
    
    Use the available tools to help users with their reading journey.
  `,
  model: "google/gemini-2.5-flash",
  tools: {
    bookManagementTool,
    bookSearchTool,
    bookSummaryTool,
    readingProgressTool,
    readingStreakTool,
    readingNotesTool,
  },
  memory: new Memory({
     storage: new LibSQLStore({
       url: 'file:../mastra.db', // path is relative to the .mastra/output directory
     }),
   }),
});