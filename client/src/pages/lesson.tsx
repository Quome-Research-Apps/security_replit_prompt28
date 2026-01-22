import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { VideoPlayer } from "@/components/video-player";
import { QuizViewer } from "@/components/quiz-viewer";
import { LessonList } from "@/components/lesson-list";
import { ProgressTracker } from "@/components/progress-tracker";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2,
  FileText,
  Download,
  Menu,
  X,
  Home
} from "lucide-react";
import type { Course, Lesson, LessonProgress, QuizQuestion, Resource } from "@shared/schema";

export default function LessonPage() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [showSidebar, setShowSidebar] = useState(true);

  const { data: lesson, isLoading: lessonLoading } = useQuery<Lesson>({
    queryKey: ["/api/lessons", params.id],
    enabled: !!params.id,
  });

  const { data: course } = useQuery<Course>({
    queryKey: ["/api/courses", lesson?.courseId],
    enabled: !!lesson?.courseId,
  });

  const { data: lessons = [] } = useQuery<Lesson[]>({
    queryKey: ["/api/courses", lesson?.courseId, "lessons"],
    enabled: !!lesson?.courseId,
  });

  const { data: progress = [] } = useQuery<LessonProgress[]>({
    queryKey: ["/api/progress", lesson?.courseId],
    enabled: !!lesson?.courseId && isAuthenticated,
  });

  const { data: quizQuestions = [] } = useQuery<QuizQuestion[]>({
    queryKey: ["/api/lessons", params.id, "quiz"],
    enabled: !!params.id && lesson?.type === "quiz",
  });

  const { data: resources = [] } = useQuery<Resource[]>({
    queryKey: ["/api/lessons", params.id, "resources"],
    enabled: !!params.id,
  });

  const completeMutation = useMutation({
    mutationFn: async (quizScore?: number) => {
      return apiRequest("POST", `/api/lessons/${params.id}/complete`, { 
        quizScore 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progress", lesson?.courseId] });
      toast({
        title: "Lesson completed!",
        description: "Great job! Your progress has been saved.",
      });
    },
  });

  const certificateMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/courses/${lesson?.courseId}/certificate`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/certificates"] });
      toast({
        title: "Certificate earned!",
        description: "Congratulations on completing the course!",
      });
    },
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = "/api/login";
    }
  }, [authLoading, isAuthenticated]);

  const sortedLessons = [...lessons].sort((a, b) => a.order - b.order);
  const currentIndex = sortedLessons.findIndex((l) => l.id === params.id);
  const prevLesson = currentIndex > 0 ? sortedLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < sortedLessons.length - 1 ? sortedLessons[currentIndex + 1] : null;
  const isCompleted = progress.some((p) => p.lessonId === params.id && p.completed);
  const completedCount = progress.filter((p) => p.completed).length;

  const handleComplete = (quizScore?: number) => {
    if (!isCompleted) {
      completeMutation.mutate(quizScore);
    }
  };

  if (lessonLoading || authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <h1 className="text-2xl font-bold">Lesson not found</h1>
        <Button onClick={() => navigate("/courses")}>Browse Courses</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      <div className={`
        fixed inset-y-0 left-0 z-50 w-80 bg-card border-r transform transition-transform duration-200
        lg:relative lg:translate-x-0
        ${showSidebar ? "translate-x-0" : "-translate-x-full"}
      `}>
        <div className="flex flex-col h-full">
          <div className="p-4 border-b flex items-center justify-between gap-2">
            <Link href={`/course/${lesson.courseId}`} className="flex items-center gap-2 min-w-0">
              <Home className="h-4 w-4 shrink-0" />
              <span className="font-medium truncate">{course?.title || "Course"}</span>
            </Link>
            <Button 
              variant="ghost" 
              size="icon" 
              className="lg:hidden shrink-0"
              onClick={() => setShowSidebar(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <ScrollArea className="flex-1">
            <div className="p-4">
              <LessonList
                lessons={sortedLessons}
                progress={progress}
                currentLessonId={params.id}
                hasAccess={true}
                onSelectLesson={(l) => {
                  navigate(`/lesson/${l.id}`);
                  setShowSidebar(false);
                }}
              />
            </div>
          </ScrollArea>

          <div className="p-4 border-t">
            <ProgressTracker
              totalLessons={sortedLessons.length}
              completedLessons={completedCount}
              courseTitle={course?.title || ""}
              onGetCertificate={() => certificateMutation.mutate()}
            />
          </div>
        </div>
      </div>

      {showSidebar && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden shrink-0"
              onClick={() => setShowSidebar(true)}
              data-testid="button-toggle-sidebar"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground">
                Lesson {currentIndex + 1} of {sortedLessons.length}
              </div>
              <h1 className="font-semibold truncate" data-testid="text-lesson-title">
                {lesson.title}
              </h1>
            </div>
          </div>
          
          <div className="flex items-center gap-2 shrink-0">
            {isCompleted && (
              <span className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400">
                <CheckCircle2 className="h-4 w-4" />
                <span className="hidden sm:inline">Completed</span>
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <div className="container max-w-4xl px-4 py-8 space-y-6">
            {lesson.type === "video" && lesson.videoUrl && (
              <VideoPlayer
                videoUrl={lesson.videoUrl}
                title={lesson.title}
                onComplete={() => handleComplete()}
              />
            )}

            {lesson.type === "text" && lesson.content && (
              <Card>
                <CardContent className="p-6">
                  <div className="prose dark:prose-invert max-w-none">
                    <div dangerouslySetInnerHTML={{ __html: lesson.content }} />
                  </div>
                </CardContent>
              </Card>
            )}

            {lesson.type === "quiz" && quizQuestions.length > 0 && (
              <QuizViewer
                questions={quizQuestions}
                onComplete={(score) => handleComplete(score)}
              />
            )}

            {lesson.description && lesson.type !== "text" && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">About This Lesson</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{lesson.description}</p>
                </CardContent>
              </Card>
            )}

            {resources.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Resources
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {resources.map((resource) => (
                      <a
                        key={resource.id}
                        href={resource.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors"
                        data-testid={`resource-${resource.id}`}
                      >
                        <Download className="h-4 w-4 text-muted-foreground" />
                        <span className="flex-1">{resource.title}</span>
                        <span className="text-xs text-muted-foreground uppercase">
                          {resource.fileType}
                        </span>
                      </a>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {lesson.type !== "quiz" && !isCompleted && (
              <Button
                onClick={() => handleComplete()}
                disabled={completeMutation.isPending}
                className="w-full"
                size="lg"
                data-testid="button-mark-complete"
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Mark as Complete
              </Button>
            )}
          </div>
        </main>

        <footer className="sticky bottom-0 bg-background/95 backdrop-blur border-t px-4 py-3">
          <div className="container max-w-4xl flex items-center justify-between gap-4">
            {prevLesson ? (
              <Button
                variant="outline"
                onClick={() => navigate(`/lesson/${prevLesson.id}`)}
                data-testid="button-prev-lesson"
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Previous</span>
              </Button>
            ) : (
              <div />
            )}
            
            {nextLesson ? (
              <Button
                onClick={() => navigate(`/lesson/${nextLesson.id}`)}
                data-testid="button-next-lesson"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Link href={`/course/${lesson.courseId}`}>
                <Button data-testid="button-back-to-course">
                  Back to Course
                </Button>
              </Link>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
