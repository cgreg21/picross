import React, { useState } from 'react';
import { Difficulty, GridSize } from '../utils/picross';
import { PlayerStats } from '../utils/storage';
import { formatDuration } from './GameModals';
import {
  PixelBookIcon,
  PixelChaliceIcon,
  PixelCheckScrollIcon,
  PixelHammerIcon,
  PixelResetIcon,
  PixelShieldIcon,
  PixelSpeakerIcon,
} from './PixelIcons';

export const PIXEL_ASSETS = {
  sanctum: '/src/assets/images/dwarf_forge_banner_1796726447154.png',
  crest: '/src/assets/images/dwarf_crest_1796726448667.png',
  vial: '/src/assets/images/dwarf_pickaxe_1796726448962.png',
  blade: '/src/assets/images/dwarf_double_axe_1796726449195.png',
  dragon: '/src/assets/images/dwarf_king_crown_1796726467742.png',
  vault: '/src/assets/images/dwarf_vault_banner_1796726447952.png',
  skirmish: '/src/assets/images/dwarf_ore_cart_1796726467846.png',
  quest: '/src/assets/images/dwarf_anvil_hammer_1796726467682.png',
  dungeon: '/src/assets/images/dwarf_mountain_gate_1796726467929.png',
  citadel: '/src/assets/images/dwarf_citadel_hall_1796726487267.png',
  chest: '/src/assets/images/dwarf_strongbox_1796726469031.png',
  grimoire: '/src/assets/images/dwarf_codex_banner_1796726449010.png',
  shield: '/src/assets/images/dwarf_round_shield_1796726468815.png',
  scroll: '/src/assets/images/dwarf_rune_tablet_1796726486579.png',
  chime: '/src/assets/images/dwarf_war_horn_1796726486050.png',
  trophy: '/src/assets/images/dwarf_golden_tankard_1796726486135.png',
  flame: '/src/assets/images/dwarf_forge_brazier_1796726487651.png',
} as const;

interface PixelSpriteProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: React.ReactNode;
}

export const PixelSprite: React.FC<PixelSpriteProps> = ({
  src,
  alt,
  className = '',
  fallbackIcon,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#182030] text-[#FBBF24] ${className}`}
        aria-label={alt}
      >
        {fallbackIcon ?? <PixelHammerIcon className="w-5 h-5" />}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`pixelated object-cover ${className}`}
    />
  );
};

const SIZE_OPTIONS: Array<{
  size: GridSize;
  label: string;
  subtitle: string;
  sprite: string;
}> = [
  {
    size: 5,
    label: '5×5',
    subtitle: 'Galerie',
    sprite: PIXEL_ASSETS.skirmish,
  },
  {
    size: 10,
    label: '10×10',
    subtitle: 'Forge',
    sprite: PIXEL_ASSETS.quest,
  },
  {
    size: 15,
    label: '15×15',
    subtitle: 'Bastion',
    sprite: PIXEL_ASSETS.dungeon,
  },
  {
    size: 20,
    label: '20×20',
    subtitle: 'Citadelle',
    sprite: PIXEL_ASSETS.citadel,
  },
];

const DIFFICULTY_OPTIONS: Array<{
  value: Difficulty;
  label: string;
  desc: string;
  sprite: string;
}> = [
  {
    value: 'facile',
    label: 'Mineur',
    desc: "Filons d'or francs et déduction directe",
    sprite: PIXEL_ASSETS.vial,
  },
  {
    value: 'moyen',
    label: 'Forgeron',
    desc: "Logique croisée sur l'enclume",
    sprite: PIXEL_ASSETS.blade,
  },
  {
    value: 'difficile',
    label: 'Roi Nain',
    desc: 'Runes anciennes et taille profonde',
    sprite: PIXEL_ASSETS.dragon,
  },
];

interface GeneratorPanelProps {
  selectedSize: GridSize;
  selectedDifficulty: Difficulty;
  onSelectSize: (size: GridSize) => void;
  onSelectDifficulty: (diff: Difficulty) => void;
  onGenerate: () => void;
  compact?: boolean;
}

