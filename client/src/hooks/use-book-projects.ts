import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { BookProject, NewBookProject } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

export interface BookProjectWithStats extends BookProject {
  stats?: {
    totalStories: number;
    contributors: number;
    transcribed: number;
    processing: number;
    uploaded: number;
  };
}

export function useBookProjects() {
  return useQuery({
    queryKey: ['/api/book-projects'],
    queryFn: async () => {
      const response = await fetch('/api/book-projects');
      if (!response.ok) throw new Error('Failed to fetch book projects');
      return response.json() as Promise<{ projects: BookProjectWithStats[] }>;
    },
  });
}

export function useBookProject(id: string) {
  return useQuery({
    queryKey: ['/api/book-projects', id],
    queryFn: async () => {
      const response = await fetch(`/api/book-projects/${id}`);
      if (!response.ok) throw new Error('Failed to fetch book project');
      return response.json() as Promise<{ project: BookProject; stats: any }>;
    },
    enabled: !!id,
  });
}

export function useCreateBookProject() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: NewBookProject) => {
      const response = await fetch('/api/book-projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create book project');
      return response.json() as Promise<{ project: BookProject }>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/book-projects'] });
    },
  });
}

export function useUpdateBookProject() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<NewBookProject> }) => {
      const response = await fetch(`/api/book-projects/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update book project');
      return response.json() as Promise<{ project: BookProject }>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/book-projects'] });
    },
  });
}

export function useDeleteBookProject() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/book-projects/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete book project');
      return response.json() as Promise<{ message: string }>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/book-projects'] });
    },
  });
}