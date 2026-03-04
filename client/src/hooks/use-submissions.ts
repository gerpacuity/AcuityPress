import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

export interface Submission {
  id: string;
  title: string;
  contributor_name: string;
  credit_name: string;
  time_period?: string;
  location?: string;
  notes?: string;
  status: string;
  audio_file_path?: string;
  transcription?: string;
  chapter_draft?: string;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: string;
  submission_id: string;
  paragraph_index: number;
  content: string;
  type: string;
  created_at: string;
}

export function useSubmissions() {
  return useQuery({
    queryKey: ['/api/submissions'],
    queryFn: async () => {
      const response = await fetch('/api/submissions');
      if (!response.ok) throw new Error('Failed to fetch submissions');
      const data = await response.json();
      return data;
    },
    refetchInterval: 5000, // Poll every 5 seconds for status updates
  });
}

export function useSubmission(id: string) {
  return useQuery({
    queryKey: ['/api/submissions', id],
    queryFn: async () => {
      const response = await fetch(`/api/submissions/${id}`);
      if (!response.ok) throw new Error('Failed to fetch submission');
      return response.json();
    },
    enabled: !!id
  });
}

export function useCreateSubmission() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: any): Promise<Submission> => {
      const response = await apiRequest('POST', '/api/submissions', data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/submissions'] });
    }
  });
}

export function useUploadUrl() {
  return useMutation({
    mutationFn: async (data: { fileName: string; fileType?: string }): Promise<{ uploadUrl: string }> => {
      console.log('Making upload URL request:', data);
      const response = await apiRequest('POST', '/api/upload/url', data);
      const result = await response.json();
      console.log('Upload URL API response:', result);
      return result;
    }
  });
}

export function useCreateComment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ submissionId, ...data }: { 
      submissionId: string; 
      paragraph_index: number; 
      content: string; 
      type?: string;
      userEmail: string;
    }) => {
      return apiRequest('POST', `/api/submissions/${submissionId}/comments`, data);
    },
    onSuccess: (_, { submissionId }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/submissions', submissionId] });
    }
  });
}

// Legacy hooks for chapter-based review workflow (now using submissions)
export function useChapters() {
  return useSubmissions();
}

export function useChapter(id: string) {
  return useSubmission(id);
}

export function useCreateItem() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: { kind: string; payload: any }) => {
      return apiRequest('POST', '/api/items', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/submissions'] });
    }
  });
}

export function useUpdateChapterStatus() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ chapterId, status }: { chapterId: string; status: string }) => {
      return apiRequest('PUT', `/api/submissions/${chapterId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/submissions'] });
    }
  });
}