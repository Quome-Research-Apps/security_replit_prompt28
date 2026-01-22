import { CheckCircle2, PlayCircle, FileText, HelpCircle, Lock, Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Lesson, LessonProgress } from "@shared/schema";

interface LessonListProps {
  lessons: Lesson[];
  progress?: LessonProgress[];
  currentLessonId?: string;
  onSelectLesson: (lesson: Lesson) => void;
  hasAccess: boolean;
}

export function LessonList({
  lessons,
  progress = [],
  currentLessonId,
  onSelectLesson,
  hasAccess,
}: LessonListProps) {
  const sortedLessons = [...lessons].sort((a, b) => a.order - b.order);

  const getIcon = (lesson: Lesson) => {
    switch (lesson.type) {
      case "video":
        return PlayCircle;
      case "text":
        return FileText;
      case "quiz":
        return HelpCircle;
      default:
        return PlayCircle;
    }
  };

  const isCompleted = (lessonId: string) => {
    return progress.some((p) => p.lessonId === lessonId && p.completed);
  };

  const canAccess = (lesson: Lesson) => {
    return hasAccess || lesson.isPreview;
  };

  const formatDuration = (seconds?: number | null) => {
    if (!seconds) return "";
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="space-y-1">
      {sortedLessons.map((lesson, index) => {
        const Icon = getIcon(lesson);
        const completed = isCompleted(lesson.id);
        const accessible = canAccess(lesson);
        const isCurrent = lesson.id === currentLessonId;

        return (
          <button
            key={lesson.id}
            onClick={() => accessible && onSelectLesson(lesson)}
            disabled={!accessible}
            className={cn(
              "w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all",
              accessible && "hover:bg-muted/50 cursor-pointer",
              !accessible && "opacity-60 cursor-not-allowed",
              isCurrent && "bg-primary/10 border border-primary/20"
            )}
            data-testid={`lesson-item-${lesson.id}`}
          >
            <div className={cn(
              "flex items-center justify-center w-8 h-8 rounded-full shrink-0",
              completed ? "bg-green-100 dark:bg-green-900/30" : "bg-muted"
            )}>
              {completed ? (
                <CheckCircle2 className="w-4 h-4 text-green-600" />
              ) : accessible ? (
                <Icon className={cn("w-4 h-4", isCurrent && "text-primary")} />
              ) : (
                <Lock className="w-4 h-4 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{index + 1}</span>
                <h4 className={cn(
                  "text-sm font-medium truncate",
                  isCurrent && "text-primary"
                )}>
                  {lesson.title}
                </h4>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-muted-foreground capitalize">
                  {lesson.type}
                </span>
                {lesson.duration && (
                  <span className="text-xs text-muted-foreground">
                    {formatDuration(lesson.duration)}
                  </span>
                )}
                {lesson.isPreview && !hasAccess && (
                  <span className="text-xs text-primary flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    Preview
                  </span>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
