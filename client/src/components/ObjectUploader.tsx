import { useState } from "react";
import type { ReactNode } from "react";
import Uppy from "@uppy/core";
import { DashboardModal } from "@uppy/react";
import "@uppy/core/dist/style.min.css";
import "@uppy/dashboard/dist/style.min.css";
import AwsS3 from "@uppy/aws-s3";
import type { UploadResult } from "@uppy/core";
import { Button } from "@/components/ui/button";

interface ObjectUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  onGetUploadParameters: () => Promise<{
    method: "PUT";
    url: string;
  }>;
  onComplete?: (
    result: UploadResult<Record<string, unknown>, Record<string, unknown>>
  ) => void;
  onFileSelected?: (files: Array<{name: string, type: string, size: number, detectedType: 'audio' | 'photo' | 'document'}>) => void;
  buttonClassName?: string;
  children: ReactNode;
}

/**
 * A file upload component that renders as a button and provides a modal interface for
 * file management.
 */
export function ObjectUploader({
  maxNumberOfFiles = 10, // Allow up to 10 files by default
  maxFileSize = 104857600, // 100MB default
  onGetUploadParameters,
  onComplete,
  onFileSelected,
  buttonClassName,
  children,
}: ObjectUploaderProps) {
  const [showModal, setShowModal] = useState(false);
  // File type detection function
  const determineFileType = (fileName: string, mimeType?: string): 'audio' | 'photo' | 'document' => {
    const ext = fileName.toLowerCase().split('.').pop() || '';
    const mime = mimeType?.toLowerCase() || '';
    
    if (['mp3', 'wav', 'm4a', 'flac', 'webm', 'aac', 'ogg'].includes(ext) || mime.startsWith('audio/')) {
      return 'audio';
    }
    
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'bmp'].includes(ext) || mime.startsWith('image/')) {
      return 'photo';
    }
    
    return 'document';
  };

  const [uppy] = useState(() => {
    const uppyInstance = new Uppy({
      restrictions: {
        maxNumberOfFiles,
        maxFileSize,
      },
      autoProceed: false,
    })
      .use(AwsS3, {
        shouldUseMultipart: false,
        getUploadParameters: async (file) => {
          console.log('Getting upload parameters for file:', file.name);
          try {
            const result = await onGetUploadParameters();
            console.log('Upload parameters received:', result);
            return result;
          } catch (error) {
            console.error('Error getting upload parameters:', error);
            throw error;
          }
        },
      })
      .on('file-added', (file) => {
        // Detect file type immediately when file is added
        const detectedType = determineFileType(file.name || '', file.type);
        console.log(`File added: ${file.name || 'unknown'}, detected type: ${detectedType}`);
        
        // Store detected type in file metadata
        uppyInstance.setFileMeta(file.id, {
          ...file.meta,
          detectedType: detectedType
        });
        
        // Notify parent component
        if (onFileSelected) {
          const allFiles = Object.values(uppyInstance.getFiles()).map(f => ({
            name: f.name || 'unknown',
            type: f.type || '',
            size: f.size || 0,
            detectedType: (f.meta as any).detectedType || determineFileType(f.name || '', f.type || '')
          }));
          onFileSelected(allFiles);
        }
      })
      .on("complete", (result) => {
        console.log('Upload complete:', result);
        onComplete?.(result);
      })
      .on("error", (error) => {
        console.error('Uppy error:', error);
      });
    
    return uppyInstance;
  });

  return (
    <div>
      <Button onClick={() => setShowModal(true)} className={buttonClassName}>
        {children}
      </Button>

      <DashboardModal
        uppy={uppy}
        open={showModal}
        onRequestClose={() => setShowModal(false)}
        proudlyDisplayPoweredByUppy={false}
      />
    </div>
  );
}