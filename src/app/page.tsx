"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  Share2,
  X,
  Loader2,
  Sparkles,
  TrendingUp,
  ExternalLink,
  ImageOff,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────

interface Meme {
  id: string;
  title: string;
  url: string;
  subreddit: string;
  author: string;
  permalink: string;
  ups: number;
}

interface RedditPost {
  data: {
    id: string;
    title: string;
    url: string;
    subreddit: string;
    author: string;
    permalink: string;
    ups: number;
    post_hint?: string;
    url_overridden_by_dest?: string;
  };
}

interface RedditResponse {
  data: {
    children: RedditPost[];
    after: string | null;
  };
}

// ── Helpers ────────────────────────────────────────────────────────────────

const REDDIT_API = "https://api.reddit.com/r/memes/hot.json?limit=25";
const FALLBACK_API = "https://meme-api.com/gimme/memes/25";

function redditPostToMeme(post: RedditPost): Meme {
  const d = post.data;
  return {
    id: d.id,
    title: d.title,
    url: d.url_overridden_by_dest ?? d.url,
    subreddit: d.subreddit,
    author: d.author,
    permalink: `https://reddit.com${d.permalink}`,
    ups: d.ups,
  };
}

function isImageUrl(url: string): boolean {
  return /\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$/i.test(url) || url.includes("i.redd.it") || url.includes("imgur.com");
}

async function fetchMemes(after?: string): Promise<{ memes: Meme[]; after: string | null }> {
  // Try Reddit API first
  try {
    const baseUrl = after
      ? `${REDDIT_API}&after=${after}`
      : REDDIT_API;
    const res = await fetch(baseUrl);
    if (!res.ok) throw new Error(`Reddit API returned ${res.status}`);
    const json: RedditResponse = await res.json();
    const memes = json.data.children
      .map(redditPostToMeme)
      .filter((m) => isImageUrl(m.url));
    return { memes, after: json.data.after };
  } catch {
    // Fallback to meme-api.com
    try {
      const res = await fetch(FALLBACK_API);
      if (!res.ok) throw new Error("Fallback API failed");
      const json = await res.json();
      const raw = json.memes ?? (Array.isArray(json) ? json : [json]);
      const memes: Meme[] = raw
        .filter((m: { url: string }) => isImageUrl(m.url))
        .map((m: { url: string; title: string; subreddit: string; author: string; postLink: string; ups?: number }) => ({
          id: m.url,
          title: m.title,
          url: m.url,
          subreddit: m.subreddit,
          author: m.author,
          permalink: m.postLink ?? `https://reddit.com/r/${m.subreddit}`,
          ups: m.ups ?? 0,
        }));
      return { memes, after: null };
    } catch {
      return { memes: [], after: null };
    }
  }
}

// ── Animation Variants ─────────────────────────────────────────────────────

const containerVariants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.06 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.95 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, stiffness: 260, damping: 24 },
  },
};

const modalBackdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

const modalContentVariants = {
  hidden: { opacity: 0, scale: 0.9, y: 20 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 300, damping: 25 },
  },
  exit: {
    opacity: 0,
    scale: 0.9,
    y: 20,
    transition: { duration: 0.15 },
  },
};

// ── Skeleton Component ─────────────────────────────────────────────────────

function SkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl bg-dark-card border border-dark-border overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/3] bg-dark-border" />
          <div className="p-4 space-y-3">
            <div className="h-4 bg-dark-border rounded-full w-3/4" />
            <div className="h-3 bg-dark-border rounded-full w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Meme Card ──────────────────────────────────────────────────────────────

