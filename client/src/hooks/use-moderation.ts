import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useModerateSubmission() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, action, notes }: { 
      id: string; 
      action: 'approve' | 'reject' | 'flag'; 
      notes?: string 
    }) => {
      const response = await fetch(`/api/submissions/${id}/moderate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, notes }),
      });
      
      if (!response.ok) throw new Error('Failed to moderate submission');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/submissions'] });
    },
  });
}