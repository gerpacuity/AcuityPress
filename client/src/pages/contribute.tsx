import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, BookOpen, Users, Upload, Clock } from "lucide-react";

interface ProjectData {
  project: {
    id: string;
    title: string;
    description: string;
    status: string;
    created_at: string;
  };
  stats: {
    totalStories: number;
    contributors: number;
    transcribed: number;
    processing: number;
    uploaded: number;
  };
}

export default function ContributePage() {
  const params = useParams();
  const projectId = params.id;

  // Fetch project details
  const { data: projectData, isLoading, error } = useQuery<ProjectData>({
    queryKey: ['/api/book-projects', projectId],
    enabled: !!projectId
  });

  const project = projectData?.project;
  const stats = projectData?.stats;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <div className="flex justify-center items-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading project...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <Card className="p-12 text-center">
            <div className="flex flex-col items-center">
              <BookOpen className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">Project Not Found</h3>
              <p className="text-muted-foreground mb-6">
                The community project you're looking for doesn't exist or is no longer accepting contributions.
              </p>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center px-4 py-2 rounded-full bg-indigo-100 text-indigo-700 text-sm font-medium mb-6">
            <BookOpen className="h-4 w-4 mr-2" />
            Community History Project
          </div>
          <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
            {project.title}
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            {project.description}
          </p>
        </div>

        {/* Project Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
            <Card className="text-center">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-indigo-600">{stats.totalStories}</div>
                <div className="text-sm text-gray-600">Stories Shared</div>
              </CardContent>
            </Card>
            <Card className="text-center">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-green-600">{stats.contributors}</div>
                <div className="text-sm text-gray-600">Contributors</div>
              </CardContent>
            </Card>
            <Card className="text-center">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-blue-600">{stats.transcribed}</div>
                <div className="text-sm text-gray-600">Transcribed</div>
              </CardContent>
            </Card>
            <Card className="text-center">
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-orange-600">{stats.processing}</div>
                <div className="text-sm text-gray-600">Processing</div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Main Action Card */}
        <Card className="border-2 border-indigo-200 bg-gradient-to-br from-white to-indigo-50/30 shadow-xl">
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-4">
              <div className="p-4 bg-indigo-100 rounded-full">
                <Upload className="h-8 w-8 text-indigo-600" />
              </div>
            </div>
            <CardTitle className="text-2xl text-gray-900">Share Your Story</CardTitle>
            <CardDescription className="text-lg text-gray-600">
              Help preserve our community's history by contributing your audio recordings, photos, and documents
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* What You Can Share */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">What You Can Contribute:</h3>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="flex items-center space-x-3 p-3 bg-white rounded-lg border">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <svg className="h-5 w-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M18 3a1 1 0 00-1.196-.98L8 3.75 2.804 1.02A1 1 0 001 2v11.5a1 1 0 001.196.98L8 12.75l5.196 1.73A1 1 0 0014 13.5V2a1 1 0 00-1.196-.98z"/>
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">Audio Stories</div>
                    <div className="text-sm text-gray-600">Interviews & recordings</div>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-white rounded-lg border">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <svg className="h-5 w-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd"/>
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">Historical Photos</div>
                    <div className="text-sm text-gray-600">Images & pictures</div>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-white rounded-lg border">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <svg className="h-5 w-5 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 0h8v12H6V4z" clipRule="evenodd"/>
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">Documents</div>
                    <div className="text-sm text-gray-600">Letters & papers</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Call to Action */}
            <div className="pt-6 border-t">
              <Button 
                size="lg" 
                className="w-full h-14 text-lg bg-indigo-600 hover:bg-indigo-700"
                asChild
              >
                <Link href={`/upload?project=${project.id}`}>
                  <Upload className="mr-3 h-5 w-5" />
                  Start Contributing
                  <ArrowRight className="ml-3 h-5 w-5" />
                </Link>
              </Button>
              <p className="text-center text-sm text-gray-500 mt-3">
                Your contributions help preserve our community's valuable history
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Status Badge */}
        <div className="flex justify-center mt-8">
          <Badge 
            variant={project.status === 'active' ? 'default' : 'secondary'}
            className="px-4 py-2"
          >
            {project.status === 'active' ? '🟢 Actively Collecting Stories' : '⏸️ Not Currently Accepting Contributions'}
          </Badge>
        </div>
      </div>
    </div>
  );
}