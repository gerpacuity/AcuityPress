import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle2, XCircle, Flag, MessageSquare, 
  MoreVertical, Clock 
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useModerateSubmission } from '@/hooks/use-moderation';
import { useToast } from '@/hooks/use-toast';
import type { Submission } from '@shared/schema';

interface ModerationActionsProps {
  submission: Submission;
}

export function ModerationActions({ submission }: ModerationActionsProps) {
  const [showNotesDialog, setShowNotesDialog] = useState(false);
  const [moderationAction, setModerationAction] = useState<'approve' | 'reject' | 'flag' | null>(null);
  const [notes, setNotes] = useState('');
  const moderateSubmission = useModerateSubmission();
  const { toast } = useToast();

  const handleModerationClick = (action: 'approve' | 'reject' | 'flag') => {
    setModerationAction(action);
    setShowNotesDialog(true);
    setNotes('');
  };

  const handleSubmitModeration = async () => {
    if (!moderationAction) return;

    try {
      await moderateSubmission.mutateAsync({
        id: submission.id,
        action: moderationAction,
        notes: notes.trim() || undefined,
      });

      toast({
        title: 'Success',
        description: `Submission ${moderationAction}d successfully`,
      });

      setShowNotesDialog(false);
      setModerationAction(null);
      setNotes('');
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to ${moderationAction} submission`,
        variant: 'destructive',
      });
    }
  };

  const getModerationBadge = () => {
    const status = submission.moderation_status;
    
    switch (status) {
      case 'approved':
        return <Badge variant="default" className="bg-green-100 text-green-800 border-green-200">
          <CheckCircle2 className="h-3 w-3 mr-1" />
          Approved
        </Badge>;
      case 'rejected':
        return <Badge variant="destructive" className="bg-red-100 text-red-800 border-red-200">
          <XCircle className="h-3 w-3 mr-1" />
          Rejected
        </Badge>;
      case 'flagged':
        return <Badge variant="outline" className="bg-orange-100 text-orange-800 border-orange-200">
          <Flag className="h-3 w-3 mr-1" />
          Flagged
        </Badge>;
      default:
        return <Badge variant="outline" className="bg-gray-100 text-gray-600 border-gray-200">
          <Clock className="h-3 w-3 mr-1" />
          Pending
        </Badge>;
    }
  };

  const getActionLabel = () => {
    switch (moderationAction) {
      case 'approve': return 'Approve';
      case 'reject': return 'Reject';
      case 'flag': return 'Flag';
      default: return '';
    }
  };

  return (
    <>
      <div className="flex items-center gap-2">
        {getModerationBadge()}
        
        {submission.moderation_status === 'pending' && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="outline" 
                size="sm" 
                className="h-8 w-8 p-0"
                data-testid={`button-moderate-${submission.id}`}
              >
                <MoreVertical className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem 
                onClick={() => handleModerationClick('approve')}
                className="text-green-700 focus:text-green-700"
                data-testid={`action-approve-${submission.id}`}
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Approve Submission
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => handleModerationClick('reject')}
                className="text-red-700 focus:text-red-700"
                data-testid={`action-reject-${submission.id}`}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Reject Submission
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => handleModerationClick('flag')}
                className="text-orange-700 focus:text-orange-700"
                data-testid={`action-flag-${submission.id}`}
              >
                <Flag className="h-4 w-4 mr-2" />
                Flag for Review
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {submission.moderation_notes && (
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-8 w-8 p-0 text-blue-600"
            title={`Moderation notes: ${submission.moderation_notes}`}
            data-testid={`button-notes-${submission.id}`}
          >
            <MessageSquare className="h-3 w-3" />
          </Button>
        )}
      </div>

      <Dialog open={showNotesDialog} onOpenChange={setShowNotesDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{getActionLabel()} Submission</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-sm font-medium text-gray-900 mb-1">{submission.title}</p>
              <p className="text-sm text-gray-600">by {submission.contributor_name}</p>
            </div>
            
            <div>
              <Label htmlFor="notes">
                Moderation Notes {moderationAction === 'approve' ? '(optional)' : '(recommended)'}
              </Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={`Add notes about this ${moderationAction} decision...`}
                rows={3}
                className="mt-1"
                data-testid="input-moderation-notes"
              />
              {moderationAction === 'flag' && (
                <p className="text-sm text-orange-600 mt-1">
                  Please specify the reason for flagging this submission.
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowNotesDialog(false)}
              data-testid="button-cancel-moderation"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitModeration}
              disabled={moderateSubmission.isPending}
              className={
                moderationAction === 'approve' ? 'bg-green-600 hover:bg-green-700' :
                moderationAction === 'reject' ? 'bg-red-600 hover:bg-red-700' :
                'bg-orange-600 hover:bg-orange-700'
              }
              data-testid="button-confirm-moderation"
            >
              {moderateSubmission.isPending ? 'Processing...' : getActionLabel()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}