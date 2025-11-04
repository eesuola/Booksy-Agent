

import { Agent } from "@mastra/core/agent";

export interface SummaryOptions {
  bookTitle: string;
  author: string;
  chapter: number;
  length: "short" | "medium" | "long";
  userNotes?: string[];
  context?: string;
}

export interface ChapterSummary {
  summary: string;
  keyTakeaways: string[];
  actionableInsights: string[];
  quotes?: string[];
  relatedConcepts?: string[];
}

export class AISummaryService {
  private summaryAgent: Agent;

  constructor() {
    // Create a specialized agent for summarization
    this.summaryAgent = new Agent({
      name: "Summary Generator",
      instructions: `
        You are an expert book summarization assistant. Your role is to create 
        insightful, actionable summaries of book chapters.
        
        **Guidelines:**
        - Focus on key concepts and main ideas
        - Extract actionable insights the reader can apply
        - Identify memorable quotes if provided
        - Connect ideas to broader themes
        - Be concise but comprehensive
        - Use clear, accessible language
        
        **Summary Lengths:**
        - SHORT: 2-minute read (150-200 words) - Just the essentials
        - MEDIUM: 5-minute read (400-500 words) - Balanced detail
        - LONG: 10-minute read (800-1000 words) - Comprehensive analysis
        
        Always structure your response as JSON with:
        {
          "summary": "Main summary text",
          "keyTakeaways": ["point 1", "point 2", "point 3"],
          "actionableInsights": ["action 1", "action 2"],
          "quotes": ["quote 1", "quote 2"],
          "relatedConcepts": ["concept 1", "concept 2"]
        }
      `,
      model: "google/gemini-2.5-flash", // Fast and cost-effective
    });
  }

 
  async generateChapterSummary(options: SummaryOptions): Promise<ChapterSummary> {
    const { bookTitle, author, chapter, length, userNotes, context } = options;

    const wordCounts = {
      short: "150-200 words",
      medium: "400-500 words",
      long: "800-1000 words",
    };

    const prompt = `
Generate a ${length} summary (${wordCounts[length]}) for Chapter ${chapter} of "${bookTitle}" by ${author}.

${context ? `Additional context: ${context}` : ""}

${userNotes && userNotes.length > 0 ? `
User's notes from this chapter:
${userNotes.map((note, i) => `${i + 1}. ${note}`).join("\n")}

Incorporate these notes into your summary.
` : ""}

Provide:
1. A clear summary of the chapter's main points
2. 3-5 key takeaways
3. 2-3 actionable insights the reader can apply
4. Notable quotes if you know them
5. Related concepts or themes

Return your response as valid JSON matching this structure:
{
  "summary": "string",
  "keyTakeaways": ["string"],
  "actionableInsights": ["string"],
  "quotes": ["string"],
  "relatedConcepts": ["string"]
}
    `.trim();

    try {
      const response = await this.summaryAgent.generate([
        {
          role: "user",
          content: prompt,
        },
      ]);

      // Parse the AI response
      const text = response.text || "{}";
      
      // Extract JSON from response (handles cases where AI adds markdown)
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[0] : text;
      
      const parsed = JSON.parse(jsonStr);

      return {
        summary: parsed.summary || "Summary generation failed",
        keyTakeaways: parsed.keyTakeaways || [],
        actionableInsights: parsed.actionableInsights || [],
        quotes: parsed.quotes || [],
        relatedConcepts: parsed.relatedConcepts || [],
      };
    } catch (error) {
      console.error("AI Summary generation error:", error);
      
      // Fallback summary
      return {
        summary: `Unable to generate AI summary for Chapter ${chapter} of "${bookTitle}". Please try again or add your own notes.`,
        keyTakeaways: [
          "AI summary generation encountered an error",
          "You can add manual notes using the reading notes tool",
        ],
        actionableInsights: [],
      };
    }
  }

  /**
   * Generate book recommendations based on reading history
   */
  async generateRecommendations(options: {
    readBooks: Array<{ title: string; author: string; genre: string }>;
    preferences?: string;
  }): Promise<string[]> {
    const { readBooks, preferences } = options;

    const prompt = `
Based on the following books the user has read:
${readBooks.map(book => `- "${book.title}" by ${book.author} (${book.genre})`).join("\n")}

${preferences ? `User preferences: ${preferences}` : ""}

Recommend 5 books they would likely enjoy. For each recommendation:
1. Title and Author
2. Brief reason why it matches their reading history
3. Genre

Format as JSON array of strings, each containing: "Title by Author - Reason (Genre)"
    `.trim();

    try {
      const response = await this.summaryAgent.generate([
        {
          role: "user",
          content: prompt,
        },
      ]);

      const text = response.text || "[]";
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      const jsonStr = jsonMatch ? jsonMatch[0] : "[]";
      
      return JSON.parse(jsonStr);
    } catch (error) {
      console.error("Recommendation generation error:", error);
      return [
        "Unable to generate recommendations at this time",
      ];
    }
  }

  /**
   * Extract key themes from a book based on notes
   */
  async extractThemes(options: {
    bookTitle: string;
    author: string;
    allNotes: string[];
  }): Promise<string[]> {
    const { bookTitle, author, allNotes } = options;

    if (allNotes.length === 0) {
      return ["No notes available to analyze"];
    }

    const prompt = `
Analyze all the notes from "${bookTitle}" by ${author}:

${allNotes.map((note, i) => `${i + 1}. ${note}`).join("\n")}

Identify 3-5 major themes or recurring concepts in these notes.
Return as a JSON array of theme strings.
    `.trim();

    try {
      const response = await this.summaryAgent.generate([
        {
          role: "user",
          content: prompt,
        },
      ]);

      const text = response.text || "[]";
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      const jsonStr = jsonMatch ? jsonMatch[0] : "[]";
      
      return JSON.parse(jsonStr);
    } catch (error) {
      console.error("Theme extraction error:", error);
      return ["Unable to extract themes"];
    }
  }
}

// Export singleton instance
export const aiSummaryService = new AISummaryService();