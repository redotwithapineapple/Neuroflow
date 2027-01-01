import { useEffect, useRef, useState } from "react";
import { Lock, RotateCcw, Save, Shuffle, Unlock, X } from "lucide-react";
import { audioEngine } from "../audio/engine";
import {
  LAYER_ORDER,
  type LayerKey,
  type LayerMuteSolo,
  type MixLevels,
  type MusicDensity
} from "../audio/types";
import { MIXER_MACROS } from "../data/themes";

interface MixerDrawerProps {
  open: boolean;
  isPlaying: boolean;
  mix: MixLevels;
  muteSolo: LayerMuteSolo;
  lpfHz: number;
  binauralBlend: number;
  isochronicBlend: number;
  musicDensity: MusicDensity;
  onClose: () => void;
  onChangeLayer: (key: LayerKey, value: number) => void;
  onToggleMute: (key: LayerKey) => void;
  onToggleSolo: (key: LayerKey) => void;
  onToggleLock: (key: LayerKey) => void;
  onApplyMacro: (patch: Partial<MixLevels>) => void;
  onChangeLpf: (hz: number) => void;
  onChangeBinaural: (val: number) => void;
  onChangeIsochronic: (val: number) => void;
  onChangeDensity: (d: MusicDensity) => void;
  onReset: () => void;
  onRandomize: () => void;
  onSavePreset: (name: string) => void;
}

