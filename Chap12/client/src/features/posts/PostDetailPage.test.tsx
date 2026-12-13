import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  loggedOutState,
  renderWithProviders,
} from "../../test/renderWithProviders";
import type { Post, User } from "../../types";
import { PostDetailPage } from "./PostDetailPage";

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

function renderDetail(user: User) {
  return renderWithProviders(
    <Routes>
      <Route path="/posts/:id" element={<PostDetailPage />} />
    </Routes>,
    {
      route: "/posts/1",
      auth: { ...loggedOutState, isAuthenticated: true, user },
    },
  );
}

describe("PostDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(postsApi.getById).mockResolvedValue(post);
  });

  it("näyttää Edit linkin postauksen omistajalle", async () => {
    renderDetail(owner);

    expect(await screen.findByText("Original title")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      "/posts/1/edit",
    );
  });

  it("piilottaa Edit linkin toisen käyttäjän postauksesta", async () => {
    renderDetail({ ...owner, id: 2, username: "Other" });

    expect(await screen.findByText("Original title")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Edit" })).toBeNull();
  });

  it("kertoo muokkauksesta vain, jos postausta on muokattu", async () => {
    vi.mocked(postsApi.getById).mockResolvedValue({
      ...post,
      updatedAt: "2026-02-01T00:00:00.000Z",
    });
    renderDetail(owner);

    expect(await screen.findByText(/\(edited /)).toBeInTheDocument();
  });

  it("ei kerro muokkauksesta tuoreesta postauksesta", async () => {
    renderDetail(owner);

    await screen.findByText("Original title");
    expect(screen.queryByText(/\(edited /)).toBeNull();
  });
});
