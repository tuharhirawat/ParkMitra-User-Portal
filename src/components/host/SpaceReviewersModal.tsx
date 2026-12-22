import { useEffect, useState } from "react";
import api from "@/services/api";
import { Star } from "lucide-react";

type Reviewer = {
  userId: string;
  fullName: string;
  latestRating: number;
  latestReview: string | null;
  latestReviewDate: string;
};

export default function SpaceReviewersModal({ spaceId }: { spaceId: string }) {
  const [users, setUsers] = useState<Reviewer[]>([]);

  useEffect(() => {
    load();
  }, [spaceId]);

  async function load() {
    try {
      const { data } = await api.get(
        `/Review/host/space/${spaceId}/reviewers`
      );

      setUsers(data || []);
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6 space-y-4">
      <h3 className="font-display text-xl font-semibold text-foreground pr-8">
        Customer Reviews
      </h3>

      {users.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4">No customer reviews yet.</p>
      ) : (
        <div className="divide-y divide-border border-t border-border">
          {users.map((user) => (
            <div
              key={user.userId}
              className="py-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h4 className="font-semibold text-foreground break-words">
                    {user.fullName}
                  </h4>

                  <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                    Reviewed on{" "}
                    {new Date(user.latestReviewDate).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-1 font-semibold text-foreground tabular-nums shrink-0">
                  <Star className="w-4 h-4 fill-brass-decorative text-brass-readable" aria-hidden="true" />
                  <span>{user.latestRating}</span>
                </div>
              </div>

              {user.latestReview ? (
                <p className="text-sm text-muted-foreground leading-relaxed break-words">
                  "{user.latestReview}"
                </p>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No comments provided.
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}