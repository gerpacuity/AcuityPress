/**
 * Jotform Field Detection Utilities
 * 
 * These functions detect form fields by structure and pattern rather than field IDs,
 * making the integration resilient to different Jotform form configurations.
 */

interface JotformData {
  [key: string]: any;
}

interface ExtractedFormData {
  name: {
    first: string;
    last: string;
    full: string;
  } | null;
  email: string | null;
  phone: string | null;
  description: string | null;
  files: string[];
}

/**
 * Find a field by its structure (e.g., objects with specific properties)
 */
function findByStructure<T>(
  data: JotformData,
  matcher: (value: any) => boolean
): T | null {
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'object' && value !== null && matcher(value)) {
      return value as T;
    }
  }
  return null;
}

/**
 * Find a field by pattern matching (e.g., email regex)
 */
function findByPattern(
  data: JotformData,
  pattern: RegExp
): string | null {
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string' && pattern.test(value)) {
      return value;
    }
  }
  return null;
}

/**
 * Find text fields that aren't emails, URLs, or other special types
 */
function findTextField(data: JotformData): string | null {
  const emailPattern = /^[^@]+@[^@]+\.[^@]+$/;
  const urlPattern = /^https?:\/\//;
  
  for (const [key, value] of Object.entries(data)) {
    if (
      typeof value === 'string' &&
      value.length > 0 &&
      !emailPattern.test(value) &&
      !urlPattern.test(value) &&
      !key.toLowerCase().includes('email') &&
      !key.toLowerCase().includes('phone') &&
      !key.toLowerCase().includes('url') &&
      value.length > 10 // Assume descriptions are at least 10 chars
    ) {
      return value;
    }
  }
  return null;
}

/**
 * Find file URLs in the data
 * Jotform sends file URLs from their S3 bucket
 */
function findFileUrls(data: JotformData): string[] {
  const fileUrls: string[] = [];
  const filePattern = /^https?:\/\/.*\.(jpg|jpeg|png|gif|webp|pdf|doc|docx|mp3|wav|m4a|ogg|webm|mp4|mov|avi)/i;
  const jotformS3Pattern = /^https:\/\/.*amazonaws\.com\/.*\/.*\.(jpg|jpeg|png|gif|webp|pdf|doc|docx|mp3|wav|m4a|ogg|webm|mp4|mov|avi)/i;
  
  for (const [key, value] of Object.entries(data)) {
    // Single file URL
    if (typeof value === 'string' && (filePattern.test(value) || jotformS3Pattern.test(value))) {
      fileUrls.push(value);
    }
    
    // Array of file URLs (multi-file upload)
    if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === 'string' && (filePattern.test(item) || jotformS3Pattern.test(item))) {
          fileUrls.push(item);
        }
      }
    }
    
    // Object with URL property (some Jotform widgets return objects)
    if (typeof value === 'object' && value !== null && typeof value.url === 'string') {
      if (filePattern.test(value.url) || jotformS3Pattern.test(value.url)) {
        fileUrls.push(value.url);
      }
    }
  }
  
  return fileUrls;
}

/**
 * Extract data from Jotform API submission format (answers object)
 */
export function extractApiSubmissionData(submission: any): ExtractedFormData {
  // Transform Jotform API answers format into flat structure
  const data: JotformData = {};
  
  if (submission.answers) {
    for (const [qid, answer] of Object.entries(submission.answers as Record<string, any>)) {
      // Extract the actual value from answer object
      if (answer.text) {
        data[answer.name || qid] = answer.text;
      } else if (answer.answer) {
        // Some answer types use 'answer' instead of 'text'
        if (typeof answer.answer === 'string') {
          data[answer.name || qid] = answer.answer;
        } else if (typeof answer.answer === 'object') {
          data[answer.name || qid] = answer.answer;
        }
      } else if (answer.cfname && answer.cflname) {
        // Name field (control_fullname)
        data[answer.name || qid] = { first: answer.cfname, last: answer.cflname };
      } else if (answer.prettyFormat) {
        // Phone, address, or other formatted fields
        data[answer.name || qid] = answer.prettyFormat;
      }
    }
  }
  
  return extractFormDataFromObject(data);
}

