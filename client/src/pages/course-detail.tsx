import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { StarRating } from "@/components/star-rating";
import { LessonList } from "@/components/lesson-list";
import { ReviewList } from "@/components/review-list";
import { ReviewForm } from "@/components/review-form";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  Clock, 
  BookOpen, 
  Award, 
  PlayCircle, 
  Users, 
  BarChart,
  CheckCircle2,
  ShoppingCart
} from "lucide-react";
import type { Course, Lesson, Review, Purchase, LessonProgress } from "@shared/schema";
import type { User } from "@shared/models/auth";

type CourseWithDetails = Course & {
  instructor?: User;
  lessonCount?: number;
  totalDuration?: number;
  averageRating?: number;
  reviewCount?: number;
};

type ReviewWithUser = Review & { user?: User };

export default function CourseDetailPage() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");

  const { data: course, isLoading: courseLoading } = useQuery<CourseWithDetails>({
    queryKey: ["/api/courses", params.id],
    enabled: !!params.id,
  });

  const { data: lessons = [] } = useQuery<Lesson[]>({
    queryKey: ["/api/courses", params.id, "lessons"],
    enabled: !!params.id,
  });

  const { data: reviews = [] } = useQuery<ReviewWithUser[]>({
    queryKey: ["/api/courses", params.id, "reviews"],
    enabled: !!params.id,
  });

  const { data: purchase } = useQuery<Purchase | null>({
    queryKey: ["/api/purchases", params.id],
    enabled: !!params.id && isAuthenticated,
  });

  const { data: progress = [] } = useQuery<LessonProgress[]>({
    queryKey: ["/api/progress", params.id],
    enabled: !!params.id && isAuthenticated,
  });

  const purchaseMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/purchases", {
        courseId: params.id,
        type: "course",
        amount: course?.price || "0",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/purchases", params.id] });
      toast({
        title: "Purchase successful!",
        description: "You now have access to this course.",
      });
    },
    onError: () => {
      toast({
        title: "Purchase failed",
        description: "There was an error processing your purchase.",
        variant: "destructive",
      });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async (data: { rating: number; comment: string }) => {
      return apiRequest("POST", `/api/courses/${params.id}/reviews`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courses", params.id, "reviews"] });
      toast({
        title: "Review submitted",
        description: "Thank you for your feedback!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit review.",
        variant: "destructive",
      });
    },
  });

  const hasAccess = !!purchase;
  const completedLessons = progress.filter((p) => p.completed).length;
  const progressPercentage = lessons.length > 0 
    ? Math.round((completedLessons / lessons.length) * 100) 
    : 0;
  const hasReviewed = reviews.some((r) => r.userId === user?.id);
  const canReview = hasAccess && completedLessons >= Math.ceil(lessons.length * 0.3) && !hasReviewed;

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins} minutes`;
  };

  const handleStartLearning = () => {
    if (lessons.length > 0) {
      const firstIncomplete = lessons.find(
        (l) => !progress.some((p) => p.lessonId === l.id && p.completed)
      );
      navigate(`/lesson/${firstIncomplete?.id || lessons[0].id}`);
    }
  };

  const handlePurchase = () => {
    if (!isAuthenticated) {
      window.location.href = "/api/login";
      return;
    }
    purchaseMutation.mutate();
  };

  if (courseLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container px-4 py-8">
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="aspect-video rounded-lg" />
              <Skeleton className="h-32 w-full" />
            </div>
            <div>
              <Skeleton className="h-64 rounded-lg" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container px-4 py-16 text-center">
          <h1 className="text-2xl font-bold">Course not found</h1>
          <p className="text-muted-foreground mt-2">
            The course you're looking for doesn't exist or has been removed.
          </p>
          <Button className="mt-4" onClick={() => navigate("/courses")}>
            Browse Courses
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <section className="bg-gradient-to-b from-primary/5 to-background border-b">
        <div className="container px-4 py-12">
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {course.category && (
                  <Badge variant="secondary">{course.category}</Badge>
                )}
                {course.level && (
                  <Badge variant="outline">{course.level}</Badge>
                )}
              </div>
              
              <h1 className="text-3xl sm:text-4xl font-bold font-serif" data-testid="text-course-title">
                {course.title}
              </h1>
              
              {course.shortDescription && (
                <p className="text-lg text-muted-foreground">
                  {course.shortDescription}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-4 text-sm">
                {course.averageRating !== undefined && course.averageRating > 0 && (
                  <div className="flex items-center gap-2">
                    <StarRating rating={course.averageRating} size="sm" />
                    <span className="font-medium">{course.averageRating.toFixed(1)}</span>
                    <span className="text-muted-foreground">
                      ({course.reviewCount} reviews)
                    </span>
                  </div>
                )}
                {course.instructor && (
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Users className="h-4 w-4" />
                    <span>
                      {course.instructor.firstName} {course.instructor.lastName}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <BookOpen className="h-4 w-4" />
                  <span>{course.lessonCount || lessons.length} lessons</span>
                </div>
                {course.totalDuration && course.totalDuration > 0 && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>{formatDuration(course.totalDuration)}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Award className="h-4 w-4" />
                  <span>Certificate on completion</span>
                </div>
              </div>
            </div>

            <div className="lg:row-start-1">
              <Card className="sticky top-24">
                <CardContent className="p-6 space-y-4">
                  {course.thumbnailUrl ? (
                    <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-video rounded-lg overflow-hidden bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                      <PlayCircle className="h-12 w-12 text-primary/40" />
                    </div>
                  )}

                  <div className="text-3xl font-bold" data-testid="text-price">
                    {Number(course.price) === 0 ? "Free" : `$${Number(course.price).toFixed(2)}`}
                  </div>

                  {hasAccess ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                        <CheckCircle2 className="h-5 w-5" />
                        <span className="font-medium">You own this course</span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span>Progress</span>
                          <span className="font-medium">{progressPercentage}%</span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-primary transition-all"
                            style={{ width: `${progressPercentage}%` }}
                          />
                        </div>
                      </div>
                      <Button 
                        className="w-full" 
                        size="lg"
                        onClick={handleStartLearning}
                        data-testid="button-continue-learning"
                      >
                        {completedLessons > 0 ? "Continue Learning" : "Start Learning"}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      className="w-full"
                      size="lg"
                      onClick={handlePurchase}
                      disabled={purchaseMutation.isPending}
                      data-testid="button-purchase"
                    >
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      {Number(course.price) === 0 ? "Enroll for Free" : "Buy Now"}
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <main className="container px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
            <TabsTrigger value="curriculum" data-testid="tab-curriculum">
              Curriculum ({lessons.length})
            </TabsTrigger>
            <TabsTrigger value="reviews" data-testid="tab-reviews">
              Reviews ({reviews.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>About This Course</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose dark:prose-invert max-w-none">
                  <p>{course.description}</p>
                </div>
              </CardContent>
            </Card>

            <div className="grid sm:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <BookOpen className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{lessons.length}</div>
                    <div className="text-sm text-muted-foreground">Lessons</div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Clock className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">
                      {course.totalDuration ? formatDuration(course.totalDuration) : "N/A"}
                    </div>
                    <div className="text-sm text-muted-foreground">Total Duration</div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <BarChart className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold capitalize">{course.level || "All"}</div>
                    <div className="text-sm text-muted-foreground">Level</div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="curriculum">
            <Card>
              <CardHeader>
                <CardTitle>Course Curriculum</CardTitle>
              </CardHeader>
              <CardContent>
                <LessonList
                  lessons={lessons}
                  progress={progress}
                  hasAccess={hasAccess}
                  onSelectLesson={(lesson) => navigate(`/lesson/${lesson.id}`)}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reviews" className="space-y-6">
            {canReview && (
              <ReviewForm
                onSubmit={(rating, comment) => reviewMutation.mutate({ rating, comment })}
                isLoading={reviewMutation.isPending}
              />
            )}
            <Card>
              <CardHeader>
                <CardTitle>Student Reviews</CardTitle>
              </CardHeader>
              <CardContent>
                <ReviewList reviews={reviews} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
