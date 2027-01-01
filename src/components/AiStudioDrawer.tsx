import { useEffect, useRef, useState } from "react";
import { Check, Eye, EyeOff, Image as ImageIcon, KeyRound, Loader2, Sparkles, Trash2, Undo2, Upload, Wand2, X } from "lucide-react";
import type {
  AiJourney,
  BackdropOverlayStrength,
  ByokConfig,
  ByokProviderPreset,
  FocusPlanState,
  LayerKey,
  MixLevels,
  PillarId
} from "../audio/types";
import {
  validateBrainDumpResponse,
  validateJourneyResponse,
  validateMoodMixResponse,
  validateRemixResponse,
  type ValidatedMoodMix
} from "../lib/aiSchemas";
import {
  BYOK_PRESETS,
  callPublikChat,
  callPublikImage,
  testByokConnection,
  type Publik402Payload,
  type PublikClientStatus
} from "../lib/publik";
import { getWorldById, SENSORY_WORLDS } from "../data/worlds";

interface AiStudioDrawerProps {
  open: boolean;
  initialShowByok?: boolean;
  publikStatus: PublikClientStatus | null;
  byok: ByokConfig;
  currentMix: MixLevels;
  locked: Record<LayerKey, boolean>;
  currentWorldId: string;
  currentPillar: PillarId;
  backdropUrl: string | null;
  backdropDim: number;
  backdropBlur: number;
  backdropOverlayStrength: BackdropOverlayStrength;
  useCustomBackdrop: boolean;
  onClose: () => void;
  onOpenPublik: (paywall?: Publik402Payload) => void;
  onSaveByok: (next: ByokConfig) => void;
  onApplyMoodMix: (res: ValidatedMoodMix) => void;
  onApplyRemix: (mix: MixLevels, lpfHz?: number, beatHz?: number) => void;
  onUndoRemix: () => void;
  canUndoRemix: boolean;
  onStartJourney: (journey: AiJourney) => void;
  onLaunchFocusPlan: (plan: FocusPlanState, pillar: PillarId, worldId: string, mixPatch: Partial<MixLevels>) => void;
  onSaveBackdrop: (dataUrl: string) => void;
  onUploadBackdropFile: (file: File) => void;
  onClearBackdrop: () => void;
  onUpdateBackdropStyle: (dim: number, blur: number, enabled: boolean, overlayStrength?: BackdropOverlayStrength) => void;
  onNotify: (msg: string) => void;
}

type AiTab = "mood" | "remix" | "journey" | "dump" | "art";

const WORLD_IDS_CSV = SENSORY_WORLDS.map((w) => `${w.id}(${w.pillar})`).join(", ");

