import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ArrowLeft, Plus, Trash2, GripVertical, Video, FileText, HelpCircle } from "lucide-react";
import { Link } from "wouter";

const courseSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  description: z.string().min(20, "Description must be at least 20 characters"),
  shortDescription: z.string().optional(),
  category: z.string().min(1, "Please select a category"),
  level: z.string().min(1, "Please select a level"),
  price: z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter a valid price"),
  thumbnailUrl: z.string().url().optional().or(z.literal("")),
  isPublished: z.boolean().default(false),
});

const lessonSchema = z.object({
  title: z.string().min(3, "Lesson title required"),
  type: z.enum(["video", "text", "quiz"]),
  videoUrl: z.string().optional(),
  content: z.string().optional(),
  description: z.string().optional(),
  duration: z.number().optional(),
  isPreview: z.boolean().default(false),
});

type CourseFormValues = z.infer<typeof courseSchema>;
type LessonFormValues = z.infer<typeof lessonSchema>;

export default function CreateCoursePage() {
  const [, navigate] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [lessons, setLessons] = useState<LessonFormValues[]>([]);
  const [editingLesson, setEditingLesson] = useState<number | null>(null);

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      title: "",
      description: "",
      shortDescription: "",
      category: "",
      level: "",
      price: "0",
      thumbnailUrl: "",
      isPublished: false,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: CourseFormValues) => {
      const res = await apiRequest("POST", "/api/courses", data);
      const course = await res.json();
      
      for (let i = 0; i < lessons.length; i++) {
        await apiRequest("POST", `/api/courses/${course.id}/lessons`, {
          ...lessons[i],
          order: i,
        });
      }
      
      return course;
    },
    onSuccess: (course) => {
      queryClient.invalidateQueries({ queryKey: ["/api/instructor/courses"] });
      toast({
        title: "Course created!",
        description: "Your course has been created successfully.",
      });
      navigate(`/course/${course.id}`);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create course. Please try again.",
        variant: "destructive",
      });
    },
  });

  const addLesson = () => {
    setLessons([
      ...lessons,
      {
        title: "",
        type: "video",
        videoUrl: "",
        content: "",
        description: "",
        isPreview: false,
      },
    ]);
    setEditingLesson(lessons.length);
  };

  const removeLesson = (index: number) => {
    setLessons(lessons.filter((_, i) => i !== index));
    if (editingLesson === index) {
      setEditingLesson(null);
    }
  };

  const updateLesson = (index: number, data: Partial<LessonFormValues>) => {
    setLessons(lessons.map((l, i) => (i === index ? { ...l, ...data } : l)));
  };

  const onSubmit = (data: CourseFormValues) => {
    createMutation.mutate(data);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    window.location.href = "/api/login";
    return null;
  }

  const categories = [
    "Web Development",
    "Mobile Development",
    "Data Science",
    "Machine Learning",
    "Design",
    "Business",
    "Marketing",
    "Photography",
    "Music",
    "Other",
  ];

  const levels = ["Beginner", "Intermediate", "Advanced", "All Levels"];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container px-4 py-8 max-w-4xl">
        <div className="mb-6">
          <Link href="/dashboard">
            <Button variant="ghost" className="gap-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold font-serif">Create New Course</h1>
            <p className="text-muted-foreground mt-2">
              Fill in the details below to create your course
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Course Details</CardTitle>
                  <CardDescription>Basic information about your course</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Course Title</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Complete Web Development Bootcamp" {...field} data-testid="input-title" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="shortDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Short Description</FormLabel>
                        <FormControl>
                          <Input placeholder="A brief tagline for your course" {...field} data-testid="input-short-desc" />
                        </FormControl>
                        <FormDescription>Shown on course cards (optional)</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Describe what students will learn in this course..."
                            rows={5}
                            {...field}
                            data-testid="textarea-description"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-category">
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {categories.map((cat) => (
                                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="level"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Level</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-level">
                                <SelectValue placeholder="Select level" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {levels.map((lvl) => (
                                <SelectItem key={lvl} value={lvl}>{lvl}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Price (USD)</FormLabel>
                          <FormControl>
                            <Input placeholder="0.00" type="text" {...field} data-testid="input-price" />
                          </FormControl>
                          <FormDescription>Enter 0 for a free course</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="thumbnailUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Thumbnail URL</FormLabel>
                          <FormControl>
                            <Input placeholder="https://..." type="url" {...field} data-testid="input-thumbnail" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="isPublished"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Publish Course</FormLabel>
                          <FormDescription>
                            Make this course visible to students
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="switch-publish"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Course Lessons</CardTitle>
                    <CardDescription>Add content to your course</CardDescription>
                  </div>
                  <Button type="button" onClick={addLesson} variant="outline" data-testid="button-add-lesson">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Lesson
                  </Button>
                </CardHeader>
                <CardContent>
                  {lessons.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No lessons added yet. Click "Add Lesson" to get started.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {lessons.map((lesson, index) => (
                        <div
                          key={index}
                          className="border rounded-lg p-4 space-y-4"
                          data-testid={`lesson-${index}`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <GripVertical className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">Lesson {index + 1}</span>
                              {lesson.type === "video" && <Video className="h-4 w-4 text-blue-500" />}
                              {lesson.type === "text" && <FileText className="h-4 w-4 text-green-500" />}
                              {lesson.type === "quiz" && <HelpCircle className="h-4 w-4 text-purple-500" />}
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeLesson(index)}
                              data-testid={`button-remove-lesson-${index}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>

                          <div className="grid gap-4">
                            <div className="grid sm:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label>Title</Label>
                                <Input
                                  value={lesson.title}
                                  onChange={(e) => updateLesson(index, { title: e.target.value })}
                                  placeholder="Lesson title"
                                  data-testid={`input-lesson-title-${index}`}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label>Type</Label>
                                <Select
                                  value={lesson.type}
                                  onValueChange={(v) => updateLesson(index, { type: v as any })}
                                >
                                  <SelectTrigger data-testid={`select-lesson-type-${index}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="video">Video</SelectItem>
                                    <SelectItem value="text">Text</SelectItem>
                                    <SelectItem value="quiz">Quiz</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>

                            {lesson.type === "video" && (
                              <div className="space-y-2">
                                <Label>Video URL</Label>
                                <Input
                                  value={lesson.videoUrl || ""}
                                  onChange={(e) => updateLesson(index, { videoUrl: e.target.value })}
                                  placeholder="YouTube or Vimeo URL"
                                  data-testid={`input-video-url-${index}`}
                                />
                              </div>
                            )}

                            {lesson.type === "text" && (
                              <div className="space-y-2">
                                <Label>Content</Label>
                                <Textarea
                                  value={lesson.content || ""}
                                  onChange={(e) => updateLesson(index, { content: e.target.value })}
                                  placeholder="Lesson content (HTML supported)"
                                  rows={4}
                                  data-testid={`textarea-content-${index}`}
                                />
                              </div>
                            )}

                            <div className="flex items-center gap-2">
                              <Switch
                                checked={lesson.isPreview}
                                onCheckedChange={(v) => updateLesson(index, { isPreview: v })}
                                data-testid={`switch-preview-${index}`}
                              />
                              <Label>Allow preview (accessible without purchase)</Label>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <div className="flex justify-end gap-4">
                <Link href="/dashboard">
                  <Button type="button" variant="outline" data-testid="button-cancel">
                    Cancel
                  </Button>
                </Link>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-create">
                  {createMutation.isPending ? "Creating..." : "Create Course"}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </main>
    </div>
  );
}
