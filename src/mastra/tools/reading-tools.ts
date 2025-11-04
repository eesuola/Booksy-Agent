import { createTool } from "@mastra/core";
import { z } from "zod";
import { bookStorage, readingStreakStorage } from "../utils/storage";
import { ReadingNote } from "../utils/definitions";

export const readingProgressTool = createTool({
  id: "track-progress",
  description: "Track and update reading progress for a book",
  inputSchema: z.object({
    bookId: z.string().describe("Book ID"),
    chapter: z.number().describe("Current chapter"),
    pagesRead: z.number().optional().describe("Number of pages read in this session"),
    minutesSpent: z.number().optional().describe("Reading time in minutes"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
    progress: z.object({
      percentage: z.number(),
      chaptersRemaining: z.number(),
      currentChapter: z.number(),
      totalChapters: z.number(),
    }).optional(),
  }),
  execute: async ({ context }) => {
    const { bookId, chapter, pagesRead, minutesSpent } = context;
    
    const book = bookStorage.getBook(bookId);
    if (!book) {
      return {
        success: false,
        message: "Book not found",
      };
    }
    
    // Update book progress
    bookStorage.updateBook(bookId, {
      currentChapter: chapter,
      lastRead: new Date().toISOString(),
      status: "reading",
    });
    
    // Update reading streak
    readingStreakStorage.recordReading(new Date().toISOString());
    
    const percentage = book.totalChapters > 0 
      ? Math.round((chapter / book.totalChapters) * 100) 
      : 0;
    
    const chaptersRemaining = Math.max(0, book.totalChapters - chapter);
    
    let message = `Progress updated! You're on chapter ${chapter} of ${book.title}`;
    if (percentage > 0) {
      message += ` (${percentage}% complete)`;
    }
    if (pagesRead) {
      message += `. Great job reading ${pagesRead} pages!`;
    }
    
    return {
      success: true,
      message,
      progress: {
        percentage,
        chaptersRemaining,
        currentChapter: chapter,
        totalChapters: book.totalChapters,
      },
    };
  },
});

export const readingStreakTool = createTool({
  id: "reading-streak",
  description: "Get current reading streak information and statistics",
  inputSchema: z.object({
    action: z.enum(["get", "reset"]).default("get"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    streak: z.object({
      current: z.number(),
      longest: z.number(),
      lastRead: z.string().optional(),
      daysThisWeek: z.number(),
      daysThisMonth: z.number(),
    }).optional(),
    message: z.string(),
  }),
  execute: async ({ context }) => {
    const { action } = context;
    
    if (action === "reset") {
      readingStreakStorage.reset();
      return {
        success: true,
        message: "Reading streak has been reset",
      };
    }
    
    const streakData = readingStreakStorage.getStreak();
    
    let message = `You're on a ${streakData.current}-day reading streak! 🔥`;
    if (streakData.current >= 7) {
      message += " That's amazing consistency!";
    } else if (streakData.current >= 30) {
      message += " You're a reading champion!";
    }
    
    if (streakData.longest > streakData.current) {
      message += ` Your longest streak is ${streakData.longest} days.`;
    }
    
    return {
      success: true,
      streak: streakData,
      message,
    };
  },
});

export const readingNotesTool = createTool({
  id: "reading-notes",
  description: "Add, retrieve, or search reading notes for books",
  inputSchema: z.object({
    action: z.enum(["add", "get", "search"]).describe("Action to perform"),
    bookId: z.string().describe("Book ID"),
    chapter: z.number().optional().describe("Chapter number"),
    note: z.string().optional().describe("Note content"),
    page: z.number().optional().describe("Page number reference"),
    tags: z.array(z.string()).optional().describe("Tags for categorization"),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
    notes: z.array(z.any()).optional(),
  }),
  execute: async ({ context }) => {
    const { action, bookId, chapter, note, page, tags } = context;
    
    const book = bookStorage.getBook(bookId);
    if (!book) {
      return {
        success: false,
        message: "Book not found",
      };
    }
    
    switch (action) {
      case "add": {
        if (!note || chapter === undefined) {
          return {
            success: false,
            message: "Note content and chapter number are required",
          };
        }
        
        const newNote: ReadingNote = {
          id: `note_${Date.now()}`,
          bookId,
          chapter,
          content: note,
          page,
          tags: tags || [],
          createdAt: new Date().toISOString(),
        };
        
        bookStorage.addNote(bookId, newNote);
        
        return {
          success: true,
          message: "Note added successfully!",
          notes: [newNote],
        };
      }
      
      case "get": {
        const notes = bookStorage.getNotes(bookId, chapter);
        return {
          success: true,
          message: `Found ${notes.length} notes`,
          notes,
        };
      }
      
      case "search": {
        if (!note) {
          return {
            success: false,
            message: "Search query is required",
          };
        }
        
        const allNotes = bookStorage.getNotes(bookId);
        const results = allNotes.filter(n => 
          n.content.toLowerCase().includes(note.toLowerCase())
        );
        
        return {
          success: true,
          message: `Found ${results.length} matching notes`,
          notes: results,
        };
      }
      
      default:
        return {
          success: false,
          message: "Invalid action",
        };
    }
  },
});