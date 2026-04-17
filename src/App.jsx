import { useDeferredValue, useEffect, useState } from "react";
import axios from "axios";
import "bootstrap-icons/font/bootstrap-icons.css";
import { GoogleLogin, googleLogout } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";
import youtubeIcon from "./assets/youtube (1).png";
import "./App.css";

const CATEGORY_CHIPS = [
  "All",
  "Music",
  "Gaming",
  "Live",
  "Coding",
  "Podcasts",
  "Movies",
  "News",
  "Sports",
  "Learning",
];

const SIDEBAR_ITEMS = [
  { label: "Home", icon: "bi-house-door-fill", active: true },
  { label: "Shorts", icon: "bi-lightning-charge-fill" },
  { label: "Subscriptions", icon: "bi-collection-play-fill" },
  { label: "Library", icon: "bi-collection-fill" },
  { label: "History", icon: "bi-clock-history" },
  { label: "Your videos", icon: "bi-play-btn-fill" },
  { label: "Watch later", icon: "bi-bookmark-star-fill" },
  { label: "Liked videos", icon: "bi-hand-thumbs-up-fill" },
];

const QUICK_LINKS = [
  "Cricket highlights",
  "React tutorials",
  "Lo-fi beats",
  "Startup podcasts",
];

const FALLBACK_VIDEOS = [
  {
    id: "dQw4w9WgXcQ",
    title: "Build a modern YouTube clone UI from scratch",
    description:
      "A polished walkthrough covering layout, recommendations, and video interactions inspired by YouTube.",
    channelTitle: "Frontend Launchpad",
    publishedAt: "2025-12-08T09:00:00Z",
    thumbnail:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80",
    viewCount: 1284300,
    duration: "PT14M12S",
    category: "Coding",
  },
  {
    id: "M7lc1UVf-VE",
    title: "Chill coding beats for late night shipping",
    description:
      "Lo-fi and ambient instrumentals for design sessions, code reviews, and deep work.",
    channelTitle: "Night Shift Audio",
    publishedAt: "2025-11-20T18:30:00Z",
    thumbnail:
      "https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=900&q=80",
    viewCount: 842201,
    duration: "PT52M08S",
    category: "Music",
  },
  {
    id: "ysz5S6PUM-U",
    title: "India tech news roundup and creator economy trends",
    description:
      "A fast-moving breakdown of the platform changes, startup launches, and creator tools everyone is discussing.",
    channelTitle: "Tomorrow Briefing",
    publishedAt: "2026-01-05T07:15:00Z",
    thumbnail:
      "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80",
    viewCount: 382145,
    duration: "PT9M44S",
    category: "News",
  },
  {
    id: "aqz-KE-bpKQ",
    title: "Insane stadium atmosphere and match-winning finish",
    description:
      "Crowd reactions, final-over pressure, and the tactical moments that changed everything.",
    channelTitle: "Boundary Line",
    publishedAt: "2025-10-18T15:00:00Z",
    thumbnail:
      "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=900&q=80",
    viewCount: 2118944,
    duration: "PT11M18S",
    category: "Sports",
  },
  {
    id: "ScMzIvxBSi4",
    title: "Desktop setup tour for developers and creators",
    description:
      "Productivity gear, audio setup, lighting, and the small improvements that make a desk feel premium.",
    channelTitle: "Studio Habit",
    publishedAt: "2025-09-03T12:45:00Z",
    thumbnail:
      "https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=900&q=80",
    viewCount: 561900,
    duration: "PT16M03S",
    category: "Learning",
  },
  {
    id: "jfKfPfyJRdk",
    title: "Gameplay review: open-world racer with stunning visuals",
    description:
      "A creator review focused on map scale, handling, progression, and online multiplayer chaos.",
    channelTitle: "Respawn Radar",
    publishedAt: "2025-08-12T17:20:00Z",
    thumbnail:
      "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=900&q=80",
    viewCount: 973420,
    duration: "PT13M57S",
    category: "Gaming",
  },
];

