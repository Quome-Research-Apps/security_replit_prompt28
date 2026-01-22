import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, XCircle, ArrowRight, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { QuizQuestion } from "@shared/schema";

interface QuizViewerProps {
  questions: QuizQuestion[];
  onComplete: (score: number) => void;
}

export function QuizViewer({ questions, onComplete }: QuizViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showResult, setShowResult] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const currentQuestion = questions[currentIndex];
  const options = currentQuestion ? JSON.parse(currentQuestion.options) as string[] : [];
  const progress = ((currentIndex + 1) / questions.length) * 100;

  const handleAnswer = (answer: string) => {
    if (!submitted) {
      setAnswers({ ...answers, [currentQuestion.id]: parseInt(answer) });
    }
  };

  const handleSubmit = () => {
    setSubmitted(true);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setSubmitted(false);
    } else {
      const correctCount = questions.filter(
        (q) => answers[q.id] === q.correctAnswer
      ).length;
      const score = Math.round((correctCount / questions.length) * 100);
      setShowResult(true);
      onComplete(score);
    }
  };

  const handleRetry = () => {
    setCurrentIndex(0);
    setAnswers({});
    setShowResult(false);
    setSubmitted(false);
  };

  if (showResult) {
    const correctCount = questions.filter(
      (q) => answers[q.id] === q.correctAnswer
    ).length;
    const score = Math.round((correctCount / questions.length) * 100);

    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Quiz Complete!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 text-center">
          <div className={cn(
            "text-6xl font-bold",
            score >= 70 ? "text-green-500" : "text-red-500"
          )}>
            {score}%
          </div>
          <p className="text-muted-foreground">
            You got {correctCount} out of {questions.length} questions correct.
          </p>
          {score >= 70 ? (
            <div className="flex items-center justify-center gap-2 text-green-500">
              <CheckCircle2 className="h-5 w-5" />
              <span className="font-medium">Great job! You passed the quiz.</span>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 text-red-500">
              <XCircle className="h-5 w-5" />
              <span className="font-medium">Keep practicing. You need 70% to pass.</span>
            </div>
          )}
        </CardContent>
        <CardFooter className="justify-center">
          <Button onClick={handleRetry} variant="outline" data-testid="button-retry-quiz">
            <RotateCcw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">
            Question {currentIndex + 1} of {questions.length}
          </span>
        </div>
        <Progress value={progress} className="h-2" />
      </CardHeader>
      <CardContent className="space-y-6">
        <h3 
          className="text-lg font-medium"
          data-testid={`text-question-${currentIndex}`}
        >
          {currentQuestion?.question}
        </h3>
        <RadioGroup
          value={answers[currentQuestion?.id]?.toString() || ""}
          onValueChange={handleAnswer}
          className="space-y-3"
        >
          {options.map((option, index) => {
            const isSelected = answers[currentQuestion?.id] === index;
            const isCorrect = currentQuestion?.correctAnswer === index;
            const showFeedback = submitted;

            return (
              <div
                key={index}
                className={cn(
                  "flex items-center space-x-3 p-4 rounded-lg border transition-all",
                  !submitted && "hover:bg-muted/50 cursor-pointer",
                  isSelected && !submitted && "border-primary bg-primary/5",
                  showFeedback && isCorrect && "border-green-500 bg-green-50 dark:bg-green-950/20",
                  showFeedback && isSelected && !isCorrect && "border-red-500 bg-red-50 dark:bg-red-950/20"
                )}
              >
                <RadioGroupItem
                  value={index.toString()}
                  id={`option-${index}`}
                  disabled={submitted}
                  data-testid={`radio-option-${index}`}
                />
                <Label
                  htmlFor={`option-${index}`}
                  className={cn(
                    "flex-1 cursor-pointer",
                    submitted && "cursor-default"
                  )}
                >
                  {option}
                </Label>
                {showFeedback && isCorrect && (
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                )}
                {showFeedback && isSelected && !isCorrect && (
                  <XCircle className="h-5 w-5 text-red-500" />
                )}
              </div>
            );
          })}
        </RadioGroup>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        {!submitted ? (
          <Button
            onClick={handleSubmit}
            disabled={answers[currentQuestion?.id] === undefined}
            data-testid="button-submit-answer"
          >
            Submit Answer
          </Button>
        ) : (
          <Button onClick={handleNext} data-testid="button-next-question">
            {currentIndex < questions.length - 1 ? (
              <>
                Next Question
                <ArrowRight className="h-4 w-4 ml-2" />
              </>
            ) : (
              "See Results"
            )}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
