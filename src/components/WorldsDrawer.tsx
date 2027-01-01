import { useMemo, useState } from "react";
import { Check, Copy, Heart, Pencil, Plus, Search, Shuffle, Trash2, Upload, X } from "lucide-react";
import type { CustomMixPreset, SensoryWorld, WorldCategory } from "../audio/types";
import { MOOD_TAGS, WORLD_CATEGORIES } from "../data/worlds";
import { decodeMixShareCode, encodeShareCode } from "../lib/storage";
import { WorldIcon } from "./WorldIcons";

interface WorldsDrawerProps {
  open: boolean;
  worlds: SensoryWorld[];
  activeWorldId: string;
  isPlaying: boolean;
  favorites: string[];
  recentWorlds: string[];
  customPresets: CustomMixPreset[];
  isMember: boolean;
  onClose: () => void;
  onSelectWorld: (world: SensoryWorld) => void;
  onToggleFavorite: (worldId: string) => void;
  onSurprise: () => void;
  onLoadPreset: (preset: CustomMixPreset) => void;
  onRenamePreset: (id: string, name: string) => void;
  onDuplicatePreset: (preset: CustomMixPreset) => void;
  onDeletePreset: (id: string) => void;
  onImportPreset: (preset: CustomMixPreset) => void;
  onOpenPublik: () => void;
  onNotify: (msg: string) => void;
}

