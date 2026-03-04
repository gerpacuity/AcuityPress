import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { 
  Mic, 
  FileText, 
  Camera, 
  Globe, 
  FileAudio, 
  Image, 
  Download 
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface UploadTabProps {
  projectId: string;
}

export function UploadTab({ projectId }: UploadTabProps) {
  const [activeUploadType, setActiveUploadType] = useState<'audio' | 'document' | 'photo' | 'url'>('audio');
  const { toast } = useToast();

  return (
    <div className="space-y-6">
      {/* Upload Type Selection */}
      <div className="grid grid-cols-4 gap-4">
        <Button
          variant="outline"
          onClick={() => setActiveUploadType('audio')}
          className={`flex flex-col items-center p-6 h-auto border-0 text-white font-medium transition-all ${
            activeUploadType === 'audio' 
              ? 'bg-gradient-to-br from-blue-600 to-blue-700 shadow-lg scale-105' 
              : 'bg-gradient-to-br from-blue-400 to-blue-500 hover:from-blue-500 hover:to-blue-600 hover:scale-102'
          }`}
          data-testid="button-upload-audio"
        >
          <Mic className="h-8 w-8 mb-2" />
          <span>Audio Files</span>
        </Button>
        <Button
          variant="outline"
          onClick={() => setActiveUploadType('document')}
          className={`flex flex-col items-center p-6 h-auto border-0 text-white font-medium transition-all ${
            activeUploadType === 'document' 
              ? 'bg-gradient-to-br from-blue-700 to-blue-800 shadow-lg scale-105' 
              : 'bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 hover:scale-102'
          }`}
          data-testid="button-upload-document"
        >
          <FileText className="h-8 w-8 mb-2" />
          <span>Supporting Files</span>
        </Button>
        <Button
          variant="outline"
          onClick={() => setActiveUploadType('photo')}
          className={`flex flex-col items-center p-6 h-auto border-0 text-white font-medium transition-all ${
            activeUploadType === 'photo' 
              ? 'bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg scale-105' 
              : 'bg-gradient-to-br from-blue-300 to-blue-400 hover:from-blue-400 hover:to-blue-500 hover:scale-102'
          }`}
          data-testid="button-upload-photo"
        >
          <Camera className="h-8 w-8 mb-2" />
          <span>Take Photo</span>
        </Button>
        <Button
          variant="outline"
          onClick={() => setActiveUploadType('url')}
          className={`flex flex-col items-center p-6 h-auto border-0 text-white font-medium transition-all ${
            activeUploadType === 'url' 
              ? 'bg-gradient-to-br from-blue-800 to-blue-900 shadow-lg scale-105' 
              : 'bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 hover:scale-102'
          }`}
          data-testid="button-upload-url"
        >
          <Globe className="h-8 w-8 mb-2" />
          <span>Import from URL</span>
        </Button>
      </div>

      {/* Upload Interface based on type */}
      {activeUploadType === 'audio' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileAudio className="h-5 w-5 mr-2" />
              Upload Audio Recording
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">Share your stories, interviews, or memories through audio recordings.</p>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <Mic className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-700 mb-2">Drop audio files or click to browse</p>
              <p className="text-sm text-gray-500">Supports MP3, WAV, M4A and other audio formats</p>
            </div>
          </CardContent>
        </Card>
      )}

      {activeUploadType === 'document' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="h-5 w-5 mr-2" />
              Upload Document
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">Share historical documents, letters, or written materials.</p>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-700 mb-2">Drop documents or click to browse</p>
              <p className="text-sm text-gray-500">Supports PDF, DOC, TXT and image files</p>
            </div>
          </CardContent>
        </Card>
      )}

      {activeUploadType === 'photo' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Image className="h-5 w-5 mr-2" />
              Upload Photo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">Share historical photos, documents, or visual memories.</p>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <Camera className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-700 mb-2">Drop photos or click to browse</p>
              <p className="text-sm text-gray-500">Supports JPG, PNG, HEIC and other image formats</p>
            </div>
          </CardContent>
        </Card>
      )}

      {activeUploadType === 'url' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Globe className="h-5 w-5 mr-2" />
              Import Web Content
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">Import content from web pages, articles, or online archives.</p>
            <div className="space-y-4">
              <Input 
                placeholder="https://example.com/article-or-content"
                className="text-lg p-4"
                data-testid="input-url"
              />
              <Button className="w-full" data-testid="button-import-url">
                <Download className="h-4 w-4 mr-2" />
                Import Content
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}