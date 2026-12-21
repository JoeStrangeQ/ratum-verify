import type { VerifyWindowId } from './VerifyDesktopIcons';

const DOCK_ITEMS: { id: VerifyWindowId; label: string }[] = [
  { id: 'verify', label: 'Verify' },
  { id: 'bugs', label: 'Bug Loop' },
  { id: 'index', label: 'Index' },
  { id: 'feed', label: 'PQC Feed' },
  { id: 'benchmarks', label: 'Benchmarks' },
];

interface VerifyStatusBarProps {
  activeWindow: VerifyWindowId | null;
  openWindows: VerifyWindowId[];
  indexedCount: number;
  rpcLabel: string;
  onOpenWindow: (id: VerifyWindowId) => void;
}

export function VerifyStatusBar({
  activeWindow,
  openWindows,
  indexedCount,
  rpcLabel,
  onOpenWindow,
}: VerifyStatusBarProps) {
  return (
    <footer className="status-bar">
      <div className="status-bar-row">
        <span className="status-bar-field status-bar-cluster v-mono status-bar-hide-sm">
          <span className="status-bar-dot" aria-hidden="true" />
          AUTO-SYNC 6H · {rpcLabel} · {indexedCount} PROGRAMS
        </span>
        <a
          className="status-bar-field status-bar-x-link v-mono"
          href="https://x.com/ratum_xyz"
          target="_blank"
          rel="noreferrer"
        >
          @ratum_xyz ↗
        </a>
        <div className="folder-dock" role="navigation" aria-label="Windows">
          {DOCK_ITEMS.map((item) => {
            const isOpen = openWindows.includes(item.id);
            const isFront = activeWindow === item.id;
            const cls = [
              'folder-tab',
              isOpen ? 'is-open' : '',
              isFront ? 'is-front' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={isFront ? 'page' : undefined}
                className={cls}
                onClick={(event) => {
                  event.preventDefault();
                  onOpenWindow(item.id);
                }}
              >
                <span>{item.label}</span>
              </a>
            );
          })}
        </div>
      </div>
    </footer>
  );
}
