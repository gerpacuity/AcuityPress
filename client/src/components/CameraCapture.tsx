import { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Camera, RotateCcw, Check, X, SwitchCamera, Image } from 'lucide-react';

interface CameraCaptureProps {
  onPhotoCapture: (photoBlob: Blob) => Promise<void>;
  onClose?: () => void;
}

export function CameraCapture({ onPhotoCapture, onClose }: CameraCaptureProps) {
  const [isActive, setIsActive] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [isProcessing, setIsProcessing] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const { toast } = useToast();

  const startCamera = useCallback(async () => {
    try {
      // Check if getUserMedia is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera not supported in this browser');
      }

      console.log('Requesting camera access...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      
      console.log('Camera access granted');
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      
      setIsActive(true);
    } catch (error) {
      console.error('Camera access error:', error);
      toast({
        title: "Camera Error",
        description: "Unable to access camera. Please check permissions and try again.",
        variant: "destructive"
      });
    }
  }, [facingMode, toast]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsActive(false);
    setCapturedPhoto(null);
  }, []);

  const switchCamera = useCallback(() => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
    if (isActive) {
      stopCamera();
      // Restart with new facing mode
      setTimeout(() => startCamera(), 100);
    }
  }, [isActive, stopCamera, startCamera]);

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    
    if (!context) return;

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw the video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convert to data URL for preview
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    setCapturedPhoto(dataUrl);
    
    // Stop the camera stream
    stopCamera();
  }, [stopCamera]);

  const confirmPhoto = useCallback(async () => {
    if (!canvasRef.current || !capturedPhoto) return;

    setIsProcessing(true);
    
    try {
      // Convert canvas to blob
      const canvas = canvasRef.current;
      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((blob) => {
          resolve(blob!);
        }, 'image/jpeg', 0.8);
      });

      await onPhotoCapture(blob);
      
      toast({
        title: "Photo Captured",
        description: "Your photo has been added successfully!",
        variant: "default"
      });
      
      setCapturedPhoto(null);
      onClose?.();
    } catch (error) {
      console.error('Photo capture error:', error);
      toast({
        title: "Capture Error",
        description: "Failed to save the photo. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  }, [capturedPhoto, onPhotoCapture, onClose, toast]);

  const retakePhoto = useCallback(() => {
    setCapturedPhoto(null);
    startCamera();
  }, [startCamera]);

  if (capturedPhoto) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Image className="mr-2 h-5 w-5" />
            Photo Preview
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <img 
              src={capturedPhoto} 
              alt="Captured photo" 
              className="w-full rounded-lg"
            />
          </div>
          
          <div className="flex gap-2">
            <Button
              onClick={retakePhoto}
              variant="outline"
              className="flex-1"
              disabled={isProcessing}
              data-testid="button-retake-photo"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Retake
            </Button>
            <Button
              onClick={confirmPhoto}
              className="flex-1 bg-green-600 hover:bg-green-700"
              disabled={isProcessing}
              data-testid="button-confirm-photo"
            >
              <Check className="h-4 w-4 mr-2" />
              {isProcessing ? 'Saving...' : 'Use Photo'}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Camera className="mr-2 h-5 w-5" />
            Take Photo
          </div>
          {onClose && (
            <Button
              onClick={() => {
                stopCamera();
                onClose();
              }}
              variant="ghost"
              size="sm"
              data-testid="button-close-camera"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isActive ? (
          <div className="text-center space-y-4">
            <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center">
              <Camera className="h-16 w-16 text-gray-400" />
            </div>
            <Button
              onClick={startCamera}
              className="w-full"
              data-testid="button-start-camera"
            >
              <Camera className="h-4 w-4 mr-2" />
              Start Camera
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full rounded-lg bg-black"
                style={{ aspectRatio: '16/9' }}
              />
              
              {/* Camera controls overlay */}
              <div className="absolute bottom-2 left-2 right-2 flex justify-between items-center">
                <Button
                  onClick={switchCamera}
                  variant="secondary"
                  size="sm"
                  className="bg-black/50 hover:bg-black/70 text-white"
                  data-testid="button-switch-camera"
                >
                  <SwitchCamera className="h-4 w-4" />
                </Button>
                
                <Button
                  onClick={capturePhoto}
                  size="lg"
                  className="bg-white hover:bg-gray-100 text-black rounded-full"
                  data-testid="button-capture-photo"
                >
                  <Camera className="h-6 w-6" />
                </Button>
                
                <Button
                  onClick={stopCamera}
                  variant="secondary"
                  size="sm"
                  className="bg-black/50 hover:bg-black/70 text-white"
                  data-testid="button-stop-camera"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
        
        {/* Hidden canvas for photo capture */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </CardContent>
    </Card>
  );
}