/**
 * Main extraction function - automatically detects all form fields
 */
export function extractFormData(rawRequest: string): ExtractedFormData {
  const data: JotformData = JSON.parse(rawRequest);
  return extractFormDataFromObject(data);
}

/**
 * Internal function that does the actual field detection
 */
function extractFormDataFromObject(data: JotformData): ExtractedFormData {
  
  // Find name field (object with first/last properties)
  const nameField = findByStructure<{ first: string; last: string }>(
    data,
    (obj) => obj.first !== undefined && obj.last !== undefined
  );
  
  const name = nameField
    ? {
        first: nameField.first || '',
        last: nameField.last || '',
        full: `${nameField.first || ''} ${nameField.last || ''}`.trim()
      }
    : null;
  
  // Find email (string matching email pattern)
  const emailPattern = /^[^@]+@[^@]+\.[^@]+$/;
  const email = findByPattern(data, emailPattern);
  
  // Find phone (object with areaCode/phoneNumber OR string matching phone pattern)
  let phone: string | null = null;
  const phoneObj = findByStructure<{ areaCode?: string; phoneNumber?: string; full?: string }>(
    data,
    (obj) => obj.areaCode !== undefined || obj.phoneNumber !== undefined || obj.full !== undefined
  );
  
  if (phoneObj) {
    phone = phoneObj.full || `${phoneObj.areaCode || ''} ${phoneObj.phoneNumber || ''}`.trim();
  } else {
    // Try to find phone as string
    const phonePattern = /^[\d\s\-\+\(\)]+$/;
    phone = findByPattern(data, phonePattern);
  }
  
  // Find description/notes text field
  const description = findTextField(data);
  
  // Find all file URLs
  const files = findFileUrls(data);
  
  return {
    name,
    email,
    phone,
    description,
    files
  };
}

/**
 * Detect file type from URL
 */
export function detectFileType(fileUrl: string): {
  type: 'audio' | 'image' | 'document' | 'video' | 'unknown';
  mimeType: string | null;
  shouldTranscribe: boolean;
} {
  const ext = fileUrl.split('.').pop()?.toLowerCase() || '';
  
  const audioExts = ['mp3', 'wav', 'm4a', 'ogg', 'webm', 'aac', 'flac'];
  const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'];
  const docExts = ['pdf', 'doc', 'docx', 'txt', 'rtf'];
  const videoExts = ['mp4', 'mov', 'avi', 'wmv', 'flv', 'webm'];
  
  if (audioExts.includes(ext)) {
    return {
      type: 'audio',
      mimeType: `audio/${ext === 'mp3' ? 'mpeg' : ext}`,
      shouldTranscribe: true
    };
  }
  
  if (imageExts.includes(ext)) {
    return {
      type: 'image',
      mimeType: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
      shouldTranscribe: false
    };
  }
  
  if (docExts.includes(ext)) {
    return {
      type: 'document',
      mimeType: ext === 'pdf' ? 'application/pdf' : `application/${ext}`,
      shouldTranscribe: false
    };
  }
  
  if (videoExts.includes(ext)) {
    return {
      type: 'video',
      mimeType: `video/${ext}`,
      shouldTranscribe: false
    };
  }
  
  return {
    type: 'unknown',
    mimeType: null,
    shouldTranscribe: false
  };
}

/**
 * Generate Jotform submission URL for viewing original
 */
export function getJotformSubmissionUrl(submissionId: string): string {
  return `https://www.jotform.com/submission/${submissionId}`;
}

/**
 * Generate a random webhook secret for project
 */
export function generateWebhookSecret(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