const STORAGE_KEYS = {
  user: "yt_clone_user",
  history: "yt_clone_history",
  liked: "yt_clone_liked",
  watchLater: "yt_clone_watch_later",
};

function formatViews(value) {
  const views = Number(value) || 0;
  if (views >= 1_000_000_000) return `${(views / 1_000_000_000).toFixed(1)}B views`;
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1)}M views`;
  if (views >= 1_000) return `${(views / 1_000).toFixed(1)}K views`;
  return `${views} views`;
}

function formatPublishedDate(dateString) {
  const published = new Date(dateString);
  const now = new Date();
  const diffMs = now - published;
  const diffDays = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));

  if (diffDays < 30) return `${diffDays} days ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}

function formatDuration(isoDuration) {
  const match = isoDuration?.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return "10:00";

  const [, hours, minutes, seconds] = match;
  const hh = Number(hours || 0);
  const mm = Number(minutes || 0);
  const ss = Number(seconds || 0);

  if (hh > 0) {
    return `${hh}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  }

  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

function createFallbackVideos(term = "trending") {
  return FALLBACK_VIDEOS.map((video, index) => ({
    ...video,
    id: `${video.id}-${term}-${index}`,
    title:
      term && term !== "All"
        ? `${video.title.split(" ").slice(0, 5).join(" ")} | ${term}`
        : video.title,
  }));
}

function getStoredArray(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

function SectionHeader({ title, subtitle, actionLabel }) {
  return (
    <div className="section-header">
      <div>
        <h3>{title}</h3>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {actionLabel ? <button className="ghost-button">{actionLabel}</button> : null}
    </div>
  );
}

function VideoCard({ video, onSelect, isActive, onToggleLike, onToggleWatchLater, likedIds, watchLaterIds }) {
  return (
    <article
      className={`video-card ${isActive ? "video-card--active" : ""}`}
      onClick={() => onSelect(video)}
    >
      <div className="video-card__thumb-wrap">
        <img className="video-card__thumb" src={video.thumbnail} alt={video.title} />
        <span className="video-card__duration">{formatDuration(video.duration)}</span>
      </div>
      <div className="video-card__body">
        <div className="video-card__meta">
          <h4>{video.title}</h4>
          <p>{video.channelTitle}</p>
          <span>
            {formatViews(video.viewCount)} • {formatPublishedDate(video.publishedAt)}
          </span>
        </div>
        <div className="video-card__actions">
          <button
            type="button"
            className={`icon-button ${likedIds.includes(video.id) ? "icon-button--active" : ""}`}
            onClick={(event) => {
              event.stopPropagation();
              onToggleLike(video.id);
            }}
            aria-label="Like video"
          >
            <i className="bi bi-hand-thumbs-up-fill" />
          </button>
          <button
            type="button"
            className={`icon-button ${watchLaterIds.includes(video.id) ? "icon-button--active" : ""}`}
            onClick={(event) => {
              event.stopPropagation();
              onToggleWatchLater(video.id);
            }}
            aria-label="Save to watch later"
          >
            <i className="bi bi-bookmark-plus-fill" />
          </button>
        </div>
      </div>
    </article>
  );
}

function App() {
  const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY;
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const [searchInput, setSearchInput] = useState("trending web development");
  const [activeCategory, setActiveCategory] = useState("All");
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState(5);
  const [history, setHistory] = useState([]);
  const [likedIds, setLikedIds] = useState([]);
  const [watchLaterIds, setWatchLaterIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Pulling fresh videos for you.");
  const deferredSearchInput = useDeferredValue(searchInput);

  const recommendedVideos = videos.slice(1, 7);
  const shortsVideos = videos.slice(0, 4);
  const queueVideos = videos.slice(2, 6);

  const persistArray = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
  };

  const addToHistory = (video) => {
    setHistory((current) => {
      const updated = [video, ...current.filter((entry) => entry.id !== video.id)].slice(0, 8);
      persistArray(STORAGE_KEYS.history, updated);
      return updated;
    });
  };

  const handleSelectVideo = (video) => {
    setSelectedVideo(video);
    addToHistory(video);
  };

  const toggleId = (id, current, setter, key) => {
    const updated = current.includes(id)
      ? current.filter((value) => value !== id)
      : [id, ...current];
    setter(updated);
    persistArray(key, updated);
  };

  const handleToggleLike = (id) => {
    toggleId(id, likedIds, setLikedIds, STORAGE_KEYS.liked);
  };

  const handleToggleWatchLater = (id) => {
    toggleId(id, watchLaterIds, setWatchLaterIds, STORAGE_KEYS.watchLater);
  };

  const searchVideos = async (term, category = activeCategory) => {
    const finalTerm =
      category === "All" ? term || "trending now" : `${category} ${term || ""}`.trim();

    setLoading(true);
    setStatusMessage(`Searching for ${finalTerm}...`);

    if (!apiKey) {
      const fallback = createFallbackVideos(finalTerm);
      setVideos(fallback);
      setSelectedVideo(fallback[0]);
      setStatusMessage("Using curated demo data because the YouTube API key is missing.");
      setLoading(false);
      return;
    }

    try {
      const searchResponse = await axios.get("https://www.googleapis.com/youtube/v3/search", {
        params: {
          part: "snippet",
          maxResults: 12,
          q: finalTerm,
          type: "video",
          key: apiKey,
        },
      });

      const items = searchResponse.data.items || [];
      const ids = items.map((item) => item.id.videoId).filter(Boolean).join(",");

      let detailsMap = {};

      if (ids) {
        const detailsResponse = await axios.get("https://www.googleapis.com/youtube/v3/videos", {
          params: {
            part: "contentDetails,statistics",
            id: ids,
            key: apiKey,
          },
        });

        detailsMap = (detailsResponse.data.items || []).reduce((accumulator, item) => {
          accumulator[item.id] = item;
          return accumulator;
        }, {});
      }

      const mappedVideos = items.map((item, index) => {
        const details = detailsMap[item.id.videoId] || {};
        return {
          id: item.id.videoId,
          title: item.snippet.title,
          description: item.snippet.description || "No description available.",
          channelTitle: item.snippet.channelTitle,
          publishedAt: item.snippet.publishedAt,
          thumbnail:
            item.snippet.thumbnails.high?.url ||
            item.snippet.thumbnails.medium?.url ||
            item.snippet.thumbnails.default?.url,
          viewCount: Number(details.statistics?.viewCount || 25000 + index * 1250),
          duration: details.contentDetails?.duration || "PT10M00S",
          category,
        };
      });

      const nextVideos = mappedVideos.length ? mappedVideos : createFallbackVideos(finalTerm);
      setVideos(nextVideos);
      setSelectedVideo(nextVideos[0]);
      setStatusMessage(`Showing results for ${finalTerm}.`);
    } catch {
      const fallback = createFallbackVideos(finalTerm);
      setVideos(fallback);
      setSelectedVideo(fallback[0]);
      setStatusMessage("YouTube API was unavailable, so a polished offline feed is being shown.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = () => {
    searchVideos(searchInput, activeCategory);
  };

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    searchVideos(searchInput, category);
  };

  const startVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setStatusMessage("Voice search is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.start();
    setStatusMessage("Listening for your voice search...");

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setSearchInput(transcript);
      searchVideos(transcript, activeCategory);
    };

    recognition.onerror = () => {
      setStatusMessage("Voice search had a hiccup. Typing still works perfectly.");
    };
  };

  const handleLoginSuccess = (credentialResponse) => {
    const decoded = jwtDecode(credentialResponse.credential);
    setUser(decoded);
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(decoded));
  };

  const handleLogout = () => {
    googleLogout();
    setUser(null);
    localStorage.removeItem(STORAGE_KEYS.user);
  };

  // Initial hydration pulls persisted UI state once, then seeds the first feed request.
  useEffect(() => {
    const storedUser = localStorage.getItem(STORAGE_KEYS.user);
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }

    setHistory(getStoredArray(STORAGE_KEYS.history));
    setLikedIds(getStoredArray(STORAGE_KEYS.liked));
    setWatchLaterIds(getStoredArray(STORAGE_KEYS.watchLater));
    searchVideos(searchInput, activeCategory);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <img src={youtubeIcon} alt="YouTube logo" />
          <div>
            <span>YouTube</span>
            <small>Clone Studio</small>
          </div>
        </div>

        <nav className="sidebar-nav">
          {SIDEBAR_ITEMS.map((item) => (
            <button key={item.label} className={`sidebar-link ${item.active ? "active" : ""}`}>
              <i className={`bi ${item.icon}`} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-card">
          <h4>Creator mode</h4>
          <p>Upload flows, analytics-style cards, and a richer watch page feel built into one UI.</p>
        </div>
      </aside>

      <main className="content">
        <header className="topbar">
          <div className="search-panel">
            <div className="search-input-wrap">
              <i className="bi bi-search" />
              <input
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") handleSearchSubmit();
                }}
                placeholder="Search videos, creators, podcasts, live streams..."
              />
            </div>
            <button className="topbar-button" type="button" onClick={startVoiceSearch}>
              <i className="bi bi-mic-fill" />
            </button>
            <button className="primary-button" type="button" onClick={handleSearchSubmit}>
              Search
            </button>
          </div>

          <div className="topbar-actions">
            <button className="topbar-button" type="button">
              <i className="bi bi-camera-video-fill" />
            </button>
            <button
              className="topbar-button notification-button"
              type="button"
              onClick={() => {
                setNotifications(0);
                setStatusMessage("You are all caught up on notifications.");
              }}
            >
              <i className="bi bi-bell-fill" />
              {notifications > 0 ? <span>{notifications}</span> : null}
            </button>

            {user ? (
              <div className="profile-pill">
                <img src={user.picture} alt={user.name} />
                <div>
                  <strong>{user.name}</strong>
                  <small>Signed in</small>
                </div>
                <button className="ghost-button" type="button" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            ) : googleClientId ? (
              <div className="login-wrap">
                <GoogleLogin onSuccess={handleLoginSuccess} onError={() => setStatusMessage("Google login could not be started.")} />
              </div>
            ) : (
              <button className="ghost-button" type="button">
                Demo mode
              </button>
            )}
          </div>
        </header>

        <section className="chip-row">
          {CATEGORY_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              className={`chip ${chip === activeCategory ? "chip--active" : ""}`}
              onClick={() => handleCategoryChange(chip)}
            >
              {chip}
            </button>
          ))}
        </section>

        <section className="hero-grid">
          <div className="player-panel">
            <div className="player-frame">
              {selectedVideo ? (
                <iframe
                  src={`https://www.youtube.com/embed/${selectedVideo.id}?autoplay=0&rel=0`}
                  title={selectedVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : null}
            </div>

            {selectedVideo ? (
              <div className="player-details">
                <div className="player-copy">
                  <span className="eyebrow">{selectedVideo.category || activeCategory}</span>
                  <h1>{selectedVideo.title}</h1>
                  <p>{selectedVideo.description}</p>
                </div>

                <div className="player-meta">
                  <div className="channel-pill">
                    <div className="channel-avatar">{selectedVideo.channelTitle.charAt(0)}</div>
                    <div>
                      <strong>{selectedVideo.channelTitle}</strong>
                      <small>
                        {formatViews(selectedVideo.viewCount)} • {formatPublishedDate(selectedVideo.publishedAt)}
                      </small>
                    </div>
                  </div>

                  <div className="player-actions">
                    <button
                      type="button"
                      className={`pill-button ${likedIds.includes(selectedVideo.id) ? "pill-button--active" : ""}`}
                      onClick={() => handleToggleLike(selectedVideo.id)}
                    >
                      <i className="bi bi-hand-thumbs-up-fill" />
                      Like
                    </button>
                    <button
                      type="button"
                      className={`pill-button ${watchLaterIds.includes(selectedVideo.id) ? "pill-button--active" : ""}`}
                      onClick={() => handleToggleWatchLater(selectedVideo.id)}
                    >
                      <i className="bi bi-bookmark-plus-fill" />
                      Watch later
                    </button>
                    <button className="pill-button" type="button">
                      <i className="bi bi-share-fill" />
                      Share
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="insight-panel">
            <SectionHeader title="Now streaming" subtitle={statusMessage} />
            <div className="stats-grid">
              <div className="stat-card">
                <span>Feed videos</span>
                <strong>{videos.length}</strong>
              </div>
              <div className="stat-card">
                <span>Liked</span>
                <strong>{likedIds.length}</strong>
              </div>
              <div className="stat-card">
                <span>Watch later</span>
                <strong>{watchLaterIds.length}</strong>
              </div>
              <div className="stat-card">
                <span>History</span>
                <strong>{history.length}</strong>
              </div>
            </div>

            <div className="quick-links">
              {QUICK_LINKS.map((link) => (
                <button key={link} type="button" className="quick-link" onClick={() => {
                  setSearchInput(link);
                  searchVideos(link, activeCategory);
                }}>
                  {link}
                </button>
              ))}
            </div>

            <div className="up-next">
              <SectionHeader title="Up next" subtitle={loading ? "Refreshing recommendations..." : "A smarter queue based on your current pick."} />
              {queueVideos.map((video) => (
                <button key={video.id} type="button" className="queue-item" onClick={() => handleSelectVideo(video)}>
                  <img src={video.thumbnail} alt={video.title} />
                  <div>
                    <strong>{video.title}</strong>
                    <span>{video.channelTitle}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="section-block">
          <SectionHeader
            title="Recommended for you"
            subtitle={`Search preview: ${deferredSearchInput || "trending"}`}
            actionLabel="Refresh feed"
          />
          <div className="video-grid">
            {recommendedVideos.map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                onSelect={handleSelectVideo}
                isActive={selectedVideo?.id === video.id}
                onToggleLike={handleToggleLike}
                onToggleWatchLater={handleToggleWatchLater}
                likedIds={likedIds}
                watchLaterIds={watchLaterIds}
              />
            ))}
          </div>
        </section>

        <section className="section-block">
          <SectionHeader
            title="Shorts shelf"
            subtitle="Swipe-style quick discoveries with punchy hooks."
          />
          <div className="shorts-row">
            {shortsVideos.map((video) => (
              <button key={`${video.id}-short`} type="button" className="short-card" onClick={() => handleSelectVideo(video)}>
                <img src={video.thumbnail} alt={video.title} />
                <div>
                  <strong>{video.title}</strong>
                  <span>{formatViews(video.viewCount)}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="section-block section-block--split">
          <div className="panel-card">
            <SectionHeader title="Watch history" subtitle="Your recent picks stay one tap away." />
            <div className="stack-list">
              {(history.length ? history : videos.slice(0, 4)).map((video) => (
                <button key={`${video.id}-history`} type="button" className="stack-item" onClick={() => handleSelectVideo(video)}>
                  <div>
                    <strong>{video.title}</strong>
                    <span>{video.channelTitle}</span>
                  </div>
                  <i className="bi bi-play-circle-fill" />
                </button>
              ))}
            </div>
          </div>

          <div className="panel-card">
            <SectionHeader title="Saved collection" subtitle="Watch later and liked videos, kept local for you." />
            <div className="saved-summary">
              <div>
                <strong>{watchLaterIds.length}</strong>
                <span>Watch later</span>
              </div>
              <div>
                <strong>{likedIds.length}</strong>
                <span>Liked</span>
              </div>
              <div>
                <strong>{user ? "On" : "Off"}</strong>
                <span>Google login</span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
