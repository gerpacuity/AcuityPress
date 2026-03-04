import { Badge } from '@/components/ui/badge';
import { 
  Upload, 
  Mic, 
  FileText, 
  Sparkles, 
  Eye, 
  Check, 
  X, 
  AlertTriangle,
  type LucideIcon
} from 'lucide-react';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusConfig: Record<string, {
  label: string;
  Icon: LucideIcon;
  variant: 'default' | 'secondary' | 'destructive';
  color: string;
  animated?: boolean;
}> = {
  uploaded: {
    label: 'Uploaded',
    Icon: Upload,
    variant: 'secondary',
    color: 'bg-blue-500'
  },
  transcribing: {
    label: 'Transcribing',
    Icon: Mic,
    variant: 'default',
    color: 'bg-amber-500',
    animated: true
  },
  transcribed: {
    label: 'Transcribed',
    Icon: FileText,
    variant: 'secondary',
    color: 'bg-green-500'
  },

  error: {
    label: 'Error',
    Icon: AlertTriangle,
    variant: 'destructive',
    color: 'bg-red-600'
  }
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.uploaded;
  const { Icon } = config;
  
  return (
    <Badge 
      variant={config.variant} 
      className={`${className} ${config.animated ? 'animate-pulse' : ''}`}
      data-testid={`status-${status}`}
    >
      <Icon className="h-3 w-3 mr-1" />
      {config.label}
    </Badge>
  );
}

export function StatusProgress({ status }: { status: string }) {
  const steps = ['uploaded', 'transcribing', 'transcribed'];
  const currentIndex = steps.indexOf(status);
  
  return (
    <div className="mb-3">
      {/* Progress bar */}
      <div className="relative">
        <div className="flex items-center justify-between mb-2">
          {steps.map((step, index) => {
            const config = statusConfig[step];
            if (!config) return null;
            const { Icon } = config;
            const isActive = index <= currentIndex;
            const isCurrent = index === currentIndex;
            
            return (
              <div key={step} className="flex flex-col items-center relative z-10">
                <div 
                  className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                    isActive 
                      ? `${config.color} border-transparent text-white ${isCurrent && config.animated ? 'animate-pulse shadow-lg' : ''}` 
                      : 'bg-white border-gray-300 text-gray-400'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className={`text-xs mt-2 font-medium transition-colors ${
                  isActive ? 'text-gray-900' : 'text-gray-500'
                }`}>
                  {config.label}
                </span>
                {isCurrent && status === 'transcribing' && (
                  <div className="text-xs text-amber-600 mt-1 animate-pulse">
                    Processing...
                  </div>
                )}
              </div>
            );
          })}
        </div>
        
        {/* Progress line */}
        <div className="absolute top-5 left-5 right-5 h-0.5 bg-gray-200 -z-0">
          <div 
            className="h-full bg-gradient-to-r from-blue-500 via-amber-500 to-green-500 transition-all duration-1000 ease-out"
            style={{ width: `${(currentIndex / (steps.length - 1)) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
