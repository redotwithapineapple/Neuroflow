import { useRef, useState } from "react";
import { Copy, RotateCcw, Trash2, Upload, X } from "lucide-react";
import type {
  BackdropOverlayStrength,
  ColorVibrancy,
  CornerStyle,
  CustomizationState,
  DensityStyle,
  FontStyle,
  GlassBlurLevel,
  MotionLevel,
  ParticleContrastMode,
  WorldLightingMode,
  WorldPillStyle,
  WorldSceneMode
} from "../audio/types";
import { ATMOSPHERE_SCENES, CHIME_VOICES, ORB_STYLES, THEME_PRESETS, UI_SOUND_PACKS } from "../data/themes";
import { decodeThemeShareCode, encodeShareCode, getDefaultCustomization } from "../lib/storage";

interface CustomizeDrawerProps {
  open: boolean;
  customization: CustomizationState;
  isMember: boolean;
  backdropUrl: string | null;
  onClose: () => void;
  onChange: (next: CustomizationState) => void;
  onUploadBackdropFile: (file: File) => void;
  onClearBackdrop: () => void;
  onOpenPublik: () => void;
  onNotify: (msg: string) => void;
}

type CustomTab = "themes" | "visuals" | "surface" | "sound";
type ThemeFilter = "all" | "free" | "member";

const VIBRANCY_OPTIONS: { id: ColorVibrancy; label: string }[] = [
  { id: "subtle", label: "Subtle" },
  { id: "balanced", label: "Balanced" },
  { id: "vivid", label: "Vivid" },
  { id: "ultra", label: "Ultra" }
];