function MemeCard({
  meme,
  onSelect,
  index,
}: {
  meme: Meme;
  onSelect: (meme: Meme) => void;
  index: number;
}) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  return (
    <motion.div
      variants={cardVariants}
      layout
      className="group cursor-pointer rounded-2xl bg-dark-card border border-dark-border hover:border-neon-purple/50 hover:bg-dark-card-hover overflow-hidden transition-colors duration-300 hover:shadow-[0_0_20px_-5px_var(--color-glow-purple)]"
      onClick={() => onSelect(meme)}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
    >
      {/* Image */}
      <div className="relative aspect-[4/3] bg-dark-surface overflow-hidden">
        {!error ? (
          <>
            {!loaded && (
              <div className="absolute inset-0 bg-dark-border animate-pulse" />
            )}
            <img
              src={meme.url}
              alt={meme.title}
              loading="lazy"
              onLoad={() => setLoaded(true)}
              onError={() => setError(true)}
              className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-105 ${
                loaded ? "opacity-100" : "opacity-0"
              }`}
            />
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-dark-border gap-2">
            <ImageOff className="w-10 h-10" />
            <span className="text-xs">Failed to load</span>
          </div>
        )}

        {/* Subreddit badge */}
        <span className="absolute top-3 left-3 px-2.5 py-1 text-xs font-semibold bg-neon-purple/90 text-white rounded-full backdrop-blur-sm shadow-lg">
          r/{meme.subreddit}
        </span>

        {/* Upvotes badge */}
        {meme.ups > 0 && (
          <span className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-dark-bg/80 text-neon-pink-light rounded-full backdrop-blur-sm shadow-lg">
            <Heart className="w-3 h-3 fill-neon-pink text-neon-pink" />
            {meme.ups >= 1000
              ? `${(meme.ups / 1000).toFixed(1)}k`
              : meme.ups}
          </span>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="text-sm font-medium text-foreground line-clamp-2 leading-snug group-hover:text-neon-purple-light transition-colors">
          {meme.title}
        </h3>
        <p className="mt-2 text-xs text-foreground/50">u/{meme.author}</p>
      </div>
    </motion.div>
  );
}

// ── Modal ──────────────────────────────────────────────────────────────────

function MemeModal({
  meme,
  onClose,
}: {
  meme: Meme;
  onClose: () => void;
}) {
  const [imageLoaded, setImageLoaded] = useState(false);

  const handleShare = useCallback(async () => {
    const shareData = {
      title: meme.title,
      text: `Check out this meme: ${meme.title}`,
      url: meme.permalink,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled or error — fallback to clipboard
        await navigator.clipboard.writeText(meme.permalink);
      }
    } else {
      await navigator.clipboard.writeText(meme.permalink);
    }
  }, [meme]);

  // Close on Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
      variants={modalBackdropVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" />

      {/* Content */}
      <motion.div
        className="relative z-10 w-full max-w-3xl max-h-[90vh] rounded-2xl bg-dark-card border border-dark-border shadow-2xl overflow-hidden flex flex-col"
        variants={modalContentVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-dark-border shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-2.5 py-1 text-xs font-semibold bg-neon-purple/90 text-white rounded-full shrink-0">
              r/{meme.subreddit}
            </span>
            <span className="text-xs text-foreground/50 truncate">
              u/{meme.author}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleShare}
              className="p-2 rounded-lg hover:bg-dark-border transition-colors text-foreground/70 hover:text-neon-purple-light"
              title="Share"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <a
              href={meme.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg hover:bg-dark-border transition-colors text-foreground/70 hover:text-neon-purple-light"
              title="Open on Reddit"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-dark-border transition-colors text-foreground/70 hover:text-red-400"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Image area */}
        <div className="flex-1 overflow-auto flex items-center justify-center p-4 bg-dark-surface/50">
          {!imageLoaded && (
            <div className="flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-neon-purple animate-spin" />
            </div>
          )}
          <img
            src={meme.url}
            alt={meme.title}
            onLoad={() => setImageLoaded(true)}
            className={`max-w-full max-h-[65vh] object-contain rounded-lg transition-opacity duration-300 ${
              imageLoaded ? "opacity-100" : "opacity-0 absolute"
            }`}
          />
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-dark-border shrink-0">
          <h2 className="text-base font-semibold text-foreground leading-snug">
            {meme.title}
          </h2>
          {meme.ups > 0 && (
            <p className="mt-1 text-sm text-neon-pink-light flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 fill-neon-pink text-neon-pink" />
              {meme.ups.toLocaleString()} upvotes
            </p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function Home() {
  const [memes, setMemes] = useState<Meme[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMeme, setSelectedMeme] = useState<Meme | null>(null);
  const afterRef = useRef<string | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchMemes();
    if (result.memes.length === 0) {
      setError("Could not load memes. Please try again later.");
    }
    setMemes(result.memes);
    afterRef.current = result.after;
    setHasMore(result.after !== null);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const result = await fetchMemes(afterRef.current ?? undefined);
    setMemes((prev) => [...prev, ...result.memes]);
    afterRef.current = result.after;
    setHasMore(result.after !== null);
    setLoadingMore(false);
  }, [loadingMore, hasMore]);

  return (
    <div className="flex flex-col flex-1 min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-dark-bg/80 backdrop-blur-xl border-b border-dark-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-neon-purple to-neon-pink flex items-center justify-center shadow-lg shadow-neon-purple/25">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground tracking-tight">
                Meme Generator
              </h1>
              <p className="text-xs text-foreground/50 -mt-0.5">
                Hot memes from Reddit
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-neon-purple-light" />
            <span className="text-sm text-foreground/70 font-medium">
              Trending
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
        {/* Error state */}
        {error && !loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-16 h-16 rounded-2xl bg-dark-card border border-dark-border flex items-center justify-center">
              <ImageOff className="w-8 h-8 text-neon-pink" />
            </div>
            <p className="text-foreground/70 text-center">{error}</p>
            <button
              onClick={loadInitial}
              className="px-5 py-2.5 rounded-xl bg-neon-purple hover:bg-neon-purple-light text-white font-medium text-sm transition-colors shadow-lg shadow-neon-purple/25"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Loading skeleton */}
        {loading && <SkeletonGrid count={12} />}

        {/* Meme grid */}
        {!loading && memes.length > 0 && (
          <>
            <motion.div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
              variants={containerVariants}
              initial="hidden"
              animate="show"
              key={memes.length} // re-trigger stagger when new items added
            >
              {memes.map((meme, i) => (
                <MemeCard
                  key={meme.id}
                  meme={meme}
                  onSelect={setSelectedMeme}
                  index={i}
                />
              ))}
            </motion.div>

            {/* Load More */}
            {hasMore && (
              <div className="flex justify-center mt-10 mb-8">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="group relative px-8 py-3 rounded-xl bg-dark-card border border-dark-border hover:border-neon-purple/50 text-foreground font-medium text-sm transition-all duration-300 hover:shadow-[0_0_20px_-5px_var(--color-glow-purple)] disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
                >
                  {/* Shimmer on hover */}
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-neon-purple/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                  <span className="relative flex items-center gap-2">
                    {loadingMore ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Loading...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-neon-purple-light" />
                        Load More Memes
                      </>
                    )}
                  </span>
                </button>
              </div>
            )}

            {/* End of feed */}
            {!hasMore && (
              <p className="text-center text-foreground/40 text-sm mt-10 mb-8">
                🎉 You&apos;ve reached the end of the meme-verse!
              </p>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-dark-border py-6 text-center text-xs text-foreground/30">
        Powered by Reddit — not affiliated with Reddit Inc.
      </footer>

      {/* Modal */}
      <AnimatePresence>
        {selectedMeme && (
          <MemeModal
            meme={selectedMeme}
            onClose={() => setSelectedMeme(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