export const GeneratorPanel: React.FC<GeneratorPanelProps> = ({
  selectedSize,
  selectedDifficulty,
  onSelectSize,
  onSelectDifficulty,
  onGenerate,
  compact = false,
}) => {
  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      {/* Dwarven Great Forge Banner */}
      <div className="relative overflow-hidden nine-slice-panel">
        <div className={compact ? 'h-24 w-full' : 'h-32 sm:h-36 w-full'}>
          <PixelSprite
            src={PIXEL_ASSETS.sanctum}
            alt="Grande forge souterraine des Nains en pixel-art"
            className="w-full h-full"
          />
        </div>
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0B0E14]/95 via-[#0B0E14]/45 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-3">
          <div>
            <div className="font-display text-lg font-bold text-[#FDE68A] leading-tight">
              Grande Forge Naine
            </div>
            <div className="text-xs text-[#CBD5E1]">
              Stèle unique taillée dans le roc
            </div>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="relative z-10 h-1.5 w-full dwarf-frieze-strip"
        />
      </div>

      <div>
        <h2 className="text-xs font-semibold text-[#94A3B8] mb-2">
          Format de la galerie
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {SIZE_OPTIONS.map((opt) => {
            const active = selectedSize === opt.size;
            return (
              <button
                key={opt.size}
                type="button"
                onClick={() => onSelectSize(opt.size)}
                className={`relative min-h-[56px] px-2 py-1.5 text-left transition-all active:translate-y-[1px] flex items-center gap-2 ${
                  active
                    ? 'nine-slice-btn-active text-[#FDE68A]'
                    : 'nine-slice-btn-iron text-[#E2E8F0] opacity-85 hover:opacity-100'
                }`}
              >
                <div className="w-8 h-8 overflow-hidden bg-[#10141D] shrink-0">
                  <PixelSprite
                    src={opt.sprite}
                    alt={opt.subtitle}
                    className="w-full h-full scale-110"
                  />
                </div>
                <div className="min-w-0">
                  <div className="font-mono tabular-nums text-sm font-bold leading-tight">
                    {opt.label}
                  </div>
                  <div
                    className={`text-xs mt-0.5 truncate ${
                      active ? 'text-[#FCD34D]/90' : 'text-[#94A3B8]'
                    }`}
                  >
                    {opt.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="text-xs font-semibold text-[#94A3B8] mb-2">
          Rang de maîtrise
        </h2>
        <div className="space-y-2">
          {DIFFICULTY_OPTIONS.map((opt) => {
            const active = selectedDifficulty === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSelectDifficulty(opt.value)}
                className={`relative w-full min-h-[56px] px-2.5 py-1.5 text-left transition-all active:translate-y-[1px] flex items-center justify-between gap-2.5 ${
                  active
                    ? 'nine-slice-btn-active text-[#F1F5F9]'
                    : 'nine-slice-btn-iron text-[#E2E8F0] opacity-85 hover:opacity-100'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 overflow-hidden bg-[#10141D] shrink-0">
                    <PixelSprite
                      src={opt.sprite}
                      alt={opt.label}
                      className="w-full h-full scale-110"
                    />
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-bold ${
                        active ? 'text-[#FDE68A]' : 'text-[#F1F5F9]'
                      }`}
                    >
                      {opt.label}
                    </div>
                    {!compact && (
                      <div className="text-xs text-[#94A3B8] mt-0.5 truncate">
                        {opt.desc}
                      </div>
                    )}
                  </div>
                </div>
                <span
                  className={`w-3.5 h-3.5 flex items-center justify-center shrink-0 ${
                    active ? 'bg-[#FBBF24]/25' : 'bg-[#10141D]'
                  }`}
                >
                  {active && <span className="w-1.5 h-1.5 bg-[#FBBF24]" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={onGenerate}
        className="relative w-full min-h-[48px] px-3 py-2 inline-flex items-center justify-center gap-2 text-sm font-bold text-[#0B0E14] hover:brightness-105 active:translate-y-[1px] nine-slice-btn-gold transition-all whitespace-nowrap"
      >
        <PixelHammerIcon className="w-4 h-4 shrink-0" />
        Forger {selectedSize}×{selectedSize} ·{' '}
        {DIFFICULTY_OPTIONS.find((d) => d.value === selectedDifficulty)?.label}
      </button>
    </div>
  );
};

interface StatsPanelProps {
  stats: PlayerStats;
  onResetStats: () => void;
}

const SIZES: GridSize[] = [5, 10, 15, 20];
const DIFFS: Array<{ value: Difficulty; label: string }> = [
  { value: 'facile', label: 'Mineur' },
  { value: 'moyen', label: 'Forgeron' },
  { value: 'difficile', label: 'Roi Nain' },
];

export const StatsPanel: React.FC<StatsPanelProps> = ({
  stats,
  onResetStats,
}) => {
  return (
    <div className="space-y-4">
      {/* Dwarven Treasure Vault Banner */}
      <div className="relative overflow-hidden nine-slice-panel">
        <div className="h-28 w-full">
          <PixelSprite
            src={PIXEL_ASSETS.vault}
            alt="Salle du trésor nain sous la montagne en pixel-art"
            className="w-full h-full"
          />
        </div>
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0B0E14]/95 via-[#0B0E14]/45 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center gap-3">
          <div className="w-11 h-11 overflow-hidden bg-[#10141D] shrink-0">
            <PixelSprite
              src={PIXEL_ASSETS.chest}
              alt="Coffre runique des Nains"
              className="w-full h-full scale-105"
            />
          </div>
          <div>
            <div className="font-display text-lg font-bold text-[#FDE68A] leading-tight">
              Coffre de la Montagne
            </div>
            <div className="text-xs text-[#CBD5E1]">
              Butins et exploits des clans
            </div>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="relative z-10 h-1.5 w-full dwarf-frieze-strip"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="relative p-2.5 nine-slice-panel flex items-center gap-2.5">
          <div className="w-10 h-10 overflow-hidden bg-[#10141D] shrink-0">
            <PixelSprite
              src={PIXEL_ASSETS.trophy}
              alt="Chope dorée des Nains"
              fallbackIcon={<PixelChaliceIcon className="w-5 h-5" />}
              className="w-full h-full scale-110"
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#94A3B8] truncate">
              Stèles forgées
            </div>
            <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#FBBF24] mt-0.5 leading-none">
              {stats.totalSolved}
            </div>
          </div>
        </div>
        <div className="relative p-2.5 nine-slice-panel flex items-center gap-2.5">
          <div className="w-10 h-10 overflow-hidden bg-[#10141D] shrink-0">
            <PixelSprite
              src={PIXEL_ASSETS.flame}
              alt="Brasero de mithril"
              className="w-full h-full scale-110"
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#94A3B8] truncate">
              Flamme de forge
            </div>
            <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#34D399] mt-0.5 leading-none">
              {stats.currentStreak}
            </div>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden nine-slice-panel">
        <div className="px-4 py-3 flex items-center gap-2 bg-[#181F2D]">
          <PixelChaliceIcon className="w-4 h-4 text-[#FBBF24]" />
          <h3 className="text-sm font-semibold text-[#F1F5F9]">
            Prouesses des clans
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#10141D] text-xs text-[#94A3B8]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Format</th>
                {DIFFS.map((d) => (
                  <th key={d.value} className="py-2.5 px-3 font-medium">
                    {d.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SIZES.map((s) => (
                <tr key={s} className="even:bg-[#10141D]/45">
                  <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#F1F5F9]">
                    {s}×{s}
                  </td>
                  {DIFFS.map((d) => {
                    const best = stats.bestTimes[`${s}-${d.value}`];
                    return (
                      <td
                        key={d.value}
                        className="py-3 px-3 font-mono tabular-nums text-[#CBD5E1]"
                      >
                        {best !== undefined ? formatDuration(best) : '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {stats.recentHistory.length > 0 && (
        <div className="relative overflow-hidden nine-slice-panel">
          <div className="px-4 py-3 bg-[#181F2D]">
            <h3 className="text-sm font-semibold text-[#F1F5F9]">
              Expéditions récentes
            </h3>
          </div>
          <div>
            {stats.recentHistory.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between px-4 py-3 text-sm even:bg-[#10141D]/45"
              >
                <div className="font-medium text-[#E2E8F0]">
                  {item.size}×{item.size} ·{' '}
                  {DIFFS.find((d) => d.value === item.difficulty)?.label}
                </div>
                <div className="flex items-center gap-3 font-mono tabular-nums text-xs text-[#94A3B8]">
                  <span>{item.mistakes} err.</span>
                  <span className="text-sm font-semibold text-[#FBBF24]">
                    {formatDuration(item.seconds)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onResetStats}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 text-xs font-medium text-[#94A3B8] hover:text-[#F87171] transition-colors"
        >
          <PixelResetIcon className="w-3.5 h-3.5" />
          Effacer les annales
        </button>
      </div>
    </div>
  );
};

interface SettingsRulesPanelProps {
  autoCheck: boolean;
  autoCrossCompleted: boolean;
  soundEnabled: boolean;
  onToggleAutoCheck: () => void;
  onToggleAutoCross: () => void;
  onToggleSound: () => void;
}

export const SettingsRulesPanel: React.FC<SettingsRulesPanelProps> = ({
  autoCheck,
  autoCrossCompleted,
  soundEnabled,
  onToggleAutoCheck,
  onToggleAutoCross,
  onToggleSound,
}) => {
  return (
    <div className="space-y-4">
      {/* Dwarven Stonecutter Codex Banner */}
      <div className="relative overflow-hidden nine-slice-panel">
        <div className="h-28 w-full">
          <PixelSprite
            src={PIXEL_ASSETS.grimoire}
            alt="Établi nain avec tablette de runes et burin en pixel-art"
            className="w-full h-full"
          />
        </div>
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0B0E14]/95 via-[#0B0E14]/45 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute bottom-3.5 left-3.5 right-3.5">
          <div className="font-display text-lg font-bold text-[#FDE68A] leading-tight">
            Codex des Tailleurs
          </div>
          <div className="text-xs text-[#CBD5E1]">
            Lois de la forge et du burin
          </div>
        </div>
        <div
          aria-hidden="true"
          className="relative z-10 h-1.5 w-full dwarf-frieze-strip"
        />
      </div>

      <div className="relative overflow-hidden nine-slice-panel">
        <button
          type="button"
          onClick={onToggleAutoCheck}
          aria-pressed={autoCheck}
          className="w-full min-h-[58px] px-3 py-2.5 flex items-center justify-between gap-3 text-left active:bg-[#1B2232] transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 overflow-hidden bg-[#10141D] shrink-0">
              <PixelSprite
                src={PIXEL_ASSETS.shield}
                alt="Bouclier nain"
                fallbackIcon={<PixelShieldIcon className="w-5 h-5" />}
                className="w-full h-full scale-110"
              />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#F1F5F9]">
                Bouclier du clan
              </div>
              <div className="text-xs text-[#94A3B8]">
                Signale aussitôt les coups à faux
              </div>
            </div>
          </div>
          <span
            className={`w-11 h-6 p-0.5 transition-colors shrink-0 ${
              autoCheck ? 'bg-[#F59E0B]' : 'bg-[#1E2636]'
            }`}
          >
            <span
              className={`block w-5 h-5 bg-[#0B0E14] transition-transform ${
                autoCheck ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleAutoCross}
          aria-pressed={autoCrossCompleted}
          className="w-full min-h-[58px] px-3 py-2.5 bg-[#10141D]/45 flex items-center justify-between gap-3 text-left active:bg-[#1B2232] transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 overflow-hidden bg-[#10141D] shrink-0">
              <PixelSprite
                src={PIXEL_ASSETS.scroll}
                alt="Tablette runique et burin"
                fallbackIcon={<PixelCheckScrollIcon className="w-5 h-5" />}
                className="w-full h-full scale-110"
              />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#F1F5F9]">
                Burin automatique
              </div>
              <div className="text-xs text-[#94A3B8]">
                Marque les vides dès qu&apos;une ligne est forgée
              </div>
            </div>
          </div>
          <span
            className={`w-11 h-6 p-0.5 transition-colors shrink-0 ${
              autoCrossCompleted ? 'bg-[#F59E0B]' : 'bg-[#1E2636]'
            }`}
          >
            <span
              className={`block w-5 h-5 bg-[#0B0E14] transition-transform ${
                autoCrossCompleted ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          className="w-full min-h-[58px] px-3 py-2.5 flex items-center justify-between gap-3 text-left active:bg-[#1B2232] transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 overflow-hidden bg-[#10141D] shrink-0">
              <PixelSprite
                src={PIXEL_ASSETS.chime}
                alt="Cor de guerre nain"
                fallbackIcon={
                  <PixelSpeakerIcon
                    muted={!soundEnabled}
                    className="w-5 h-5"
                  />
                }
                className={`w-full h-full scale-110 transition-opacity ${
                  soundEnabled ? 'opacity-100' : 'opacity-40 grayscale'
                }`}
              />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#F1F5F9]">
                Cor des profondeurs
              </div>
              <div className="text-xs text-[#94A3B8]">
                Échos d&apos;enclume à chaque coup
              </div>
            </div>
          </div>
          <span
            className={`w-11 h-6 p-0.5 transition-colors shrink-0 ${
              soundEnabled ? 'bg-[#F59E0B]' : 'bg-[#1E2636]'
            }`}
          >
            <span
              className={`block w-5 h-5 bg-[#0B0E14] transition-transform ${
                soundEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      </div>

      <div className="relative p-3 sm:p-4 space-y-3 text-sm text-[#CBD5E1] leading-relaxed nine-slice-panel">
        <div className="flex items-center gap-2 text-[#FDE68A] font-semibold">
          <PixelBookIcon className="w-4 h-4 text-[#FBBF24]" />
          Loi des tailleurs de pierre
        </div>
        <p>
          Les runes gravées en marge indiquent les longueurs des lingots d&apos;or
          consécutifs, séparés par au moins une case de roche vide.
        </p>
        <p>
          Choisissez le marteau (remplir) ou le burin (barrer) puis glissez
          le long d&apos;une galerie : l&apos;axe reste verrouillé pour un coup net.
        </p>
      </div>
    </div>
  );
};