export function MixerDrawer({
  open,
  isPlaying,
  mix,
  muteSolo,
  lpfHz,
  binauralBlend,
  isochronicBlend,
  musicDensity,
  onClose,
  onChangeLayer,
  onToggleMute,
  onToggleSolo,
  onToggleLock,
  onApplyMacro,
  onChangeLpf,
  onChangeBinaural,
  onChangeIsochronic,
  onChangeDensity,
  onReset,
  onRandomize,
  onSavePreset
}: MixerDrawerProps) {
  const [presetName, setPresetName] = useState("");
  const [saving, setSaving] = useState(false);
  const vuRefs = useRef<Partial<Record<LayerKey, HTMLDivElement | null>>>({});

  // Live VU activity meters driven strictly via ref/rAF (zero setState inside rAF!)
  useEffect(() => {
    if (!open) return;
    let rafId = 0;
    const tick = () => {
      const snap = audioEngine.getAnalyzerSnapshot();
      for (const layer of LAYER_ORDER) {
        const el = vuRefs.current[layer.key];
        if (!el) continue;
        const level = isPlaying && snap ? snap.stemLevels[layer.key] : 0;
        el.style.width = `${Math.round(Math.min(1, level) * 100)}%`;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [open, isPlaying]);

  if (!open) return null;

  const handleSave = () => {
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setPresetName("");
    setSaving(false);
  };

  return (
    <div className="backdrop drawer-mode" onClick={onClose}>
      <aside
        className="drawer-panel drawer-wide"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Sound Studio Mixer"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Sound Studio</h2>
            <p className="panel-subtitle">Sculpted 10-layer mix with live meters &amp; stem locks</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close mixer">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div>
            <div className="mixer-desc" style={{ marginBottom: 6 }}>Quick Macros</div>
            <div className="filter-tabs">
              {MIXER_MACROS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="filter-tab"
                  onClick={() => onApplyMacro(m.patch)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mixer-grid">
            {LAYER_ORDER.map((layer) => {
              const val = mix[layer.key];
              const pct = Math.round(val * 100);
              const isMuted = muteSolo.muted[layer.key];
              const isSolo = muteSolo.soloed === layer.key;
              const isLocked = muteSolo.locked[layer.key];
              return (
                <div className="mixer-row" key={layer.key}>
                  <div className="mixer-row-top">
                    <div style={{ minWidth: 0 }}>
                      <div className="mixer-label">{layer.label}</div>
                      <div className="mixer-desc">{layer.description}</div>
                    </div>
                    <div className="mixer-actions">
                      <button
                        type="button"
                        className={`ms-btn${isMuted ? " muted" : ""}`}
                        onClick={() => onToggleMute(layer.key)}
                        aria-label={`Mute ${layer.label}`}
                        aria-pressed={isMuted}
                        title="Mute"
                      >
                        M
                      </button>
                      <button
                        type="button"
                        className={`ms-btn${isSolo ? " solo" : ""}`}
                        onClick={() => onToggleSolo(layer.key)}
                        aria-label={`Solo ${layer.label}`}
                        aria-pressed={isSolo}
                        title="Solo"
                      >
                        S
                      </button>
                      <button
                        type="button"
                        className={`ms-btn${isLocked ? " locked" : ""}`}
                        onClick={() => onToggleLock(layer.key)}
                        aria-label={`Lock ${layer.label}`}
                        aria-pressed={isLocked}
                        title={isLocked ? "Locked from Shuffle & AI" : "Lock stem"}
                      >
                        {isLocked ? <Lock size={11} /> : <Unlock size={11} />}
                      </button>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <input
                      type="range"
                      className="range-slider"
                      min={0}
                      max={1}
                      step={0.01}
                      value={val}
                      style={{ ["--pct" as string]: `${pct}%` }}
                      aria-label={`${layer.label} level`}
                      onChange={(e) => onChangeLayer(layer.key, parseFloat(e.target.value))}
                    />
                    <span className="pct-readout tabular-nums">{pct}%</span>
                  </div>
                  <div className="vu-track" aria-hidden="true">
                    <div
                      className="vu-fill"
                      ref={(el) => {
                        vuRefs.current[layer.key] = el;
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mixer-grid">
            <div className="mixer-row">
              <div className="mixer-row-top">
                <div>
                  <div className="mixer-label">Tone Warmth</div>
                  <div className="mixer-desc">Soften highs or open room air</div>
                </div>
                <span className="pct-readout tabular-nums" style={{ width: 58 }}>
                  {lpfHz >= 1000 ? `${(lpfHz / 1000).toFixed(1)} kHz` : `${Math.round(lpfHz)} Hz`}
                </span>
              </div>
              <input
                type="range"
                className="range-slider"
                min={900}
                max={14000}
                step={50}
                value={lpfHz}
                style={{ ["--pct" as string]: `${Math.round(((lpfHz - 900) / (14000 - 900)) * 100)}%` }}
                aria-label="Tone warmth"
                onChange={(e) => onChangeLpf(parseFloat(e.target.value))}
              />
            </div>

            <div className="mixer-row">
              <div className="mixer-row-top">
                <div>
                  <div className="mixer-label">Stereo Blend</div>
                  <div className="mixer-desc">Subtle headphone focus balance</div>
                </div>
                <span className="pct-readout tabular-nums">{Math.round(binauralBlend * 100)}%</span>
              </div>
              <input
                type="range"
                className="range-slider"
                min={0}
                max={1}
                step={0.01}
                value={binauralBlend}
                style={{ ["--pct" as string]: `${Math.round(binauralBlend * 100)}%` }}
                aria-label="Stereo blend"
                onChange={(e) => onChangeBinaural(parseFloat(e.target.value))}
              />
            </div>

            <div className="mixer-row">
              <div className="mixer-row-top">
                <div>
                  <div className="mixer-label">Rhythm Clarity</div>
                  <div className="mixer-desc">Rounded pulse depth beneath music</div>
                </div>
                <span className="pct-readout tabular-nums">{Math.round(isochronicBlend * 100)}%</span>
              </div>
              <input
                type="range"
                className="range-slider"
                min={0}
                max={1}
                step={0.01}
                value={isochronicBlend}
                style={{ ["--pct" as string]: `${Math.round(isochronicBlend * 100)}%` }}
                aria-label="Rhythm clarity"
                onChange={(e) => onChangeIsochronic(parseFloat(e.target.value))}
              />
            </div>

            <div className="mixer-row">
              <div className="mixer-label">Musical Density</div>
              <div className="mixer-desc">How often piano &amp; bell phrases bloom</div>
              <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                {(["sparse", "balanced", "lush"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={`neural-btn${musicDensity === d ? " active" : ""}`}
                    style={{ textTransform: "capitalize" }}
                    onClick={() => onChangeDensity(d)}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {saving && (
            <div className="mixer-row">
              <label className="mixer-label" htmlFor="preset-name-input">Save current mix as</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  id="preset-name-input"
                  className="text-input"
                  type="text"
                  maxLength={48}
                  placeholder="e.g. Rainy Midnight Piano"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSave();
                  }}
                />
                <button type="button" className="btn btn-primary" onClick={handleSave}>Save</button>
              </div>
            </div>
          )}
        </div>

        <div className="panel-footer">
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="btn" onClick={onReset}>
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
            <button type="button" className="btn" onClick={onRandomize}>
              <Shuffle size={14} />
              <span>Shuffle</span>
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setSaving((v) => !v)}>
            <Save size={14} />
            <span>Save Mix</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
