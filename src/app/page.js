"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase-client";
import { useRouter } from "next/navigation";
import BackgroundSelector from "@/components/ui/BackgroundSelector";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Separator } from "@/components/ui/separator";
import { Plus, Pencil, Trash2, Check, X, LogIn, LogOut, Image as ImageIcon } from "lucide-react";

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

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [imageURL, setImageURL] = useState("");
  const [description, setDescription] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    async function loadUserAndPosts() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      const { data, error } = await supabase.from("Post").select("*").order("created_at", { ascending: false });
      if (error) {
        console.log(error.message);
        return;
      }
      setPosts(data || []);
    }
    loadUserAndPosts();
  }, []);

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.log(error.message);
      return;
    }
    setUser(null);
    router.push("/auth");
  }
  async function createPost() {
    if (!user) {
      router.push("/auth");
      return;
    }
    if (!imageURL) {
      alert("Add an image to continue");
      return;
    }
    const { data, error } = await supabase.from("Post").insert({
        user_id: user.id,
        username: user.user_metadata?.full_name || "Unknown User",
        imageURL: imageURL,
        description: description || null,
        Found: false,
      }).select().single();

    if (error) {
      console.log(error.message);
      return;
    }

    setPosts((currentPosts) => [data, ...currentPosts]);

    setImageURL("");
    setDescription("");
    setCreateOpen(false);
  }

  async function updatePost(postId, changes) {
    const { data, error } = await supabase.from("Post").update(changes).eq("id", postId).select().single();

    if (error) {
      console.log(error.message);
      return;
    }

    setPosts((currentPosts) =>
      currentPosts.map((post) =>
        post.id === postId ? data : post
      )
    );
  }

  async function deletePost(postId) {
    const { error } = await supabase.from("Post").delete().eq("id", postId);
    if (error) {
      console.log(error.message);
      return;
    }
    setPosts((currentPosts) =>
      currentPosts.filter((post) => post.id !== postId)
    );
  }

  async function handleImageDrop(event) {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (!file || !file.type.startsWith("image/")) {
      alert("Please drop an image file");
      return;
    }
    const filePath = `posts/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("Images").upload(filePath, file);
    if (error) {
      console.log(error.message);
      return;
    }
    const { data: publicUrlData } = supabase.storage.from("Images").getPublicUrl(filePath);
    setImageURL(publicUrlData.publicUrl);
  }
  return (
    <BackgroundSelector>
      <div className="min-h-screen">
        <header className="border-b bg-background/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Lost Pets
              </h1>
              <p className="text-sm text-muted-foreground">
                Help people find their lost pets.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {user ? (
                <>
                  <div className="hidden text-right sm:block">
                    <p className="text-sm font-medium">
                      {user.user_metadata?.full_name}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={logout}
                    title="Logout"
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </>
              ) : (
                <Button onClick={() => router.push("/auth")}>
                  <LogIn className="mr-2 h-4 w-4" />
                  Login
                </Button>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-6 py-8">
          {user && (
            <div className="mb-8 flex justify-center">
              <Button
                size="lg"
                onClick={() => setCreateOpen(true)}
              >
                <Plus className="mr-2 h-5 w-5" />
                Create Post
              </Button>
            </div>
          )}
          <Separator className="mb-8" />
          <Dialog
            open={createOpen}
            onOpenChange={setCreateOpen}
          >
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Create a post</DialogTitle>
                <DialogDescription>
                  Upload an image and describe the pet you've lost
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-5">
                <ImageInput
                  imageURL={imageURL}
                  setImageURL={setImageURL}
                  handleImageDrop={handleImageDrop}
                />
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Description
                  </label>
                  <textarea
                    placeholder="Description"
                    value={description}
                    onChange={(event) =>
                      setDescription(event.target.value)
                    }
                    className="min-h-28 w-full resize-none rounded-md border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setCreateOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={createPost}>
                  Create Post
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          {posts.length === 0 ? (
            <EmptyState loggedIn={!!user} />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isOwner={user?.id === post.user_id}
                  onUpdate={updatePost}
                  onDelete={deletePost}
                  handleImageDrop={handleImageDrop}
                  onOpen={() => router.push(`/post/${post.id}`)}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </BackgroundSelector>
  );
}

function ImageInput({
  imageURL,
  setImageURL,
  handleImageDrop,
}) {
  return (
    <div className="space-y-3">
      <label className="text-sm font-medium">
        Image
      </label>
      <input
        type="url"
        placeholder="Paste an image URL or drag one here"
        value={imageURL}
        onChange={(event) =>
          setImageURL(event.target.value)
        }
        onDrop={handleImageDrop}
        onDragOver={(event) =>
          event.preventDefault()
        }
        className="w-full rounded-md border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
      {imageURL ? (
        <div className="overflow-hidden rounded-lg border">
          <img
            src={imageURL}
            alt="Preview"
            className="max-h-64 w-full object-cover"
          />
        </div>
      ) : (
        <div className="flex h-32 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/30 text-muted-foreground">
          <ImageIcon className="mb-2 h-8 w-8" />
          <p className="text-sm">
            Image preview
          </p>
        </div>
      )}
    </div>
  );
}

function PostCard({ post, isOwner, onUpdate, onDelete, handleImageDrop, onOpen }) {
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [imageURL, setImageURL] = useState(
    post.imageURL
  );

  const [description, setDescription] = useState(
    post.description || ""
  );

  async function saveChanges() {
    await onUpdate(post.id, {
      imageURL: imageURL,
      description: description || null,
    });

    setEditing(false);
  }

  async function toggleFound() {
    await onUpdate(post.id, {
      Found: !post.Found,
    });
  }

  function cancelEditing() {
    setImageURL(post.imageURL);
    setDescription(post.description || "");
    setEditing(false);
  }

  return (
    <Card
      className="group overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-lg cursor-pointer"
      onClick={onOpen}
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        <img
          src={post.imageURL}
          alt={post.description || "Posted item"}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        <div className="absolute right-3 top-3">
          {post.Found ? (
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

      <CardHeader className="pb-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">
            Posted by
          </p>

          <p className="truncate font-semibold">
            {post.username}
          </p>

          {post.created_at && (
            <p className="mt-1 text-xs text-muted-foreground">
              {formatPostedDate(post.created_at)}
            </p>
          )}
        </div>
      </CardHeader>

      <CardContent className="pb-3">
        {post.description ? (
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {post.description}
          </p>
        ) : (
          <p className="text-sm italic text-muted-foreground">
            No description provided
          </p>
        )}
      </CardContent>

      {isOwner && (
        <CardFooter
          className="flex gap-2 border-t bg-muted/20 pt-4"
          onClick={(event) => event.stopPropagation()}
        >
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={toggleFound}
          >
            {post.Found ? (
              <>
                <X className="mr-2 h-4 w-4" />
                Mark Unfound
              </>
            ) : (
              <>
                <Check className="mr-2 h-4 w-4" />
                Mark Found
              </>
            )}
          </Button>

          <Dialog
            open={editing}
            onOpenChange={setEditing}
          >
            <Button
              variant="outline"
              size="icon"
              onClick={(event) => {
                event.stopPropagation();
                setEditing(true);
              }}
              title="Edit post"
            >
              <Pencil className="h-4 w-4" />
            </Button>

            <DialogContent
              className="sm:max-w-lg"
              onClick={(event) =>
                event.stopPropagation()
              }
            >
              <DialogHeader>
                <DialogTitle>
                  Edit post
                </DialogTitle>

                <DialogDescription>
                  Update the image or description of your post
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5">
                <ImageInput
                  imageURL={imageURL}
                  setImageURL={setImageURL}
                  handleImageDrop={handleImageDrop}
                />

                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Description
                  </label>

                  <textarea
                    value={description}
                    onChange={(event) =>
                      setDescription(event.target.value)
                    }
                    placeholder="Description..."
                    className="min-h-28 w-full resize-none rounded-md border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={cancelEditing}
                >
                  Cancel
                </Button>

                <Button onClick={saveChanges}>
                  Save Changes
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <AlertDialog
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
          >
            <Button
              variant="destructive"
              size="icon"
              onClick={(event) => {
                event.stopPropagation();
                setDeleteOpen(true);
              }}
              title="Delete post"
            >
              <Trash2 className="h-4 w-4" />
            </Button>

            <AlertDialogContent
              onClick={(event) =>
                event.stopPropagation()
              }
            >
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Delete this post?
                </AlertDialogTitle>

                <AlertDialogDescription>
                  This cannot be undone
                </AlertDialogDescription>
              </AlertDialogHeader>

              <AlertDialogFooter>
                <AlertDialogCancel>
                  Cancel
                </AlertDialogCancel>

                <AlertDialogAction
                  onClick={() =>
                    onDelete(post.id)
                  }
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardFooter>
      )}
    </Card>
  );
}

function EmptyState({ loggedIn }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-xl border border-dashed bg-background/50 px-6 py-16 text-center">
      <div className="mb-4 rounded-full bg-muted p-4">
        <ImageIcon className="h-8 w-8 text-muted-foreground" />
      </div>

      <h2 className="text-lg font-semibold">
        No posts yet
      </h2>

      <p className="mt-2 text-sm text-muted-foreground">
        {loggedIn
          ? "Create the first post and help someone find their pet."
          : "Log in to create a post and help someone find their pet."}
      </p>
    </div>
  );
}