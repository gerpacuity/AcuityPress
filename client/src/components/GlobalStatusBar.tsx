import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Mic, 
  CheckCircle, 
  AlertTriangle, 
  X,
  Minimize2,
  Maximize2 
} from 'lucide-react';
import type { Submission } from '@shared/schema';

interface GlobalStatusBarProps {
  className?: string;
}

export function GlobalStatusBar({ className }: GlobalStatusBarProps) {
  const [isMinimized, setIsMinimized] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const { data: submissionsData } = useQuery({
    queryKey: ['/api/submissions'],
    refetchInterval: 5000, // Refresh every 5 seconds for real-time updates
  });

  const submissions = (submissionsData as any)?.submissions || [];
  
  // Filter for processing submissions
  const processingSubmissions = submissions.filter(
    (s: Submission) => 
      (s.status === 'transcribing' || (s.status === 'uploaded' && s.created_at && 
      new Date(s.created_at) > new Date(Date.now() - 10 * 60 * 1000))) && // Within last 10 minutes
      !dismissedIds.has(s.id)
  );

  const recentlyCompleted = submissions.filter(
    (s: Submission) => 
      s.status === 'transcribed' && 
      s.updated_at && 
      new Date(s.updated_at) > new Date(Date.now() - 2 * 60 * 1000) && // Within last 2 minutes
      !dismissedIds.has(s.id)
  );

  const allActiveSubmissions = [...processingSubmissions, ...recentlyCompleted];

  if (allActiveSubmissions.length === 0) {
    return null;
  }

  const dismissSubmission = (id: string) => {
    setDismissedIds(prev => new Set(prev).add(id));
  };

  return (
    <div className={`fixed bottom-4 right-4 z-50 max-w-sm ${className}`}>
      <Card className="shadow-lg border-l-4 border-l-indigo-500 bg-white/95 backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Mic className="h-4 w-4 text-indigo-600" />
              <h3 className="font-semibold text-sm text-gray-900">
                Transcription Status
              </h3>
            </div>
            <div className="flex items-center space-x-1">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                data-testid="toggle-status-bar"
              >
                {isMinimized ? (
                  <Maximize2 className="h-4 w-4" />
                ) : (
                  <Minimize2 className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {!isMinimized && (
            <div className="space-y-3">
              {allActiveSubmissions.map((submission: Submission) => (
                <div key={submission.id} className="relative">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {submission.title}
                      </p>
                      <p className="text-xs text-gray-500">
                        {submission.contributor_name}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      {submission.status === 'transcribing' && (
                        <Badge className="bg-amber-100 text-amber-800 animate-pulse">
                          <Mic className="h-3 w-3 mr-1" />
                          Processing
                        </Badge>
                      )}
                      {submission.status === 'uploaded' && (
                        <Badge className="bg-blue-100 text-blue-800">
                          <div className="w-2 h-2 bg-blue-600 rounded-full animate-ping mr-1" />
                          Queued
                        </Badge>
                      )}
                      {submission.status === 'transcribed' && (
                        <Badge className="bg-green-100 text-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Complete
                        </Badge>
                      )}
                      <button
                        onClick={() => dismissSubmission(submission.id)}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                        data-testid={`dismiss-${submission.id}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {submission.status === 'transcribing' && (
                    <div className="mb-2">
                      <Progress value={65} className="h-1.5" />
                      <p className="text-xs text-gray-500 mt-1">
                        Processing audio with AI transcription...
                      </p>
                    </div>
                  )}

                  {submission.status === 'uploaded' && (
                    <div className="mb-2">
                      <Progress value={25} className="h-1.5" />
                      <p className="text-xs text-gray-500 mt-1">
                        Waiting to start transcription...
                      </p>
                    </div>
                  )}

                  {submission.status === 'transcribed' && submission.transcript && (
                    <div className="mb-2">
                      <div className="flex items-center space-x-2 text-xs text-green-600">
                        <CheckCircle className="h-3 w-3" />
                        <span>Transcript ready for viewing</span>
                      </div>
                    </div>
                  )}

                  {submission.status === 'transcribed' && !submission.transcript && (
                    <div className="mb-2">
                      <div className="flex items-center space-x-2 text-xs text-amber-600">
                        <AlertTriangle className="h-3 w-3" />
                        <span>Transcription incomplete - may need retry</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {processingSubmissions.length > 0 && (
                <div className="text-xs text-gray-500 pt-2 border-t border-gray-200">
                  🤖 AI transcription typically takes 1-3 minutes per audio file
                </div>
              )}
            </div>
          )}

          {isMinimized && (
            <div className="text-center">
              <Badge className="bg-indigo-100 text-indigo-800">
                {allActiveSubmissions.length} active
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}