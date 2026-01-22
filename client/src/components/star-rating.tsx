import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  maxRating?: number;
  size?: "sm" | "md" | "lg";
  interactive?: boolean;
  onRatingChange?: (rating: number) => void;
  showCount?: boolean;
  reviewCount?: number;
}

export function StarRating({
  rating,
  maxRating = 5,
  size = "md",
  interactive = false,
  onRatingChange,
  showCount = false,
  reviewCount = 0,
}: StarRatingProps) {
  const sizeClasses = {
    sm: "h-3 w-3",
    md: "h-4 w-4",
    lg: "h-5 w-5",
  };

  const handleClick = (value: number) => {
    if (interactive && onRatingChange) {
      onRatingChange(value);
    }
  };

  return (
    <div className="flex items-center gap-1">
      <div className="flex">
        {Array.from({ length: maxRating }).map((_, i) => {
          const value = i + 1;
          const filled = value <= Math.floor(rating);
          const partial = !filled && value === Math.ceil(rating) && rating % 1 !== 0;
          
          return (
            <button
              key={i}
              type="button"
              className={cn(
                "focus:outline-none",
                interactive && "cursor-pointer hover:scale-110 transition-transform"
              )}
              onClick={() => handleClick(value)}
              disabled={!interactive}
              data-testid={`star-${value}`}
            >
              <Star
                className={cn(
                  sizeClasses[size],
                  filled ? "fill-yellow-400 text-yellow-400" : 
                  partial ? "fill-yellow-400/50 text-yellow-400" : 
                  "text-muted-foreground/40"
                )}
              />
            </button>
          );
        })}
      </div>
      {showCount && (
        <span className="text-sm text-muted-foreground ml-1">
          {rating.toFixed(1)} ({reviewCount})
        </span>
      )}
    </div>
  );
}
