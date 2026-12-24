'use client';

import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { updateSettings, useSettings } from '@/lib/settings';
import { playSound, unlockSound } from '@/lib/sound';
import { Modal } from './Modal';

interface SwitchProps {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function Switch({ label, hint, checked, onChange }: SwitchProps) {
  return (
    <label className="flex min-h-16 cursor-pointer items-center justify-between gap-4 py-2">
      <span>
        <span className="block font-semibold">{label}</span>
        <span className="text-sm text-muted">{hint}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        className="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

/** Toca uma amostra, para a pessoa ouvir o volume escolhido. */
function preview() {
  unlockSound();
  playSound('win');
}

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { sound, volume, effects } = useSettings();
  return (
    <Modal title="Ajustes" onClose={onClose}>
      <div className="divide-y divide-line">
        <div>
          <Switch
            label="Sons"
            hint="Movimentos, combates e fim de partida"
            checked={sound}
            onChange={(checked) => {
              updateSettings({ sound: checked });
              if (checked) preview();
            }}
          />
          <label className={`flex min-h-14 items-center gap-4 pb-3 ${sound ? '' : 'opacity-50'}`}>
            Volume
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={volume}
              disabled={!sound}
              className="h-11 min-w-0 flex-1 accent-blue-team"
              onChange={(event) => updateSettings({ volume: Number(event.target.value) })}
              onPointerUp={preview}
              onKeyUp={preview}
            />
            <span className="w-12 text-right tabular-nums">{volume}%</span>
          </label>
        </div>
        <Switch
          label="Efeitos"
          hint="Faíscas, explosão e tremor de tela"
          checked={effects}
          onChange={(checked) => updateSettings({ effects: checked })}
        />
        <div className="flex min-h-16 items-center justify-between gap-4 py-2">
          <div>
            <p className="font-semibold">Tema claro ou escuro</p>
            <p className="text-sm text-muted">Começa igual ao do seu aparelho</p>
          </div>
          <ThemeToggle />
        </div>
      </div>
    </Modal>
  );
}
