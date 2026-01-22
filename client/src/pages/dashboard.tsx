import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  BookOpen,
  PlayCircle,
  Award,
  Plus,
  BarChart,
  Users,
  Clock,
  Star,
  ArrowRight,
  GraduationCap,
  TrendingUp,
  CreditCard
} from "lucide-react";
import type { Course, Purchase, Certificate, UserProfile } from "@shared/schema";

type CourseWithProgress = Course & {
  progress?: number;
  totalLessons?: number;
  completedLessons?: number;
};

type InstructorCourse = Course & {
  lessonCount?: number;
  enrollmentCount?: number;
  averageRating?: number;
  revenue?: number;
};

export default function DashboardPage() {
  const [, navigate] = useLocation();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("learning");
  const [isSubscribing, setIsSubscribing] = useState(false);

  const { data: profile } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
    enabled: isAuthenticated,
  });

  const { data: enrolledCourses = [], isLoading: coursesLoading } = useQuery<CourseWithProgress[]>({
    queryKey: ["/api/enrolled-courses"],
    enabled: isAuthenticated,
  });

  const { data: instructorCourses = [] } = useQuery<InstructorCourse[]>({
    queryKey: ["/api/instructor/courses"],
    enabled: isAuthenticated && profile?.role === "instructor",
  });

  const { data: certificates = [] } = useQuery<Certificate[]>({
    queryKey: ["/api/certificates"],
    enabled: isAuthenticated,
  });

  const switchRoleMutation = useMutation({
    mutationFn: async () => {
      const newRole = profile?.role === "instructor" ? "student" : "instructor";
      return apiRequest("PATCH", "/api/profile", { role: newRole });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      toast({
        title: "Role updated",
        description: `You are now ${profile?.role === "instructor" ? "a student" : "an instructor"}`,
      });
    },
  });

  const subscribeMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/subscribe", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      toast({
        title: "Subscription activated!",
        description: "You now have access to all courses.",
      });
      setIsSubscribing(false);
    },
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container px-4 py-8">
          <Skeleton className="h-8 w-48 mb-4" />
          <div className="grid md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const isInstructor = profile?.role === "instructor";
  const inProgressCourses = enrolledCourses.filter((c) => c.progress && c.progress > 0 && c.progress < 100);
  const completedCourses = enrolledCourses.filter((c) => c.progress === 100);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container px-4 py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold font-serif">
              Welcome back, {user?.firstName || "Learner"}!
            </h1>
            <p className="text-muted-foreground mt-1">
              {isInstructor
                ? "Manage your courses and track student engagement"
                : "Continue your learning journey"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => switchRoleMutation.mutate()}
              disabled={switchRoleMutation.isPending}
              data-testid="button-switch-role"
            >
              <GraduationCap className="h-4 w-4 mr-2" />
              {isInstructor ? "Switch to Student" : "Become Instructor"}
            </Button>
            {isInstructor && (
              <Link href="/create-course">
                <Button data-testid="button-create-course">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Course
                </Button>
              </Link>
            )}
          </div>
        </div>

        {!profile?.isSubscribed && !isInstructor && (
          <Card className="mb-8 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 border-primary/20">
            <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                  <Star className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">Unlock All Courses</h3>
                  <p className="text-sm text-muted-foreground">
                    Subscribe for $29/month and get unlimited access to every course
                  </p>
                </div>
              </div>
              <Button onClick={() => subscribeMutation.mutate()} data-testid="button-subscribe">
                <CreditCard className="h-4 w-4 mr-2" />
                Subscribe Now
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="text-2xl font-bold">{enrolledCourses.length}</div>
                <div className="text-sm text-muted-foreground">Enrolled Courses</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <PlayCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <div className="text-2xl font-bold">{inProgressCourses.length}</div>
                <div className="text-sm text-muted-foreground">In Progress</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                <Award className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <div className="text-2xl font-bold">{completedCourses.length}</div>
                <div className="text-sm text-muted-foreground">Completed</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div>
                <div className="text-2xl font-bold">{certificates.length}</div>
                <div className="text-sm text-muted-foreground">Certificates</div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="learning" data-testid="tab-learning">My Learning</TabsTrigger>
            <TabsTrigger value="certificates" data-testid="tab-certificates">Certificates</TabsTrigger>
            {isInstructor && (
              <TabsTrigger value="instructor" data-testid="tab-instructor">Instructor</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="learning">
            {coursesLoading ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-64" />
                ))}
              </div>
            ) : enrolledCourses.length === 0 ? (
              <Card className="text-center py-12">
                <CardContent>
                  <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No courses yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Start your learning journey by enrolling in a course
                  </p>
                  <Link href="/courses">
                    <Button data-testid="button-browse-courses">Browse Courses</Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {enrolledCourses.map((course) => (
                  <Card key={course.id} className="overflow-hidden hover-elevate">
                    <div className="aspect-video bg-muted relative">
                      {course.thumbnailUrl ? (
                        <img
                          src={course.thumbnailUrl}
                          alt={course.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-accent/20">
                          <BookOpen className="w-10 h-10 text-primary/40" />
                        </div>
                      )}
                      {course.progress === 100 && (
                        <Badge className="absolute top-2 right-2 bg-green-500">
                          Completed
                        </Badge>
                      )}
                    </div>
                    <CardContent className="p-4 space-y-3">
                      <h3 className="font-semibold line-clamp-2">{course.title}</h3>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Progress</span>
                          <span className="font-medium">{course.progress || 0}%</span>
                        </div>
                        <Progress value={course.progress || 0} className="h-2" />
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {course.completedLessons || 0} of {course.totalLessons || 0} lessons
                      </div>
                    </CardContent>
                    <CardFooter className="p-4 pt-0">
                      <Link href={`/course/${course.id}`} className="w-full">
                        <Button variant="outline" className="w-full" data-testid={`button-continue-${course.id}`}>
                          {course.progress && course.progress > 0 ? "Continue" : "Start"}
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                      </Link>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="certificates">
            {certificates.length === 0 ? (
              <Card className="text-center py-12">
                <CardContent>
                  <Award className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No certificates yet</h3>
                  <p className="text-muted-foreground">
                    Complete courses to earn certificates
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {certificates.map((cert) => (
                  <Card key={cert.id} className="overflow-hidden">
                    <div className="bg-gradient-to-br from-primary/20 via-accent/10 to-primary/20 p-6 text-center">
                      <Award className="h-16 w-16 mx-auto text-primary mb-2" />
                      <div className="text-xs text-muted-foreground">Certificate of Completion</div>
                    </div>
                    <CardContent className="p-4 text-center">
                      <div className="font-mono text-sm text-muted-foreground mb-2">
                        #{cert.certificateNumber}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Issued: {cert.issuedAt ? new Date(cert.issuedAt).toLocaleDateString() : "N/A"}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {isInstructor && (
            <TabsContent value="instructor">
              {instructorCourses.length === 0 ? (
                <Card className="text-center py-12">
                  <CardContent>
                    <BarChart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No courses created yet</h3>
                    <p className="text-muted-foreground mb-4">
                      Create your first course and start teaching
                    </p>
                    <Link href="/create-course">
                      <Button data-testid="button-create-first-course">
                        <Plus className="h-4 w-4 mr-2" />
                        Create Course
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-6">
                  <div className="grid sm:grid-cols-3 gap-4">
                    <Card>
                      <CardContent className="p-4 flex items-center gap-3">
                        <Users className="h-8 w-8 text-primary" />
                        <div>
                          <div className="text-2xl font-bold">
                            {instructorCourses.reduce((sum, c) => sum + (c.enrollmentCount || 0), 0)}
                          </div>
                          <div className="text-sm text-muted-foreground">Total Students</div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4 flex items-center gap-3">
                        <BookOpen className="h-8 w-8 text-primary" />
                        <div>
                          <div className="text-2xl font-bold">{instructorCourses.length}</div>
                          <div className="text-sm text-muted-foreground">Courses</div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4 flex items-center gap-3">
                        <Star className="h-8 w-8 text-yellow-500" />
                        <div>
                          <div className="text-2xl font-bold">
                            {(
                              instructorCourses.reduce((sum, c) => sum + (c.averageRating || 0), 0) /
                              instructorCourses.filter((c) => c.averageRating).length || 0
                            ).toFixed(1)}
                          </div>
                          <div className="text-sm text-muted-foreground">Avg Rating</div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="space-y-4">
                    {instructorCourses.map((course) => (
                      <Card key={course.id}>
                        <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                          <div className="w-24 h-16 rounded-lg bg-muted overflow-hidden shrink-0">
                            {course.thumbnailUrl ? (
                              <img
                                src={course.thumbnailUrl}
                                alt={course.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-accent/20">
                                <BookOpen className="w-6 h-6 text-primary/40" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold truncate">{course.title}</h3>
                              <Badge variant={course.isPublished ? "default" : "secondary"}>
                                {course.isPublished ? "Published" : "Draft"}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <BookOpen className="h-3 w-3" />
                                {course.lessonCount || 0} lessons
                              </span>
                              <span className="flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                {course.enrollmentCount || 0} students
                              </span>
                              {course.averageRating && (
                                <span className="flex items-center gap-1">
                                  <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                  {course.averageRating.toFixed(1)}
                                </span>
                              )}
                            </div>
                          </div>
                          <Link href={`/edit-course/${course.id}`}>
                            <Button variant="outline" data-testid={`button-edit-${course.id}`}>
                              Edit Course
                            </Button>
                          </Link>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>
          )}
        </Tabs>
      </main>
    </div>
  );
}
