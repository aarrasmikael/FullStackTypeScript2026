import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/errors";
import {
  loggedOutState,
  renderWithProviders,
} from "../../test/renderWithProviders";
import type { Post, User } from "../../types";
import { EditPostPage } from "./EditPostPage";

// Mockataan API-rajapinta (verkon raja), ei Reduxia tai komponenttia
vi.mock("../../api/endpoints", () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
    logoutAll: vi.fn(),
  },
  postsApi: {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  usersApi: { getProfile: vi.fn(), getAll: vi.fn() },
}));

import { postsApi } from "../../api/endpoints";

const owner: User = {
  id: 1,
  username: "Owner",
  email: "owner@test.com",
  role: "USER",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const post: Post = {
  id: 1,
  title: "Original title",
  content: "Original content",
  authorId: 1,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  author: { id: 1, username: "Owner" },
};

function renderEdit(user: User = owner, route = "/posts/1/edit") {
  return renderWithProviders(
    <Routes>
      <Route path="/posts/:id/edit" element={<EditPostPage />} />
      <Route path="/posts/:id" element={<p>Post detail page</p>} />
    </Routes>,
    {
      route,
      auth: { ...loggedOutState, isAuthenticated: true, user },
    },
  );
}

describe("EditPostPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(postsApi.getById).mockResolvedValue(post);
  });

  it("näyttää latausviestin ja täyttää lomakkeen haetulla postauksella", async () => {
    renderEdit();
    expect(screen.getByText("Loading post...")).toBeInTheDocument();

    expect(await screen.findByDisplayValue("Original title")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Original content")).toBeInTheDocument();
    // URL:n id on merkkijono, ja se menee sellaisenaan hakuun
    expect(postsApi.getById).toHaveBeenCalledWith("1");
  });

  it("tallentaa muutokset ja siirtyy postauksen sivulle", async () => {
    vi.mocked(postsApi.update).mockResolvedValue({ ...post, title: "New title" });
    const user = userEvent.setup();
    renderEdit();

    const title = await screen.findByDisplayValue("Original title");
    await user.clear(title);
    await user.type(title, "New title");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    // update saa id:n numerona (ei merkkijonona) ja molemmat kentät
    await waitFor(() =>
      expect(postsApi.update).toHaveBeenCalledWith(1, {
        title: "New title",
        content: "Original content",
      }),
    );
    expect(await screen.findByText("Post detail page")).toBeInTheDocument();
  });

  it("näyttää virheen ja säilyttää kirjoitetun tekstin, jos tallennus epäonnistuu", async () => {
    vi.mocked(postsApi.update).mockRejectedValue(
      new ApiError(400, "Title is required"),
    );
    const user = userEvent.setup();
    renderEdit();

    const title = await screen.findByDisplayValue("Original title");
    await user.clear(title);
    await user.type(title, "My edit");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Title is required")).toBeInTheDocument();
    expect(screen.queryByText("Post detail page")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveValue("My edit");
  });

  it("näyttää virheen, jos postausta ei löydy", async () => {
    vi.mocked(postsApi.getById).mockRejectedValue(
      new ApiError(404, "Resource not found"),
    );
    renderEdit(owner, "/posts/999999/edit");

    expect(await screen.findByText("Resource not found")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
  });

  it("ei hae mitään, jos id ei ole kelvollinen luku", () => {
    renderEdit(owner, "/posts/abc/edit");

    expect(screen.getByText("Invalid post id.")).toBeInTheDocument();
    expect(postsApi.getById).not.toHaveBeenCalled();
  });

  it("ei näytä lomaketta käyttäjälle, jolla ei ole oikeutta muokata", async () => {
    renderEdit({ ...owner, id: 2, username: "Other" });

    expect(
      await screen.findByText("You are not allowed to edit this post."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
  });

  it("antaa ADMINin muokata toisen käyttäjän postausta", async () => {
    renderEdit({ ...owner, id: 3, username: "Admin", role: "ADMIN" });

    expect(await screen.findByDisplayValue("Original title")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();
  });
});
