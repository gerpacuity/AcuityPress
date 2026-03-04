// Using native fetch (Node 18+) instead of node-fetch

const GLADIA_API_KEY = process.env.GLADIA_API_KEY;
const GLADIA_BASE_URL = 'https://api.gladia.io/v2';

if (!GLADIA_API_KEY) {
  console.warn('GLADIA_API_KEY not found in environment variables');
}

interface GladiaTranscriptionResponse {
  id: string;
  status: 'queued' | 'processing' | 'done' | 'error';
  result?: {
    transcription: {
      full_transcript: string;
    };
  };
  error?: string;
}

interface GladiaUploadResponse {
  audio_url: string;
}

/**
 * Gladia transcription service - replaces OpenAI Whisper
 * No file size limitations, direct upload without chunking
 */
export class GladiaService {
  private apiKey: string;

  constructor() {
    if (!GLADIA_API_KEY) {
      throw new Error('GLADIA_API_KEY is required');
    }
    this.apiKey = GLADIA_API_KEY;
  }

  /**
   * Upload audio file directly to Gladia
   * @param audioBuffer - Raw audio file buffer
   * @param filename - Original filename for context
   * @returns Upload URL for transcription
   */
  async uploadAudio(audioBuffer: Buffer, filename: string): Promise<string> {
    const formData = new FormData();
    const audioBlob = new Blob([audioBuffer], { type: 'audio/wav' });
    formData.append('audio', audioBlob, filename);

    const response = await fetch(`${GLADIA_BASE_URL}/upload`, {
      method: 'POST',
      headers: {
        'x-gladia-key': this.apiKey,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gladia upload failed (${response.status}): ${errorText}`);
    }

    const result: GladiaUploadResponse = await response.json();
    return result.audio_url;
  }

  /**
   * Start transcription job with uploaded audio URL
   * @param audioUrl - URL from upload step
   * @returns Job ID for polling
   */
  async startTranscription(audioUrl: string): Promise<string> {
    const response = await fetch(`${GLADIA_BASE_URL}/pre-recorded`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-gladia-key': this.apiKey,
      },
      body: JSON.stringify({
        audio_url: audioUrl,
        // Use language detection but disable code switching for English-focused transcription
        detect_language: true,
        enable_code_switching: false,
        // Enable speaker diarization for interviews
        diarization: true,
        diarization_config: {
          min_speakers: 1,
          max_speakers: 5
        }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gladia transcription start failed (${response.status}): ${errorText}`);
    }

    const result: { id: string } = await response.json();
    return result.id;
  }

  /**
   * Check transcription job status and get result
   * @param jobId - Job ID from startTranscription
   * @returns Transcription response with status and result
   */
  async getTranscriptionResult(jobId: string): Promise<GladiaTranscriptionResponse> {
    const response = await fetch(`${GLADIA_BASE_URL}/pre-recorded/${jobId}`, {
      method: 'GET',
      headers: {
        'x-gladia-key': this.apiKey,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gladia status check failed (${response.status}): ${errorText}`);
    }

    return await response.json();
  }

  /**
   * Complete transcription workflow - upload + transcribe + poll for result
   * @param audioBuffer - Raw audio file buffer
   * @param filename - Original filename
   * @returns Final transcript text
   */
  async transcribeAudio(audioBuffer: Buffer, filename: string): Promise<string> {
    console.log(`Starting Gladia transcription for ${filename} (${audioBuffer.length} bytes)`);

    // Step 1: Upload audio
    const audioUrl = await this.uploadAudio(audioBuffer, filename);
    console.log(`Audio uploaded to Gladia: ${audioUrl}`);

    // Step 2: Start transcription
    const jobId = await this.startTranscription(audioUrl);
    console.log(`Transcription job started: ${jobId}`);

    // Step 3: Poll for completion with dynamic timeout based on file size
    let attempts = 0;
    const fileSizeMB = audioBuffer.length / (1024 * 1024);
    
    // Dynamic timeout: minimum 5 minutes, +1 minute per 10MB of audio
    const baseTimeoutMinutes = 5;
    const additionalTimeoutMinutes = Math.ceil(fileSizeMB / 10);
    const totalTimeoutMinutes = baseTimeoutMinutes + additionalTimeoutMinutes;
    const maxAttempts = Math.ceil((totalTimeoutMinutes * 60) / 10); // 10-second intervals
    
    console.log(`File size: ${fileSizeMB.toFixed(1)}MB, timeout: ${totalTimeoutMinutes} minutes (${maxAttempts} attempts)`);
    
    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 10000)); // Wait 10 seconds between checks
      
      const result = await this.getTranscriptionResult(jobId);
      console.log(`Transcription status: ${result.status} (attempt ${attempts + 1}/${maxAttempts})`);

      if (result.status === 'done') {
        if (!result.result?.transcription?.full_transcript) {
          throw new Error('Transcription completed but no transcript returned');
        }
        
        console.log(`Transcription completed successfully for ${filename}`);
        return result.result.transcription.full_transcript;
      }

      if (result.status === 'error') {
        throw new Error(`Gladia transcription failed: ${result.error || 'Unknown error'}`);
      }

      attempts++;
    }

    throw new Error(`Transcription timeout - job ${jobId} did not complete within ${totalTimeoutMinutes} minutes. Large files may need more time to process.`);
  }
}

// Create service instance only when API key is available
let _gladiaService: GladiaService | null = null;

export const gladiaService = {
  get instance(): GladiaService {
    if (!_gladiaService) {
      _gladiaService = new GladiaService();
    }
    return _gladiaService;
  },
  
  // Proxy methods to the instance
  transcribeAudio: (audioBuffer: Buffer, filename: string) => 
    gladiaService.instance.transcribeAudio(audioBuffer, filename),
    
  uploadAudio: (audioBuffer: Buffer, filename: string) => 
    gladiaService.instance.uploadAudio(audioBuffer, filename),
    
  startTranscription: (audioUrl: string) => 
    gladiaService.instance.startTranscription(audioUrl),
    
  getTranscriptionResult: (jobId: string) => 
    gladiaService.instance.getTranscriptionResult(jobId)
};