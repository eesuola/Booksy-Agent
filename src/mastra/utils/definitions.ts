export type BookStatus = "reading" | "completed" | "want-to-read";

export interface Book {
  id: string;
  title: string;
  author: string;
  totalChapters: number;
  currentChapter: number;
  genre: string;
  status: BookStatus;
  dateAdded: string;
  lastRead: string | null;
  notes: ReadingNote[];
  isbn?: string;
  coverUrl?: string;
}

export interface ReadingNote {
  id: string;
  bookId: string;
  chapter: number;
  content: string;
  page?: number;
  tags: string[];
  createdAt: string;
}

export interface ReadingSession {
  id: string;
  bookId: string;
  date: string;
  chapter: number;
  pagesRead?: number;
  minutesSpent?: number;
}

export interface ReadingStreak {
  current: number;
  longest: number;
  lastRead?: string;
  daysThisWeek: number;
  daysThisMonth: number;
  readingDates: string[];
}

export interface BookRecommendation {
  title: string;
  author: string;
  reason: string;
  genre: string;
  similarTo: string[];
}