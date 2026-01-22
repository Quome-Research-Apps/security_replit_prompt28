import { Progress } from "@/components/ui/progress";
import { CheckCircle2, Award, BookOpen } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface ProgressTrackerProps {
  totalLessons: number;
  completedLessons: number;
  courseTitle: string;
  certificateId?: string;
  onGetCertificate?: () => void;
}

export function ProgressTracker({
  totalLessons,
  completedLessons,
  courseTitle,
  certificateId,
  onGetCertificate,
}: ProgressTrackerProps) {
  const progressPercentage = totalLessons > 0 
    ? Math.round((completedLessons / totalLessons) * 100) 
    : 0;
  const isComplete = completedLessons === totalLessons && totalLessons > 0;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <BookOpen className="h-4 w-4" />
          Your Progress
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {completedLessons} of {totalLessons} lessons
            </span>
            <span className="font-medium">{progressPercentage}%</span>
          </div>
          <Progress value={progressPercentage} className="h-2" />
        </div>
        
        {isComplete && (
          <div className="pt-2 space-y-3">
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
              <CheckCircle2 className="h-5 w-5" />
              <span className="font-medium">Course Completed!</span>
            </div>
            
            {certificateId ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Award className="h-4 w-4" />
                <span>Certificate: {certificateId}</span>
              </div>
            ) : (
              <Button 
                onClick={onGetCertificate}
                className="w-full"
                data-testid="button-get-certificate"
              >
                <Award className="h-4 w-4 mr-2" />
                Get Certificate
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
