import { useState } from "react";
import { RotateCcw, Save, Shuffle, X } from "lucide-react";
import { LAYER_ORDER, type LayerKey, type LayerMuteSolo, type MixLevels } from "../audio/types";

interface MixerDrawerProps {
  open: boolean;
  mix: MixLevels;
  muteSolo: LayerMuteSolo;
  lpfHz: number;
  binauralBlend: number;
  isochronicBlend: number;
  onClose: () => void;
  onChangeLayer: (key: LayerKey, value: number) => void;
  onToggleMute: (key: LayerKey) => void;
  onToggleSolo: (key: LayerKey) => void;
  onChangeLpf: (hz: number) => void;
  onChangeBinaural: (val: number) => void;
  onChangeIsochronic: (val: number) => void;
  onReset: () => void;
  onRandomize: () => void;
  onSavePreset: (name: string) => void;
}

export function MixerDrawer({
  open,
  mix,
  muteSolo,
  lpfHz,
  binauralBlend,
  isochronicBlend,
  onClose,
  onChangeLayer,
  onToggleMute,
  onToggleSolo,
  onChangeLpf,
  onChangeBinaural,
  onChangeIsochronic,
  onReset,
  onRandomize,
  onSavePreset
}: MixerDrawerProps) {
  const [presetName, setPresetName] = useState("");
  const [saving, setSaving] = useState(false);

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
        className="drawer-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Sound Studio Mixer"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Sound Studio</h2>
            <p className="panel-subtitle">Shape every layer in real time</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close mixer">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          {LAYER_ORDER.map((layer) => {
            const val = mix[layer.key];
            const isMuted = muteSolo.muted[layer.key];
            const isSolo = muteSolo.soloed === layer.key;
            return (
              <div className="mixer-row" key={layer.key}>
                <div className="mixer-row-top">
                  <div>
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
                    >
                      M
                    </button>
                    <button
                      type="button"
                      className={`ms-btn${isSolo ? " solo" : ""}`}
                      onClick={() => onToggleSolo(layer.key)}
                      aria-label={`Solo ${layer.label}`}
                      aria-pressed={isSolo}
                    >
                      S
                    </button>
                    <span className="pct-readout tabular-nums">{Math.round(val * 100)}%</span>
                  </div>
                </div>
                <input
                  type="range"
                  className="range-slider"
                  min={0}
                  max={1}
                  step={0.01}
                  value={val}
                  aria-label={`${layer.label} level`}
                  onChange={(e) => onChangeLayer(layer.key, parseFloat(e.target.value))}
                />
              </div>
            );
          })}

          <div className="mixer-row">
            <div className="mixer-row-top">
              <div>
                <div className="mixer-label">Tone Warmth</div>
                <div className="mixer-desc">Soften bright highs or open the room</div>
              </div>
              <span className="pct-readout tabular-nums" style={{ width: 58 }}>
                {lpfHz >= 1000 ? `${(lpfHz / 1000).toFixed(1)} kHz` : `${Math.round(lpfHz)} Hz`}
              </span>
            </div>
            <input
              type="range"
              className="range-slider"
              min={600}
              max={14000}
              step={50}
              value={lpfHz}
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
              aria-label="Stereo blend"
              onChange={(e) => onChangeBinaural(parseFloat(e.target.value))}
            />
          </div>

          <div className="mixer-row">
            <div className="mixer-row-top">
              <div>
                <div className="mixer-label">Rhythm Clarity</div>
                <div className="mixer-desc">Soft pulse layered underneath</div>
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
              aria-label="Rhythm clarity"
              onChange={(e) => onChangeIsochronic(parseFloat(e.target.value))}
            />
          </div>

          {saving && (
            <div className="mixer-row">
              <label className="mixer-label" htmlFor="preset-name-input">
                Save current mix as
              </label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  id="preset-name-input"
                  className="text-input"
                  type="text"
                  maxLength={48}
                  placeholder="e.g. Late Night Rain"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSave();
                  }}
                />
                <button type="button" className="btn btn-primary" onClick={handleSave}>
                  Save
                </button>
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
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setSaving((v) => !v)}
          >
            <Save size={14} />
            <span>Save Mix</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