export function CustomizeDrawer({
  open,
  customization,
  isMember,
  backdropUrl,
  onClose,
  onChange,
  onUploadBackdropFile,
  onClearBackdrop,
  onOpenPublik,
  onNotify
}: CustomizeDrawerProps) {
  const [tab, setTab] = useState<CustomTab>("themes");
  const [themeFilter, setThemeFilter] = useState<ThemeFilter>("all");
  const [importCode, setImportCode] = useState("");
  const [showImport, setShowImport] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const update = (patch: Partial<CustomizationState>) => {
    onChange({ ...customization, ...patch });
  };

  const freeCount = THEME_PRESETS.filter((t) => !t.memberOnly).length;
  const memberCount = THEME_PRESETS.filter((t) => t.memberOnly).length;
  const visibleThemes = THEME_PRESETS.filter((t) => {
    if (themeFilter === "free") return !t.memberOnly;
    if (themeFilter === "member") return Boolean(t.memberOnly);
    return true;
  });

  const handleCopyTheme = async () => {
    const code = encodeShareCode("nftheme", customization);
    try {
      await navigator.clipboard.writeText(code);
      onNotify("Theme code copied");
    } catch {
      onNotify("Copy blocked by browser");
    }
  };

  const handleImportTheme = () => {
    const decoded = decodeThemeShareCode(importCode);
    if (!decoded) {
      onNotify("That theme code wasn't recognized");
      return;
    }
    onChange(decoded);
    setImportCode("");
    setShowImport(false);
    onNotify("Theme imported");
  };

  return (
    <div className="backdrop drawer-mode" onClick={onClose}>
      <aside
        className="drawer-panel drawer-wide"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Customize Studio"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Customize Studio</h2>
            <p className="panel-subtitle">
              {THEME_PRESETS.length} vivid themes · {ORB_STYLES.length} orbs · {ATMOSPHERE_SCENES.length} atmospheres
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close customize">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
            {(
              [
                { id: "themes", label: "Themes" },
                { id: "visuals", label: "Visuals" },
                { id: "surface", label: "Surface" },
                { id: "sound", label: "Sound & Feel" }
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                className={`neural-btn${tab === t.id ? " active" : ""}`}
                style={{ padding: "8px 6px", fontSize: 12 }}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "themes" && (
            <>
              <div
                className="mixer-row"
                style={{
                  padding: "10px 12px",
                  background: "color-mix(in srgb, var(--accent) 14%, rgba(255,255,255,0.03))",
                  borderColor: "color-mix(in srgb, var(--accent) 34%, rgba(255,255,255,0.1))",
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10
                }}
              >
                <span className="mixer-desc" style={{ color: "rgba(255,255,255,0.9)", fontSize: 12 }}>
                  Member unlocks are <strong>100% free ($0)</strong> — just sign in with a Publik account. No credit card, subscription, or payment required.
                </span>
                {!isMember && (
                  <button
                    type="button"
                    className="dock-pill-btn active"
                    style={{ flexShrink: 0 }}
                    onClick={onOpenPublik}
                  >
                    Sign in free
                  </button>
                )}
              </div>

              <div className="mixer-row">
                <div className="mixer-row-top">
                  <div>
                    <div className="mixer-label">Color Vibrancy</div>
                    <div className="mixer-desc">Controls saturation &amp; glow intensity across the entire app</div>
                  </div>
                  <span className="hz-badge" style={{ textTransform: "capitalize" }}>
                    {customization.colorVibrancy === "ultra" ? "Ultra Vivid" : customization.colorVibrancy}
                  </span>
                </div>
                <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
                  {VIBRANCY_OPTIONS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`neural-btn${customization.colorVibrancy === v.id ? " active" : ""}`}
                      style={{ padding: "6px 6px", fontSize: 11.5 }}
                      onClick={() => update({ colorVibrancy: v.id })}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="filter-tabs" style={{ paddingRight: 4 }}>
                <button type="button" className={`filter-tab${themeFilter === "all" ? " active" : ""}`} onClick={() => setThemeFilter("all")}>
                  All ({THEME_PRESETS.length})
                </button>
                <button type="button" className={`filter-tab${themeFilter === "free" ? " active" : ""}`} onClick={() => setThemeFilter("free")}>
                  Free ({freeCount})
                </button>
                <button type="button" className={`filter-tab${themeFilter === "member" ? " active" : ""}`} onClick={() => setThemeFilter("member")}>
                  Member · Free ({memberCount})
                </button>
              </div>

              <div className="theme-grid">
                {visibleThemes.map((theme) => {
                  const locked = Boolean(theme.memberOnly && !isMember);
                  const active = !customization.useCustomColors && !customization.syncColorsToPillar && customization.themeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      className={`theme-card${active ? " active" : ""}`}
                      title={locked ? "Free with Publik sign-in ($0)" : theme.description}
                      onClick={() => {
                        if (locked) {
                          onNotify("Free with Publik sign-in ($0) — no payment required");
                          onOpenPublik();
                          return;
                        }
                        update({ themeId: theme.id, useCustomColors: false, syncColorsToPillar: false });
                      }}
                    >
                      <div
                        className="theme-swatch-bar"
                        style={{
                          background: `linear-gradient(135deg, ${theme.gradient[0]} 0%, ${theme.gradient[1]} 52%, ${theme.gradient[2]} 100%)`
                        }}
                      >
                        {locked && <span className="perk-badge" title="Free with Publik sign-in ($0)">Member · Free</span>}
                      </div>
                      <div style={{ padding: "8px 10px" }}>
                        <div className="world-card-name" style={{ fontSize: 12.5 }}>{theme.name}</div>
                        <div className="world-card-tagline" style={{ fontSize: 11 }}>{theme.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mixer-row">
                <div className="mixer-row-top">
                  <div>
                    <div className="mixer-label">Custom Color Builder</div>
                    <div className="mixer-desc">Override every theme color live across the orb, dock &amp; sky</div>
                  </div>
                  <button
                    type="button"
                    className={`dock-pill-btn${customization.useCustomColors ? " active" : ""}`}
                    onClick={() =>
                      update({
                        useCustomColors: !customization.useCustomColors,
                        syncColorsToPillar: false
                      })
                    }
                  >
                    {customization.useCustomColors ? "Active" : "Enable"}
                  </button>
                </div>
                <div className="color-picker-row">
                  {(
                    [
                      { key: "accent", label: "Accent" },
                      { key: "accentSecondary", label: "Glow" },
                      { key: "surfaceTint", label: "Surface" },
                      { key: "bgBase", label: "Base" },
                      { key: "orbCore", label: "Orb" }
                    ] as const
                  ).map((c) => (
                    <label key={c.key} className="color-swatch-input">
                      <input
                        type="color"
                        value={customization.customColors[c.key]}
                        onChange={(e) =>
                          update({
                            useCustomColors: true,
                            syncColorsToPillar: false,
                            customColors: { ...customization.customColors, [c.key]: e.target.value }
                          })
                        }
                      />
                      <span>{c.label}</span>
                    </label>
                  ))}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 4 }}>
                  <div>
                    <div className="mixer-label" style={{ fontSize: 12 }}>Sync Colors to Active Pillar</div>
                    <div className="mixer-desc">Let Focus / Relax / Sleep / Meditate override your theme accents automatically</div>
                  </div>
                  <button
                    type="button"
                    className={`dock-pill-btn${customization.syncColorsToPillar ? " active" : ""}`}
                    style={{ flexShrink: 0 }}
                    onClick={() =>
                      update({
                        syncColorsToPillar: !customization.syncColorsToPillar,
                        useCustomColors: !customization.syncColorsToPillar ? false : customization.useCustomColors
                      })
                    }
                  >
                    {customization.syncColorsToPillar ? "On" : "Off"}
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === "visuals" && (
            <>
              <div>
                <div className="mixer-desc" style={{ marginBottom: 6 }}>Central Orb Style</div>
                <div className="theme-grid">
                  {ORB_STYLES.map((orb) => {
                    const locked = Boolean(orb.memberOnly && !isMember);
                    return (
                      <button
                        key={orb.id}
                        type="button"
                        className={`world-card${customization.orbStyle === orb.id ? " active" : ""}`}
                        title={locked ? "Free with Publik sign-in ($0)" : orb.desc}
                        onClick={() => {
                          if (locked) {
                            onNotify("Free with Publik sign-in ($0) — no payment required");
                            onOpenPublik();
                            return;
                          }
                          update({ orbStyle: orb.id });
                        }}
                      >
                        <div className="world-card-meta">
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                            <span className="world-card-name" style={{ fontSize: 12.5 }}>{orb.name}</span>
                            {locked && <span className="perk-badge" title="Free with Publik sign-in ($0)">Member · Free</span>}
                          </div>
                          <div className="world-card-tagline">{orb.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mixer-grid">
                <div className="mixer-row">
                  <div className="mixer-row-top">
                    <span className="mixer-label">Orb Size</span>
                    <span className="pct-readout tabular-nums">{Math.round(customization.orbSize * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    className="range-slider"
                    min={0.75}
                    max={1.25}
                    step={0.05}
                    value={customization.orbSize}
                    style={{ ["--pct" as string]: `${Math.round(((customization.orbSize - 0.75) / 0.5) * 100)}%` }}
                    onChange={(e) => update({ orbSize: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="mixer-row">
                  <div className="mixer-row-top">
                    <span className="mixer-label">Glow Intensity</span>
                    <span className="pct-readout tabular-nums">{Math.round(customization.glowIntensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    className="range-slider"
                    min={0.2}
                    max={1.5}
                    step={0.05}
                    value={customization.glowIntensity}
                    style={{ ["--pct" as string]: `${Math.round(((customization.glowIntensity - 0.2) / 1.3) * 100)}%` }}
                    onChange={(e) => update({ glowIntensity: parseFloat(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <div className="mixer-desc" style={{ marginBottom: 6 }}>Atmosphere Scene</div>
                <div className="filter-tabs" style={{ flexWrap: "wrap", paddingRight: 4, WebkitMaskImage: "none", maskImage: "none" }}>
                  <button
                    type="button"
                    className={`filter-tab${customization.atmosphereOverride === "auto" ? " active" : ""}`}
                    onClick={() => update({ atmosphereOverride: "auto" })}
                  >
                    Match World
                  </button>
                  {ATMOSPHERE_SCENES.map((s) => {
                    const locked = Boolean(s.memberOnly && !isMember);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        className={`filter-tab${customization.atmosphereOverride === s.id ? " active" : ""}`}
                        title={locked ? "Free with Publik sign-in ($0)" : s.desc}
                        onClick={() => {
                          if (locked) {
                            onNotify("Free with Publik sign-in ($0) — no payment required");
                            onOpenPublik();
                            return;
                          }
                          update({ atmosphereOverride: s.id });
                        }}
                      >
                        {s.name}{locked ? " · Free" : ""}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mixer-grid">
                <div className="mixer-row">
                  <div className="mixer-row-top">
                    <span className="mixer-label">Brightness</span>
                    <span className="pct-readout tabular-nums">{Math.round(customization.atmosphereBrightness * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    className="range-slider"
                    min={0.25}
                    max={1.4}
                    step={0.05}
                    value={customization.atmosphereBrightness}
                    style={{ ["--pct" as string]: `${Math.round(((customization.atmosphereBrightness - 0.25) / 1.15) * 100)}%` }}
                    onChange={(e) => update({ atmosphereBrightness: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="mixer-row">
                  <span className="mixer-label">Motion Intensity</span>
                  <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
                    {(["still", "gentle", "balanced", "vivid"] as MotionLevel[]).map((m) => (
                      <button key={m} type="button" className={`neural-btn${customization.motionIntensity === m ? " active" : ""}`} style={{ textTransform: "capitalize", padding: "5px 4px", fontSize: 10.5 }} onClick={() => update({ motionIntensity: m })}>
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mixer-row" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div className="mixer-label">Note Ripple Rings</div>
                  <div className="mixer-desc">Soft halos bloom outward on chords &amp; breath cues</div>
                </div>
                <button type="button" className={`dock-pill-btn${customization.noteRipples ? " active" : ""}`} onClick={() => update({ noteRipples: !customization.noteRipples })}>
                  {customization.noteRipples ? "On" : "Off"}
                </button>
              </div>

              <div className="mixer-row">
                <span className="mixer-label">World Scene</span>
                <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                  {([
                    { id: "auto", label: "Match World (48)" },
                    { id: "abstract", label: "Abstract" },
                    { id: "oled", label: "OLED Black" }
                  ] as { id: WorldSceneMode; label: string }[]).map((m) => (
                    <button key={m.id} type="button" className={`neural-btn${customization.worldSceneMode === m.id ? " active" : ""}`} style={{ padding: "6px 4px", fontSize: 11 }} onClick={() => update({ worldSceneMode: m.id })}>
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mixer-row">
                <span className="mixer-label">World Lighting Balance</span>
                <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)" }}>
                  {([
                    { id: "natural", label: "World Natural Lighting" },
                    { id: "full-tint", label: "Full Theme Tint" }
                  ] as { id: WorldLightingMode; label: string }[]).map((c) => (
                    <button key={c.id} type="button" className={`neural-btn${customization.worldLighting === c.id ? " active" : ""}`} style={{ padding: "5px 4px", fontSize: 10.5 }} onClick={() => update({ worldLighting: c.id })}>
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mixer-row">
                <span className="mixer-label">Particle / Rain Contrast</span>
                <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
                  {([
                    { id: "auto", label: "Auto" },
                    { id: "complementary", label: "Complement" },
                    { id: "soft-white", label: "Soft White" },
                    { id: "match-theme", label: "Theme" }
                  ] as { id: ParticleContrastMode; label: string }[]).map((c) => (
                    <button key={c.id} type="button" className={`neural-btn${customization.particleContrast === c.id ? " active" : ""}`} style={{ padding: "5px 4px", fontSize: 10.5 }} onClick={() => update({ particleContrast: c.id })}>
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mixer-grid">
                <div className="mixer-row" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div className="mixer-label">Horizon Waves</div>
                    <div className="mixer-desc">Silk audio ribbons flanking the orb</div>
                  </div>
                  <button type="button" className={`dock-pill-btn${customization.horizonWaves ? " active" : ""}`} onClick={() => update({ horizonWaves: !customization.horizonWaves })}>
                    {customization.horizonWaves ? "On" : "Off"}
                  </button>
                </div>
                <div className="mixer-row">
                  <div className="mixer-row-top">
                    <span className="mixer-label">Orb &amp; Text Bloom</span>
                    <span className="pct-readout tabular-nums">{Math.round(customization.orbTextBloom * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    className="range-slider"
                    min={0.4}
                    max={1.6}
                    step={0.05}
                    value={customization.orbTextBloom}
                    style={{ ["--pct" as string]: `${Math.round(((customization.orbTextBloom - 0.4) / 1.2) * 100)}%` }}
                    onChange={(e) => update({ orbTextBloom: parseFloat(e.target.value) })}
                  />
                </div>
              </div>

              <div className="mixer-row">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <div>
                    <div className="mixer-label">Scene Depth &amp; Parallax</div>
                    <div className="mixer-desc">Subtle pointer shift across far, mid &amp; near planes</div>
                  </div>
                  <button type="button" className={`dock-pill-btn${customization.sceneParallax ? " active" : ""}`} onClick={() => update({ sceneParallax: !customization.sceneParallax })}>
                    {customization.sceneParallax ? "On" : "Off"}
                  </button>
                </div>
                {customization.sceneParallax && (
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
                    <span className="mixer-desc" style={{ width: 62 }}>Strength</span>
                    <input
                      type="range"
                      className="range-slider"
                      min={0}
                      max={1}
                      step={0.05}
                      value={customization.parallaxStrength}
                      style={{ ["--pct" as string]: `${Math.round(customization.parallaxStrength * 100)}%` }}
                      onChange={(e) => update({ parallaxStrength: parseFloat(e.target.value) })}
                    />
                    <span className="pct-readout tabular-nums" style={{ width: 38 }}>{Math.round(customization.parallaxStrength * 100)}%</span>
                  </div>
                )}
              </div>

              <div className="mixer-row" style={{ gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <div>
                    <div className="mixer-label">Composite Wallpaper</div>
                    <div className="mixer-desc">Live rain, dust, waves &amp; orb spill render over your image</div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadBackdropFile(f);
                      e.target.value = "";
                    }}
                  />
                  <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>
                    <Upload size={13} />
                    <span>Upload Wallpaper</span>
                  </button>
                </div>
                {backdropUrl && (
                  <>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span className="mixer-desc" style={{ width: 62 }}>Dimness</span>
                      <input type="range" className="range-slider" min={0} max={0.9} step={0.05} value={customization.backdropDim} style={{ ["--pct" as string]: `${Math.round((customization.backdropDim / 0.9) * 100)}%` }} onChange={(e) => update({ backdropDim: parseFloat(e.target.value) })} />
                      <span className="pct-readout tabular-nums" style={{ width: 38 }}>{Math.round(customization.backdropDim * 100)}%</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span className="mixer-desc" style={{ width: 62 }}>Blur</span>
                      <input type="range" className="range-slider" min={0} max={12} step={1} value={customization.backdropBlur} style={{ ["--pct" as string]: `${Math.round((customization.backdropBlur / 12) * 100)}%` }} onChange={(e) => update({ backdropBlur: parseFloat(e.target.value) })} />
                      <span className="pct-readout tabular-nums" style={{ width: 38 }}>{customization.backdropBlur}px</span>
                    </div>
                    <div>
                      <div className="mixer-desc" style={{ marginBottom: 4 }}>Live Overlay Strength</div>
                      <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                        {(["subtle", "balanced", "vivid"] as BackdropOverlayStrength[]).map((lv) => (
                          <button key={lv} type="button" className={`neural-btn${customization.backdropOverlayStrength === lv ? " active" : ""}`} style={{ textTransform: "capitalize", padding: "5px 4px", fontSize: 11 }} onClick={() => update({ backdropOverlayStrength: lv })}>
                            {lv}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <button type="button" className={`dock-pill-btn${customization.useCustomBackdrop ? " active" : ""}`} onClick={() => update({ useCustomBackdrop: !customization.useCustomBackdrop })}>
                        {customization.useCustomBackdrop ? "Showing Backdrop" : "Hidden"}
                      </button>
                      <button type="button" className="btn btn-danger" onClick={onClearBackdrop}>
                        <Trash2 size={13} />
                        <span>Clear Backdrop</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          {tab === "surface" && (
            <>
              <div className="mixer-grid">
                <div className="mixer-row">
                  <span className="mixer-label">Glass Blur</span>
                  <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
                    {(["off", "soft", "frosted", "heavy"] as GlassBlurLevel[]).map((b) => (
                      <button key={b} type="button" className={`neural-btn${customization.glassBlur === b ? " active" : ""}`} style={{ textTransform: "capitalize", padding: "5px 4px", fontSize: 10.5 }} onClick={() => update({ glassBlur: b })}>
                        {b}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mixer-row">
                  <div className="mixer-row-top">
                    <span className="mixer-label">Card Opacity</span>
                    <span className="pct-readout tabular-nums">{Math.round(customization.cardOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    className="range-slider"
                    min={0.35}
                    max={0.95}
                    step={0.05}
                    value={customization.cardOpacity}
                    style={{ ["--pct" as string]: `${Math.round(((customization.cardOpacity - 0.35) / 0.6) * 100)}%` }}
                    onChange={(e) => update({ cardOpacity: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="mixer-row">
                  <span className="mixer-label">Corner Roundness</span>
                  <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
                    {(["crisp", "balanced", "soft", "pill"] as CornerStyle[]).map((r) => (
                      <button key={r} type="button" className={`neural-btn${customization.cornerStyle === r ? " active" : ""}`} style={{ textTransform: "capitalize", padding: "5px 4px", fontSize: 10.5 }} onClick={() => update({ cornerStyle: r })}>
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mixer-row">
                  <span className="mixer-label">Spacing Density</span>
                  <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                    {(["compact", "comfortable", "spacious"] as DensityStyle[]).map((d) => (
                      <button key={d} type="button" className={`neural-btn${customization.density === d ? " active" : ""}`} style={{ textTransform: "capitalize", padding: "5px 4px", fontSize: 10.5 }} onClick={() => update({ density: d })}>
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mixer-row">
                <span className="mixer-label">Typography</span>
                <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                  {([
                    { id: "sans", label: "Clean Sans" },
                    { id: "serif", label: "Editorial Serif" },
                    { id: "mono", label: "Technical Mono" }
                  ] as { id: FontStyle; label: string }[]).map((f) => (
                    <button key={f.id} type="button" className={`neural-btn${customization.fontStyle === f.id ? " active" : ""}`} onClick={() => update({ fontStyle: f.id })}>
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mixer-grid">
                <div className="mixer-row" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <span className="mixer-label">Film Grain</span>
                  <button type="button" className={`dock-pill-btn${customization.filmGrain ? " active" : ""}`} onClick={() => update({ filmGrain: !customization.filmGrain })}>{customization.filmGrain ? "On" : "Off"}</button>
                </div>
                <div className="mixer-row" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <span className="mixer-label">Soft Vignette</span>
                  <button type="button" className={`dock-pill-btn${customization.softVignette ? " active" : ""}`} onClick={() => update({ softVignette: !customization.softVignette })}>{customization.softVignette ? "On" : "Off"}</button>
                </div>
              </div>

              <div className="mixer-row" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div className="mixer-label">Zen Minimal HUD</div>
                  <div className="mixer-desc">Hide extra Hz badges &amp; subtitles for pure calm</div>
                </div>
                <button type="button" className={`dock-pill-btn${customization.compactHud ? " active" : ""}`} onClick={() => update({ compactHud: !customization.compactHud })}>{customization.compactHud ? "On" : "Off"}</button>
              </div>

              <div className="mixer-row">
                <span className="mixer-label">World Pill Indicator</span>
                <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                  {([
                    { id: "icons", label: "Monochrome Icons" },
                    { id: "theme-dots", label: "Theme Dots" },
                    { id: "text", label: "Text Only" }
                  ] as { id: WorldPillStyle; label: string }[]).map((ws) => (
                    <button key={ws.id} type="button" className={`neural-btn${customization.worldPillStyle === ws.id ? " active" : ""}`} style={{ padding: "5px 4px", fontSize: 10.5 }} onClick={() => update({ worldPillStyle: ws.id })}>
                      {ws.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === "sound" && (
            <>
              <div className="mixer-row">
                <span className="mixer-label">UI Sound Pack</span>
                <div className="theme-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
                  {UI_SOUND_PACKS.map((p) => {
                    const locked = Boolean(p.memberOnly && !isMember);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`dock-pill-btn${customization.uiSoundPack === p.id ? " active" : ""}`}
                        style={{ justifyContent: "center", fontSize: 11.5, padding: "6px 8px" }}
                        title={locked ? "Free with Publik sign-in ($0)" : p.name}
                        onClick={() => {
                          if (locked) {
                            onNotify("Free with Publik sign-in ($0) — no payment required");
                            onOpenPublik();
                            return;
                          }
                          update({ uiSoundPack: p.id });
                        }}
                      >
                        {p.name}{locked ? " · Free" : ""}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mixer-grid">
                <div className="mixer-row">
                  <div className="mixer-row-top">
                    <span className="mixer-label">UI Tick Volume</span>
                    <span className="pct-readout tabular-nums">{Math.round(customization.uiTickVolume * 100)}%</span>
                  </div>
                  <input type="range" className="range-slider" min={0} max={1} step={0.05} value={customization.uiTickVolume} style={{ ["--pct" as string]: `${Math.round(customization.uiTickVolume * 100)}%` }} onChange={(e) => update({ uiTickVolume: parseFloat(e.target.value) })} />
                </div>
                <div className="mixer-row">
                  <div className="mixer-row-top">
                    <span className="mixer-label">Auto-Fade Speed</span>
                    <span className="pct-readout tabular-nums" style={{ width: 40 }}>{customization.fadeSpeedSec.toFixed(1)}s</span>
                  </div>
                  <input type="range" className="range-slider" min={0.4} max={2.0} step={0.1} value={customization.fadeSpeedSec} style={{ ["--pct" as string]: `${Math.round(((customization.fadeSpeedSec - 0.4) / 1.6) * 100)}%` }} onChange={(e) => update({ fadeSpeedSec: parseFloat(e.target.value) })} />
                </div>
              </div>

              <div>
                <div className="mixer-desc" style={{ marginBottom: 6 }}>Session Chime Voice</div>
                <div className="theme-grid">
                  {CHIME_VOICES.map((cv) => {
                    const locked = Boolean(cv.memberOnly && !isMember);
                    return (
                      <button
                        key={cv.id}
                        type="button"
                        className={`world-card${customization.chimeVoice === cv.id ? " active" : ""}`}
                        title={locked ? "Free with Publik sign-in ($0)" : cv.name}
                        onClick={() => {
                          if (locked) {
                            onNotify("Free with Publik sign-in ($0) — no payment required");
                            onOpenPublik();
                            return;
                          }
                          update({ chimeVoice: cv.id });
                        }}
                      >
                        <span className="world-card-name" style={{ fontSize: 12.5 }}>{cv.name}</span>
                        {locked && <span className="perk-badge" style={{ marginLeft: "auto" }} title="Free with Publik sign-in ($0)">Member · Free</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mixer-row" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div className="mixer-label">Keep Screen Awake</div>
                  <div className="mixer-desc">Prevents display sleep during active focus sessions</div>
                </div>
                <button type="button" className={`dock-pill-btn${customization.keepAwake ? " active" : ""}`} onClick={() => update({ keepAwake: !customization.keepAwake })}>{customization.keepAwake ? "On" : "Off"}</button>
              </div>
            </>
          )}

          {showImport && (
            <div className="mixer-row">
              <div className="mixer-label">Import Theme Code</div>
              <div style={{ display: "flex", gap: 8 }}>
                <input className="text-input" placeholder="nftheme:..." value={importCode} onChange={(e) => setImportCode(e.target.value)} />
                <button type="button" className="btn btn-primary" onClick={handleImportTheme}>Apply</button>
              </div>
            </div>
          )}
        </div>

        <div className="panel-footer">
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button type="button" className="btn" onClick={handleCopyTheme}>
              <Copy size={13} />
              <span>Copy Code</span>
            </button>
            <button type="button" className="btn" onClick={() => setShowImport((v) => !v)}>
              <Upload size={13} />
              <span>Import</span>
            </button>
          </div>
          <button type="button" className="btn" onClick={() => { onChange(getDefaultCustomization()); onNotify("Appearance reset"); }}>
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
