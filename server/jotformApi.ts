import fetch from 'node-fetch';

const JOTFORM_API_BASE = 'https://api.jotform.com';
const API_KEY = process.env.JOTFORM_API_KEY;

if (!API_KEY) {
  console.warn('⚠️  JOTFORM_API_KEY not set - Jotform import will not work');
}

export interface JotformSubmission {
  id: string;
  form_id: string;
  ip: string;
  created_at: string;
  updated_at: string;
  status: string;
  answers: Record<string, JotformAnswer>;
}

export interface JotformAnswer {
  name: string;
  text?: string;
  answer?: string;
  type: string;
  prettyFormat?: string;
  cfname?: string;
  cflname?: string;
  // File upload fields
  url?: string;
  filename?: string;
  size?: string;
}

export interface JotformApiResponse {
  responseCode: number;
  message: string;
  content: JotformSubmission[];
  limit?: number;
  offset?: number;
  'result-set'?: {
    limit: number;
    offset: number;
    count: number;
  };
}

/**
 * Fetch submissions from a Jotform form
 * @param formId - The Jotform form ID (e.g., "241234567890123")
 * @param options - Optional parameters for pagination and filtering
 * @returns Array of submissions
 */
export async function fetchFormSubmissions(
  formId: string,
  options: {
    offset?: number;
    limit?: number;
    orderby?: string;
  } = {}
): Promise<JotformSubmission[]> {
  if (!API_KEY) {
    throw new Error('JOTFORM_API_KEY environment variable is not set');
  }

  const { offset = 0, limit = 1000, orderby = 'created_at' } = options;

  const url = new URL(`${JOTFORM_API_BASE}/form/${formId}/submissions`);
  url.searchParams.append('apiKey', API_KEY);
  url.searchParams.append('offset', offset.toString());
  url.searchParams.append('limit', limit.toString());
  url.searchParams.append('orderby', orderby);

  console.log(`📡 Fetching Jotform submissions for form ${formId} (offset: ${offset}, limit: ${limit})`);

  try {
    const response = await fetch(url.toString());

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Jotform API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const data = await response.json() as JotformApiResponse;

    if (data.responseCode !== 200) {
      throw new Error(`Jotform API returned error code ${data.responseCode}: ${data.message}`);
    }

    console.log(`✓ Retrieved ${data.content.length} submissions from Jotform`);
    return data.content;
  } catch (error) {
    console.error('❌ Error fetching Jotform submissions:', error);
    throw error;
  }
}

/**
 * Get all submissions from a form (handles pagination automatically)
 * @param formId - The Jotform form ID
 * @returns Array of all submissions
 */
export async function fetchAllFormSubmissions(formId: string): Promise<JotformSubmission[]> {
  const allSubmissions: JotformSubmission[] = [];
  let offset = 0;
  const limit = 1000; // Maximum allowed by Jotform API
  let hasMore = true;

  while (hasMore) {
    const batch = await fetchFormSubmissions(formId, { offset, limit });
    allSubmissions.push(...batch);

    if (batch.length < limit) {
      hasMore = false; // Last page
    } else {
      offset += limit;
    }
  }

  console.log(`✓ Fetched total of ${allSubmissions.length} submissions from form ${formId}`);
  return allSubmissions;
}
