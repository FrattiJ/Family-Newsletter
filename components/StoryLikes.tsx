"use client";

import { useRef, useState } from "react";
import { setArticleLike } from "@/app/actions/articles";

/**
 * One tap to say "I read this, and I liked it", with the names of everyone
 * who has printed underneath. The names are the point: a bare count of three
 * would not tell you that one of them was Grandma. There is deliberately no
 * way to leave words here -- that is what a phone call is for.
 */
export function StoryLikes({
  articleId,
  title,
  likedBy,
  viewer,
}: {
  articleId: string;
  title: string;
  likedBy: string[];
  /** The family member reading the page, or "" if nobody is signed in. */
  viewer: string;
}) {
  const [names, setNames] = useState(likedBy);
  const [error, setError] = useState<string | null>(null);
  // Only the newest tap's answer is worth keeping. Two quick taps otherwise
  // let the first reply land last and put the heart back the wrong way.
  const latestTap = useRef(0);

  const liked = viewer !== "" && names.includes(viewer);

  async function toggle() {
    const wanted = !liked;
    const before = names;
    const tap = latestTap.current + 1;
    latestTap.current = tap;

    setError(null);
    // Fill the heart in straight away. On a slow phone connection, waiting
    // for the server first leaves somebody wondering if their tap landed.
    setNames(
      wanted ? [...before, viewer] : before.filter((name) => name !== viewer),
    );

    const result = await setArticleLike(articleId, wanted);
    if (tap !== latestTap.current) return;

    if ("error" in result) {
      setNames(before);
      setError(result.error);
      return;
    }
    // The server's list also carries likes added by other people since the
    // page was opened.
    setNames(result.names);
  }

  const line = likedByLine(names, viewer);

  return (
    <div className="mt-6 pt-5 border-t border-rule">
      {viewer ? (
        <button
          type="button"
          onClick={toggle}
          aria-pressed={liked}
          aria-label={`Like “${title}”`}
          className={`btn !min-h-11 !px-4 ${
            liked
              ? "btn-secondary bg-accent/10 !border-accent !text-accent"
              : "btn-secondary bg-paper"
          }`}
        >
          <Heart filled={liked} />
          {liked ? "You liked this" : "Like this story"}
        </button>
      ) : null}

      {line ? (
        <p className="text-muted text-sm mt-3" aria-live="polite">
          {line}
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="text-accent text-sm mt-3">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * "Grandma liked this." / "You and Grandma liked this." /
 * "You, Grandma and Gabi liked this." Everybody is named however many there
 * are, since the reason for the feature is seeing exactly who read it.
 */
function likedByLine(names: string[], viewer: string): string | null {
  const others = names.filter((name) => name !== viewer);
  // Nobody yet, or only you -- and the button already says that.
  if (others.length === 0) return null;

  const youToo = others.length !== names.length;
  const parts = youToo ? ["You", ...others] : others;

  if (parts.length === 1) return `${parts[0]} liked this.`;
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)} liked this.`;
}

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="h-5 w-5 shrink-0"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
    </svg>
  );
}
