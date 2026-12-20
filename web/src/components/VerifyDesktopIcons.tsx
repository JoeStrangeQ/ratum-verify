import diskIcon from '../styles/icons/disk.svg';
import docsIcon from '../styles/icons/docs.svg';
import folderIcon from '../styles/icons/folder.svg';
import noteIcon from '../styles/icons/note.svg';
import agentIcon from '../styles/icons/agent-terminal.svg';
import vaultSafeIcon from '../styles/icons/vault-safe.svg';
import { playSound } from '../lib/sound';

export type VerifyWindowId =
  | 'inspector'
  | 'index'
  | 'compare'
  | 'provers'
  | 'skill'
  | 'trust';

interface VerifyDesktopIconsProps {
  activeWindow: VerifyWindowId | null;
  openWindows: VerifyWindowId[];
  compareCount: number;
  indexCount: number;
  onOpenWindow: (id: VerifyWindowId) => void;
}

const ICONS: {
  id: VerifyWindowId;
  label: string;
  src: string;
  title: string;
}[] = [
  {
    id: 'inspector',
    label: 'Inspector',
    src: vaultSafeIcon,
    title: 'Live Solana sBPF ELF, Immutability & PQC Auditor',
  },
  {
    id: 'index',
    label: 'Index',
    src: diskIcon,
    title: 'Live Mainnet Program Index (28 Programs)',
  },
  {
    id: 'compare',
    label: 'Compare',
    src: folderIcon,
    title: 'Side-by-Side Binary, Syscall & PQC Comparison',
  },
  {
    id: 'provers',
    label: 'Provers',
    src: docsIcon,
    title: 'Lean 4, AnTT/Rattle, Rootbit, CRUST, trjitt, Vector & Kernels',
  },
  {
    id: 'skill',
    label: 'SKILL.md',
    src: agentIcon,
    title: 'CLI, CI Workflow & AI Agent Skill',
  },
  {
    id: 'trust',
    label: 'README.txt',
    src: noteIcon,
    title: 'Trust Boundaries & Verification Scope',
  },
];

export function VerifyDesktopIcons({
  activeWindow,
  openWindows,
  compareCount,
  indexCount,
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
