import ytdl from 'ytdl-core';
import { ObjectStorageService } from '../objectStorage.js';

interface YouTubeExtraction {
  success: boolean;
  audioPath?: string;
  title: string;
  description?: string;
  duration?: string;
  uploader?: string;
  uploadDate?: string;
  error?: string;
}

export class YouTubeService {
  private objectStorage: ObjectStorageService;

  constructor() {
    this.objectStorage = new ObjectStorageService();
  }

  /**
   * Check if a URL is a YouTube URL
   */
  isYouTubeUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return ytdl.validateURL(url) && 
             (urlObj.hostname.includes('youtube.com') || 
              urlObj.hostname.includes('youtu.be'));
    } catch {
      return false;
    }
  }

  /**
   * Extract audio from YouTube video and upload to object storage
   */
  async extractAudio(youtubeUrl: string): Promise<YouTubeExtraction> {
    try {
      console.log('Starting YouTube audio extraction for:', youtubeUrl);

      // Validate YouTube URL
      if (!ytdl.validateURL(youtubeUrl)) {
        return {
          success: false,
          title: 'Invalid YouTube URL',
          error: 'The provided URL is not a valid YouTube video'
        };
      }

      // Get video info first
      const info = await ytdl.getInfo(youtubeUrl);
      const videoDetails = info.videoDetails;

      console.log('YouTube video info:', {
        title: videoDetails.title,
        duration: videoDetails.lengthSeconds,
        uploader: videoDetails.author?.name
      });

      // Check video duration (limit to reasonable length - 2 hours max)
      const durationMinutes = parseInt(videoDetails.lengthSeconds) / 60;
      if (durationMinutes > 120) {
        return {
          success: false,
          title: videoDetails.title,
          error: `Video is too long (${Math.round(durationMinutes)} minutes). Please use videos under 2 hours.`
        };
      }

      // Get the best audio quality stream
      const audioStream = ytdl(youtubeUrl, {
        quality: 'highestaudio',
        filter: 'audioonly',
        requestOptions: {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
          }
        }
      });

      // Generate filename for audio
      const sanitizedTitle = videoDetails.title
        .replace(/[^a-zA-Z0-9\s\-_]/g, '')
        .replace(/\s+/g, '-')
        .toLowerCase()
        .substring(0, 50);
      
      const fileName = `youtube-${sanitizedTitle}-${Date.now()}.m4a`;

      console.log('Uploading YouTube audio to object storage...');

      // Get upload URL from object storage
      const uploadUrl = await this.objectStorage.getObjectEntityUploadURL();
      
      // Convert stream to buffer for upload
      const chunks: Buffer[] = [];
      
      return new Promise((resolve, reject) => {
        audioStream.on('data', (chunk) => {
          chunks.push(chunk);
        });

        audioStream.on('end', async () => {
          try {
            const audioBuffer = Buffer.concat(chunks);
            console.log(`YouTube audio buffer created: ${audioBuffer.length} bytes`);

            // Upload to object storage
            const uploadResponse = await fetch(uploadUrl, {
              method: 'PUT',
              body: audioBuffer,
              headers: {
                'Content-Type': 'audio/mp4',
              }
            });

            if (!uploadResponse.ok) {
              throw new Error('Failed to upload audio to object storage');
            }

            // Extract object path from upload URL
            const urlObj = new URL(uploadUrl);
            const objectPath = urlObj.pathname.replace(/.*\.private\//, '/objects/');

            console.log('YouTube audio uploaded successfully:', objectPath);

            resolve({
              success: true,
              audioPath: objectPath,
              title: videoDetails.title,
              description: videoDetails.description?.substring(0, 500) + ((videoDetails.description?.length || 0) > 500 ? '...' : ''),
              duration: this.formatDuration(parseInt(videoDetails.lengthSeconds)),
              uploader: videoDetails.author?.name || 'Unknown',
              uploadDate: videoDetails.uploadDate || 'Unknown'
            });
          } catch (uploadError) {
            console.error('YouTube upload error:', uploadError);
            reject({
              success: false,
              title: videoDetails.title,
              error: 'Failed to upload extracted audio'
            });
          }
        });

        audioStream.on('error', (error) => {
          console.error('YouTube stream error:', error);
          const errorMessage = this.getYouTubeErrorMessage(error);
          reject({
            success: false,
            title: 'Unknown',
            error: errorMessage
          });
        });
      });

    } catch (error) {
      console.error('YouTube extraction error:', error);
      const errorMessage = this.getYouTubeErrorMessage(error);
      return {
        success: false,
        title: 'Extraction Failed',
        error: errorMessage
      };
    }
  }

  /**
   * Get user-friendly error message for YouTube-specific errors
   */
  private getYouTubeErrorMessage(error: any): string {
    const errorStr = error?.message || error?.toString() || '';
    
    // Check for specific status codes
    if (error?.statusCode === 410 || errorStr.includes('Status code: 410')) {
      return '🚫 This YouTube video is no longer available (it may have been deleted or made private by the creator).';
    }
    
    if (error?.statusCode === 403 || errorStr.includes('Status code: 403')) {
      return '🔒 This YouTube video is private or restricted. Please check if the video is publicly accessible.';
    }
    
    if (error?.statusCode === 404 || errorStr.includes('Status code: 404')) {
      return '❌ YouTube video not found. Please check that the URL is correct.';
    }
    
    if (errorStr.includes('age')) {
      return '🔞 This video is age-restricted and cannot be processed automatically. Try finding an alternative source.';
    }
    
    if (errorStr.includes('region') || errorStr.includes('country')) {
      return '🌍 This video is not available in your region. Try finding an alternative source or check if the content exists elsewhere.';
    }
    
    if (errorStr.includes('private') || errorStr.includes('unavailable')) {
      return '🔒 This video is private or unavailable. The creator may have restricted access.';
    }
    
    if (errorStr.includes('copyright') || errorStr.includes('blocked')) {
      return '⚖️ This video may be blocked due to copyright restrictions.';
    }
    
    // Default YouTube error message
    return `📺 YouTube import failed: ${errorStr.substring(0, 100)}${errorStr.length > 100 ? '...' : ''}. Try copying the content manually or finding it on a different platform.`;
  }

  /**
   * Format duration from seconds to readable format
   */
  private formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    } else {
      return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
  }

  /**
   * Extract text content from web page using multiple fallback methods
   */
  async extractWebContent(url: string): Promise<{ success: boolean; title: string; content?: string; error?: string }> {
    console.log(`Attempting to extract content from: ${url}`);
    
    // Try Method 1: Direct fetch with browser-like headers
    const directResult = await this.tryDirectFetch(url);
    if (directResult.success) {
      return directResult;
    }

    // Try Method 2: Browser simulation (for blocked sites)
    console.log('Direct fetch failed, trying browser simulation...');
    const browserResult = await this.tryBrowserSimulation(url);
    if (browserResult.success) {
      return browserResult;
    }

    // Try Method 3: Alternative endpoints and cached versions
    console.log('Browser simulation failed, trying alternative sources...');
    const alternativeResult = await this.tryAlternativeSources(url);
    if (alternativeResult.success) {
      return alternativeResult;
    }

    // All methods failed
    return {
      success: false,
      title: 'Content Extraction Failed',
      error: `Unable to access this website using multiple methods. The site appears to have strong anti-bot protection. Try: 1) Copy/paste the content manually, 2) Look for a PDF version, 3) Check if the content exists on a different site.`
    };
  }

  /**
   * Method 1: Direct fetch with browser-like headers
   */
  private async tryDirectFetch(url: string): Promise<{ success: boolean; title: string; content?: string; error?: string }> {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
          'Sec-Ch-Ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
          'Sec-Ch-Ua-Mobile': '?0',
          'Sec-Ch-Ua-Platform': '"Windows"',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
          'Sec-Fetch-User': '?1',
          'Upgrade-Insecure-Requests': '1',
        },
        signal: AbortSignal.timeout(15000)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const html = await response.text();
      return this.extractContentFromHTML(html, url);
      
    } catch (error) {
      console.error('Direct fetch failed:', error);
      return {
        success: false,
        title: 'Direct Fetch Failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Method 2: Browser simulation using headless browser
   */
  private async tryBrowserSimulation(url: string): Promise<{ success: boolean; title: string; content?: string; error?: string }> {
    try {
      // Try to use jsdom as a lightweight browser simulation first
      const { JSDOM } = await import('jsdom');
      
      // Create a virtual browser environment
      const dom = await JSDOM.fromURL(url, {
        resources: 'usable',
        runScripts: 'outside-only',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      });

      // Wait a bit for any dynamic content to load
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const html = dom.serialize();
      dom.window.close();

      return this.extractContentFromHTML(html, url);
      
    } catch (error) {
      console.error('Browser simulation failed:', error);
      return {
        success: false,
        title: 'Browser Simulation Failed',
        error: error instanceof Error ? error.message : 'Browser simulation error'
      };
    }
  }

  /**
   * Method 3: Try alternative sources and cached versions
   */
  private async tryAlternativeSources(url: string): Promise<{ success: boolean; title: string; content?: string; error?: string }> {
    try {
      const urlObj = new URL(url);
      const alternatives = [
        // Try archive.org cached version
        `https://web.archive.org/web/newest/${url}`,
        // Try Google cache (if it exists)
        `https://webcache.googleusercontent.com/search?q=cache:${encodeURIComponent(url)}`,
      ];

      for (const altUrl of alternatives) {
        try {
          console.log(`Trying alternative source: ${altUrl}`);
          const response = await fetch(altUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; ClubHistoryBot/1.0)',
            },
            signal: AbortSignal.timeout(10000)
          });

          if (response.ok) {
            const html = await response.text();
            const result = await this.extractContentFromHTML(html, url);
            if (result.success && result.content && result.content.length > 100) {
              return result;
            }
          }
        } catch (error) {
          console.log(`Alternative source failed: ${altUrl}`, error);
          continue;
        }
      }

      throw new Error('No alternative sources worked');
      
    } catch (error) {
      console.error('Alternative sources failed:', error);
      return {
        success: false,
        title: 'Alternative Sources Failed',
        error: 'Could not find cached or alternative versions of this content'
      };
    }
  }

  /**
   * Extract content from HTML using cheerio
   */
  private async extractContentFromHTML(html: string, originalUrl: string): Promise<{ success: boolean; title: string; content?: string; error?: string }> {
    try {
      const cheerio = await import('cheerio');
      const $ = cheerio.load(html);
      
      // Remove unwanted elements
      $('script, style, nav, header, footer, aside, .advertisement, .ads, .sidebar, .menu, .navigation, .comments').remove();
      
      // Extract title with fallbacks
      let title = $('title').text().trim();
      if (!title) title = $('h1').first().text().trim();
      if (!title) title = $('meta[property="og:title"]').attr('content')?.trim() || '';
      if (!title) title = 'Web Import';
      
      // Extract main content with improved selectors
      let content = '';
      const contentSelectors = [
        'main',
        'article', 
        '[role="main"]',
        '.content',
        '.post-content',
        '.entry-content',
        '.article-content',
        '.story-body',
        '.post-body',
        '#content',
        '.main-content'
      ];

      for (const selector of contentSelectors) {
        const element = $(selector);
        if (element.length > 0) {
          content = element.text().trim();
          if (content.length > 200) break; // Found substantial content
        }
      }

      // Fallback to body if no specific content area found
      if (!content || content.length < 200) {
        content = $('body').text().trim();
      }

      // Clean up the content
      content = content
        .replace(/\s+/g, ' ')
        .replace(/\n\s*\n/g, '\n')
        .trim()
        .substring(0, 10000); // Increased limit to 10k characters

      if (!content || content.length < 100) {
        throw new Error('Insufficient content extracted from page');
      }

      return {
        success: true,
        title: title.substring(0, 200), // Limit title length
        content
      };
      
    } catch (error) {
      console.error('HTML content extraction error:', error);
      return {
        success: false,
        title: 'Content Extraction Error',
        error: error instanceof Error ? error.message : 'Failed to parse HTML content'
      };
    }
  }
}