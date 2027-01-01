import { useState } from "react";
import { ExternalLink, X } from "lucide-react";
import { APP_SLUG, BUG_REPORT_LABEL, getBugReportUrl, reportBug } from "../lib/publik";

interface BugReportModalProps {
  open: boolean;
  contextSummary: string;
  onClose: () => void;
}

export function BugReportModal({ open, contextSummary, onClose }: BugReportModalProps) {
  const [notes, setNotes] = useState("");

  if (!open) return null;

  const combined = [notes.trim(), contextSummary].filter(Boolean).join(" | ");
  const targetUrl = getBugReportUrl(combined);

  return (
    <div className="backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={BUG_REPORT_LABEL}
        style={{ maxWidth: 460 }}
      >
        <div className="panel-header">
          <div>
            <h2 className="panel-title">{BUG_REPORT_LABEL}</h2>
            <p className="panel-subtitle">Tell us what happened so we can make {APP_SLUG} better</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close bug report">
            <X size={17} />
          </button>
        </div>

        <div className="panel-body">
          <div className="mixer-desc">
            Nothing is sent automatically. Clicking the button below opens the report page in a new tab.
          </div>
          <textarea
            className="text-area"
            rows={4}
            maxLength={500}
            placeholder="Briefly describe the issue (optional)..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div className="mixer-desc" style={{ wordBreak: "break-all", fontFamily: "var(--font-mono)", fontSize: 10.5 }}>
            {targetUrl}
          </div>
        </div>

        <div className="panel-footer">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              reportBug(combined);
              setNotes("");
              onClose();
            }}
          >
            <ExternalLink size={14} />
            <span>Open Report Form</span>
          </button>
        </div>
      </div>
    </div>
  );
}
