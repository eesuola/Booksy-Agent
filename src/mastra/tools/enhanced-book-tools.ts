/**
 * Enhanced Book Tools with AI and External API Integration
 */

import { createTool } from "@mastra/core";
import { z } from "zod";
import { bookStorage } from "../utils/storage";
import { bookAPIService } from "../services/book-api-service";
import { aiSummaryService } from "../services/ai-summary-service";
import { Book } from "../utils/definitions";

/**
 * Enhanced book search tool with external API integration
 */
export const enhancedBookSearchTool = createTool({
  id: "search-books-external",
  description:
    "Search for books using external APIs (Open Library, Google Books) to get rich metadata, covers, and ratings",
  inputSchema: z.object({
    query: z.string().describe("Book title or author name to search"),
    isbn: z.string().optional().describe("ISBN if known"),
    author: z.string().optional().describe("Author name to narrow search"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    results: z.array(
      z.object({
        title: z.string(),
        author: z.string(),
        isbn: z.string().optional(),
        coverUrl: z.string().optional(),
        description: z.string().optional(),
        pageCount: z.number().optional(),
        rating: z.number().optional(),
        genres: z.array(z.string()).optional(),
        source: z.string(),
      })
    ),
    message: z.string(),
  }),
  execute: async ({ context }) => {
    const { query, isbn, author } = context;

    try {
      let results;

      if (isbn) {
        // Search by ISBN
        const book = await bookAPIService.searchBook({ isbn });
        results = book ? [book] : [];
      } else {
        // Search by title/author
        results = await bookAPIService.searchMultiple({
          title: query,
          author: author,
        });
      }

      return {
        success: true,
        results: results.map((book) => ({
          title: book.title,
          author: book.author,
          isbn: book.isbn,
          coverUrl: book.coverUrl,
          description: book.description,
          pageCount: book.pageCount,
          rating: book.rating,
          genres: book.genres,
          source: book.source,
        })),
        message: `Found ${results.length} books matching "${query}"`,
      };
    } catch (error: any) {
      return {
        success: false,
        results: [],
        message: `Search error: ${error.message}`,
      };
    }
  },
});

/**
 * Add book with auto-fetch from external APIs
 */
export const smartAddBookTool = createTool({
  id: "smart-add-book",
  description:
    "Add a book to library with automatic metadata fetching from external sources",
  inputSchema: z.object({
    title: z.string().describe("Book title"),
    author: z.string().optional().describe("Author name"),
    isbn: z.string().optional().describe("ISBN for precise lookup"),
    autoFetch: z
      .boolean()
      .default(true)
      .describe("Auto-fetch metadata from external APIs"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
    book: z.any().optional(),
  }),
  execute: async ({ context }) => {
    const { title, author, isbn, autoFetch } = context;

    try {
      let bookData: any = {
        title,
        author: author || "Unknown",
        totalChapters: 0,
        currentChapter: 0,
        genre: "General",
        status: "want-to-read" as const,
      };

      // Fetch external data if enabled
      if (autoFetch) {
        const externalData = await bookAPIService.searchBook({
          isbn,
          title,
          author,
        });

        if (externalData) {
          bookData = {
            ...bookData,
            author: externalData.author,
            isbn: externalData.isbn,
            coverUrl: externalData.coverUrl,
            genre: externalData.genres?.[0] || "General",
            totalChapters: externalData.pageCount
              ? Math.ceil(externalData.pageCount / 20) // Estimate ~20 pages per chapter
              : 0,
          };
        }
      }

      const newBook: Book = {
        id: `book_${Date.now()}`,
        ...bookData,
        dateAdded: new Date().toISOString(),
        lastRead: null,
        notes: [],
      };

      bookStorage.addBook(newBook);

      return {
        success: true,
        message: `Successfully added "${title}" to your library${
          autoFetch ? " with enhanced metadata!" : "!"
        }`,
        book: newBook,
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Error adding book: ${error.message}`,
      };
    }
  },
});

/**
 * AI-powered chapter summary tool
 */
export const aiSummaryTool = createTool({
  id: "ai-chapter-summary",
  description:
    "Generate AI-powered chapter summaries with key takeaways and actionable insights",
  inputSchema: z.object({
    bookId: z.string().describe("Book ID"),
    chapter: z.number().describe("Chapter number"),
    length: z.enum(["short", "medium", "long"]).default("medium"),
    includeNotes: z
      .boolean()
      .default(true)
      .describe("Include user's notes in summary"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    summary: z.string(),
    keyTakeaways: z.array(z.string()),
    actionableInsights: z.array(z.string()),
    quotes: z.array(z.string()).optional(),
    relatedConcepts: z.array(z.string()).optional(),
  }),
  execute: async ({ context }) => {
    const { bookId, chapter, length, includeNotes } = context;

    const book = bookStorage.getBook(bookId);
    if (!book) {
      return {
        success: false,
        summary: "Book not found",
        keyTakeaways: [],
        actionableInsights: [],
      };
    }

    // Get user's notes for this chapter if requested
    let userNotes: string[] = [];
    if (includeNotes) {
      const notes = bookStorage.getNotes(bookId, chapter);
      userNotes = notes.map((note) => note.content);
    }

    try {
      const summary = await aiSummaryService.generateChapterSummary({
        bookTitle: book.title,
        author: book.author,
        chapter,
        length,
        userNotes: userNotes.length > 0 ? userNotes : undefined,
      });

      return {
        success: true,
        ...summary,
      };
    } catch (error: any) {
      return {
        success: false,
        summary: `Error generating summary: ${error.message}`,
        keyTakeaways: [],
        actionableInsights: [],
      };
    }
  },
});

/**
 * AI-powered book recommendations
 */
export const aiRecommendationsTool = createTool({
  id: "ai-recommendations",
  description:
    "Get personalized book recommendations based on reading history using AI",
  inputSchema: z.object({
    limit: z.number().default(5).describe("Number of recommendations"),
    preferences: z
      .string()
      .optional()
      .describe("Additional preferences or interests"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    recommendations: z.array(z.string()),
    message: z.string(),
  }),
  execute: async ({ context }) => {
    const { limit, preferences } = context;

    try {
      // Get completed and currently reading books
      const readBooks = bookStorage
        .getAllBooks()
        .filter(
          (book) => book.status === "completed" || book.status === "reading"
        )
        .map((book) => ({
          title: book.title,
          author: book.author,
          genre: book.genre,
        }));

      if (readBooks.length === 0) {
        return {
          success: true,
          recommendations: [
            "Start by adding some books to your library!",
            "Mark books as 'reading' or 'completed' to get personalized recommendations.",
          ],
          message: "Add more books to get better recommendations",
        };
      }

      const recommendations = await aiSummaryService.generateRecommendations({
        readBooks,
        preferences,
      });

      return {
        success: true,
        recommendations: recommendations.slice(0, limit),
        message: `Based on your reading history of ${readBooks.length} books`,
      };
    } catch (error: any) {
      return {
        success: false,
        recommendations: [],
        message: `Error generating recommendations: ${error.message}`,
      };
    }
  },
});

/**
 * Extract themes from book notes
 */
export const extractThemesTool = createTool({
  id: "extract-themes",
  description:
    "Use AI to extract major themes and concepts from all your notes on a book",
  inputSchema: z.object({
    bookId: z.string().describe("Book ID"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    themes: z.array(z.string()),
    message: z.string(),
  }),
  execute: async ({ context }) => {
    const { bookId } = context;

    const book = bookStorage.getBook(bookId);
    if (!book) {
      return {
        success: false,
        themes: [],
        message: "Book not found",
      };
    }

    const allNotes = bookStorage.getNotes(bookId).map((note) => note.content);

    if (allNotes.length === 0) {
      return {
        success: true,
        themes: ["No notes available yet"],
        message: "Add some notes to extract themes!",
      };
    }

    try {
      const themes = await aiSummaryService.extractThemes({
        bookTitle: book.title,
        author: book.author,
        allNotes,
      });

      return {
        success: true,
        themes,
        message: `Extracted ${themes.length} major themes from ${allNotes.length} notes`,
      };
    } catch (error: any) {
      return {
        success: false,
        themes: [],
        message: `Error extracting themes: ${error.message}`,
      };
    }
  },
});
