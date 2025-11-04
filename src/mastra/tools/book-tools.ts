import { createTool } from "@mastra/core";
import { z } from "zod";
import { bookStorage } from "../utils/storage";
import { Book, BookStatus } from "../utils/definitions";

export const bookManagementTool = createTool({
  id: "manage-book",
  description: "Add, update, or retrieve books in the user's library",
  inputSchema: z.object({
    action: z.enum(["add", "update", "get", "list"]).describe("Action to perform"),
    bookId: z.string().optional().describe("Book ID for update/get operations"),
    title: z.string().optional().describe("Book title"),
    author: z.string().optional().describe("Book author"),
    totalChapters: z.number().optional().describe("Total number of chapters"),
    currentChapter: z.number().optional().describe("Current chapter number"),
    genre: z.string().optional().describe("Book genre"),
    status: z.enum(["reading", "completed", "want-to-read"]).optional(),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
    book: z.any().optional(),
    books: z.array(z.any()).optional(),
  }),
  execute: async ({ context }) => {
    const { action, bookId, title, author, totalChapters, currentChapter, genre, status } = context;

    try {
      switch (action) {
        case "add": {
          if (!title || !author) {
            return {
              success: false,
              message: "Title and author are required to add a book",
            };
          }
          
          const newBook: Book = {
            id: `book_${Date.now()}`,
            title,
            author,
            totalChapters: totalChapters || 0,
            currentChapter: currentChapter || 0,
            genre: genre || "General",
            status: status || "want-to-read",
            dateAdded: new Date().toISOString(),
            lastRead: null,
            notes: [],
          };
          
          bookStorage.addBook(newBook);
          
          return {
            success: true,
            message: `Successfully added "${title}" by ${author} to your library!`,
            book: newBook,
          };
        }

        case "update": {
          if (!bookId) {
            return {
              success: false,
              message: "Book ID is required for updates",
            };
          }
          
          const book = bookStorage.getBook(bookId);
          if (!book) {
            return {
              success: false,
              message: "Book not found",
            };
          }
          
          const updates: Partial<Book> = {
            ...(currentChapter !== undefined && { currentChapter }),
            ...(status && { status }),
            ...(totalChapters !== undefined && { totalChapters }),
            lastRead: new Date().toISOString(),
          };
          
          bookStorage.updateBook(bookId, updates);
          
          return {
            success: true,
            message: "Book updated successfully",
            book: bookStorage.getBook(bookId),
          };
        }

        case "get": {
          if (!bookId) {
            return {
              success: false,
              message: "Book ID is required",
            };
          }
          
          const book = bookStorage.getBook(bookId);
          if (!book) {
            return {
              success: false,
              message: "Book not found",
            };
          }
          
          return {
            success: true,
            message: "Book retrieved successfully",
            book,
          };
        }

        case "list": {
          const books = bookStorage.getAllBooks();
          return {
            success: true,
            message: `Found ${books.length} books in your library`,
            books,
          };
        }

        default:
          return {
            success: false,
            message: "Invalid action",
          };
      }
    } catch (error: any) {
      return {
        success: false,
        message: `Error: ${error.message}`,
      };
    }
  },
});

export const bookSearchTool = createTool({
  id: "search-books",
  description: "Search for books by title, author, or genre",
  inputSchema: z.object({
    query: z.string().describe("Search query"),
    field: z.enum(["title", "author", "genre", "all"]).default("all"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    results: z.array(z.any()),
    count: z.number(),
  }),
  execute: async ({ context }) => {
    const { query, field } = context;
    const allBooks = bookStorage.getAllBooks();
    
    const results = allBooks.filter(book => {
      const searchQuery = query.toLowerCase();
      
      switch (field) {
        case "title":
          return book.title.toLowerCase().includes(searchQuery);
        case "author":
          return book.author.toLowerCase().includes(searchQuery);
        case "genre":
          return book.genre.toLowerCase().includes(searchQuery);
        case "all":
        default:
          return (
            book.title.toLowerCase().includes(searchQuery) ||
            book.author.toLowerCase().includes(searchQuery) ||
            book.genre.toLowerCase().includes(searchQuery)
          );
      }
    });
    
    return {
      success: true,
      results,
      count: results.length,
    };
  },
});

export const bookSummaryTool = createTool({
  id: "generate-summary",
  description: "Generate AI-powered chapter summaries and key takeaways",
  inputSchema: z.object({
    bookId: z.string().describe("Book ID"),
    chapter: z.number().describe("Chapter number to summarize"),
    length: z.enum(["short", "medium", "long"]).default("medium").describe("Summary length preference"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    summary: z.string(),
    keyTakeaways: z.array(z.string()),
  }),
  execute: async ({ context }) => {
    const { bookId, chapter, length } = context;
    
    const book = bookStorage.getBook(bookId);
    if (!book) {
      return {
        success: false,
        summary: "Book not found",
        keyTakeaways: [],
      };
    }
    
    // In a real implementation, this would call an AI model to generate summaries
    // For now, we'll return a template summary
    const lengthMap = {
      short: "Quick 2-minute recap",
      medium: "Detailed 5-minute summary",
      long: "Comprehensive 10-minute overview",
    };
    
    return {
      success: true,
      summary: `${lengthMap[length]} of Chapter ${chapter} from "${book.title}" by ${book.author}. [This would contain actual AI-generated summary based on chapter notes and content]`,
      keyTakeaways: [
        "Key concept 1 from the chapter",
        "Important lesson 2",
        "Actionable insight 3",
      ],
    };
  },
});