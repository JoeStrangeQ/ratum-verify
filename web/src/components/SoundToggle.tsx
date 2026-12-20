import { useState } from 'react';
import { playSound, setSoundPreference, soundOn } from '../lib/sound';

export function SoundToggle() {
  const [on, setOn] = useState(soundOn);
  return (
    <button
      type="button"
      className="button outline sound-toggle"
      aria-pressed={on}
      aria-label={on ? 'Turn sound off' : 'Turn sound on'}
      title={on ? 'Sound on' : 'Sound off'}
      onClick={() => {
        const next = !on;
        setSoundPreference(next);
        setOn(next);
        if (next) playSound('click');
      }}
    >
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16">
        <path d="M2 6h3l4-4v12l-4-4H2z" />
        {on ? (
          <>
            <path className="wave" d="M11 5.5a3.5 3.5 0 0 1 0 5" />
            <path className="wave" d="M12.8 3.5a6.5 6.5 0 0 1 0 9" />
          </>
        ) : (
          <path className="wave" d="M11 6l4 4M15 6l-4 4" />
        )}
      </svg>
    </button>
  );
}
