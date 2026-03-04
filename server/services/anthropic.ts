import Anthropic from '@anthropic-ai/sdk';
import type { Submission } from '@shared/schema';

const DEFAULT_MODEL_STR = "claude-sonnet-4-20250514";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export class AnthropicService {
  async generateDraft(submissions: Submission[], customPrompt?: string): Promise<string> {
    if (!submissions.length) {
      throw new Error('No submissions provided for draft generation');
    }

    // Check if API key is available
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error('Anthropic API key not configured');
    }

    const defaultPrompt = `Create a compelling chapter for a community history book using these sources. You'll receive interview transcripts, documents, and web articles. Focus on common themes, interesting anecdotes, and the human stories that emerge. Structure it as a narrative chapter with proper flow and transitions.`;

    const prompt = customPrompt || defaultPrompt;

    // Process all submissions and fetch URL content
    const processedContent: string[] = [];
    
    for (const submission of submissions) {
      if (submission.transcript && submission.transcript.trim()) {
        // Handle transcripts (audio, documents, text)
        processedContent.push(`
**${submission.file_type?.toUpperCase() || 'CONTENT'}: ${submission.title}**
Contributor: ${submission.contributor_name}
${submission.location ? `Location: ${submission.location}` : ''}
${submission.time_period ? `Time Period: ${submission.time_period}` : ''}

Content:
${submission.transcript}

---`);
      } else if (submission.source_url && submission.source_type === 'weblink') {
        // Handle URLs - fetch content during generation
        try {
          console.log(`Fetching content from URL: ${submission.source_url}`);
          const urlContent = await this.fetchUrlContent(submission.source_url);
          
          processedContent.push(`
**WEB ARTICLE: ${submission.title}**
Source: ${submission.source_url}
Contributor: ${submission.contributor_name}
${submission.location ? `Location: ${submission.location}` : ''}
${submission.time_period ? `Time Period: ${submission.time_period}` : ''}

Article Content:
${urlContent}

---`);
        } catch (error) {
          console.error(`Failed to fetch URL ${submission.source_url}:`, error);
          processedContent.push(`
**WEB ARTICLE: ${submission.title}** 
Source: ${submission.source_url}
Contributor: ${submission.contributor_name}
Note: Could not access this article during chapter generation. Please verify the URL is still accessible.

---`);
        }
      }
    }
    
    const allContentData = processedContent.join('\n');

    // Extract word count target from prompt if specified
    const wordCountMatch = prompt.match(/(\d{1,2}[,]?\d{3,4})\s*word/i);
    const targetWords = wordCountMatch ? parseInt(wordCountMatch[1].replace(',', '')) : null;

    const fullPrompt = `${prompt}

Here are the sources to work with:

${allContentData}

Please create a well-structured chapter that weaves together the stories and themes from these sources. Focus on:
- Finding common themes and connections between all sources (transcripts, documents, web articles)
- Highlighting compelling personal stories and anecdotes  
- Creating smooth narrative flow with proper transitions
- Maintaining the authentic voice and character of the contributors
- Incorporating relevant information from web articles to provide context
- Organizing the content into coherent sections with good pacing

${targetWords ? `TARGET LENGTH: Aim for approximately ${targetWords.toLocaleString()} words. To achieve this length:
- Develop each key moment with detailed narrative and dialogue
- Include multiple perspectives and voices from the sources
- Expand on the emotional and historical significance of events  
- Use rich descriptions of settings, atmosphere, and character reactions
- Draw extensively from the provided transcript and article content
- Structure with multiple sections/chapters if needed for comprehensive coverage

` : ''}Return only the chapter content, formatted as readable prose.`;

    try {
      const message = await anthropic.messages.create({
        max_tokens: 16000,
        messages: [{ role: 'user', content: fullPrompt }],
        model: DEFAULT_MODEL_STR,
      });

      const content = message.content[0];
      if (content.type === 'text') {
        return content.text;
      } else {
        throw new Error('Unexpected response format from Anthropic');
      }
    } catch (error) {
      console.error('Anthropic API error:', error);
      throw new Error(`Failed to generate draft: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async generateDraftWithParameters(submissions: Submission[], parameters: {
    customPrompt?: string,
    targetLength?: string,
    writingStyle?: string,
    tone?: string
  }): Promise<string> {
    if (!submissions.length) {
      throw new Error('No submissions provided for draft generation');
    }

    // Check if API key is available
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error('Anthropic API key not configured');
    }

    // Build structured prompt based on parameters
    const lengthMap = {
      'short': { words: '1,500-2,000', description: 'concise but complete narrative' },
      'medium': { words: '3,500-4,000', description: 'detailed storytelling with rich context' },
      'long': { words: '5,500-6,500', description: 'comprehensive exploration with multiple perspectives' },
      'very-long': { words: '8,000+', description: 'in-depth, multi-section narrative with extensive detail' }
    };

    const styleMap = {
      'narrative': 'flowing narrative story with vivid scenes and character development',
      'conversational': 'natural, engaging tone as if telling a story to friends',
      'formal': 'structured, academic style with proper documentation',
      'journalistic': 'factual reporting style with clear information hierarchy',
      'evocative': 'literary and atmospheric with rich descriptions and emotional depth'
    };

    const toneMap = {
      'celebratory': 'joyful and triumphant, highlighting achievements and positive moments',
      'nostalgic': 'warm and reflective, capturing the passage of time and memory',
      'dramatic': 'compelling and intense, emphasizing conflict and resolution',
      'factual': 'objective and informative, focusing on accurate information',
      'emotional': 'heartfelt and moving, drawing out personal connections',
      'humorous': 'light and entertaining, finding joy and humor in events'
    };

    const targetLength = parameters.targetLength || 'medium';
    const writingStyle = parameters.writingStyle || 'narrative';
    const tone = parameters.tone || 'celebratory';

    const lengthInfo = lengthMap[targetLength as keyof typeof lengthMap];
    const styleInfo = styleMap[writingStyle as keyof typeof styleMap];
    const toneInfo = toneMap[tone as keyof typeof toneMap];

    const basePrompt = `Create a compelling chapter for a community history book using the provided sources. 

TARGET LENGTH: ${lengthInfo.words} words - ${lengthInfo.description}
WRITING STYLE: ${styleInfo}
TONE: ${toneInfo}

${parameters.customPrompt ? `ADDITIONAL INSTRUCTIONS: ${parameters.customPrompt}\n` : ''}`;

    // Process all submissions and fetch URL content (same logic as original method)
    const processedContent: string[] = [];
    
    for (const submission of submissions) {
      if (submission.extracted_text && submission.extracted_text.trim()) {
        // Handle text content (transcripts, documents, etc.)
        processedContent.push(`
**${submission.content_type?.toUpperCase() || 'CONTENT'}: ${submission.title}**
Contributor: ${submission.contributor_name}
${submission.location ? `Location: ${submission.location}` : ''}
${submission.time_period ? `Time Period: ${submission.time_period}` : ''}

Content:
${submission.extracted_text}

---`);
      } else if (submission.source_url && (submission.content_type === 'url' || submission.source_type === 'weblink')) {
        // Handle URLs - fetch content during generation
        try {
          console.log(`Fetching content from URL: ${submission.source_url}`);
          const urlContent = await this.fetchUrlContent(submission.source_url);
          
          processedContent.push(`
**WEB ARTICLE: ${submission.title}**
Source: ${submission.source_url}
Contributor: ${submission.contributor_name}
${submission.location ? `Location: ${submission.location}` : ''}
${submission.time_period ? `Time Period: ${submission.time_period}` : ''}

Article Content:
${urlContent}

---`);
        } catch (error) {
          console.error(`Failed to fetch URL ${submission.source_url}:`, error);
          processedContent.push(`
**WEB ARTICLE: ${submission.title}** 
Source: ${submission.source_url}
Contributor: ${submission.contributor_name}
Note: Could not access this article during chapter generation. Please verify the URL is still accessible.

---`);
        }
      }
    }
    
    const allContentData = processedContent.join('\n');

    const fullPrompt = `${basePrompt}

Here are the sources to work with:

${allContentData}

Please create a well-structured chapter that weaves together the stories and themes from these sources. Focus on:
- Finding common themes and connections between all sources (transcripts, documents, web articles)
- Highlighting compelling personal stories and anecdotes  
- Creating smooth narrative flow with proper transitions
- Maintaining the authentic voice and character of the contributors
- Incorporating relevant information from web articles to provide context
- Organizing the content into coherent sections with good pacing
- Achieving the target word count through detailed development and rich descriptions
- Using multiple perspectives and voices from the sources
- Expanding on the emotional and historical significance of events

Return only the chapter content, formatted as readable prose.`;

    try {
      const message = await anthropic.messages.create({
        max_tokens: 16000,
        messages: [{ role: 'user', content: fullPrompt }],
        model: DEFAULT_MODEL_STR,
      });

      const content = message.content[0];
      if (content.type === 'text') {
        return content.text;
      } else {
        throw new Error('Unexpected response format from Anthropic');
      }
    } catch (error) {
      console.error('Anthropic API error:', error);
      throw new Error(`Failed to generate draft: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Fetch and extract text content from a URL for Claude to process
   */
  private async fetchUrlContent(url: string): Promise<string> {
    try {
      console.log(`Fetching content from: ${url}`);
      
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'ClubHistory-Bot/1.0 (Community History Archive)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'Cache-Control': 'no-cache',
        },
        signal: AbortSignal.timeout(15000) // 15 second timeout
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const html = await response.text();
      
      // Extract meaningful content using basic HTML parsing
      const textContent = this.extractTextFromHTML(html, url);
      
      if (!textContent || textContent.length < 100) {
        throw new Error('Insufficient content extracted from page');
      }

      return textContent;
      
    } catch (error) {
      console.error(`Failed to fetch URL content: ${url}`, error);
      throw error;
    }
  }

  /**
   * Extract meaningful text content from HTML
   */
  private extractTextFromHTML(html: string, url: string): string {
    try {
      // Simple HTML content extraction (basic approach)
      // Remove script and style tags
      let content = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
      content = content.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
      
      // Remove HTML tags and decode entities
      content = content.replace(/<[^>]*>/g, ' ');
      content = content.replace(/&nbsp;/g, ' ');
      content = content.replace(/&amp;/g, '&');
      content = content.replace(/&lt;/g, '<');
      content = content.replace(/&gt;/g, '>');
      content = content.replace(/&quot;/g, '"');
      content = content.replace(/&#39;/g, "'");
      
      // Clean up whitespace
      content = content.replace(/\s+/g, ' ').trim();
      
      // Limit content length for API efficiency (Claude has token limits)
      const maxLength = 8000; // Reasonable limit for article content
      if (content.length > maxLength) {
        content = content.substring(0, maxLength) + '... [Content truncated for processing]';
      }
      
      return content;
      
    } catch (error) {
      console.error('HTML parsing error:', error);
      return `[Could not parse content from ${url}]`;
    }
  }

  async improveExistingDraftWithSources(currentContent: string, originalSources: any[], improvementInstructions: string): Promise<string> {
    // Process original sources for context (same logic as generateDraft)
    const processedContent: string[] = [];
    
    for (const submission of originalSources) {
      if (submission.extracted_text && submission.extracted_text.trim()) {
        // Handle text content (transcripts, documents, etc.)
        processedContent.push(`
**${submission.content_type?.toUpperCase() || 'CONTENT'}: ${submission.title}**
Contributor: ${submission.contributor_name}
${submission.location ? `Location: ${submission.location}` : ''}
${submission.time_period ? `Time Period: ${submission.time_period}` : ''}

Content:
${submission.extracted_text}

---`);
      } else if (submission.source_url && (submission.content_type === 'url' || submission.source_type === 'weblink')) {
        // Handle URLs - fetch content during refinement
        try {
          console.log(`Fetching content from URL for refinement: ${submission.source_url}`);
          const urlContent = await this.fetchUrlContent(submission.source_url);
          
          processedContent.push(`
**WEB ARTICLE: ${submission.title}**
Source: ${submission.source_url}
Contributor: ${submission.contributor_name}
${submission.location ? `Location: ${submission.location}` : ''}
${submission.time_period ? `Time Period: ${submission.time_period}` : ''}

Article Content:
${urlContent}

---`);
        } catch (error) {
          console.error(`Failed to fetch URL during refinement ${submission.source_url}:`, error);
          processedContent.push(`
**WEB ARTICLE: ${submission.title}** 
Source: ${submission.source_url}
Contributor: ${submission.contributor_name}
Note: Could not access this article during refinement. Using information already in the chapter.

---`);
        }
      }
    }

    const allSourcesData = processedContent.join('\n');

    const prompt = `Please improve the following chapter content based on these instructions: ${improvementInstructions}

CURRENT CHAPTER CONTENT:
${currentContent}

ORIGINAL SOURCES (for reference and additional details):
${allSourcesData}

INSTRUCTIONS:
- Apply the requested improvements to the existing chapter
- You can draw on details from the original sources that weren't fully utilized before
- Maintain the overall narrative structure but enhance as requested
- Incorporate additional quotes, anecdotes, or context from sources if relevant to the improvements
- Return only the improved chapter content

Please return the improved version:`;

    try {
      const message = await anthropic.messages.create({
        max_tokens: 16000,
        messages: [{ role: 'user', content: prompt }],
        model: DEFAULT_MODEL_STR,
      });

      const content = message.content[0];
      if (content.type === 'text') {
        return content.text;
      } else {
        throw new Error('Unexpected response format from Anthropic');
      }
    } catch (error) {
      console.error('Anthropic API error:', error);
      throw new Error(`Failed to improve draft: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Keep the old method for backward compatibility
  async improveExistingDraft(currentContent: string, improvementInstructions: string): Promise<string> {
    const prompt = `Please improve the following chapter content based on these instructions: ${improvementInstructions}

Current chapter content:
${currentContent}

Please return the improved version, maintaining the overall structure but incorporating the requested changes. Return only the improved chapter content.`;

    try {
      const message = await anthropic.messages.create({
        max_tokens: 16000,
        messages: [{ role: 'user', content: prompt }],
        model: DEFAULT_MODEL_STR,
      });

      const content = message.content[0];
      if (content.type === 'text') {
        return content.text;
      } else {
        throw new Error('Unexpected response format from Anthropic');
      }
    } catch (error) {
      console.error('Anthropic API error:', error);
      throw new Error(`Failed to improve draft: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

export const anthropicService = new AnthropicService();