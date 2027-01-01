import { useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import type { CustomMixPreset, PillarId, SensoryWorld } from "../audio/types";
import { PILLAR_ORDER, PILLARS } from "../data/modes";

interface WorldsDrawerProps {
  open: boolean;
  worlds: SensoryWorld[];
  activeWorldId: string;
  customPresets: CustomMixPreset[];
  onClose: () => void;
  onSelectWorld: (world: SensoryWorld) => void;
  onLoadPreset: (preset: CustomMixPreset) => void;
  onRenamePreset: (id: string, name: string) => void;
  onDeletePreset: (id: string) => void;
}

export function WorldsDrawer({
  open,
  worlds,
  activeWorldId,
  customPresets,
  onClose,
  onSelectWorld,
  onLoadPreset,
  onRenamePreset,
  onDeletePreset
}: WorldsDrawerProps) {
  const [filter, setFilter] = useState<"all" | PillarId>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");

  if (!open) return null;

  const filtered =
    filter === "all" ? worlds : worlds.filter((w) => w.pillar === filter);

  const commitRename = (id: string) => {
    const trimmed = draftName.trim();
    if (trimmed) onRenamePreset(id, trimmed);
    setEditingId(null);
    setDraftName("");
  };

  return (
    <div className="backdrop drawer-mode" onClick={onClose}>
      <aside
        className="drawer-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Sensory Worlds"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Sensory Worlds</h2>
            <p className="panel-subtitle">16 handcrafted soundscapes &amp; saved mixes</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close worlds">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div className="filter-tabs">
            <button
              type="button"
              className={`filter-tab${filter === "all" ? " active" : ""}`}
              onClick={() => setFilter("all")}
            >
              All ({worlds.length})
            </button>
            {PILLAR_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                className={`filter-tab${filter === id ? " active" : ""}`}
                onClick={() => setFilter(id)}
              >
                {PILLARS[id].label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {filtered.map((w) => {
              const isActive = w.id === activeWorldId;
              const [c1, c2] = w.orbPalette;
              return (
                <button
                  key={w.id}
                  type="button"
                  className={`world-card${isActive ? " active" : ""}`}
                  onClick={() => {
                    onSelectWorld(w);
                    onClose();
                  }}
                >
                  <div
                    className="world-swatch"
                    style={{
                      background: `radial-gradient(circle at 30% 30%, rgb(${c2.join(",")}), rgb(${c1.join(",")}))`
                    }}
                  />
                  <div className="world-card-meta">
                    <div className="world-card-name">{w.name}</div>
                    <div className="world-card-tagline">{w.tagline}</div>
                  </div>
                  <span className="hz-badge tabular-nums">{w.beatHz.toFixed(1)} Hz</span>
                </button>
              );
            })}
          </div>

          {customPresets.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
              <div className="mixer-desc" style={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Saved Mixes
              </div>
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
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Confirm rename"
                        onClick={() => commitRename(preset.id)}
                      >
                        <Check size={15} />
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ flex: 1, justifyContent: "flex-start", padding: "4px 6px" }}
                        onClick={() => {
                          onLoadPreset(preset);
                          onClose();
                        }}
                      >
                        <span className="world-card-name">{preset.name}</span>
                      </button>
                      <span className="hz-badge tabular-nums">{preset.beatHz.toFixed(1)} Hz</span>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Rename ${preset.name}`}
                        onClick={() => {
                          setEditingId(preset.id);
                          setDraftName(preset.name);
                        }}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Delete ${preset.name}`}
                        onClick={() => onDeletePreset(preset.id)}
                      >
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
