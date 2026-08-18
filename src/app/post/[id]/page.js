"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase-client";
import BackgroundSelector from "@/components/ui/BackgroundSelector";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ArrowLeft, Send, Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

function formatPostedDate(date) {
  const posted = new Date(date);
  const now = new Date();
  const difference = now.getTime() - posted.getTime();
  const seconds = Math.floor(difference / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return "Just now";
  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  }
  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }
  if (days < 7) {
    return `${days} day${days === 1 ? "" : "s"} ago`;
  }
  return posted.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function PostPage() {
  const params = useParams();
  const router = useRouter();
  const postId = params.id;
  const [user, setUser] = useState(null);
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    async function loadPost() {

      const {
        data: { user },
      } = await supabase.auth.getUser();

      setUser(user);

      const { data: postData, error: postError } =
        await supabase.from("Post").select("*").eq("id", postId).single();

      if (postError) {
        console.log(postError.message);
        return;
      }

      setPost(postData);

      const { data: commentData, error: commentError } =
        await supabase.from("Comments").select("*").eq("post_id", postId).order("created_at", {ascending: true,});

      if (commentError) {
        console.log(commentError.message);
        setComments([]);
      } else {
        setComments(commentData || []);
      }
    }

    if (postId) {
      loadPost();
    }
  }, [postId]);

  async function submitComment() {
    if (!user) {
      router.push("/auth");
      return;
    }

    if (!commentText) {
      return;
    }
    setSubmitting(true);
    const { data, error } = await supabase.from("Comments").insert({
        post_id: postId,
        user_id: user.id,
        body: commentText,
      }).select().single();

    if (error) {
      console.log(error.message);
      setSubmitting(false);
      return;
    }

  setComments((currentComments) => [
    ...currentComments,
    data,
  ]);

    setCommentText("");
    setSubmitting(false);
  }
  async function deleteComment(commentId) {
    const { error } = await supabase
      .from("Comments")
      .delete()
      .eq("id", commentId)
      .eq("user_id", user.id);
    if (error) {
      console.log(error.message);
      return;
    }
    setComments((currentComments) =>
      currentComments.filter((comment) => comment.id !== commentId)
    );
  }

  return (
    <BackgroundSelector>
      <div className="min-h-screen">
        <header className="border-b bg-background/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-3xl items-center px-6 py-4">
            <Button
              variant="outline"
              onClick={() => router.push("/")}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </div>
        </header>

        <main className="mx-auto max-w-3xl px-6 py-8">
          <Card className="overflow-hidden">
            <div className="relative">
              <img
                src={post?.imageURL}
                alt={ post?.description || "Posted pet" }
                className="max-h-[600px] w-full object-cover"
              />

              <div className="absolute right-4 top-4">
                {post?.Found ? (
                  <Badge className="gap-1 bg-green-600 hover:bg-green-600">
                    <Check className="h-3 w-3" />
                    Found
                  </Badge>
                ) : (
                  <Badge
                    variant="secondary"
                    className="gap-1 bg-background/90 backdrop-blur"
                  >
                    <X className="h-3 w-3" />
                    Not Found
                  </Badge>
                )}
              </div>
            </div>

            <CardHeader>
              <div>
                <p className="text-xs text-muted-foreground">
                  Posted by
                </p>

                <p className="font-semibold">
                  {post?.username}
                </p>

                {post?.created_at && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatPostedDate(
                      post.created_at
                    )}
                  </p>
                )}
              </div>
            </CardHeader>

            <CardContent>
              {post?.description ? (
                <p className="text-sm leading-relaxed">
                  {post.description}
                </p>
              ) : (
                <p className="text-sm italic text-muted-foreground">
                  No description provided
                </p>
              )}
            </CardContent>
          </Card>

          <Separator className="my-8" />

          <div>
            <h2 className="mb-4 text-xl font-semibold">
              Comments
            </h2>

            {comments.length === 0 ? (
              <p className="mb-6 text-sm text-muted-foreground">
                No comments here
              </p>
            ) : (
              <div className="space-y-4">
                {comments.map((comment) => (
                  <Card key={comment.id}>
                    <CardContent className="p-4">
                      <p className="text-sm">
                        {comment.body}
                      </p>
                      {comment.created_at && (
                        <p className="mt-2 text-xs text-muted-foreground">
                          {formatPostedDate(
                            comment.created_at
                          )}
                        </p>
                      )}
                      {user?.id === comment.user_id && (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => deleteComment(comment.id)}
                        >
                          Delete
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            <div className="mt-6">
              {user ? (
                <div className="flex gap-2">
                  <textarea
                    value={commentText}
                    onChange={(event) =>
                      setCommentText(event.target.value)
                    }
                    placeholder="comment"
                    className="min-h-20 flex-1 resize-none rounded-md border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                  />

                  <Button
                    size="icon"
                    className="h-10 w-10"
                    onClick={submitComment}
                    disabled={
                      submitting ||
                      !commentText
                    }
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="rounded-lg border bg-background/50 p-4 text-center">
                  <p className="mb-3 text-sm text-muted-foreground">
                    Log in to leave a comment.
                  </p>

                  <Button
                    onClick={() => router.push("/auth")}
                  >
                    Login
                  </Button>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </BackgroundSelector>
  );
}