export function WorldsDrawer({
  open,
  worlds,
  activeWorldId,
  isPlaying,
  favorites,
  recentWorlds,
  customPresets,
  isMember,
  onClose,
  onSelectWorld,
  onToggleFavorite,
  onSurprise,
  onLoadPreset,
  onRenamePreset,
  onDuplicatePreset,
  onDeletePreset,
  onImportPreset,
  onOpenPublik,
  onNotify
}: WorldsDrawerProps) {
  const [tab, setTab] = useState<"all" | "favorites" | "saved" | WorldCategory>("all");
  const [mood, setMood] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [importCode, setImportCode] = useState("");
  const [showImport, setShowImport] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return worlds.filter((w) => {
      if (tab === "favorites" && !favorites.includes(w.id)) return false;
      if (tab !== "all" && tab !== "favorites" && tab !== "saved" && w.category !== tab) return false;
      if (mood && !w.moodTags.includes(mood)) return false;
      if (q) {
        const hay = `${w.name} ${w.tagline} ${w.moodTags.join(" ")} ${w.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [worlds, tab, favorites, mood, query]);

  const recentItems = useMemo(
    () => recentWorlds.map((id) => worlds.find((w) => w.id === id)).filter((w): w is SensoryWorld => Boolean(w)).slice(0, 5),
    [recentWorlds, worlds]
  );

  if (!open) return null;

  const commitRename = (id: string) => {
    const trimmed = draftName.trim();
    if (trimmed) onRenamePreset(id, trimmed);
    setEditingId(null);
    setDraftName("");
  };

  const handleCopyCode = async (preset: CustomMixPreset) => {
    const code = encodeShareCode("nfmix", preset);
    try {
      await navigator.clipboard.writeText(code);
      onNotify("Mix share code copied");
    } catch {
      onNotify("Copy blocked by browser");
    }
  };

  const handleImport = () => {
    const decoded = decodeMixShareCode(importCode);
    if (!decoded) {
      onNotify("That mix code wasn't recognized");
      return;
    }
    onImportPreset(decoded);
    setImportCode("");
    setShowImport(false);
    onNotify(`Imported "${decoded.name}"`);
  };

  return (
    <div className="backdrop drawer-mode" onClick={onClose}>
      <aside
        className="drawer-panel drawer-wide"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Sensory Worlds"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Sensory Worlds</h2>
            <p className="panel-subtitle">48 curated rooms across 8 atmospheres &amp; saved mixes</p>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" className="btn" onClick={() => { onSurprise(); onClose(); }}>
              <Shuffle size={13} />
              <span>Surprise Me</span>
            </button>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close worlds">
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="panel-body">
          <div style={{ position: "relative" }}>
            <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", opacity: 0.55 }} />
            <input
              type="text"
              className="text-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search worlds, rain, piano, sleep..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="filter-tabs">
            <button type="button" className={`filter-tab${tab === "all" ? " active" : ""}`} onClick={() => setTab("all")}>
              All ({worlds.length})
            </button>
            <button type="button" className={`filter-tab${tab === "favorites" ? " active" : ""}`} onClick={() => setTab("favorites")}>
              Favorites ({favorites.length})
            </button>
            <button type="button" className={`filter-tab${tab === "saved" ? " active" : ""}`} onClick={() => setTab("saved")}>
              Saved ({customPresets.length})
            </button>
            {WORLD_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`filter-tab${tab === c.id ? " active" : ""}`}
                onClick={() => setTab(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>

          {tab !== "saved" && (
            <>
              <div className="filter-tabs">
                {MOOD_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`filter-tab${mood === tag ? " active" : ""}`}
                    style={{ fontSize: 11, padding: "4px 10px" }}
                    onClick={() => setMood((cur) => (cur === tag ? null : tag))}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {recentItems.length > 0 && !query && tab === "all" && !mood && (
                <div>
                  <div className="mixer-desc" style={{ marginBottom: 6 }}>Recently Played</div>
                  <div className="filter-tabs">
                    {recentItems.map((rw) => (
                      <button
                        key={rw.id}
                        type="button"
                        className={`world-chip${rw.id === activeWorldId ? " active" : ""}`}
                        onClick={() => { onSelectWorld(rw); onClose(); }}
                      >
                        <WorldIcon worldId={rw.id} size={13} className="world-pill-icon" />
                        <span>{rw.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="worlds-grid">
                {filtered.map((w) => {
                  const isActive = w.id === activeWorldId;
                  const isFav = favorites.includes(w.id);
                  return (
                    <div
                      key={w.id}
                      role="button"
                      tabIndex={0}
                      className={`world-gallery-card${isActive ? " active" : ""}`}
                      onClick={() => { onSelectWorld(w); onClose(); }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectWorld(w);
                          onClose();
                        }
                      }}
                    >
                      <div
                        className="world-banner"
                        style={{
                          background: `linear-gradient(135deg, ${w.gradient[0]} 0%, ${w.gradient[1]} 55%, ${w.gradient[2]} 100%)`
                        }}
                      >
                        <span className="world-symbol world-symbol-svg" aria-hidden="true">
                          <WorldIcon worldId={w.id} size={22} />
                        </span>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          {isActive && isPlaying && (
                            <div className="eq-bars" aria-label="Playing">
                              <span /><span /><span />
                            </div>
                          )}
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 26, height: 26, borderRadius: 999, background: "rgba(0,0,0,0.34)" }}
                            aria-label={isFav ? `Unfavorite ${w.name}` : `Favorite ${w.name}`}
                            aria-pressed={isFav}
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(w.id);
                            }}
                          >
                            <Heart size={13} fill={isFav ? "var(--orb-core)" : "none"} color={isFav ? "var(--orb-core)" : "#fff"} />
                          </button>
                        </div>
                      </div>
                      <div className="world-card-body">
                        <div className="world-card-name">{w.name}</div>
                        <div className="world-card-tagline">{w.tagline}</div>
                        <div className="world-card-meta-row">
                          <span className="mixer-desc" style={{ textTransform: "capitalize" }}>{w.pillar}</span>
                          <span className="hz-badge tabular-nums">{w.beatHz.toFixed(1)} Hz</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {filtered.length === 0 && (
                <div className="mixer-row" style={{ textAlign: "center", padding: 24 }}>
                  <div className="mixer-label">No matching worlds</div>
                  <div className="mixer-desc">Try clearing your search or mood tag filter.</div>
                </div>
              )}
            </>
          )}

          {tab === "saved" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <div className="mixer-desc">
                  {isMember
                    ? "Flow Club: Unlimited saved mixes & share codes unlocked."
                    : `Guest saves: ${customPresets.length} / 3 used. Sign in for unlimited saves & share codes.`}
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" className="btn" onClick={() => setShowImport((v) => !v)}>
                    <Upload size={13} />
                    <span>Import Code</span>
                  </button>
                  {!isMember && (
                    <button type="button" className="btn btn-primary" onClick={onOpenPublik}>
                      Sign in
                    </button>
                  )}
                </div>
              </div>

              {showImport && (
                <div className="mixer-row">
                  <div className="mixer-label">Paste a Mix Share Code</div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      className="text-input"
                      placeholder="nfmix:..."
                      value={importCode}
                      onChange={(e) => setImportCode(e.target.value)}
                    />
                    <button type="button" className="btn btn-primary" onClick={handleImport}>Import</button>
                  </div>
                </div>
              )}

              {customPresets.length === 0 && (
                <div className="mixer-row" style={{ textAlign: "center", padding: 24 }}>
                  <div className="mixer-label">No saved mixes yet</div>
                  <div className="mixer-desc">Open the Sound Studio Mixer and tap Save Mix to keep your favorites.</div>
                </div>
              )}

              {customPresets.map((preset) => (
                <div key={preset.id} className="mixer-row" style={{ gap: 8 }}>
                  {editingId === preset.id ? (
                    <div style={{ display: "flex", gap: 6 }}>
                      <input
                        className="text-input"
                        value={draftName}
                        maxLength={48}
                        onChange={(e) => setDraftName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitRename(preset.id);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                      />
                      <button type="button" className="icon-btn" aria-label="Confirm rename" onClick={() => commitRename(preset.id)}>
                        <Check size={15} />
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ flex: 1, justifyContent: "flex-start", padding: "4px 6px" }}
                        onClick={() => { onLoadPreset(preset); onClose(); }}
                      >
                        <span className="world-card-name">{preset.name}</span>
                      </button>
                      <span className="hz-badge tabular-nums">{preset.beatHz.toFixed(1)} Hz</span>
                      <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} title="Copy share code" aria-label={`Copy share code for ${preset.name}`} onClick={() => handleCopyCode(preset)}>
                        <Copy size={13} />
                      </button>
                      <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} title="Duplicate" aria-label={`Duplicate ${preset.name}`} onClick={() => onDuplicatePreset(preset)}>
                        <Plus size={13} />
                      </button>
                      <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} title="Rename" aria-label={`Rename ${preset.name}`} onClick={() => { setEditingId(preset.id); setDraftName(preset.name); }}>
                        <Pencil size={13} />
                      </button>
                      <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} title="Delete" aria-label={`Delete ${preset.name}`} onClick={() => onDeletePreset(preset.id)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
