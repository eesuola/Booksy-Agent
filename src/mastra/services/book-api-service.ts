/**
 * External Book API Integration Service
 * Integrates Open Library, Google Books, and optional Goodreads
 */

export interface ExternalBookData {
  title: string;
  author: string;
  isbn?: string;
  coverUrl?: string;
  description?: string;
  pageCount?: number;
  publishedDate?: string;
  genres?: string[];
  rating?: number;
  ratingsCount?: number;
  source: "openlibrary" | "google" | "goodreads";
}

// Open Library API Service
export class OpenLibraryAPI {
  private baseUrl = "https://openlibrary.org";

  async searchByISBN(isbn: string): Promise<ExternalBookData | null> {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`
      );
      const data = await response.json();
      const bookKey = `ISBN:${isbn}`;
      
      if (!data[bookKey]) return null;
      
      const book = data[bookKey];
      
      return {
        title: book.title,
        author: book.authors?.[0]?.name || "Unknown",
        isbn: isbn,
        coverUrl: book.cover?.large || book.cover?.medium,
        description: book.notes || book.subtitle,
        pageCount: book.number_of_pages,
        publishedDate: book.publish_date,
        genres: book.subjects?.map((s: any) => s.name) || [],
        source: "openlibrary",
      };
    } catch (error) {
      console.error("OpenLibrary API error:", error);
      return null;
    }
  }

  async searchByTitle(title: string, author?: string): Promise<ExternalBookData[]> {
    try {
      let query = `title=${encodeURIComponent(title)}`;
      if (author) {
        query += `&author=${encodeURIComponent(author)}`;
      }
      
      const response = await fetch(
        `${this.baseUrl}/search.json?${query}&limit=5`
      );
      const data = await response.json();
      
      return data.docs.slice(0, 5).map((book: any) => ({
        title: book.title,
        author: book.author_name?.[0] || "Unknown",
        isbn: book.isbn?.[0],
        coverUrl: book.cover_i 
          ? `https://covers.openlibrary.org/b/id/${book.cover_i}-L.jpg`
          : undefined,
        publishedDate: book.first_publish_year?.toString(),
        genres: book.subject?.slice(0, 3) || [],
        pageCount: book.number_of_pages_median,
        source: "openlibrary" as const,
      }));
    } catch (error) {
      console.error("OpenLibrary search error:", error);
      return [];
    }
  }

  getCoverUrl(isbn: string, size: "S" | "M" | "L" = "L"): string {
    return `https://covers.openlibrary.org/b/isbn/${isbn}-${size}.jpg`;
  }
}

// Google Books API Service
export class GoogleBooksAPI {
  private baseUrl = "https://www.googleapis.com/books/v1/volumes";
  private apiKey?: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey;
  }

  async searchByISBN(isbn: string): Promise<ExternalBookData | null> {
    try {
      const url = `${this.baseUrl}?q=isbn:${isbn}${this.apiKey ? `&key=${this.apiKey}` : ""}`;
      const response = await fetch(url);
      const data = await response.json();
      
      if (!data.items || data.items.length === 0) return null;
      
      const book = data.items[0].volumeInfo;
      
      return {
        title: book.title,
        author: book.authors?.[0] || "Unknown",
        isbn: isbn,
        coverUrl: book.imageLinks?.thumbnail?.replace("http://", "https://"),
        description: book.description,
        pageCount: book.pageCount,
        publishedDate: book.publishedDate,
        genres: book.categories || [],
        rating: book.averageRating,
        ratingsCount: book.ratingsCount,
        source: "google",
      };
    } catch (error) {
      console.error("Google Books API error:", error);
      return null;
    }
  }

  async searchByTitle(title: string, author?: string): Promise<ExternalBookData[]> {
    try {
      let query = `intitle:${encodeURIComponent(title)}`;
      if (author) {
        query += `+inauthor:${encodeURIComponent(author)}`;
      }
      
      const url = `${this.baseUrl}?q=${query}&maxResults=5${this.apiKey ? `&key=${this.apiKey}` : ""}`;
      const response = await fetch(url);
      const data = await response.json();
      
      if (!data.items) return [];
      
      return data.items.map((item: any) => ({
        title: item.volumeInfo.title,
        author: item.volumeInfo.authors?.[0] || "Unknown",
        isbn: item.volumeInfo.industryIdentifiers?.[0]?.identifier,
        coverUrl: item.volumeInfo.imageLinks?.thumbnail?.replace("http://", "https://"),
        description: item.volumeInfo.description,
        pageCount: item.volumeInfo.pageCount,
        publishedDate: item.volumeInfo.publishedDate,
        genres: item.volumeInfo.categories || [],
        rating: item.volumeInfo.averageRating,
        ratingsCount: item.volumeInfo.ratingsCount,
        source: "google" as const,
      }));
    } catch (error) {
      console.error("Google Books search error:", error);
      return [];
    }
  }
}

// Unified Book Search Service
export class BookAPIService {
  private openLibrary: OpenLibraryAPI;
  private googleBooks: GoogleBooksAPI;

  constructor(googleApiKey?: string) {
    this.openLibrary = new OpenLibraryAPI();
    this.googleBooks = new GoogleBooksAPI(googleApiKey);
  }

  /**
   * Search for a book using multiple sources
   * Tries Google Books first (better accuracy), falls back to Open Library
   */
  async searchBook(query: {
    isbn?: string;
    title?: string;
    author?: string;
  }): Promise<ExternalBookData | null> {
    // If ISBN provided, search by ISBN
    if (query.isbn) {
      // Try Google Books first
      const googleResult = await this.googleBooks.searchByISBN(query.isbn);
      if (googleResult) return googleResult;
      
      // Fallback to Open Library
      const openLibResult = await this.openLibrary.searchByISBN(query.isbn);
      if (openLibResult) return openLibResult;
      
      return null;
    }

    // Search by title/author
    if (query.title) {
      // Try Google Books first
      const googleResults = await this.googleBooks.searchByTitle(query.title, query.author);
      if (googleResults.length > 0) return googleResults[0];
      
      // Fallback to Open Library
      const openLibResults = await this.openLibrary.searchByTitle(query.title, query.author);
      if (openLibResults.length > 0) return openLibResults[0];
    }

    return null;
  }

  /**
   * Get multiple search results from all sources
   */
  async searchMultiple(query: {
    title?: string;
    author?: string;
  }): Promise<ExternalBookData[]> {
    if (!query.title) return [];

    const [googleResults, openLibResults] = await Promise.all([
      this.googleBooks.searchByTitle(query.title, query.author),
      this.openLibrary.searchByTitle(query.title, query.author),
    ]);

    // Merge and deduplicate results
    const allResults = [...googleResults, ...openLibResults];
    const uniqueResults = new Map<string, ExternalBookData>();
    
    allResults.forEach(book => {
      const key = `${book.title.toLowerCase()}-${book.author.toLowerCase()}`;
      if (!uniqueResults.has(key)) {
        uniqueResults.set(key, book);
      }
    });

    return Array.from(uniqueResults.values()).slice(0, 10);
  }

  /**
   * Get cover image URL
   */
  getCoverUrl(isbn: string, size: "S" | "M" | "L" = "L"): string {
    return this.openLibrary.getCoverUrl(isbn, size);
  }
}

// Export singleton instance
export const bookAPIService = new BookAPIService(
  process.env.GOOGLE_BOOKS_API_KEY
);