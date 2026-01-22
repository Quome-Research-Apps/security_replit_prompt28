import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "./star-rating";
import { Clock, BookOpen, User } from "lucide-react";
import { Link } from "wouter";
import type { Course } from "@shared/schema";

interface CourseCardProps {
  course: Course & {
    instructorName?: string;
    lessonCount?: number;
    totalDuration?: number;
    averageRating?: number;
    reviewCount?: number;
  };
}

export function CourseCard({ course }: CourseCardProps) {
  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  return (
    <Link href={`/course/${course.id}`}>
      <Card className="overflow-hidden hover-elevate cursor-pointer transition-all duration-200 h-full flex flex-col">
        <div className="aspect-video relative overflow-hidden bg-muted">
          {course.thumbnailUrl ? (
            <img
              src={course.thumbnailUrl}
              alt={course.title}
              className="object-cover w-full h-full"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-accent/20">
              <BookOpen className="w-12 h-12 text-primary/40" />
            </div>
          )}
          {course.level && (
            <Badge 
              variant="secondary" 
              className="absolute top-2 left-2"
              data-testid={`badge-level-${course.id}`}
            >
              {course.level}
            </Badge>
          )}
        </div>
        <CardContent className="flex-1 p-4">
          <div className="space-y-2">
            {course.category && (
              <span className="text-xs font-medium text-primary uppercase tracking-wide">
                {course.category}
              </span>
            )}
            <h3 
              className="font-semibold text-lg leading-tight line-clamp-2"
              data-testid={`text-course-title-${course.id}`}
            >
              {course.title}
            </h3>
            {course.shortDescription && (
              <p className="text-sm text-muted-foreground line-clamp-2">
                {course.shortDescription}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 mt-3 text-sm text-muted-foreground">
            {course.instructorName && (
              <div className="flex items-center gap-1">
                <User className="w-3 h-3" />
                <span>{course.instructorName}</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
            {course.lessonCount !== undefined && (
              <div className="flex items-center gap-1">
                <BookOpen className="w-3 h-3" />
                <span>{course.lessonCount} lessons</span>
              </div>
            )}
            {course.totalDuration !== undefined && course.totalDuration > 0 && (
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{formatDuration(course.totalDuration)}</span>
              </div>
            )}
          </div>
          {course.averageRating !== undefined && course.averageRating > 0 && (
            <div className="mt-3">
              <StarRating 
                rating={course.averageRating} 
                size="sm" 
                showCount 
                reviewCount={course.reviewCount || 0} 
              />
            </div>
          )}
        </CardContent>
        <CardFooter className="p-4 pt-0">
          <div className="flex items-center justify-between w-full">
            <span 
              className="text-xl font-bold text-primary"
              data-testid={`text-course-price-${course.id}`}
            >
              {Number(course.price) === 0 ? "Free" : `$${Number(course.price).toFixed(2)}`}
            </span>
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
}
