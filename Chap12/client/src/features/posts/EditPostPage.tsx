import { useActionState, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { postsApi } from "../../api/endpoints";
import { useAppSelector } from "../../store/hooks";
import type { Post } from "../../types";
import { canModifyPost } from "./permissions";

// Lomakkeen tila: virheviesti ja viimeksi lähetetty teksti. Tekstit tarvitaan, koska
// React 19 palauttaa lomakkeen kentät oletusarvoihinsa jokaisen actionin jälkeen.
// Ilman niitä käyttäjän kirjoittama teksti katoaisi virheen sattuessa.
interface FormState {
  error: string | null;
  title: string | null;
  content: string | null;
}

const initialFormState: FormState = { error: null, title: null, content: null };

export function EditPostPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);

  // URL:n id on aina merkkijono, joten se muutetaan numeroksi ja tarkistetaan
  const postId = Number(id);
  const idIsValid = Number.isInteger(postId) && postId > 0;

  const [post, setPost] = useState<Post | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!idIsValid) return;
    let cancelled = false;
    postsApi
      .getById(String(postId))
      .then((p) => {
        if (!cancelled) setPost(p);
      })
      .catch((e: unknown) => {
        if (!cancelled)
          setLoadError(e instanceof Error ? e.message : "Failed to load post");
      });
    return () => {
      cancelled = true;
    };
  }, [idIsValid, postId]);

  const [formState, submitAction, isPending] = useActionState(
    async (_prev: FormState, formData: FormData): Promise<FormState> => {
      const title = formData.get("title") as string;
      const content = formData.get("content") as string;

      try {
        await postsApi.update(postId, { title, content });
        navigate(`/posts/${postId}`);
        return { error: null, title, content };
      } catch (e) {
        return {
          error: e instanceof Error ? e.message : "Failed to save post",
          title,
          content,
        };
      }
    },
    initialFormState,
  );

  if (!idIsValid) {
    return (
      <div>
        <p className="error">Invalid post id.</p>
        <Link to="/">Back to posts</Link>
      </div>
    );
  }

  if (loadError) {
    return (
      <div>
        <p className="error">{loadError}</p>
        <Link to="/">Back to posts</Link>
      </div>
    );
  }

  if (!post) {
    return <p>Loading post...</p>;
  }

  // Käyttöliittymän tarkistus parempaa käyttökokemusta varten, backend palauttaa silti 403
  if (!canModifyPost(user, post)) {
    return (
      <div>
        <p className="error">You are not allowed to edit this post.</p>
        <Link to={`/posts/${post.id}`}>Back to post</Link>
      </div>
    );
  }

  return (
    <form action={submitAction} className="post-form">
      <h1>Edit Post</h1>
      {formState.error && <p className="error">{formState.error}</p>}
      <label>
        Title
        <input
          name="title"
          defaultValue={formState.title ?? post.title}
          maxLength={200}
          required
        />
      </label>
      <label>
        Content
        <textarea
          name="content"
          defaultValue={formState.content ?? post.content}
          rows={12}
          required
        />
      </label>
      <div className="actions">
        <button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : "Save changes"}
        </button>
        <Link to={`/posts/${post.id}`} className="button-link secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