function generateProceduralBackdrop(worldId: string): string {
  const world = getWorldById(worldId);
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  bg.addColorStop(0, world.gradient[0]);
  bg.addColorStop(0.55, world.gradient[1]);
  bg.addColorStop(1, world.gradient[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 6; i++) {
    const col = world.orbPalette[i % 3];
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const r = 180 + Math.random() * 280;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.34)`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.globalCompositeOperation = "source-over";
  return canvas.toDataURL("image/png");
}

export function AiStudioDrawer({
  open,
  initialShowByok = false,
  publikStatus,
  byok,
  currentMix,
  locked,
  currentWorldId,
  currentPillar,
  backdropUrl,
  backdropDim,
  backdropBlur,
  backdropOverlayStrength,
  useCustomBackdrop,
  onClose,
  onOpenPublik,
  onSaveByok,
  onApplyMoodMix,
  onApplyRemix,
  onUndoRemix,
  canUndoRemix,
  onStartJourney,
  onLaunchFocusPlan,
  onSaveBackdrop,
  onUploadBackdropFile,
  onClearBackdrop,
  onUpdateBackdropStyle,
  onNotify
}: AiStudioDrawerProps) {
  const wallpaperInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<AiTab>("mood");
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewMix, setPreviewMix] = useState<ValidatedMoodMix | null>(null);
  const [previewJourney, setPreviewJourney] = useState<AiJourney | null>(null);
  const [remixSummary, setRemixSummary] = useState<string | null>(null);
  const [showByokPanel, setShowByokPanel] = useState(initialShowByok);
  const [revealKey, setRevealKey] = useState(false);

  const [draftPreset, setDraftPreset] = useState<ByokProviderPreset>(byok.providerPreset);
  const [draftUrl, setDraftUrl] = useState(byok.baseURL);
  const [draftModel, setDraftModel] = useState(byok.model);
  const [draftKey, setDraftKey] = useState(byok.apiKey);

  useEffect(() => {
    if (!open) return;
    if (initialShowByok) setShowByokPanel(true);
    setDraftPreset(byok.providerPreset);
    setDraftUrl(byok.baseURL);
    setDraftModel(byok.model);
    setDraftKey(byok.apiKey);
  }, [open, initialShowByok, byok.providerPreset, byok.baseURL, byok.model, byok.apiKey]);

  if (!open) return null;

  const publikReady = Boolean(publikStatus?.claimed);
  const byokReady = Boolean(byok.enabled && byok.apiKey.trim());
  const useByok = byokReady && (!publikReady || byok.activeEngine === "byok");
  const canRunTextAi = publikReady || byokReady;

  const selectPreset = (presetId: ByokProviderPreset) => {
    setDraftPreset(presetId);
    const def = BYOK_PRESETS.find((p) => p.id === presetId);
    if (def && presetId !== "custom") {
      setDraftUrl(def.baseURL);
      setDraftModel(def.defaultModel);
    }
    setTestResult(null);
  };

  const handleSaveByok = () => {
    if (!draftKey.trim()) {
      setTestResult({ ok: false, message: "Paste your API key to activate." });
      return;
    }
    onSaveByok({
      enabled: true,
      activeEngine: "byok",
      providerPreset: draftPreset,
      baseURL: draftUrl.trim(),
      apiKey: draftKey.trim(),
      model: draftModel.trim() || "gemini-2.5-flash"
    });
    setTestResult({ ok: true, message: "Saved locally in your browser & activated." });
    onNotify("BYO API key saved locally");
  };

  const handleTestByok = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testByokConnection({
      enabled: true,
      activeEngine: "byok",
      providerPreset: draftPreset,
      baseURL: draftUrl.trim(),
      apiKey: draftKey.trim(),
      model: draftModel.trim()
    });
    setTesting(false);
    setTestResult(res);
  };

  const activeByokArg = useByok ? byok : null;

  const handleMoodCompose = async () => {
    if (!prompt.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    setPreviewMix(null);
    const res = await callPublikChat({
      model: "publik-fast",
      byok: activeByokArg,
      messages: [
        {
          role: "system",
          content: `You compose ambient focus/relax/sleep/meditate soundscapes. Respond ONLY with valid JSON: {"pillar":"focus|relax|sleep|meditate","subMode":"string","worldId":"one of: ${WORLD_IDS_CSV}","beatHz":number(1..40),"neuralLevel":"low|medium|high","atmosphere":"aurora|rain-glass|embers|stardust|caustics|forest-mist|gradient-drift|oled-black","mix":{"entrainment":0..1,"brown":0..1,"pinkWhite":0..1,"keys":0..1,"pad":0..1,"rain":0..1,"ocean":0..1,"wind":0..1,"hearth":0..1,"subBass":0..1},"lpfHz":2200..14000,"binauralBlend":0..0.6,"musicDensity":"sparse|balanced|lush","timerMins":5..180,"intention":"short calm 1-line note"}. Never mention bedtime stories or voice narration. Keep brown noise low (0.06-0.22) unless user asks for heavy noise/blanket.`
        },
        { role: "user", content: prompt.trim() }
      ]
    });
    setBusy(false);
    if (res.paywall) { onOpenPublik(res.paywall); return; }
    if (!res.ok || !res.data) { setErrorMsg(res.error ?? "Could not compose mix."); return; }
    const valid = validateMoodMixResponse(res.data, currentMix, locked);
    if (!valid) { setErrorMsg("Received an unexpected reply. Try rephrasing slightly."); return; }
    setPreviewMix(valid);
  };

  const handleLiveRemix = async () => {
    if (!prompt.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await callPublikChat({
      model: "publik-fast",
      byok: activeByokArg,
      messages: [
        {
          role: "system",
          content: `You remix a live ambient soundscape. Current mix JSON: ${JSON.stringify(currentMix)}. Current world: ${currentWorldId} (${currentPillar}). Respond ONLY with JSON: {"mix":{...all 10 numeric layers 0..1...},"lpfHz":2000..14000,"beatHz":1..40,"summary":"short 1-line summary"}. Never write voice narration or stories.`
        },
        { role: "user", content: prompt.trim() }
      ]
    });
    setBusy(false);
    if (res.paywall) { onOpenPublik(res.paywall); return; }
    if (!res.ok || !res.data) { setErrorMsg(res.error ?? "Could not remix right now."); return; }
    const valid = validateRemixResponse(res.data, currentMix, locked);
    if (!valid) { setErrorMsg("Could not read remix values. Please try again."); return; }
    onApplyRemix(valid.mix, valid.lpfHz, valid.beatHz);
    setRemixSummary(valid.summary);
    onNotify("Live remix applied");
  };

  const handleJourney = async () => {
    if (!prompt.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    setPreviewJourney(null);
    const res = await callPublikChat({
      model: "publik-balanced",
      byok: activeByokArg,
      messages: [
        {
          role: "system",
          content: `Design a 3 or 4 phase ambient soundscape arc (no narration, no bedtime stories). Valid worldIds: ${WORLD_IDS_CSV}. Respond ONLY with JSON: {"title":"short title","summary":"1 line","phases":[{"label":"Arrival","durationMin":5..90,"pillar":"focus|relax|sleep|meditate","subMode":"string","worldId":"id","beatHz":1..40,"neuralLevel":"low|medium|high","atmosphere":"aurora|rain-glass|embers|stardust|caustics|forest-mist|gradient-drift|oled-black","mix":{"entrainment":0..1,"brown":0..1,"pinkWhite":0..1,"keys":0..1,"pad":0..1,"rain":0..1,"ocean":0..1,"wind":0..1,"hearth":0..1,"subBass":0..1},"note":"short calm cue"}]}`
        },
        { role: "user", content: prompt.trim() }
      ]
    });
    setBusy(false);
    if (res.paywall) { onOpenPublik(res.paywall); return; }
    if (!res.ok || !res.data) { setErrorMsg(res.error ?? "Could not build journey."); return; }
    const valid = validateJourneyResponse(res.data);
    if (!valid) { setErrorMsg("Could not parse journey phases. Try again."); return; }
    setPreviewJourney(valid);
  };

  const handleBrainDump = async () => {
    if (!prompt.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await callPublikChat({
      model: "publik-fast",
      byok: activeByokArg,
      messages: [
        {
          role: "system",
          content: `Distill a messy brain dump into calm clarity. Respond ONLY with JSON: {"groundingLine":"1 calm reassuring sentence","steps":["tiny step 1","tiny step 2","tiny step 3"],"timerMins":10..60,"pillar":"focus|relax","worldId":"one of: ${WORLD_IDS_CSV}","mix":{"rain":0..1,"keys":0..1,"brown":0..0.25}}.`
        },
        { role: "user", content: prompt.trim() }
      ]
    });
    setBusy(false);
    if (res.paywall) { onOpenPublik(res.paywall); return; }
    if (!res.ok || !res.data) { setErrorMsg(res.error ?? "Could not organize thoughts right now."); return; }
    const valid = validateBrainDumpResponse(res.data);
    if (!valid) { setErrorMsg("Could not read response. Please try again."); return; }
    onLaunchFocusPlan(
      { groundingLine: valid.groundingLine, steps: valid.steps, timerMins: valid.timerMins },
      valid.pillar,
      valid.worldId,
      valid.mixPatch
    );
    onClose();
  };

  const handleBackdropArt = async () => {
    const desc = prompt.trim() || `Serene abstract obsidian mood inspired by ${currentWorldId.replace(/-/g, " ")}`;
    setBusy(true);
    setErrorMsg(null);
    const res = await callPublikImage(desc);
    setBusy(false);
    if (res.paywall) { onOpenPublik(res.paywall); return; }
    if (!res.ok || !res.data) { setErrorMsg(res.error ?? "Could not generate AI backdrop."); return; }
    onSaveBackdrop(res.data);
    onNotify("AI Ambient Backdrop updated");
  };

  const presetInfo = BYOK_PRESETS.find((p) => p.id === draftPreset);

  return (
    <div className="backdrop drawer-mode" onClick={onClose}>
      <aside
        className="drawer-panel drawer-wide"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="AI Studio"
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Sparkles size={17} color="var(--accent-2)" />
              <span>AI Studio</span>
            </h2>
            <p className="panel-subtitle">
              {useByok
                ? `Active Engine: My API Key (${byok.model})`
                : publikReady
                  ? "Active Engine: Publik API (zero-setup)"
                  : "Publik zero-setup or free BYO key"}
            </p>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className={`icon-btn${showByokPanel ? " active" : ""}`}
              onClick={() => setShowByokPanel((v) => !v)}
              aria-label="Configure own API key"
              title="Use Your Own Key (Free Tiers Supported)"
            >
              <KeyRound size={15} />
            </button>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close AI Studio">
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="panel-body">
          {/* Unclipped 5-tab bar across desktop, tablet, and mobile */}
          <div className="ai-tabs" role="tablist" aria-label="AI Studio tools">
            {(
              [
                { id: "mood", label: "Mood Mix" },
                { id: "remix", label: "Remixer" },
                { id: "journey", label: "Journey" },
                { id: "dump", label: "Brain Dump" },
                { id: "art", label: "Backdrop" }
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`ai-tab-btn${tab === t.id ? " active" : ""}`}
                onClick={() => {
                  setTab(t.id);
                  setErrorMsg(null);
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Dual-mode engine banner: Publik Primary + Free BYO Key side-by-side */}
          <div className="mixer-row" style={{ borderColor: "rgba(var(--accent-rgb), 0.42)", gap: 9 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <div>
                <div className="mixer-label" style={{ fontSize: 13 }}>
                  {publikReady && byokReady
                    ? "Choose your active AI engine"
                    : "Two easy ways to use AI Studio"}
                </div>
                <div className="mixer-desc">
                  1-click Publik (zero setup) or your own free-tier API key (Gemini, Groq, OpenRouter, or custom).
                </div>
              </div>
              {publikReady && byokReady && (
                <div className="neural-seg">
                  <button
                    type="button"
                    className={`neural-btn${!useByok ? " active" : ""}`}
                    onClick={() => onSaveByok({ ...byok, activeEngine: "publik" })}
                  >
                    Publik
                  </button>
                  <button
                    type="button"
                    className={`neural-btn${useByok ? " active" : ""}`}
                    onClick={() => onSaveByok({ ...byok, activeEngine: "byok" })}
                  >
                    My Key
                  </button>
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {!publikReady && (
                <button type="button" className="btn btn-primary" onClick={() => onOpenPublik()}>
                  <Sparkles size={14} />
                  <span>Sign in with publik</span>
                </button>
              )}
              <button
                type="button"
                className={`btn${showByokPanel || useByok ? " btn-primary" : ""}`}
                onClick={() => setShowByokPanel((v) => !v)}
              >
                <KeyRound size={14} />
                <span>{byokReady ? "Manage My API Key" : "Use Your Own Key (Free Tiers)"}</span>
              </button>
            </div>
          </div>

          {showByokPanel && (
            <div className="mixer-row" style={{ gap: 9, borderColor: "var(--accent-border)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                <div className="mixer-label">Bring Your Own Key (Free Tiers Supported)</div>
                <span className="hz-badge" style={{ fontSize: 10 }}>Stored only in your browser</span>
              </div>

              <div className="filter-tabs">
                {BYOK_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`filter-tab${draftPreset === p.id ? " active" : ""}`}
                    onClick={() => selectPreset(p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              {presetInfo && <div className="mixer-desc">{presetInfo.hint}</div>}

              <input
                className="text-input"
                placeholder="Base URL (https://...)"
                value={draftUrl}
                onChange={(e) => setDraftUrl(e.target.value)}
              />
              <input
                className="text-input"
                placeholder="Model ID"
                value={draftModel}
                onChange={(e) => setDraftModel(e.target.value)}
              />
              <div style={{ position: "relative", display: "flex", gap: 6 }}>
                <input
                  className="text-input"
                  type={revealKey ? "text" : "password"}
                  placeholder="Paste API key (never sent to NeuroFlow servers)"
                  value={draftKey}
                  onChange={(e) => setDraftKey(e.target.value)}
                  style={{ paddingRight: 38 }}
                />
                <button
                  type="button"
                  className="icon-btn"
                  style={{ position: "absolute", right: 3, top: 3, width: 32, height: 32 }}
                  aria-label={revealKey ? "Hide API key" : "Show API key"}
                  onClick={() => setRevealKey((v) => !v)}
                >
                  {revealKey ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="btn btn-primary" onClick={handleSaveByok}>
                  <Check size={13} />
                  <span>Save &amp; Activate</span>
                </button>
                <button type="button" className="btn" disabled={testing} onClick={() => void handleTestByok()}>
                  {testing ? <Loader2 size={13} /> : <Wand2 size={13} />}
                  <span>{testing ? "Testing…" : "Test Connection"}</span>
                </button>
                {byok.apiKey && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => {
                      setDraftKey("");
                      setTestResult(null);
                      onSaveByok({ ...byok, enabled: false, activeEngine: "publik", apiKey: "" });
                      onNotify("API key removed");
                    }}
                  >
                    <Trash2 size={13} />
                    <span>Clear Key</span>
                  </button>
                )}
              </div>

              {testResult && (
                <div className="mixer-desc" style={{ color: testResult.ok ? "#6ee7b7" : "#fda4af" }}>
                  {testResult.message}
                </div>
              )}
            </div>
          )}

          {/* Prompt composer */}
          <div className="mixer-row" style={{ gap: 8 }}>
            <div className="mixer-label">
              {tab === "mood" && "Describe your mood & goal"}
              {tab === "remix" && "Steer what's playing right now"}
              {tab === "journey" && "Design an evolving session arc"}
              {tab === "dump" && "Unload racing thoughts into 3 calm steps"}
              {tab === "art" && "Create an abstract ambient wallpaper"}
            </div>
            {tab === "art" && useByok && (
              <div className="mixer-desc" style={{ color: "#fde68a" }}>
                Chat-only BYO keys don't generate images. Sign in with Publik for AI artwork, or click Free Procedural Backdrop below.
              </div>
            )}
            <textarea
              className="text-area"
              rows={3}
              maxLength={480}
              placeholder={
                tab === "mood"
                  ? "e.g. Tired, reading dense physics for 45 min — calm warmth without distracting melody"
                  : tab === "remix"
                    ? "e.g. Less low rumble, brighter felt piano, add soft train rain"
                    : tab === "journey"
                      ? "e.g. 60 min writing sprint: gentle arrival, deep focus, then soft cooldown"
                      : tab === "dump"
                        ? "Pour out everything on your mind right now..."
                        : "e.g. Soft misty Kyoto night lanterns over dark indigo water (no text)"
              }
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy || (tab === "art" ? !publikReady : !canRunTextAi)}
                onClick={() => {
                  if (tab === "mood") void handleMoodCompose();
                  else if (tab === "remix") void handleLiveRemix();
                  else if (tab === "journey") void handleJourney();
                  else if (tab === "dump") void handleBrainDump();
                  else void handleBackdropArt();
                }}
              >
                {busy ? <Loader2 size={14} /> : tab === "art" ? <ImageIcon size={14} /> : <Wand2 size={14} />}
                <span>
                  {busy
                    ? "Composing…"
                    : tab === "mood"
                      ? "Compose Mix"
                      : tab === "remix"
                        ? "Apply Live Remix"
                        : tab === "journey"
                          ? "Build Journey"
                          : tab === "dump"
                            ? "Distill & Start Sanctuary"
                            : "Generate AI Backdrop"}
                </span>
              </button>
              {tab === "art" && (
                <>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      const url = generateProceduralBackdrop(currentWorldId);
                      if (url) {
                        onSaveBackdrop(url);
                        onNotify("Generated free procedural backdrop");
                      }
                    }}
                  >
                    <ImageIcon size={14} />
                    <span>Free Procedural Backdrop</span>
                  </button>
                  <input
                    ref={wallpaperInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadBackdropFile(f);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    className="btn"
                    onClick={() => wallpaperInputRef.current?.click()}
                  >
                    <Upload size={14} />
                    <span>Upload Wallpaper</span>
                  </button>
                </>
              )}
              {tab === "remix" && canUndoRemix && (
                <button type="button" className="btn" onClick={onUndoRemix}>
                  <Undo2 size={14} />
                  <span>Undo Remix</span>
                </button>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="mixer-row" style={{ borderColor: "rgba(244, 63, 94, 0.45)" }}>
              <div className="mixer-desc" style={{ color: "#fda4af" }}>{errorMsg}</div>
            </div>
          )}

          {tab === "mood" && previewMix && (
            <div className="mixer-row" style={{ borderColor: "rgba(var(--accent-rgb), 0.55)", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="mixer-label">{previewMix.worldId.replace(/-/g, " ")}</span>
                <span className="hz-badge tabular-nums">{previewMix.beatHz.toFixed(1)} Hz · {previewMix.timerMins}m</span>
              </div>
              <div className="mixer-desc">{previewMix.intention}</div>
              <button type="button" className="btn btn-primary" onClick={() => { onApplyMoodMix(previewMix); onClose(); }}>
                Apply &amp; Crossfade
              </button>
            </div>
          )}

          {tab === "remix" && remixSummary && (
            <div className="mixer-row">
              <div className="mixer-label">Latest Remix</div>
              <div className="mixer-desc">{remixSummary}</div>
            </div>
          )}

          {tab === "journey" && previewJourney && (
            <div className="mixer-row" style={{ borderColor: "rgba(var(--accent-rgb), 0.55)", gap: 8 }}>
              <div className="mixer-label">{previewJourney.title}</div>
              <div className="mixer-desc">{previewJourney.summary}</div>
              {previewJourney.phases.map((p, i) => (
                <div key={p.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span>{i + 1}. {p.label} ({p.worldId.replace(/-/g, " ")})</span>
                  <span className="hz-badge tabular-nums">{p.durationMin}m · {p.beatHz.toFixed(1)} Hz</span>
                </div>
              ))}
              <button type="button" className="btn btn-primary" onClick={() => { onStartJourney(previewJourney); onClose(); }}>
                Start Session Journey
              </button>
            </div>
          )}

          {tab === "art" && backdropUrl && (
            <div className="mixer-row" style={{ gap: 10 }}>
              <img src={backdropUrl} alt="Custom ambient backdrop preview" className="flow-card-preview" />
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className="mixer-desc" style={{ width: 64 }}>Dimness</span>
                <input type="range" className="range-slider" min={0} max={0.9} step={0.05} value={backdropDim} style={{ ["--pct" as string]: `${Math.round((backdropDim / 0.9) * 100)}%` }} onChange={(e) => onUpdateBackdropStyle(parseFloat(e.target.value), backdropBlur, useCustomBackdrop, backdropOverlayStrength)} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className="mixer-desc" style={{ width: 64 }}>Blur</span>
                <input type="range" className="range-slider" min={0} max={12} step={1} value={backdropBlur} style={{ ["--pct" as string]: `${Math.round((backdropBlur / 12) * 100)}%` }} onChange={(e) => onUpdateBackdropStyle(backdropDim, parseFloat(e.target.value), useCustomBackdrop, backdropOverlayStrength)} />
              </div>
              <div>
                <div className="mixer-desc" style={{ marginBottom: 4 }}>Live Overlay Strength</div>
                <div className="neural-seg" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                  {(["subtle", "balanced", "vivid"] as BackdropOverlayStrength[]).map((lv) => (
                    <button key={lv} type="button" className={`neural-btn${backdropOverlayStrength === lv ? " active" : ""}`} style={{ textTransform: "capitalize", padding: "5px 4px", fontSize: 11 }} onClick={() => onUpdateBackdropStyle(backdropDim, backdropBlur, useCustomBackdrop, lv)}>
                      {lv}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <button type="button" className={`dock-pill-btn${useCustomBackdrop ? " active" : ""}`} onClick={() => onUpdateBackdropStyle(backdropDim, backdropBlur, !useCustomBackdrop, backdropOverlayStrength)}>
                  {useCustomBackdrop ? "Showing Backdrop" : "Hidden"}
                </button>
                <button type="button" className="btn btn-danger" onClick={onClearBackdrop}>
                  <Trash2 size={13} />
                  <span>Clear Art</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
