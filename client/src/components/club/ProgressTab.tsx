import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { AlertCircle, Calendar, CheckCircle, Clock, Target, Users, Trophy, BookOpen, Rocket, Lock, Unlock, Mic, PenTool, Camera } from 'lucide-react';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { CLUB_PHASES, COMMUNITY_EVENTS, THEMES, INTERVIEW_THEMES, PHOTO_CATEGORIES, WRITTEN_ELEMENTS } from '@shared/progressConstants';

interface ProgressTabProps {
  projectId: string;
}

interface ProgressData {
  progress?: {
    current_phase: string;
    phase_start_date?: string;
    is_locked?: boolean;
  };
  themeSelections?: Array<{
    theme_id: string;
    theme_type: 'interview' | 'photo' | 'written';
    target_count: number;
  }>;
  contentTargets?: Array<{
    id: string;
    theme_id: string;
    content_type: string;
    is_complete: boolean;
    current_count?: number;
  }>;
}

export function ProgressTab({ projectId }: ProgressTabProps) {
  const { toast } = useToast();
  
  // Fetch club progress data
  const { data: progressData, isLoading } = useQuery<ProgressData>({
    queryKey: [`/api/club-progress/${projectId}`],
    enabled: !!projectId
  });

  const currentPhase = progressData?.progress?.current_phase || 'foundation';
  const currentPhaseIndex = CLUB_PHASES.findIndex(phase => phase.id === currentPhase);
  
  // Track which phase is currently selected/viewed (can be different from current phase)
  const [selectedPhase, setSelectedPhase] = useState<string>(currentPhase);
  
  // Update selected phase when current phase changes
  useEffect(() => {
    setSelectedPhase(currentPhase);
  }, [currentPhase]);
  
  // Calculate progress as simple completion percentage
  const calculateOverallProgress = () => {
    const themeSelections = progressData?.themeSelections || [];
    const contentTargets = progressData?.contentTargets || [];
    const totalTargets = themeSelections.length;
    const completedTargets = contentTargets.filter((ct: any) => ct.is_complete).length;
    
    return totalTargets > 0 ? (completedTargets / totalTargets) * 100 : 0;
  };
  
  const progressPercentage = calculateOverallProgress();

  // Calculate week number (assuming 16-week timeline)
  const startDate = progressData?.progress?.phase_start_date ? new Date(progressData.progress.phase_start_date) : new Date();
  const currentDate = new Date();
  const weeksDiff = Math.ceil((currentDate.getTime() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000));
  const currentWeek = Math.max(1, Math.min(16, weeksDiff));

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-32 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Progress Overview Header */}
      <Card className="border-2 border-blue-200 dark:border-slate-700 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-900 dark:to-slate-800">
        <CardContent className="p-8">
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Club Progress Tracker</h2>
          </div>

          {/* Phase Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {CLUB_PHASES.map((phase, index) => {
              const isCompleted = index < currentPhaseIndex;
              const isCurrent = index === currentPhaseIndex;
              const isUpcoming = index > currentPhaseIndex;
              const isSelected = selectedPhase === phase.id;
              const canAccess = isCompleted || isCurrent; // Can access completed or current phases
              
              // Explicit color mapping to avoid dynamic Tailwind classes
              const getPhaseColors = (phaseColor: string) => {
                const colorMap: Record<string, { bg: string; text: string }> = {
                  'blue': { bg: 'bg-blue-100 dark:bg-blue-800 border-blue-300 dark:border-blue-600', text: 'text-blue-700 dark:text-blue-200' },
                  'green': { bg: 'bg-green-100 dark:bg-green-800 border-green-300 dark:border-green-600', text: 'text-green-700 dark:text-green-200' },
                  'orange': { bg: 'bg-orange-100 dark:bg-orange-800 border-orange-300 dark:border-orange-600', text: 'text-orange-700 dark:text-orange-200' },
                  'purple': { bg: 'bg-purple-100 dark:bg-purple-800 border-purple-300 dark:border-purple-600', text: 'text-purple-700 dark:text-purple-200' },
                  'indigo': { bg: 'bg-indigo-100 dark:bg-indigo-800 border-indigo-300 dark:border-indigo-600', text: 'text-indigo-700 dark:text-indigo-200' },
                  'red': { bg: 'bg-red-100 dark:bg-red-800 border-red-300 dark:border-red-600', text: 'text-red-700 dark:text-red-200' },
                  'teal': { bg: 'bg-teal-100 dark:bg-teal-800 border-teal-300 dark:border-teal-600', text: 'text-teal-700 dark:text-teal-200' },
                  'amber': { bg: 'bg-amber-100 dark:bg-amber-800 border-amber-300 dark:border-amber-600', text: 'text-amber-700 dark:text-amber-200' }
                };
                return colorMap[phaseColor] || { bg: 'bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600', text: 'text-gray-700 dark:text-gray-200' };
              };
              
              let bgColor = 'bg-gray-100 dark:bg-gray-800';
              let textColor = 'text-gray-500 dark:text-gray-400';
              let icon = <Clock className="h-5 w-5" />;
              let borderClass = '';
              
              if (isCompleted) {
                bgColor = 'bg-green-100 dark:bg-green-800 border-green-300 dark:border-green-600';
                textColor = 'text-green-700 dark:text-green-200';
                icon = <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />;
              } else if (isCurrent) {
                // All current/in-progress phases should be amber to indicate "in progress"
                bgColor = 'bg-amber-100 dark:bg-amber-800 border-amber-300 dark:border-amber-600';
                textColor = 'text-amber-700 dark:text-amber-200';
                icon = getPhaseIcon(phase.id);
              }

              // Add extra border highlighting for selected phase
              if (isSelected) {
                borderClass = 'ring-2 ring-blue-500 ring-offset-2';
              }

              const handlePhaseClick = () => {
                if (canAccess) {
                  setSelectedPhase(phase.id);
                }
              };

              return (
                <Card 
                  key={phase.id} 
                  className={`${bgColor} border-2 ${borderClass} ${canAccess ? 'cursor-pointer hover:shadow-md' : 'opacity-60 cursor-not-allowed'} transition-all`}
                  onClick={handlePhaseClick}
                  data-testid={`card-phase-${phase.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      {icon}
                      <h3 className={`font-semibold ${textColor}`}>{phase.title}</h3>
                      {isSelected && canAccess && (
                        <Badge variant="secondary" className="ml-auto text-xs">
                          Viewing
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{phase.description}</p>
                    <Badge variant={isCompleted ? 'default' : isCurrent ? 'secondary' : 'outline'} className="text-xs">
                      Weeks {phase.weeks}
                    </Badge>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Selected Phase Content */}
      <div className="mt-6">
        {selectedPhase === 'foundation' && <PhaseFoundation projectId={projectId} />}
        {selectedPhase === 'collection' && <PhaseCollection projectId={projectId} />}
        {selectedPhase === 'processing' && <PhaseProcessing projectId={projectId} />}
        {selectedPhase === 'production' && <PhaseProduction projectId={projectId} />}
      </div>
    </div>
  );
}

