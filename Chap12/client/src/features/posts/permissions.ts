import type { Post, User } from "../../types";

// Sama sääntö kuin backendin postRoutes.ts:n canModify: omistaja, ADMIN ja MODERATOR saavat muokata.
// Tämä on vain käyttöliittymää varten (nappien näyttäminen), palvelin tarkistaa oikeudet silti aina.
export function canModifyPost(
  user: User | null,
  post: Pick<Post, "authorId">,
): boolean {
  return (
    user !== null &&
    (user.id === post.authorId ||
      user.role === "ADMIN" ||
      user.role === "MODERATOR")
  );
}
