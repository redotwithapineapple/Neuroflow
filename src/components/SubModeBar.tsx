import type { SubMode } from "../audio/types";

interface SubModeBarProps {
  subModes: SubMode[];
  activeSubModeId: string;
  onSelect: (subMode: SubMode) => void;
}

export function SubModeBar({ subModes, activeSubModeId, onSelect }: SubModeBarProps) {
  return (
    <div className="submode-wrap">
      <div className="submode-strip" role="listbox" aria-label="Activity focus modes">
        {subModes.map((sub) => {
          const isActive = sub.id === activeSubModeId;
          return (
            <button
              key={sub.id}
              type="button"
              role="option"
              aria-selected={isActive}
              className={`submode-pill${isActive ? " active" : ""}`}
              onClick={() => onSelect(sub)}
              title={sub.tagline}
              data-hint={`${sub.name} — ${sub.tagline}`}
            >
              <span>{sub.name}</span>
              <span className="submode-band">{sub.bandLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
