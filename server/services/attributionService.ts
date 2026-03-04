import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface AttributionMetadata {
  detectedText?: string;
  potentialAuthor?: string;
  potentialDate?: string;
  potentialLocation?: string;
  documentType?: 'letter' | 'newspaper' | 'photograph' | 'certificate' | 'diary' | 'book' | 'article' | 'unknown';
  historicalPeriod?: string;
  subjects?: string[];
  landmark?: string;
  confidence: number;
  extractedInfo: {
    names?: string[];
    dates?: string[];
    locations?: string[];
    organizations?: string[];
  };
}

export class AttributionService {
  /**
   * Analyze image content to extract attribution metadata
   */
  async analyzeImage(imageBuffer: Buffer, filename: string): Promise<AttributionMetadata> {
    try {
      const base64Image = imageBuffer.toString('base64');
      
      const response = await openai.chat.completions.create({
        model: 'gpt-4o', // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: 'system',
            content: `You are an expert in historical document and photograph analysis. Analyze images to extract attribution metadata including potential authors, dates, locations, and other identifying information. Focus on:
            
            1. Any visible text, signatures, stamps, or watermarks
            2. Visual clues about time period (clothing, architecture, vehicles, etc.)
            3. Geographic landmarks or location indicators
            4. People, organizations, or institutions mentioned
            5. Document type identification
            6. Historical context and significance
            
            Respond with structured JSON containing your findings and confidence levels.`
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Analyze this image for attribution metadata. Extract any text, identify potential authors, dates, locations, and provide context about what this image contains. Return your analysis as JSON.'
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/jpeg;base64,${base64Image}`
                }
              }
            ]
          }
        ],
        response_format: { type: 'json_object' },
        max_tokens: 1500,
      });

      const analysis = JSON.parse(response.choices[0].message.content || '{}');
      
      return this.parseAnalysisResult(analysis, filename);
    } catch (error) {
      console.error('Error analyzing image for attribution:', error);
      return {
        confidence: 0,
        extractedInfo: {},
        documentType: 'unknown'
      };
    }
  }

  /**
   * Analyze document text content for attribution clues
   */
  async analyzeDocument(content: string, filename: string): Promise<AttributionMetadata> {
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o', // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: 'system',
            content: `You are an expert in historical document analysis and attribution. Analyze document text to identify:
            
            1. Potential authors or signatories
            2. Creation dates or time periods
            3. Geographic locations mentioned
            4. Historical context and significance
            5. Document type and purpose
            6. Organizations, institutions, or groups involved
            7. Named individuals and their relationships
            
            Extract structured information that could help with historical attribution and provenance.`
          },
          {
            role: 'user',
            content: `Analyze this document content for attribution metadata:

            "${content}"
            
            Filename: ${filename}
            
            Extract any information that could help identify the author, date, location, or historical context. Return structured JSON with your findings.`
          }
        ],
        response_format: { type: 'json_object' },
        max_tokens: 1000,
      });

      const analysis = JSON.parse(response.choices[0].message.content || '{}');
      
      return this.parseAnalysisResult(analysis, filename);
    } catch (error) {
      console.error('Error analyzing document for attribution:', error);
      return {
        confidence: 0,
        extractedInfo: {},
        documentType: 'unknown'
      };
    }
  }

  /**
   * Parse and structure the AI analysis result
   */
  private parseAnalysisResult(analysis: any, filename: string): AttributionMetadata {
    return {
      detectedText: analysis.detectedText || analysis.text || undefined,
      potentialAuthor: analysis.potentialAuthor || analysis.author || analysis.creator || undefined,
      potentialDate: analysis.potentialDate || analysis.date || analysis.timeperiod || undefined,
      potentialLocation: analysis.potentialLocation || analysis.location || analysis.place || undefined,
      documentType: this.classifyDocumentType(analysis.documentType || analysis.type || filename),
      historicalPeriod: analysis.historicalPeriod || analysis.era || undefined,
      subjects: analysis.subjects || analysis.topics || analysis.keywords || [],
      landmark: analysis.landmark || analysis.monument || undefined,
      confidence: analysis.confidence || this.calculateConfidence(analysis),
      extractedInfo: {
        names: analysis.names || analysis.people || analysis.individuals || [],
        dates: analysis.dates || analysis.timestamps || [],
        locations: analysis.locations || analysis.places || analysis.geography || [],
        organizations: analysis.organizations || analysis.institutions || analysis.groups || [],
      }
    };
  }

  /**
   * Classify document type based on analysis and filename
   */
  private classifyDocumentType(typeHint: string): AttributionMetadata['documentType'] {
    if (!typeHint) return 'unknown';
    
    const type = typeHint.toLowerCase();
    
    if (type.includes('letter') || type.includes('correspondence')) return 'letter';
    if (type.includes('newspaper') || type.includes('news') || type.includes('article')) return 'newspaper';
    if (type.includes('photo') || type.includes('image') || type.includes('picture')) return 'photograph';
    if (type.includes('certificate') || type.includes('diploma') || type.includes('award')) return 'certificate';
    if (type.includes('diary') || type.includes('journal') || type.includes('personal')) return 'diary';
    if (type.includes('book') || type.includes('publication') || type.includes('manuscript')) return 'book';
    if (type.includes('article') || type.includes('essay') || type.includes('report')) return 'article';
    
    return 'unknown';
  }

  /**
   * Calculate confidence score based on available information
   */
  private calculateConfidence(analysis: any): number {
    let score = 0;
    
    // Text detection adds confidence
    if (analysis.detectedText || analysis.text) score += 20;
    
    // Author information adds significant confidence
    if (analysis.potentialAuthor || analysis.author) score += 30;
    
    // Date information is valuable
    if (analysis.potentialDate || analysis.date) score += 25;
    
    // Location helps with context
    if (analysis.potentialLocation || analysis.location) score += 15;
    
    // Multiple extracted entities increase confidence
    const entities = [
      ...(analysis.names || []),
      ...(analysis.dates || []),
      ...(analysis.locations || []),
      ...(analysis.organizations || [])
    ];
    
    if (entities.length > 0) score += Math.min(10, entities.length * 2);
    
    return Math.min(100, score);
  }

  /**
   * Generate a human-readable attribution summary
   */
  generateAttributionSummary(metadata: AttributionMetadata): string {
    const parts: string[] = [];
    
    if (metadata.potentialAuthor) {
      parts.push(`Possible author: ${metadata.potentialAuthor}`);
    }
    
    if (metadata.potentialDate) {
      parts.push(`Estimated date: ${metadata.potentialDate}`);
    }
    
    if (metadata.potentialLocation) {
      parts.push(`Location: ${metadata.potentialLocation}`);
    }
    
    if (metadata.documentType && metadata.documentType !== 'unknown') {
      parts.push(`Type: ${metadata.documentType}`);
    }
    
    if (metadata.extractedInfo.names && metadata.extractedInfo.names.length > 0) {
      parts.push(`People mentioned: ${metadata.extractedInfo.names.slice(0, 3).join(', ')}`);
    }
    
    if (parts.length === 0) {
      return `No attribution information detected (confidence: ${metadata.confidence}%)`;
    }
    
    return `${parts.join(' • ')} (confidence: ${metadata.confidence}%)`;
  }
}

export const attributionService = new AttributionService();