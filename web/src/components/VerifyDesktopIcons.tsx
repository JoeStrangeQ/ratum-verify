import diskIcon from '../styles/icons/disk.svg';
import docsIcon from '../styles/icons/docs.svg';
import folderIcon from '../styles/icons/folder.svg';
import noteIcon from '../styles/icons/note.svg';
import vaultSafeIcon from '../styles/icons/vault-safe.svg';
import { playSound } from '../lib/sound';

export type VerifyWindowId =
  | 'verify'
  | 'bugs'
  | 'index'
  | 'quantum'
  | 'feed'
  | 'benchmarks';

interface VerifyDesktopIconsProps {
  activeWindow: VerifyWindowId | null;
  openWindows: VerifyWindowId[];
  indexCount: number;
  bugCount: number;
  quantumCount: number;
  feedCount: number;
  onOpenWindow: (id: VerifyWindowId) => void;
}

const ICONS: {
  id: VerifyWindowId;
  label: string;
  src: string;
  title: string;
}[] = [
  {
    id: 'verify',
    label: 'Verify',
    src: vaultSafeIcon,
    title: 'Audit Any Solana Program ID, Local .so & CLI',
  },
  {
    id: 'bugs',
    label: 'Bug Loop',
    src: docsIcon,
    title: 'Segmented Program & Compiler Bugs Caught by Ratum',
  },
  {
    id: 'index',
    label: 'Index',
    src: diskIcon,
    title: 'Auto-Updated Live Mainnet Program Scoreboard',
  },
  {
    id: 'quantum',
    label: 'Quantum',
    src: noteIcon,
    title: 'Solana Projects Ranked by Quantum Readiness',
  },
  {
    id: 'feed',
    label: 'PQC Feed',
    src: noteIcon,
    title: 'Auto-Updated Feed of Solana PQC & Prover Repos',
  },
  {
    id: 'benchmarks',
    label: 'Benchmarks',
    src: folderIcon,
    title: '1-Bar-Per-Prover CU & ELF Graphs + Side-by-Side Compare',
  },
];

export function VerifyDesktopIcons({
  activeWindow,
  openWindows,
  indexCount,
  bugCount,
  quantumCount,
  feedCount,
  onOpenWindow,
}: VerifyDesktopIconsProps) {
  const iconClass = (id: VerifyWindowId) => {
    if (activeWindow === id) return 'desktop-icon is-active';
    if (openWindows.includes(id)) return 'desktop-icon is-open';
    return 'desktop-icon';
  };

  return (
    <div className="desktop-icons-dock" aria-label="Desktop icons">
      <aside className="desktop-icon-col desktop-system-column" aria-label="Desktop">
        {ICONS.map((ic) => {
          const suffix =
            ic.id === 'bugs'
              ? ` (${bugCount})`
              : ic.id === 'index'
                ? ` (${indexCount})`
                : ic.id === 'quantum'
                  ? ` (${quantumCount})`
                : ic.id === 'feed'
                  ? ` (${feedCount})`
                  : '';
          return (
            <button
              key={ic.id}
              type="button"
              className={iconClass(ic.id)}
              title={ic.title}
              onClick={() => {
                playSound('click');
                onOpenWindow(ic.id);
              }}
            >
              <img src={ic.src} alt="" draggable={false} />
              <span>{ic.label}{suffix}</span>
            </button>
          );
        })}
      </aside>
    </div>
  );
}
