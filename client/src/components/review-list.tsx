import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StarRating } from "./star-rating";
import { formatDistanceToNow } from "date-fns";
import type { Review } from "@shared/schema";
import type { User } from "@shared/models/auth";

interface ReviewWithUser extends Review {
  user?: User;
}

interface ReviewListProps {
  reviews: ReviewWithUser[];
}

export function ReviewList({ reviews }: ReviewListProps) {
  if (reviews.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No reviews yet. Be the first to leave a review!
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {reviews.map((review) => {
        const userName = review.user 
          ? `${review.user.firstName || ""} ${review.user.lastName || ""}`.trim() || "Anonymous"
          : "Anonymous";
        const initials = userName
          .split(" ")
          .map((n) => n[0])
          .join("")
          .toUpperCase()
          .slice(0, 2);

        return (
          <div key={review.id} className="space-y-3" data-testid={`review-${review.id}`}>
            <div className="flex items-start gap-4">
              <Avatar>
                <AvatarImage src={review.user?.profileImageUrl || undefined} />
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">{userName}</h4>
                  {review.createdAt && (
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
                    </span>
                  )}
                </div>
                <StarRating rating={review.rating} size="sm" />
                {review.comment && (
                  <p className="text-sm text-muted-foreground mt-2">{review.comment}</p>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
