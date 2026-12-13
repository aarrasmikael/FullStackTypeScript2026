import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { postsApi } from "../../api/endpoints";
import { useAppSelector } from "../../store/hooks";
import type { Post } from "../../types";
import { canModifyPost } from "./permissions";

export function PostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const user = useAppSelector((state) => state.auth.user);
  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    postsApi
      .getById(id)
      .then((p) => {
        if (!cancelled) setPost(p);
      })
      .catch((e: unknown) => {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Failed to load post");
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <div>
        <p className="error">{error}</p>
        <Link to="/">Back</Link>
      </div>
    );
  }

  if (!post) {
    return <p>Loading post...</p>;
  }

  // updatedAt on hieman createdAtia myöhemmin vasta, kun postausta on oikeasti muokattu
  const wasEdited =
    new Date(post.updatedAt).getTime() - new Date(post.createdAt).getTime() >
    1000;

  return (
    <article>
      <h1>{post.title}</h1>
      <p className="meta">
        by {post.author.username} on{" "}
        {new Date(post.createdAt).toLocaleDateString()}
        {wasEdited &&
          ` (edited ${new Date(post.updatedAt).toLocaleDateString()})`}
      </p>
      <p className="content">{post.content}</p>
      <div className="actions">
        {canModifyPost(user, post) && (
          <Link to={`/posts/${post.id}/edit`} className="button-link">
            Edit
          </Link>
        )}
        <Link to="/">Back to posts</Link>
      </div>
    </article>
  );
}