function getPhaseIcon(phaseId: string) {
  // All current phase icons should be amber to match the "in progress" styling
  switch (phaseId) {
    case 'foundation': return <Target className="h-5 w-5 text-amber-600 dark:text-amber-200" />;
    case 'collection': return <Users className="h-5 w-5 text-amber-600 dark:text-amber-200" />;
    case 'processing': return <BookOpen className="h-5 w-5 text-amber-600 dark:text-amber-200" />;
    case 'production': return <Rocket className="h-5 w-5 text-amber-600 dark:text-amber-200" />;
    default: return <Clock className="h-5 w-5" />;
  }
}

// Phase-specific components
function PhaseFoundation({ projectId }: { projectId: string }) {
  const [showWizard, setShowWizard] = useState(false);
  const [selectedThemes, setSelectedThemes] = useState<Set<string>>(new Set());
  const [themeTargets, setThemeTargets] = useState<Record<string, {
    interview: number;
    photo: number;
    written: number;
  }>>({});
  const [isLocked, setIsLocked] = useState(false);
  const { toast } = useToast();

  // Fetch existing theme selections
  const { data: progressData } = useQuery<ProgressData>({
    queryKey: [`/api/club-progress/${projectId}`],
    enabled: !!projectId
  });

  // Initialize from existing data
  useEffect(() => {
    if (progressData?.themeSelections) {
      // Group existing selections by theme_id to create unified theme bundles
      const themeMap = new Map<string, any>();
      progressData.themeSelections.forEach((s: any) => {
        if (!themeMap.has(s.theme_id)) {
          themeMap.set(s.theme_id, { interview: 0, photo: 0, written: 0 });
        }
        themeMap.get(s.theme_id)[s.theme_type] = s.target_count;
      });

      // Set selected themes
      setSelectedThemes(new Set(themeMap.keys()));
      
      // Set theme targets
      const targets: Record<string, { interview: number; photo: number; written: number }> = {};
      themeMap.forEach((value, themeId) => {
        targets[themeId] = value;
      });
      setThemeTargets(targets);
      setIsLocked(progressData.progress?.is_locked || false);
    }
  }, [progressData]);

  // Save theme selections mutation
  const saveThemesMutation = useMutation({
    mutationFn: async (themes: any) => {
      return await apiRequest('POST', `/api/club-progress/${projectId}/themes`, { themes });
    },
    onSuccess: () => {
      toast({
        title: "Themes Saved",
        description: "Your theme selections have been saved successfully."
      });
      queryClient.invalidateQueries({ queryKey: [`/api/club-progress/${projectId}`] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save theme selections",
        variant: "destructive"
      });
    }
  });

  // Lock themes and advance phase
  const lockThemesMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', `/api/club-progress/${projectId}/lock-themes`);
    },
    onSuccess: () => {
      toast({
        title: "Phase Completed",
        description: "Foundation phase locked. Advanced to Collection phase."
      });
      setIsLocked(true);
      setShowWizard(false);
      queryClient.invalidateQueries({ queryKey: [`/api/club-progress/${projectId}`] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to lock themes",
        variant: "destructive"
      });
    }
  });

  const toggleTheme = (themeId: string) => {
    if (isLocked) return;
    
    const newSelected = new Set(selectedThemes);
    if (newSelected.has(themeId)) {
      newSelected.delete(themeId);
      const newTargets = { ...themeTargets };
      delete newTargets[themeId];
      setThemeTargets(newTargets);
    } else {
      newSelected.add(themeId);
      const theme = THEMES.find(t => t.id === themeId);
      if (theme) {
        setThemeTargets(prev => ({
          ...prev,
          [themeId]: {
            interview: theme.defaults.interview,
            photo: theme.defaults.photo,
            written: theme.defaults.written.count // Use count, not the whole object
          }
        }));
      }
    }
    setSelectedThemes(newSelected);
  };

  const changeTarget = (themeId: string, media: 'interview' | 'photo' | 'written', value: number) => {
    if (!selectedThemes.has(themeId)) return; // Only change targets for selected themes
    
    setThemeTargets(prev => ({
      ...prev,
      [themeId]: {
        ...prev[themeId],
        [media]: value
      }
    }));
  };

  const getTarget = (themeId: string, media: 'interview' | 'photo' | 'written') => {
    const targets = themeTargets[themeId];
    if (targets) return targets[media];
    
    // Fallback to theme defaults if not yet set
    const theme = THEMES.find(t => t.id === themeId);
    if (theme) {
      if (media === 'written') return theme.defaults.written.count;
      return theme.defaults[media];
    }
    return 0;
  };

  const handleSaveThemes = () => {
    const themes: any[] = [];
    
    // Create three records per selected theme (interview, photo, written)
    Array.from(selectedThemes).forEach(themeId => {
      const targets = themeTargets[themeId];
      if (targets) {
        themes.push(
          {
            theme_type: 'interview',
            theme_id: themeId,
            target_count: targets.interview
          },
          {
            theme_type: 'photo',
            theme_id: themeId,
            target_count: targets.photo
          },
          {
            theme_type: 'written',
            theme_id: themeId,
            target_count: targets.written
          }
        );
      }
    });

    saveThemesMutation.mutate(themes);
  };

  const totalSelectedThemes = selectedThemes.size;
  const canLock = totalSelectedThemes >= 5; // Minimum 5 themes selected

  if (!showWizard && !isLocked) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-blue-600" />
            Phase 1: Foundation Setup
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">
            Select your themes and confirm goals. Once locked, these cannot be changed.
          </p>
          <Button 
            onClick={() => setShowWizard(true)}
            className="bg-blue-600 hover:bg-blue-700" 
            data-testid="button-start-theme-selection"
          >
            Start Theme Selection
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (isLocked) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-green-600" />
            Foundation Phase Complete
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
            <p className="text-green-800 font-medium mb-2">Themes Locked Successfully</p>
            <p className="text-green-700 text-sm mb-3">
              Your {totalSelectedThemes} selected themes are now locked and cannot be changed. 
              You can now proceed to the Collection phase.
            </p>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  setIsLocked(false);
                  setShowWizard(true);
                }}
                className="text-blue-600 border-blue-200 hover:bg-blue-50"
                data-testid="button-unlock-themes"
              >
                <Unlock className="h-4 w-4 mr-2" />
                Unlock & Edit Themes
              </Button>
            </div>
          </div>
          
          <div className="space-y-3">
            <h4 className="font-semibold text-gray-900">Selected Themes Summary:</h4>
            <div className="space-y-2">
              {Array.from(selectedThemes).slice(0, 5).map(themeId => {
                const theme = THEMES.find(t => t.id === themeId);
                const targets = themeTargets[themeId];
                return (
                  <div key={themeId} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="font-medium text-gray-800">{theme?.title}</span>
                    <div className="flex gap-4 text-sm text-gray-600">
                      <span>{targets?.interview || 0} interviews</span>
                      <span>{targets?.photo || 0} photos & clippings</span>
                      <span>{targets?.written || 0} written</span>
                    </div>
                  </div>
                );
              })}
              {totalSelectedThemes > 5 && (
                <p className="text-sm text-gray-500">+ {totalSelectedThemes - 5} more themes</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-blue-600" />
            Theme Selection Wizard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <Progress value={(totalSelectedThemes / THEMES.length) * 100} className="flex-1 h-2" />
              <span className="text-sm font-medium text-gray-600">
                {totalSelectedThemes}/{THEMES.length} themes
              </span>
            </div>
            <p className="text-sm text-gray-500">
              Select themes that represent your club's story. Each theme includes interview, photo, and written content goals. Minimum 5 themes required.
            </p>
          </div>

          <div className="space-y-4">
            <h4 className="font-semibold text-gray-900">Available Themes</h4>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              {THEMES.map(theme => {
                const isSelected = selectedThemes.has(theme.id);
                const targets = themeTargets[theme.id];
                
                return (
                  <Card key={theme.id} className={`cursor-pointer transition-all ${
                    isSelected 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleTheme(theme.id)}
                          data-testid={`checkbox-theme-${theme.id}`}
                        />
                        <div className="flex-1 min-w-0">
                          <h5 className="font-medium text-gray-900 mb-1">{theme.title}</h5>
                          <p className="text-sm text-gray-600 mb-3">{theme.description}</p>
                          
                          {isSelected && (
                            <div className="pt-2 border-t">
                              <div className="text-xs text-gray-500">
                                ✓ This theme will be included in your book
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between mt-8 pt-6 border-t">
            <div className="flex items-center gap-2">
              {totalSelectedThemes < 5 && (
                <>
                  <AlertCircle className="h-4 w-4 text-orange-500" />
                  <span className="text-sm text-orange-600">
                    Select at least {5 - totalSelectedThemes} more theme(s) to proceed
                  </span>
                </>
              )}
              {totalSelectedThemes >= 5 && (
                <>
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span className="text-sm text-green-600">
                    Ready to lock themes and advance to Collection phase
                  </span>
                </>
              )}
            </div>
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                onClick={() => setShowWizard(false)}
                data-testid="button-cancel-selection"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleSaveThemes}
                disabled={saveThemesMutation.isPending || totalSelectedThemes === 0}
                data-testid="button-save-themes"
              >
                {saveThemesMutation.isPending ? 'Saving...' : 'Save Progress'}
              </Button>
              <Button 
                onClick={() => lockThemesMutation.mutate()}
                disabled={!canLock || lockThemesMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
                data-testid="button-lock-themes"
              >
                {lockThemesMutation.isPending ? 'Locking...' : 'Lock & Advance Phase'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function PhaseCollection({ projectId }: { projectId: string }) {
  const { toast } = useToast();
  const [showTargets, setShowTargets] = useState(false);
  const [showAddAssignment, setShowAddAssignment] = useState(false);
  const [currentAssignmentType, setCurrentAssignmentType] = useState<{themeId: string, contentType: string} | null>(null);

  // Fetch club progress data for targets
  const { data: progressData } = useQuery<ProgressData>({
    queryKey: [`/api/club-progress/${projectId}`],
    enabled: !!projectId
  });

  // Fetch assignments
  const { data: assignmentsData, refetch: refetchAssignments } = useQuery({
    queryKey: [`/api/club-progress/${projectId}/assignments`],
    enabled: !!projectId
  });

  const themeSelections = progressData?.themeSelections || [];
  const assignments = (assignmentsData as any)?.assignments || [];
  const contentTargets = progressData?.contentTargets || [];
  const totalTargets = themeSelections.length; // themeSelections already includes separate entries for each content type
  const completedTargets = contentTargets.filter((ct: any) => ct.is_complete).length;

  // Get assignments for a specific theme and content type
  const getAssignments = (themeId: string, contentType: string) => {
    return assignments.filter((a: any) => a.theme_id === themeId && a.content_type === contentType);
  };

  const handleAddAssignment = (themeId: string, contentType: string) => {
    setCurrentAssignmentType({ themeId, contentType });
    setShowAddAssignment(true);
  };

  // Mutation to update assignment completion status
  const updateAssignmentMutation = useMutation({
    mutationFn: async ({ assignmentId, isCompleted }: { assignmentId: string, isCompleted: boolean }) => {
      return apiRequest('PATCH', `/api/club-progress/${projectId}/assignments/${assignmentId}`, { 
        is_completed: isCompleted,
        completion_notes: isCompleted ? 'Marked complete via dashboard' : null
      });
    },
    onSuccess: () => {
      refetchAssignments();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update assignment status.",
        variant: "destructive"
      });
    }
  });

  // Mutation to update individual card completion status
  const updateCardCompletionMutation = useMutation({
    mutationFn: async ({ themeId, contentType, isComplete }: { themeId: string, contentType: string, isComplete: boolean }) => {
      const response = await apiRequest('PATCH', `/api/club-progress/${projectId}/content-targets/${themeId}/${contentType}/completion`, { 
        is_complete: isComplete,
        completion_notes: isComplete ? `${contentType} card marked complete via dashboard` : ""
      });

      // Handle 204 No Content responses
      if (response.status === 204) {
        return {}; // Success with no body
      }

      // For other status codes, try to parse JSON safely
      let data: any;
      try {
        data = await response.json();
      } catch (e) {
        console.error("JSON parse failed:", e);
        throw new Error("Invalid JSON response from server");
      }

      // apiRequest already throws for non-ok status, but double-check
      if (!response.ok) {
        console.error("Server returned error status:", response.status, data);
        throw new Error(data?.message || "Failed to update completion status");
      }

      return data;
    },
    onSuccess: () => {
      // Simply invalidate the cache to refetch updated data
      queryClient.invalidateQueries({ queryKey: [`/api/club-progress/${projectId}`] });
    },
    onError: (err: unknown) => {
      console.error('Completion update error:', err);
      if (err instanceof Error) {
        console.error("Error message:", err.message);
        console.error("Error stack:", err.stack);
      } else {
        console.error("Non-Error thrown:", JSON.stringify(err));
      }
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to update card completion status.",
        variant: "destructive"
      });
    }
  });

  // State for managing input debouncing and optimistic updates
  const [inputValues, setInputValues] = useState<Record<string, number>>({});
  const [debouncedTimeouts, setDebouncedTimeouts] = useState<Record<string, NodeJS.Timeout>>({});

  // Mutation to update collected count for photos
  const updateCollectedCountMutation = useMutation({
    mutationFn: async ({ themeId, currentCount }: { themeId: string, currentCount: number }) => {
      return apiRequest('PATCH', `/api/club-progress/${projectId}/content-targets/${themeId}`, { 
        current_count: currentCount
      });
    },
    onSuccess: () => {
      // Invalidate progress data to refetch the updated counts
      queryClient.invalidateQueries({ queryKey: [`/api/club-progress/${projectId}`] });
    },
    onError: (error, variables) => {
      // Rollback optimistic update on error
      const { themeId } = variables;
      const originalValue = getMetrics(themeId, 'photo').collected;
      setInputValues(prev => ({ ...prev, [themeId]: originalValue }));
      
      toast({
        title: "Error",
        description: "Failed to update collected count. Changes have been reverted.",
        variant: "destructive"
      });
    }
  });

  // Debounced update function
  const handleCollectedCountChange = (themeId: string, newValue: number) => {
    // Validate input
    if (newValue < 0 || newValue > 10000 || !Number.isInteger(newValue)) {
      toast({
        title: "Invalid Input",
        description: "Please enter a whole number between 0 and 10000.",
        variant: "destructive"
      });
      return;
    }

    // Optimistic update - update UI immediately
    setInputValues(prev => ({ ...prev, [themeId]: newValue }));

    // Clear existing timeout for this theme
    if (debouncedTimeouts[themeId]) {
      clearTimeout(debouncedTimeouts[themeId]);
    }

    // Set new debounced timeout
    const timeoutId = setTimeout(() => {
      updateCollectedCountMutation.mutate({ themeId, currentCount: newValue });
      setDebouncedTimeouts(prev => {
        const newTimeouts = { ...prev };
        delete newTimeouts[themeId];
        return newTimeouts;
      });
    }, 500); // 500ms debounce

    setDebouncedTimeouts(prev => ({ ...prev, [themeId]: timeoutId }));
  };

  const handleAssignmentToggle = (assignmentId: string, isCompleted: boolean) => {
    updateAssignmentMutation.mutate({ assignmentId, isCompleted });
  };

  const handleCardCompletionToggle = (themeId: string, contentType: string, isComplete: boolean) => {
    updateCardCompletionMutation.mutate({ themeId, contentType, isComplete });
  };

  // Helper function to check if a specific content type card is marked as complete
  const isCardComplete = (themeId: string, contentType: string) => {
    const contentTarget = contentTargets.find((ct: any) => ct.theme_id === themeId && ct.content_type === contentType);
    return contentTarget?.is_complete || false;
  };

  // Helper functions to calculate metrics
  const getMetrics = (themeId: string, contentType: string) => {
    const theme = THEMES.find(t => t.id === themeId);
    if (!theme) return { recommended: 0, assigned: 0, completed: 0, collected: 0 };

    // Get recommended count from theme selections or defaults
    let recommended = 0;
    if (contentType === 'interview') {
      recommended = themeSelections.find((s: any) => s.theme_id === themeId && s.theme_type === 'interview')?.target_count || theme.defaults.interview;
    } else if (contentType === 'photo') {
      recommended = themeSelections.find((s: any) => s.theme_id === themeId && s.theme_type === 'photo')?.target_count || theme.defaults.photo;
    } else if (contentType === 'written') {
      recommended = themeSelections.find((s: any) => s.theme_id === themeId && s.theme_type === 'written')?.target_count || theme.defaults.written.count;
    }

    // Get assignment counts for interviews and writing
    const themeAssignments = assignments.filter((a: any) => a.theme_id === themeId && a.content_type === contentType);
    const assigned = themeAssignments.length;
    const completed = themeAssignments.filter((a: any) => a.is_completed).length;
    
    // For photos, get collected count from content targets
    const contentTarget = contentTargets.find((ct: any) => ct.theme_id === themeId);
    const collected = contentType === 'photo' ? (contentTarget?.current_count || 0) : 0;

    return { recommended, assigned, completed, collected };
  };

  // Blue color scheme for all cards with visible outlines and premium styling
  const getThemeColors = (themeId: string) => {
    // Blue gradient background for all cards with strong borders
    return {
      bg: 'bg-gradient-to-r from-blue-50 to-indigo-50 dark:bg-gradient-to-r dark:from-blue-900 dark:to-indigo-900', 
      border: 'border-2 border-blue-200 dark:border-blue-700', 
      text: 'text-slate-900 dark:text-slate-100', 
      accent: 'border-l-blue-500 dark:border-l-blue-400',
      sections: {
        // Blue-tinted sections with visible borders for content types
        interview: 'bg-blue-100/50 dark:bg-blue-800/30 border border-blue-200 dark:border-blue-600',
        written: 'bg-blue-100/60 dark:bg-blue-800/40 border border-blue-200 dark:border-blue-600',
        photo: 'bg-blue-100/70 dark:bg-blue-800/50 border border-blue-200 dark:border-blue-600'
      }
    };
  };

  if (showTargets) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-green-600" />
                Book Materials Collection Progress
              </div>
              <Button 
                variant="outline" 
                onClick={() => setShowTargets(false)}
                data-testid="button-back-to-collection"
              >
                Back to Collection
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-gray-900">Set Collection Goals</h4>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="text-blue-600 border-blue-200 hover:bg-blue-50"
                >
                  Save Goals
                </Button>
              </div>
              <p className="text-sm text-gray-600">
                Set how much content you want to collect for each theme. You can adjust these goals as needed during the collection phase.
              </p>
              
              {/* Get unique theme IDs from themeSelections */}
              {Array.from(new Set(themeSelections.map((s: any) => s.theme_id))).map((themeId: string) => {
                const theme = THEMES.find(t => t.id === themeId);
                if (!theme) return null;
                
                const colors = getThemeColors(themeId);
                
                return (
                  <div key={themeId} className="space-y-4">
                    {/* Theme Title - Outside and Prominent */}
                    <div className={`${colors.accent} border-l-4 pl-4`}>
                      <h4 className="text-xl font-bold text-gray-900 dark:text-gray-100">{theme.title}</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{theme.description}</p>
                    </div>

                    {/* Content Card with Three Columns */}
                    <Card className={`${colors.border} ${colors.bg}`}>
                      <CardContent className="p-6">
                        <div className="grid grid-cols-3 gap-6">
                          {/* Interviews Column */}
                          <div className={`${isCardComplete(themeId, 'interview') ? 'bg-green-100 dark:bg-green-800 border border-green-300 dark:border-green-500' : colors.sections.interview} rounded-lg p-4`}>
                            <div className="flex items-center justify-between mb-4">
                              <h6 className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                <Mic className="h-4 w-4 text-blue-600" />
                                Interviews
                              </h6>
                              <div className="flex items-center gap-1">
                                <Checkbox
                                  checked={isCardComplete(themeId, 'interview')}
                                  onCheckedChange={(checked) => handleCardCompletionToggle(themeId, 'interview', checked as boolean)}
                                  data-testid={`checkbox-interview-complete-${themeId}`}
                                />
                                <Label className="text-xs text-gray-600">Complete</Label>
                              </div>
                            </div>
                            
                            {/* Interview Metrics */}
                            <div className="flex gap-3 mb-4">
                              <div className="text-center">
                                <div className="text-lg font-bold text-blue-600" data-testid={`counter-interviews-recommended-${themeId}`}>
                                  {getMetrics(themeId, 'interview').recommended}
                                </div>
                                <div className="text-xs text-gray-600">Recommended</div>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-blue-600" data-testid={`counter-interviews-assigned-${themeId}`}>
                                  {getMetrics(themeId, 'interview').assigned}
                                </div>
                                <div className="text-xs text-gray-600">Assigned</div>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-blue-600" data-testid={`counter-interviews-completed-${themeId}`}>
                                  {getMetrics(themeId, 'interview').completed}
                                </div>
                                <div className="text-xs text-gray-600">Completed</div>
                              </div>
                            </div>
                            
                            {/* Interview Assignments */}
                            <div className="space-y-2">
                              {getAssignments(themeId, 'interview').length === 0 ? (
                                <div className="text-sm text-gray-500 italic bg-white dark:bg-gray-700 rounded p-2">
                                  No assignments yet
                                </div>
                              ) : (
                                getAssignments(themeId, 'interview').map((assignment: any) => (
                                  <div key={assignment.id} className="flex items-center justify-between bg-white dark:bg-gray-700 rounded p-2">
                                    <div className="flex items-center gap-2">
                                      <input 
                                        type="checkbox" 
                                        checked={assignment.is_completed}
                                        onChange={(e) => handleAssignmentToggle(assignment.id, e.target.checked)}
                                        className="w-4 h-4"
                                        data-testid={`checkbox-interview-${assignment.id}`}
                                      />
                                      <span className="text-sm font-medium">{assignment.title}</span>
                                    </div>
                                    <div className="text-sm text-gray-600">
                                      {assignment.assigned_to}
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                            
                            {/* Add Interview Button */}
                            <div className="mt-4">
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="w-full"
                                onClick={() => handleAddAssignment(themeId, 'interview')}
                                data-testid={`add-interview-${themeId}`}
                              >
                                + Add Interview
                              </Button>
                            </div>
                          </div>

                          {/* Written Content Column */}
                          <div className={`${isCardComplete(themeId, 'written') ? 'bg-green-100 dark:bg-green-800 border border-green-300 dark:border-green-500' : colors.sections.written} rounded-lg p-4`}>
                            <div className="flex items-center justify-between mb-4">
                              <h6 className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                <PenTool className="h-4 w-4 text-blue-600" />
                                Written Content
                              </h6>
                              <div className="flex items-center gap-1">
                                <Checkbox
                                  checked={isCardComplete(themeId, 'written')}
                                  onCheckedChange={(checked) => handleCardCompletionToggle(themeId, 'written', checked as boolean)}
                                  data-testid={`checkbox-written-complete-${themeId}`}
                                />
                                <Label className="text-xs text-gray-600">Complete</Label>
                              </div>
                            </div>
                            
                            {/* Written Metrics */}
                            <div className="flex gap-3 mb-4">
                              <div className="text-center">
                                <div className="text-lg font-bold text-blue-600" data-testid={`counter-written-recommended-${themeId}`}>
                                  {getMetrics(themeId, 'written').recommended}
                                </div>
                                <div className="text-xs text-gray-600">Recommended</div>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-blue-600" data-testid={`counter-written-assigned-${themeId}`}>
                                  {getMetrics(themeId, 'written').assigned}
                                </div>
                                <div className="text-xs text-gray-600">Assigned</div>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-blue-600" data-testid={`counter-written-completed-${themeId}`}>
                                  {getMetrics(themeId, 'written').completed}
                                </div>
                                <div className="text-xs text-gray-600">Completed</div>
                              </div>
                            </div>
                            
                            {/* Written Assignments */}
                            <div className="space-y-2">
                              {getAssignments(themeId, 'written').length === 0 ? (
                                <div className="text-sm text-gray-500 italic bg-white dark:bg-gray-700 rounded p-2">
                                  No assignments yet
                                </div>
                              ) : (
                                getAssignments(themeId, 'written').map((assignment: any) => (
                                  <div key={assignment.id} className="flex items-center justify-between bg-white dark:bg-gray-700 rounded p-2">
                                    <div className="flex items-center gap-2">
                                      <input 
                                        type="checkbox" 
                                        checked={assignment.is_completed}
                                        onChange={(e) => handleAssignmentToggle(assignment.id, e.target.checked)}
                                        className="w-4 h-4"
                                        data-testid={`checkbox-written-${assignment.id}`}
                                      />
                                      <span className="text-sm font-medium">{assignment.title}</span>
                                    </div>
                                    <div className="text-sm text-gray-600">
                                      {assignment.assigned_to}
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                            
                            {/* Add Written Content Button */}
                            <div className="mt-4">
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="w-full"
                                onClick={() => handleAddAssignment(themeId, 'written')}
                                data-testid={`add-written-${themeId}`}
                              >
                                + Add Written Content
                              </Button>
                            </div>
                          </div>

                          {/* Photos & Documents Column */}
                          <div className={`${isCardComplete(themeId, 'photo') ? 'bg-green-100 dark:bg-green-800 border border-green-300 dark:border-green-500' : colors.sections.photo} rounded-lg p-4`}>
                            <div className="flex items-center justify-between mb-4">
                              <h6 className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                                <Camera className="h-4 w-4 text-blue-600" />
                                Photos & Documents
                              </h6>
                              <div className="flex items-center gap-1">
                                <Checkbox
                                  checked={isCardComplete(themeId, 'photo')}
                                  onCheckedChange={(checked) => handleCardCompletionToggle(themeId, 'photo', checked as boolean)}
                                  data-testid={`checkbox-photo-complete-${themeId}`}
                                />
                                <Label className="text-xs text-gray-600">Complete</Label>
                              </div>
                            </div>
                            
                            {/* Photo Metrics */}
                            <div className="flex gap-3 mb-4">
                              <div className="text-center">
                                <div className="text-lg font-bold text-blue-600" data-testid={`counter-photos-recommended-${themeId}`}>
                                  {getMetrics(themeId, 'photo').recommended}
                                </div>
                                <div className="text-xs text-gray-600">Recommended</div>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-blue-600" data-testid={`counter-photos-collected-${themeId}`}>
                                  {getMetrics(themeId, 'photo').collected}
                                </div>
                                <div className="text-xs text-gray-600">Collected</div>
                              </div>
                            </div>
                            
                            {/* Photo Collection Input */}
                            <div className="mt-2">
                              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">
                                Collected Count
                              </label>
                              <input
                                type="number"
                                min="0"
                                max="10000"
                                value={inputValues[theme.id] ?? getMetrics(theme.id, 'photo').collected}
                                onChange={(e) => {
                                  const newValue = parseInt(e.target.value) || 0;
                                  handleCollectedCountChange(theme.id, newValue);
                                }}
                                disabled={updateCollectedCountMutation.isPending}
                                className={`w-20 px-2 py-1 text-sm border rounded ${
                                  updateCollectedCountMutation.isPending 
                                    ? 'opacity-50 cursor-not-allowed bg-gray-100 dark:bg-gray-800' 
                                    : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700'
                                } text-gray-900 dark:text-gray-100`}
                                placeholder="0"
                                data-testid={`input-collected-${theme.id}`}
                              />
                              {(debouncedTimeouts[theme.id] || updateCollectedCountMutation.isPending) && (
                                <div className="text-xs text-blue-600 dark:text-blue-400 mt-1 flex items-center gap-1">
                                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
                                  {debouncedTimeouts[theme.id] ? 'Saving...' : 'Updating...'}
                                </div>
                              )}
                              <div className="text-xs text-gray-500 mt-1">
                                Enter number of photos/docs collected
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                );
              })}

              {themeSelections.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Target className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No themes selected yet. Return to Foundation phase to select themes.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Assignment Modal */}
        <AssignmentModal 
          open={showAddAssignment}
          onClose={() => setShowAddAssignment(false)}
          projectId={projectId}
          themeId={currentAssignmentType?.themeId || ''}
          contentType={currentAssignmentType?.contentType || ''}
          onSuccess={() => {
            refetchAssignments();
            setShowAddAssignment(false);
          }}
        />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5 text-green-600" />
          Phase 2: Content Collection
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <h4 className="font-medium text-green-800 mb-2">Collection Phase Active</h4>
          <p className="text-green-700 text-sm mb-3">
            Your themes are locked. Now gather content to meet your goals for each selected theme.
          </p>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-green-700">{totalTargets} goals set</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4 text-green-600" />
              <span className="text-green-700">Week 1-6 Collection Period</span>
            </div>
          </div>
        </div>

        <p className="text-gray-600 mb-6">
          Gather content to meet your selected goals. Track progress and plan your Members' Night.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button 
            variant="outline" 
            onClick={() => setShowTargets(true)}
            data-testid="button-view-progress"
          >
            <Target className="h-4 w-4 mr-2" />
            View Progress
          </Button>
          <Button variant="outline" data-testid="button-plan-members-night">
            <Calendar className="h-4 w-4 mr-2" />
            Plan Members' Night
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function PhaseProcessing({ projectId }: { projectId: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-orange-600" />
          Phase 3: AI Processing
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-gray-600 mb-4">
          Content is locked. AI is processing your submissions into chapters. Plan your Preview Night.
        </p>
        <Button variant="outline" data-testid="button-preview-chapters">
          Preview Chapters
        </Button>
      </CardContent>
    </Card>
  );
}

function PhaseProduction({ projectId }: { projectId: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Rocket className="h-5 w-5 text-purple-600" />
          Phase 4: Production & Launch
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-gray-600 mb-4">
          Design finalization and printing. Prepare for your book launch celebration.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button variant="outline" data-testid="button-review-design">
            Review Design
          </Button>
          <Button variant="outline" data-testid="button-plan-launch">
            Plan Launch Event
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

interface AssignmentModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  themeId: string;
  contentType: string;
  onSuccess: () => void;
}

function AssignmentModal({ open, onClose, projectId, themeId, contentType, onSuccess }: AssignmentModalProps) {
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [secondaryPerson, setSecondaryPerson] = useState('');
  const [targetDescription, setTargetDescription] = useState('');

  const theme = THEMES.find(t => t.id === themeId);

  const createAssignmentMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest('POST', `/api/club-progress/${projectId}/assignments`, data);
    },
    onSuccess: () => {
      toast({
        title: "Assignment created",
        description: "The assignment has been successfully created."
      });
      onSuccess();
      // Reset form
      setTitle('');
      setAssignedTo('');
      setSecondaryPerson('');
      setTargetDescription('');
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create assignment. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !assignedTo.trim()) {
      toast({
        title: "Missing fields",
        description: "Please fill in the title and assigned to fields.",
        variant: "destructive"
      });
      return;
    }

    createAssignmentMutation.mutate({
      theme_id: themeId,
      content_type: contentType,
      title: title.trim(),
      assigned_to: assignedTo.trim(),
      secondary_person: secondaryPerson.trim() || null,
      target_description: targetDescription.trim() || null
    });
  };

  const getLabels = () => {
    switch (contentType) {
      case 'interview':
        return {
          title: 'Interview Title',
          titlePlaceholder: 'e.g., Interview with John Smith about club formation',
          assignedTo: 'Interviewer',
          assignedToPlaceholder: 'Who will conduct the interview?',
          secondaryPerson: 'Interviewee',
          secondaryPersonPlaceholder: 'Who will be interviewed?'
        };
      case 'photo':
        return {
          title: 'Photo Collection',
          titlePlaceholder: 'e.g., 1980s team photos',
          assignedTo: 'Contributor',
          assignedToPlaceholder: 'Who will provide the photos?',
          secondaryPerson: 'Source Contact',
          secondaryPersonPlaceholder: 'Additional contact for photos (optional)'
        };
      case 'written':
        return {
          title: 'Written Piece',
          titlePlaceholder: 'e.g., Championship memories essay',
          assignedTo: 'Author',
          assignedToPlaceholder: 'Who will write this piece?',
          secondaryPerson: 'Co-author',
          secondaryPersonPlaceholder: 'Additional author (optional)'
        };
      default:
        return {
          title: 'Assignment',
          titlePlaceholder: '',
          assignedTo: 'Assigned To',
          assignedToPlaceholder: '',
          secondaryPerson: 'Secondary Person',
          secondaryPersonPlaceholder: ''
        };
    }
  };

  const labels = getLabels();

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Add {contentType === 'interview' ? 'Interview' : contentType === 'photo' ? 'Photo' : 'Written'} Assignment
          </DialogTitle>
          <div className="text-sm text-gray-600">
            Theme: {theme?.title}
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="title">{labels.title}</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={labels.titlePlaceholder}
              required
              data-testid="input-assignment-title"
            />
          </div>

          <div>
            <Label htmlFor="assignedTo">{labels.assignedTo}</Label>
            <Input
              id="assignedTo"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              placeholder={labels.assignedToPlaceholder}
              required
              data-testid="input-assigned-to"
            />
          </div>

          <div>
            <Label htmlFor="secondaryPerson">{labels.secondaryPerson}</Label>
            <Input
              id="secondaryPerson"
              value={secondaryPerson}
              onChange={(e) => setSecondaryPerson(e.target.value)}
              placeholder={labels.secondaryPersonPlaceholder}
              data-testid="input-secondary-person"
            />
          </div>

          <div>
            <Label htmlFor="targetDescription">Additional Notes</Label>
            <Textarea
              id="targetDescription"
              value={targetDescription}
              onChange={(e) => setTargetDescription(e.target.value)}
              placeholder="Any specific guidance or requirements for this assignment..."
              rows={3}
              data-testid="input-target-description"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createAssignmentMutation.isPending}
              data-testid="button-create-assignment"
            >
              {createAssignmentMutation.isPending ? 'Creating...' : 'Create Assignment'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}