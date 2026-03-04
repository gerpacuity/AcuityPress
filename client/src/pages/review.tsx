import { useState } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useChapters, useChapter, useCreateComment, useUpdateChapterStatus } from '@/hooks/use-submissions';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { 
  ThumbsUp, 
  MessageSquare, 
  Flag, 
  Check, 
  X, 
  ArrowLeft, 
  Eye 
} from 'lucide-react';

interface ParagraphProps {
  paragraph: {
    text: string;
    source: string;
    confidence: number;
  };
  index: number;
  chapterId: string;
  comments: Array<{
    id: string;
    paragraph_index: number;
    content: string;
    type: string;
    created_at: string;
    author_name: string;
  }>;
}

function ParagraphSection({ paragraph, index, chapterId, comments }: ParagraphProps) {
  const [isCommenting, setIsCommenting] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [isApproved, setIsApproved] = useState(false);
  
  const createComment = useCreateComment();
  const { toast } = useToast();

  const paragraphComments = comments.filter(c => c.paragraph_index === index);

  const handleApprove = () => {
    setIsApproved(!isApproved);
    toast({
      title: isApproved ? "Approval Removed" : "Paragraph Approved", 
      description: `Paragraph ${index + 1} ${isApproved ? 'unmarked' : 'marked'} as approved.`
    });
  };

  const handleComment = () => {
    setIsCommenting(!isCommenting);
    if (!isCommenting) {
      setCommentText('');
    }
  };

  const submitComment = async () => {
    if (!commentText.trim()) return;

    try {
      await createComment.mutateAsync({
        submissionId: chapterId,
        paragraph_index: index,
        content: commentText,
        type: 'comment',
        userEmail: 'reviewer@herobooks.com' // In a real app, this would come from auth
      });

      setCommentText('');
      setIsCommenting(false);
      
      toast({
        title: "Comment Added",
        description: "Your comment has been submitted."
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit comment.",
        variant: "destructive"
      });
    }
  };

  const getSourceBadgeColor = (source: string) => {
    if (source.includes('direct quote') || source.includes('testimony')) return 'bg-green-500';
    if (source.includes('historical') || source.includes('records')) return 'bg-orange-500';
    if (source.includes('generated') || source.includes('conclusion')) return 'bg-blue-500';
    return 'bg-gray-500';
  };

  return (
    <div 
      className={`paragraph-section mb-6 p-4 rounded-lg transition-all border-l-4 ${
        isApproved 
          ? 'bg-green-50 border-green-500 hover:bg-green-100' 
          : paragraphComments.length > 0 
            ? 'bg-blue-50 border-blue-500' 
            : 'hover:bg-gray-50 border-transparent hover:border-primary'
      }`}
      data-testid={`paragraph-${index}`}
    >
      <p className="text-gray-900 leading-relaxed mb-3 cursor-pointer">
        {paragraph.text}
      </p>
      
      <div className="flex items-center justify-between text-sm mb-3">
        <div className="flex items-center space-x-4">
          <Button 
            variant={isApproved ? "default" : "outline"}
            size="sm"
            onClick={handleApprove}
            className={isApproved ? "bg-green-600 hover:bg-green-700" : ""}
            data-testid={`button-approve-paragraph-${index}`}
          >
            <ThumbsUp className="h-3 w-3 mr-1" />
            {isApproved ? 'Approved' : 'Approve'}
          </Button>
          
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleComment}
            className={paragraphComments.length > 0 ? "bg-blue-100" : ""}
            data-testid={`button-comment-paragraph-${index}`}
          >
            <MessageSquare className="h-3 w-3 mr-1" />
            {paragraphComments.length > 0 ? `${paragraphComments.length} Comment${paragraphComments.length > 1 ? 's' : ''}` : 'Comment'}
          </Button>
          
          <Button variant="outline" size="sm" data-testid={`button-flag-paragraph-${index}`}>
            <Flag className="h-3 w-3 mr-1" />
            Flag
          </Button>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="text-gray-500">{paragraph.source}</span>
          <div className={`w-2 h-2 rounded-full ${getSourceBadgeColor(paragraph.source)}`}></div>
        </div>
      </div>

      {/* Comment Box */}
      {isCommenting && (
        <div className="mt-3">
          <Textarea 
            placeholder="Add your comment or suggestion..."
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            rows={3}
            data-testid={`textarea-comment-${index}`}
          />
          <div className="flex items-center justify-end space-x-2 mt-2">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={handleComment}
              data-testid={`button-cancel-comment-${index}`}
            >
              Cancel
            </Button>
            <Button 
              size="sm"
              onClick={submitComment}
              disabled={!commentText.trim() || createComment.isPending}
              data-testid={`button-submit-comment-${index}`}
            >
              {createComment.isPending ? 'Submitting...' : 'Submit'}
            </Button>
          </div>
        </div>
      )}

      {/* Existing Comments */}
      {paragraphComments.map((comment) => (
        <div key={comment.id} className="mt-3 bg-white p-3 rounded-lg border border-gray-200">
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-gray-700">
                {comment.author_name?.charAt(0) || 'U'}
              </span>
            </div>
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <span className="font-medium text-gray-900">{comment.author_name || 'Anonymous'}</span>
                <span className="text-xs text-gray-500">
                  {formatDistanceToNow(new Date(comment.created_at))} ago
                </span>
              </div>
              <p className="text-sm text-gray-700">{comment.content}</p>
              <div className="flex items-center space-x-2 mt-2">
                <Button variant="ghost" size="sm" className="text-xs">Reply</Button>
                <Button variant="ghost" size="sm" className="text-xs">Helpful</Button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ReviewPage() {
  const [location] = useLocation();
  // Extract submission ID from URL query params
  const submissionId = new URLSearchParams(location.split('?')[1] || '').get('submission');
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  
  const { data: chaptersData, isLoading: chaptersLoading } = useChapters();
  const { data: chapterData, isLoading: chapterLoading } = useChapter(selectedChapterId || '');
  const updateChapterStatus = useUpdateChapterStatus();
  const { toast } = useToast();

  const chapters = chaptersData?.chapters || [];
  const currentChapter = chapterData?.chapter;
  const submission = chapterData?.submission;
  const comments = chapterData?.comments || [];

  // Auto-select chapter if submission ID is provided
  if (submissionId && !selectedChapterId && chapters.length > 0) {
    const matchingChapter = chapters.find((c: any) => c.submission_title);
    if (matchingChapter) {
      setSelectedChapterId(matchingChapter.id);
    }
  }

  const handleChapterAction = async (action: 'approved' | 'rejected') => {
    if (!selectedChapterId) return;

    try {
      await updateChapterStatus.mutateAsync({
        chapterId: selectedChapterId,
        status: action
      });

      toast({
        title: action === 'approved' ? "Chapter Approved" : "Chapter Rejected",
        description: `The chapter has been ${action}.`
      });

      // Reset selection to go back to list
      setSelectedChapterId(null);
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${action.replace('ed', '')} chapter.`,
        variant: "destructive"
      });
    }
  };

  if (chaptersLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          <span>Loading chapters...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3 mb-6">
        <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
          <Eye className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Review Chapters</h1>
          <p className="text-sm text-gray-600">Review AI-generated chapters and provide feedback</p>
        </div>
      </div>

      {!selectedChapterId ? (
        /* Chapter List View */
        <Card>
          <CardHeader>
            <CardTitle>Chapters Pending Review</CardTitle>
          </CardHeader>
          <CardContent>
            {chapters.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-400 mb-4">
                  <Eye className="h-16 w-16" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Chapters Ready</h3>
                <p className="text-gray-600">Chapters will appear here once audio processing is complete.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {chapters.map((chapter: any) => (
                  <div 
                    key={chapter.id}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => setSelectedChapterId(chapter.id)}
                    data-testid={`chapter-card-${chapter.id}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-gray-900">{chapter.title}</h3>
                      <Badge variant="secondary">
                        <i className="fas fa-clock mr-1"></i>
                        Pending Review
                      </Badge>
                    </div>
                    <div className="text-sm text-gray-500">
                      <span>Contributor: {chapter.contributor_name}</span> • 
                      <span> Generated {formatDistanceToNow(new Date(chapter.created_at))} ago</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        /* Chapter Review View */
        <>
          {/* Chapter Header */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setSelectedChapterId(null)}
                    className="mb-2"
                    data-testid="button-back-to-list"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to List
                  </Button>
                  <h2 className="text-2xl font-semibold text-gray-900">{currentChapter?.title}</h2>
                  {submission && (
                    <p className="text-sm text-gray-500 mt-1">
                      Generated from audio recordings • 
                      Contributor: <span className="font-medium">{submission.contributor_name}</span> • 
                      <span>Draft created {formatDistanceToNow(new Date(currentChapter.created_at))} ago</span>
                    </p>
                  )}
                </div>
                <Badge variant="secondary">
                  <i className="fas fa-clock mr-1"></i>
                  Pending Review
                </Badge>
              </div>
              
              <div className="flex items-center space-x-4">
                <Button 
                  className="bg-green-600 hover:bg-green-700"
                  onClick={() => handleChapterAction('approved')}
                  disabled={updateChapterStatus.isPending}
                  data-testid="button-approve-chapter"
                >
                  <Check className="h-4 w-4 mr-2" />
                  Approve Chapter
                </Button>
                <Button 
                  variant="destructive"
                  onClick={() => handleChapterAction('rejected')}
                  disabled={updateChapterStatus.isPending}
                  data-testid="button-reject-chapter"
                >
                  <X className="h-4 w-4 mr-2" />
                  Reject
                </Button>
                <Button 
                  variant="outline"
                  data-testid="button-suggest-revisions"
                >
                  <i className="fas fa-edit mr-2"></i>
                  Suggest Revisions
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Chapter Content */}
          {chapterLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                <span>Loading chapter...</span>
              </div>
            </div>
          ) : currentChapter ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <i className="fas fa-file-alt mr-3 text-primary"></i>
                  Chapter Draft
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose max-w-none">
                  {currentChapter.paragraphs?.map((paragraph: any, index: number) => (
                    <ParagraphSection
                      key={index}
                      paragraph={paragraph}
                      index={index}
                      chapterId={currentChapter.id}
                      comments={comments}
                    />
                  ))}
                </div>

                {/* Chapter Actions */}
                <div className="border-t border-gray-200 pt-6 mt-6">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">Review Progress:</span> 
                      {/* This would track actual approval status */}
                      0 of {currentChapter.paragraphs?.length || 0} paragraphs approved
                    </div>
                    <div className="flex items-center space-x-3">
                      <Button variant="outline" data-testid="button-save-draft">
                        Save Draft
                      </Button>
                      <Button 
                        className="bg-green-600 hover:bg-green-700"
                        data-testid="button-submit-review"
                      >
                        Submit Review
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* Source Materials */}
          {currentChapter && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <i className="fas fa-archive mr-3 text-accent"></i>
                  Source Materials
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4">
                  {currentChapter.source_items?.map((source: any, index: number) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center space-x-3 mb-2">
                        <i className="fas fa-volume-up text-blue-500"></i>
                        <span className="font-medium">Audio Recording {index + 1}</span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">
                        {source.contributor}'s testimony
                      </p>
                      <Button variant="outline" size="sm" data-testid={`button-listen-source-${index}`}>
                        Listen to source
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
