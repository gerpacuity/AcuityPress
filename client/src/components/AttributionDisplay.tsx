import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  FileText, Calendar, MapPin, User, Building, 
  ChevronDown, ChevronUp, Eye, Info, Clock 
} from 'lucide-react';
import type { Submission } from '@shared/schema';

interface AttributionMetadata {
  detectedText?: string;
  potentialAuthor?: string;
  potentialDate?: string;
  potentialLocation?: string;
  documentType?: string;
  historicalPeriod?: string;
  subjects?: string[];
  landmark?: string;
  confidence: number;
  extractedInfo: {
    names?: string[];
    dates?: string[];
    locations?: string[];
    organizations?: string[];
  };
}

interface AttributionDisplayProps {
  submission: Submission;
}

export function AttributionDisplay({ submission }: AttributionDisplayProps) {
  const [showDetails, setShowDetails] = useState(false);

  if (!submission.attribution_metadata && !submission.attribution_summary) {
    return null;
  }

  let metadata: AttributionMetadata | null = null;
  try {
    metadata = submission.attribution_metadata ? JSON.parse(submission.attribution_metadata) : null;
  } catch (error) {
    console.error('Error parsing attribution metadata:', error);
  }

  const getConfidenceBadge = (confidence: number) => {
    if (confidence >= 70) {
      return <Badge variant="default" className="bg-green-100 text-green-800 border-green-200">
        High Confidence ({confidence}%)
      </Badge>;
    } else if (confidence >= 40) {
      return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200">
        Medium Confidence ({confidence}%)
      </Badge>;
    } else {
      return <Badge variant="outline" className="bg-gray-100 text-gray-600 border-gray-200">
        Low Confidence ({confidence}%)
      </Badge>;
    }
  };

  const getDocumentTypeIcon = (type?: string) => {
    switch (type) {
      case 'photograph': return '📸';
      case 'letter': return '✉️';
      case 'newspaper': return '📰';
      case 'certificate': return '📜';
      case 'diary': return '📔';
      case 'book': return '📖';
      case 'article': return '📄';
      default: return '📄';
    }
  };

  return (
    <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-blue-600" />
          <h4 className="font-semibold text-blue-900">Attribution Analysis</h4>
          {metadata && getConfidenceBadge(metadata.confidence)}
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowDetails(!showDetails)}
          className="text-blue-700 hover:text-blue-900 p-1"
          data-testid={`button-toggle-attribution-${submission.id}`}
        >
          {showDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
      </div>

      {/* Summary */}
      {submission.attribution_summary && (
        <p className="text-sm text-blue-800 mb-3" data-testid={`text-attribution-summary-${submission.id}`}>
          {submission.attribution_summary}
        </p>
      )}

      {/* Quick Info Row */}
      {metadata && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-blue-700">
          {metadata.documentType && (
            <div className="flex items-center">
              <span className="mr-1">{getDocumentTypeIcon(metadata.documentType)}</span>
              <span className="capitalize">{metadata.documentType}</span>
            </div>
          )}
          
          {metadata.potentialDate && (
            <div className="flex items-center">
              <Calendar className="h-3 w-3 mr-1" />
              <span>{metadata.potentialDate}</span>
            </div>
          )}
          
          {metadata.potentialLocation && (
            <div className="flex items-center">
              <MapPin className="h-3 w-3 mr-1" />
              <span>{metadata.potentialLocation}</span>
            </div>
          )}
          
          {metadata.potentialAuthor && (
            <div className="flex items-center">
              <User className="h-3 w-3 mr-1" />
              <span>{metadata.potentialAuthor}</span>
            </div>
          )}
        </div>
      )}

      {/* Detailed Information */}
      {showDetails && metadata && (
        <div className="mt-4 pt-4 border-t border-blue-200">
          <div className="grid gap-4">
            
            {/* Detected Text */}
            {metadata.detectedText && (
              <div>
                <h5 className="font-medium text-blue-900 mb-2 flex items-center">
                  <FileText className="h-4 w-4 mr-2" />
                  Detected Text
                </h5>
                <div className="bg-white p-3 rounded border text-sm text-gray-700 max-h-32 overflow-y-auto">
                  {metadata.detectedText}
                </div>
              </div>
            )}

            {/* Extracted Entities */}
            <div className="grid md:grid-cols-2 gap-4">
              {metadata.extractedInfo.names && metadata.extractedInfo.names.length > 0 && (
                <div>
                  <h5 className="font-medium text-blue-900 mb-2 flex items-center">
                    <User className="h-4 w-4 mr-2" />
                    People Mentioned
                  </h5>
                  <div className="flex flex-wrap gap-1">
                    {metadata.extractedInfo.names.map((name, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {metadata.extractedInfo.locations && metadata.extractedInfo.locations.length > 0 && (
                <div>
                  <h5 className="font-medium text-blue-900 mb-2 flex items-center">
                    <MapPin className="h-4 w-4 mr-2" />
                    Locations
                  </h5>
                  <div className="flex flex-wrap gap-1">
                    {metadata.extractedInfo.locations.map((location, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {location}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {metadata.extractedInfo.organizations && metadata.extractedInfo.organizations.length > 0 && (
                <div>
                  <h5 className="font-medium text-blue-900 mb-2 flex items-center">
                    <Building className="h-4 w-4 mr-2" />
                    Organizations
                  </h5>
                  <div className="flex flex-wrap gap-1">
                    {metadata.extractedInfo.organizations.map((org, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {org}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {metadata.extractedInfo.dates && metadata.extractedInfo.dates.length > 0 && (
                <div>
                  <h5 className="font-medium text-blue-900 mb-2 flex items-center">
                    <Clock className="h-4 w-4 mr-2" />
                    Dates Found
                  </h5>
                  <div className="flex flex-wrap gap-1">
                    {metadata.extractedInfo.dates.map((date, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {date}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Additional Context */}
            {(metadata.historicalPeriod || metadata.subjects?.length || metadata.landmark) && (
              <div className="pt-3 border-t border-blue-100">
                <h5 className="font-medium text-blue-900 mb-2">Additional Context</h5>
                <div className="text-sm text-blue-800 space-y-1">
                  {metadata.historicalPeriod && (
                    <div>Historical Period: <span className="font-medium">{metadata.historicalPeriod}</span></div>
                  )}
                  {metadata.landmark && (
                    <div>Landmark: <span className="font-medium">{metadata.landmark}</span></div>
                  )}
                  {metadata.subjects && metadata.subjects.length > 0 && (
                    <div>
                      Topics: {metadata.subjects.map((subject, index) => (
                        <Badge key={index} variant="outline" className="ml-1 text-xs">
                          {subject}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="text-xs text-blue-600 bg-blue-100 p-2 rounded">
              <strong>Note:</strong> This attribution analysis is automated and may contain errors. 
              Please verify important details independently for historical accuracy.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}