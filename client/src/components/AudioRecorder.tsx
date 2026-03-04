import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Mic, Square, Play, Pause, Trash2 } from 'lucide-react';

interface AudioRecorderProps {
  onRecordingComplete: (audioBlob: Blob) => Promise<void>;
  maxDuration?: number; // in seconds
}

export function AudioRecorder({ onRecordingComplete, maxDuration = 600 }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [duration, setDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const animationRef = useRef<number | null>(null);
  
  const { toast } = useToast();

  const analyzeAudio = () => {
    if (analyserRef.current && dataArrayRef.current) {
      analyserRef.current.getByteFrequencyData(dataArrayRef.current);
      
      // Calculate RMS (Root Mean Square) for audio level
      let sum = 0;
      for (let i = 0; i < dataArrayRef.current.length; i++) {
        sum += dataArrayRef.current[i] * dataArrayRef.current[i];
      }
      const rms = Math.sqrt(sum / dataArrayRef.current.length);
      const level = Math.min(100, (rms / 128) * 100); // Normalize to 0-100
      
      setAudioLevel(level);
      
      if (isRecording) {
        animationRef.current = requestAnimationFrame(analyzeAudio);
      }
    }
  };

  const startRecording = async () => {
    try {
      // Check if getUserMedia is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('getUserMedia not supported in this browser');
      }

      console.log('Requesting microphone access...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log('Microphone access granted');
      
      // Set up audio analysis
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      analyserRef.current = audioContext.createAnalyser();
      analyserRef.current.fftSize = 256;
      const bufferLength = analyserRef.current.frequencyBinCount;
      dataArrayRef.current = new Uint8Array(bufferLength);
      source.connect(analyserRef.current);
      
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];
      
      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setRecordedBlob(audioBlob);
        
        // Clean up stream and audio context
        stream.getTracks().forEach(track => track.stop());
        audioContext.close();
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current);
          animationRef.current = null;
        }
        setAudioLevel(0);
      };
      
      mediaRecorderRef.current.start();
      setIsRecording(true);
      setDuration(0);
      
      // Start audio level monitoring
      analyzeAudio();
      
      // Start duration timer
      intervalRef.current = setInterval(() => {
        setDuration(prev => {
          if (prev >= maxDuration) {
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
      
    } catch (error) {
      console.error('Microphone access error:', error);
      let errorMessage = "Unable to access microphone.";
      
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          errorMessage = "Microphone access denied. Please allow microphone permissions and try again.";
        } else if (error.name === 'NotFoundError') {
          errorMessage = "No microphone found. Please connect a microphone and try again.";
        } else if (error.name === 'NotSupportedError') {
          errorMessage = "Microphone access not supported. Try using HTTPS or a different browser.";
        } else if (error.message.includes('getUserMedia not supported')) {
          errorMessage = "Your browser doesn't support audio recording. Please use Chrome, Firefox, or Safari.";
        } else {
          errorMessage = `Microphone error: ${error.message}`;
        }
      }
      
      toast({
        title: "Recording Error",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    
    setIsRecording(false);
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    
    setAudioLevel(0);
  };

  const playRecording = () => {
    if (recordedBlob && !isPlaying) {
      const audioURL = URL.createObjectURL(recordedBlob);
      audioRef.current = new Audio(audioURL);
      
      audioRef.current.onended = () => {
        setIsPlaying(false);
        URL.revokeObjectURL(audioURL);
      };
      
      audioRef.current.play();
      setIsPlaying(true);
    } else if (audioRef.current && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const uploadRecording = async () => {
    if (recordedBlob) {
      try {
        await onRecordingComplete(recordedBlob);
        setRecordedBlob(null);
        setDuration(0);
        
        toast({
          title: "Recording Uploaded",
          description: "Your audio recording has been uploaded successfully"
        });
      } catch (error) {
        toast({
          title: "Upload Error",
          description: "Failed to upload recording",
          variant: "destructive"
        });
      }
    }
  };

  const deleteRecording = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setRecordedBlob(null);
    setIsPlaying(false);
    setDuration(0);
    
    toast({
      title: "Recording Deleted",
      description: "Your recording has been deleted"
    });
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Mic className="mr-3 h-5 w-5 text-primary" />
          Record Audio Story
        </CardTitle>
        <p className="text-sm text-gray-600 mt-2">
          Record your story directly in the browser. If recording doesn't work, you can always upload an audio file you've recorded elsewhere.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <div className="text-3xl font-mono text-primary mb-4">
            {formatDuration(duration)}
          </div>

          {isRecording && (
            <div className="mb-4">
              <div className="text-sm text-gray-600 mb-2">Audio Level</div>
              <div className="w-full max-w-xs mx-auto bg-gray-200 rounded-full h-3 overflow-hidden">
                <div 
                  className="h-full transition-all duration-75 rounded-full"
                  style={{ 
                    width: `${audioLevel}%`,
                    backgroundColor: audioLevel > 70 ? '#ef4444' : 
                                   audioLevel > 30 ? '#f59e0b' : 
                                   audioLevel > 5 ? '#10b981' : '#6b7280'
                  }}
                  data-testid="audio-level-bar"
                />
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {audioLevel > 5 ? '🎤 Recording...' : '🔇 Speak louder'}
              </div>
            </div>
          )}
          
          <div className="flex items-center justify-center space-x-4">
            {!isRecording ? (
              <Button
                onClick={startRecording}
                className="bg-red-600 hover:bg-red-700"
                data-testid="button-start-recording"
              >
                <Mic className="mr-2 h-4 w-4" />
                Start Recording
              </Button>
            ) : (
              <Button
                onClick={stopRecording}
                variant="outline"
                data-testid="button-stop-recording"
              >
                <Square className="mr-2 h-4 w-4" />
                Stop Recording
              </Button>
            )}
          </div>
          
          {isRecording && (
            <div className="mt-2 text-sm text-gray-500">
              Max duration: {Math.floor(maxDuration / 60)} minutes
            </div>
          )}
        </div>

        {recordedBlob && (
          <div className="border-t pt-4">
            <div className="flex items-center justify-center space-x-3">
              <Button
                onClick={playRecording}
                variant="outline"
                data-testid="button-play-recording"
              >
                {isPlaying ? (
                  <>
                    <Pause className="mr-2 h-4 w-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="mr-2 h-4 w-4" />
                    Play
                  </>
                )}
              </Button>
              
              <Button
                onClick={deleteRecording}
                variant="outline"
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                data-testid="button-delete-recording"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
              
              <Button
                onClick={uploadRecording}
                className="bg-green-600 hover:bg-green-700"
                data-testid="button-upload-recording"
              >
                Upload Recording
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}