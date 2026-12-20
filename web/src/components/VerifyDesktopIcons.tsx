import diskIcon from '../styles/icons/disk.svg';
import docsIcon from '../styles/icons/docs.svg';
import folderIcon from '../styles/icons/folder.svg';
import noteIcon from '../styles/icons/note.svg';
import agentIcon from '../styles/icons/agent-terminal.svg';
import vaultSafeIcon from '../styles/icons/vault-safe.svg';
import { playSound } from '../lib/sound';

export type VerifyWindowId =
  | 'provers'
  | 'feed'
  | 'index'
  | 'inspector'
  | 'compare'
  | 'skill';

interface VerifyDesktopIconsProps {
  activeWindow: VerifyWindowId | null;
  openWindows: VerifyWindowId[];
  compareCount: number;
  indexCount: number;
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
    id: 'provers',
    label: 'Bug Loop',
    src: docsIcon,
    title: 'Recursive Bug Loop, CU/ELF Graphs & Prover Matrix',
  },
  {
    id: 'feed',
    label: 'PQC Feed',
    src: noteIcon,
    title: 'Live Async Feed of Solana PQC & Prover Repos',
  },
  {
    id: 'index',
    label: 'Index',
    src: diskIcon,
    title: 'Live Mainnet Index (28 Programs)',
  },
  {
    id: 'inspector',
    label: 'Inspector',
    src: vaultSafeIcon,
    title: 'Audit Any Solana Program ID or Local .so',
  },
  {
    id: 'compare',
    label: 'Compare',
    src: folderIcon,
    title: 'Side-by-Side Binary & PQC Comparison',
  },
  {
    id: 'skill',
    label: 'SKILL.md',
    src: agentIcon,
    title: 'Minimal CLI & AI Agent Skill',
  },
];

export function VerifyDesktopIcons({
  activeWindow,
  openWindows,
  compareCount,
  indexCount,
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
            ic.id === 'compare' && compareCount > 0
              ? ` (${compareCount})`
              : ic.id === 'index'
                ? ` (${indexCount})`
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
