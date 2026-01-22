import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { 
  GraduationCap, 
  PlayCircle, 
  Award, 
  Users, 
  BookOpen, 
  ChevronRight,
  Star,
  Sparkles,
  TrendingUp
} from "lucide-react";
import { Link } from "wouter";

export default function LandingPage() {
  const features = [
    {
      icon: PlayCircle,
      title: "Video Lessons",
      description: "High-quality video content from expert instructors with full playback controls",
    },
    {
      icon: BookOpen,
      title: "Interactive Quizzes",
      description: "Test your knowledge with quizzes after each section to reinforce learning",
    },
    {
      icon: Award,
      title: "Certificates",
      description: "Earn completion certificates to showcase your achievements",
    },
    {
      icon: TrendingUp,
      title: "Track Progress",
      description: "Monitor your learning journey with detailed progress tracking",
    },
    {
      icon: Users,
      title: "Community Reviews",
      description: "Read honest reviews from fellow learners before enrolling",
    },
    {
      icon: Sparkles,
      title: "Subscription Access",
      description: "Get unlimited access to all courses with a monthly subscription",
    },
  ];

  const stats = [
    { value: "1,000+", label: "Courses" },
    { value: "50,000+", label: "Students" },
    { value: "500+", label: "Instructors" },
    { value: "4.8", label: "Avg Rating", icon: Star },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="absolute top-0 left-0 right-0 z-50">
        <div className="container flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary text-primary-foreground">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="font-bold text-xl">LearnHub</span>
          </Link>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link href="/courses">
              <Button variant="ghost" data-testid="link-browse-courses">Browse Courses</Button>
            </Link>
            <Button asChild data-testid="button-get-started">
              <a href="/api/login">Get Started</a>
            </Button>
          </div>
        </div>
      </header>

      <section className="relative pt-32 pb-20 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
        
        <div className="container relative">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
              <Sparkles className="h-4 w-4" />
              <span>Unlock your potential with world-class courses</span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight font-serif">
              Learn Skills That{" "}
              <span className="text-primary">Transform</span>{" "}
              Your Career
            </h1>
            
            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
              Access thousands of expert-led courses with video lessons, 
              interactive quizzes, and completion certificates. 
              Start learning today.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Button size="lg" asChild className="text-lg px-8" data-testid="button-start-learning">
                <a href="/api/login">
                  Start Learning Free
                  <ChevronRight className="ml-2 h-5 w-5" />
                </a>
              </Button>
              <Link href="/courses">
                <Button size="lg" variant="outline" className="text-lg px-8" data-testid="button-explore-courses">
                  Explore Courses
                </Button>
              </Link>
            </div>
            
            <div className="flex items-center justify-center gap-4 pt-6 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                Free forever plan
              </span>
              <span className="text-border">|</span>
              <span>No credit card required</span>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 border-y bg-muted/30">
        <div className="container px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl sm:text-4xl font-bold text-primary flex items-center justify-center gap-1">
                  {stat.icon && <stat.icon className="h-6 w-6 fill-yellow-400 text-yellow-400" />}
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4">
        <div className="container">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold font-serif mb-4">
              Everything You Need to Learn
            </h2>
            <p className="text-lg text-muted-foreground">
              Our platform provides all the tools you need for an effective learning experience.
            </p>
          </div>
          
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="hover-elevate transition-all duration-200">
                <CardContent className="p-6">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-primary text-primary-foreground">
        <div className="container text-center">
          <h2 className="text-3xl sm:text-4xl font-bold font-serif mb-4">
            Ready to Start Learning?
          </h2>
          <p className="text-lg opacity-90 max-w-2xl mx-auto mb-8">
            Join thousands of learners who are advancing their careers with LearnHub.
            Sign up today and get instant access to free courses.
          </p>
          <Button size="lg" variant="secondary" asChild className="text-lg px-8" data-testid="button-join-now">
            <a href="/api/login">
              Join Now — It's Free
              <ChevronRight className="ml-2 h-5 w-5" />
            </a>
          </Button>
        </div>
      </section>

      <footer className="py-8 px-4 border-t">
        <div className="container flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-primary" />
            <span className="font-semibold">LearnHub</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2025 LearnHub. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
