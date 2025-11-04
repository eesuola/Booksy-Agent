import { Book, ReadingNote, ReadingStreak } from "./definitions";

// In-memory storage (similar to the GitHub agent pattern)
// In production, this would connect to a database

class BookStorage {
  private books: Map<string, Book> = new Map();

  addBook(book: Book): void {
    this.books.set(book.id, book);
  }

  getBook(id: string): Book | undefined {
    return this.books.get(id);
  }

  getAllBooks(): Book[] {
    return Array.from(this.books.values());
  }

  updateBook(id: string, updates: Partial<Book>): Book | undefined {
    const book = this.books.get(id);
    if (!book) return undefined;

    const updated = { ...book, ...updates };
    this.books.set(id, updated);
    return updated;
  }

  deleteBook(id: string): boolean {
    return this.books.delete(id);
  }

  addNote(bookId: string, note: ReadingNote): boolean {
    const book = this.books.get(bookId);
    if (!book) return false;

    book.notes.push(note);
    return true;
  }

  getNotes(bookId: string, chapter?: number): ReadingNote[] {
    const book = this.books.get(bookId);
    if (!book) return [];

    if (chapter !== undefined) {
      return book.notes.filter(note => note.chapter === chapter);
    }

    return book.notes;
  }

  searchBooksByTitle(query: string): Book[] {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.books.values()).filter(book =>
      book.title.toLowerCase().includes(lowerQuery)
    );
  }

  searchBooksByAuthor(query: string): Book[] {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.books.values()).filter(book =>
      book.author.toLowerCase().includes(lowerQuery)
    );
  }

  getBooksByStatus(status: Book["status"]): Book[] {
    return Array.from(this.books.values()).filter(book => book.status === status);
  }
}

class ReadingStreakStorage {
  private streak: ReadingStreak = {
    current: 0,
    longest: 0,
    daysThisWeek: 0,
    daysThisMonth: 0,
    readingDates: [],
  };

  recordReading(date: string): void {
    const dateOnly = date.split("T")[0];
    
    // Don't add duplicate dates
    if (this.streak.readingDates.includes(dateOnly)) {
      return;
    }

    this.streak.readingDates.push(dateOnly);
    this.streak.lastRead = date;
    
    // Calculate current streak
    this.calculateStreak();
    
    // Update this week/month counters
    this.updateTimePeriodCounters();
  }

  private calculateStreak(): void {
    if (this.streak.readingDates.length === 0) {
      this.streak.current = 0;
      return;
    }

    // Sort dates in descending order
    const sortedDates = this.streak.readingDates.sort().reverse();
    
    let currentStreak = 1;
    let today = new Date();
    let lastDate = new Date(sortedDates[0]);
    
    // Check if last read was today or yesterday
    const daysDiff = Math.floor((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysDiff > 1) {
      this.streak.current = 0;
      return;
    }

    // Calculate streak
    for (let i = 1; i < sortedDates.length; i++) {
      const currentDate = new Date(sortedDates[i]);
      const prevDate = new Date(sortedDates[i - 1]);
      const diff = Math.floor((prevDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (diff === 1) {
        currentStreak++;
      } else {
        break;
      }
    }

    this.streak.current = currentStreak;
    
    if (currentStreak > this.streak.longest) {
      this.streak.longest = currentStreak;
    }
  }

  private updateTimePeriodCounters(): void {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    this.streak.daysThisWeek = this.streak.readingDates.filter(date => {
      const d = new Date(date);
      return d >= startOfWeek;
    }).length;
    
    this.streak.daysThisMonth = this.streak.readingDates.filter(date => {
      const d = new Date(date);
      return d >= startOfMonth;
    }).length;
  }

  getStreak(): ReadingStreak {
    this.calculateStreak();
    return { ...this.streak };
  }

  reset(): void {
    this.streak = {
      current: 0,
      longest: 0,
      daysThisWeek: 0,
      daysThisMonth: 0,
      readingDates: [],
    };
  }
}

// Export singleton instances
export const bookStorage = new BookStorage();
export const readingStreakStorage = new ReadingStreakStorage();

// Initialize with sample data for testing
bookStorage.addBook({
  id: "book_1",
  title: "Atomic Habits",
  author: "James Clear",
  totalChapters: 20,
  currentChapter: 0,
  genre: "Self-Help",
  status: "want-to-read",
  dateAdded: new Date().toISOString(),
  lastRead: null,
  notes: [],
});