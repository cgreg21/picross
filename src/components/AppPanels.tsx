import React, { useState } from 'react';
import { Difficulty, GridSize } from '../utils/picross';
import {
  CampaignBoostId,
  CampaignClassId,
  CampaignProfile,
  CampaignRelicId,
  CampaignRunState,
  CAMPAIGN_BOOST_COSTS,
  CAMPAIGN_RELIC_COSTS,
  PlayerStats,
} from '../utils/storage';
import { formatDuration } from './GameModals';
import {
  PixelChaliceIcon,
  PixelCheckScrollIcon,
  PixelHammerIcon,
  PixelResetIcon,
  PixelShieldIcon,
  PixelSpeakerIcon,
} from './PixelIcons';

const imageAsset = (filename: string) =>
  `${import.meta.env.BASE_URL}src/assets/images/${filename}`;

export const PIXEL_ASSETS = {
  sanctum: imageAsset('dwarf_forge_banner_1796726447154.png'),
  crest: imageAsset('dwarf_crest_1796726448667.png'),
  pickaxe: imageAsset('dwarf_pickaxe_1796726448962.png'),
  blade: imageAsset('dwarf_double_axe_1796726449195.png'),
  dragon: imageAsset('dwarf_king_crown_1796726467742.png'),
  vault: imageAsset('dwarf_vault_banner_1796726447952.png'),
  skirmish: imageAsset('dwarf_ore_cart_1796726467846.png'),
  quest: imageAsset('dwarf_anvil_hammer_1796726467682.png'),
  dungeon: imageAsset('dwarf_mountain_gate_1796726467929.png'),
  citadel: imageAsset('dwarf_citadel_hall_1796726487267.png'),
  chest: imageAsset('dwarf_strongbox_1796726469031.png'),
  grimoire: imageAsset('dwarf_codex_banner_1796726449010.png'),
  shield: imageAsset('dwarf_round_shield_1796726468815.png'),
  scroll: imageAsset('dwarf_rune_tablet_1796726486579.png'),
  chime: imageAsset('dwarf_war_horn_1796726486050.png'),
  trophy: imageAsset('dwarf_golden_tankard_1796726486135.png'),
  flame: imageAsset('dwarf_forge_brazier_1796726487651.png'),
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
    sprite: PIXEL_ASSETS.pickaxe,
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
        className="dwarf-forge-cta relative w-full min-h-[64px] px-3 py-2 inline-flex items-center justify-center gap-2.5 text-sm font-bold text-[#451A03] nine-slice-btn-gold whitespace-nowrap"
      >
        <span className="dwarf-forge-cta__corners" aria-hidden="true" />
        <span className="dwarf-forge-cta__spark" aria-hidden="true">
          <PixelSprite
            src={PIXEL_ASSETS.quest}
            alt=""
            className="dwarf-icon-sprite w-6 h-6 shrink-0"
          />
        </span>
        <span className="relative z-10 flex min-w-0 flex-col items-center leading-tight">
          <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#5B230C]">
            Appel de la forge
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-[#451A03]">
            Forger {selectedSize}×{selectedSize} ·{' '}
            {DIFFICULTY_OPTIONS.find((d) => d.value === selectedDifficulty)?.label}
          </span>
        </span>
        <span className="dwarf-forge-cta__spark" aria-hidden="true">
          <PixelSprite
            src={PIXEL_ASSETS.flame}
            alt=""
            className="dwarf-icon-sprite w-5 h-5 shrink-0"
          />
        </span>
      </button>
    </div>
  );
};

const CAMPAIGN_CLASSES: Array<{
  id: CampaignClassId;
  title: string;
  bonus: string;
  sprite: string;
}> = [
  {
    id: 'prospector',
    title: 'Prospecteur',
    bonus: '+20 % de pièces par étage',
    sprite: PIXEL_ASSETS.pickaxe,
  },
  {
    id: 'warden',
    title: 'Gardien',
    bonus: 'Une vigueur supplémentaire',
    sprite: PIXEL_ASSETS.shield,
  },
  {
    id: 'runecaster',
    title: 'Runomancien',
    bonus: 'Une rune-indice par étage',
    sprite: PIXEL_ASSETS.scroll,
  },
];

const CAMPAIGN_RELICS: Array<{
  id: CampaignRelicId;
  title: string;
  bonus: string;
  cost: number;
  sprite: string;
}> = [
  {
    id: 'mithril-pickaxe',
    title: 'Pioche de mithril',
    bonus: '+20 % de pièces',
    cost: CAMPAIGN_RELIC_COSTS['mithril-pickaxe'],
    sprite: PIXEL_ASSETS.pickaxe,
  },
  {
    id: 'rune-compass',
    title: 'Boussole runique',
    bonus: 'Boutique 20 % moins chère',
    cost: CAMPAIGN_RELIC_COSTS['rune-compass'],
    sprite: PIXEL_ASSETS.scroll,
  },
  {
    id: 'ember-heart',
    title: 'Cœur de braise',
    bonus: 'Une vigueur supplémentaire au départ',
    cost: CAMPAIGN_RELIC_COSTS['ember-heart'],
    sprite: PIXEL_ASSETS.flame,
  },
];

const CAMPAIGN_BOOSTS: Array<{
  id: CampaignBoostId;
  title: string;
  description: string;
  cost: number;
  sprite: string;
}> = [
  {
    id: 'rune-hint',
    title: 'Rune de clairvoyance',
    description: 'Révèle une case sûre',
    cost: CAMPAIGN_BOOST_COSTS['rune-hint'],
    sprite: PIXEL_ASSETS.scroll,
  },
  {
    id: 'iron-ward',
    title: 'Garde de fer',
    description: 'Bloque une erreur',
    cost: CAMPAIGN_BOOST_COSTS['iron-ward'],
    sprite: PIXEL_ASSETS.shield,
  },
  {
    id: 'lucky-ore',
    title: 'Poussière porte-bonheur',
    description: '+50 % au prochain butin',
    cost: CAMPAIGN_BOOST_COSTS['lucky-ore'],
    sprite: PIXEL_ASSETS.chest,
  },
];

interface CampaignPanelProps {
  profile: CampaignProfile;
  run: CampaignRunState | null;
  onStartRun: () => void;
  onContinueRun: () => void;
  onAbandonRun: () => void;
  onSelectClass: (classId: CampaignClassId) => void;
  onBuyBoost: (boostId: CampaignBoostId) => void;
  onBuyRelic: (relicId: CampaignRelicId) => void;
  onEquipRelic: (relicId: CampaignRelicId) => void;
}

export const CampaignPanel: React.FC<CampaignPanelProps> = ({
  profile,
  run,
  onStartRun,
  onContinueRun,
  onAbandonRun,
  onSelectClass,
  onBuyBoost,
  onBuyRelic,
  onEquipRelic,
}) => {
  const discount = profile.equippedRelic === 'rune-compass' ? 0.8 : 1;
  const canBuyBoosts = run !== null && run.betweenFloors;
  const canManageRelics = run === null || run.betweenFloors;
  const mapStart =
    Math.floor((Math.max(1, run?.floor ?? profile.bestFloor) - 1) / 10) * 10 +
    1;

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden nine-slice-panel">
        <div className="h-28 w-full">
          <PixelSprite
            src={PIXEL_ASSETS.citadel}
            alt="Citadelle naine au cœur de la montagne"
            className="w-full h-full"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B0E14]/95 via-[#0B0E14]/50 to-transparent"
        />
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#FDE68A]">
              Expédition du Mont
            </h2>
            <p className="text-xs text-[#CBD5E1]">
              Boss tous les cinq étages
            </p>
          </div>
          <div className="flex items-center gap-1.5 font-mono font-bold text-[#FDE68A]">
            <PixelSprite
              src={PIXEL_ASSETS.trophy}
              alt=""
              className="w-6 h-6"
            />
            {profile.gold}
          </div>
        </div>
        <div
          aria-hidden="true"
          className="relative z-10 h-1.5 w-full dwarf-frieze-strip"
        />
      </div>

      <div className="relative p-3 nine-slice-panel space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#F1F5F9]">Carte des galeries</h3>
          <span className="text-xs font-mono text-[#A7A19A]">
            {profile.bossSigils} sceaux de boss
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5" aria-label="Progression des étages">
          {Array.from({ length: 10 }, (_, index) => {
            const floor = mapStart + index;
            const boss = floor % 5 === 0;
            const current = run?.floor === floor;
            const cleared = floor < profile.bestFloor;
            return (
              <div
                key={floor}
                aria-current={current ? 'step' : undefined}
                aria-label={`Étage ${floor}${boss ? ', boss' : ''}${cleared ? ', terminé' : ''}`}
                className={`min-h-10 flex flex-col items-center justify-center border text-xs font-mono font-bold ${
                  current
                    ? 'border-[#FBBF24] bg-[#F59E0B]/20 text-[#FDE68A] shadow-[0_0_10px_rgba(245,158,11,0.24)]'
                    : cleared
                      ? 'border-[#34D399]/50 bg-[#10B981]/10 text-[#6EE7B7]'
                      : 'border-[#64748B]/35 bg-[#10141D] text-[#94A3B8]'
                }`}
              >
                <span>{boss ? 'B' : floor}</span>
                {boss && <span className="text-[8px] uppercase tracking-wide">Boss</span>}
              </div>
            );
          })}
        </div>
        {run && (
          <>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#CBD5E1]">
                {run.betweenFloors
                  ? `Prochain étage ${run.floor}`
                  : `Étage ${run.floor}`}
              </span>
              {run.floor % 5 === 0 && (
                <span className="text-[#F87171] font-bold uppercase tracking-wider">
                  Boss
                </span>
              )}
              <span className="ml-auto text-[#FCA5A5]">
                {Array.from({ length: run.maxHearts }, (_, index) =>
                  index < run.hearts ? '♥' : '·'
                ).join(' ')}
              </span>
            </div>
            {!run.betweenFloors && (
              <p className="text-[10px] text-[#94A3B8]">
                Chaque coup à faux coûte une vigueur; les protections s’appliquent avant la perte.
              </p>
            )}
          </>
        )}
        <button
          type="button"
          onClick={run ? onContinueRun : onStartRun}
          className="w-full min-h-11 px-3 py-2 flex items-center justify-center gap-2 text-sm font-bold text-[#451A03] nine-slice-btn-gold"
        >
          <PixelSprite
            src={run?.betweenFloors ? PIXEL_ASSETS.dungeon : PIXEL_ASSETS.quest}
            alt=""
            className="w-5 h-5"
          />
          {run
            ? run.betweenFloors
              ? `Descendre à l’étage ${run.floor}`
              : `Reprendre l’étage ${run.floor}`
            : 'Lancer une expédition'}
        </button>
        {run && (
          <button
            type="button"
            onClick={onAbandonRun}
            className="w-full min-h-9 text-xs text-[#94A3B8] hover:text-[#F87171]"
          >
            Abandonner la run
          </button>
        )}
      </div>

      <div className="relative p-3 nine-slice-panel space-y-2">
        <h3 className="text-sm font-bold text-[#F1F5F9]">Choisir son clan</h3>
        {CAMPAIGN_CLASSES.map((heroClass) => (
          <button
            key={heroClass.id}
            type="button"
            onClick={() => onSelectClass(heroClass.id)}
            disabled={run !== null}
            aria-pressed={profile.selectedClass === heroClass.id}
            className={`w-full min-h-14 p-2 flex items-center gap-2 text-left border ${
              profile.selectedClass === heroClass.id
                ? 'border-[#FBBF24] bg-[#F59E0B]/10'
                : 'border-[#64748B]/30 bg-[#10141D]'
            } ${run ? 'opacity-65 cursor-not-allowed' : 'hover:border-[#FBBF24]/60'}`}
          >
            <PixelSprite
              src={heroClass.sprite}
              alt=""
              className="w-8 h-8 shrink-0"
            />
            <span className="min-w-0">
              <span className="block text-xs font-bold text-[#FDE68A]">
                {heroClass.title}
              </span>
              <span className="block text-[10px] text-[#94A3B8]">
                {heroClass.bonus}
              </span>
            </span>
          </button>
        ))}
      </div>

      <div className="relative p-3 nine-slice-panel space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#F1F5F9]">Boutique du clan</h3>
          {profile.equippedRelic && (
            <span className="text-[10px] text-[#FDE68A]">Relique équipée</span>
          )}
        </div>
        <p className="text-[10px] text-[#94A3B8]">
          Les reliques restent acquises. Équipez-les entre les étages; les boosts sont temporaires.
        </p>
        <div className="space-y-1.5">
          {CAMPAIGN_RELICS.map((relic) => {
            const owned = profile.ownedRelics.includes(relic.id);
            const equipped = profile.equippedRelic === relic.id;
            const disabled =
              !canManageRelics || (!owned && profile.gold < relic.cost);
            return (
              <div
                key={relic.id}
                className="min-h-14 p-2 flex items-center gap-2 bg-[#10141D] border border-[#64748B]/25"
              >
                <PixelSprite
                  src={relic.sprite}
                  alt=""
                  className="w-7 h-7 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#E2E8F0]">
                    {relic.title}
                  </div>
                  <div className="text-[10px] text-[#94A3B8]">{relic.bonus}</div>
                </div>
                <button
                  type="button"
                  disabled={disabled || equipped}
                  onClick={() =>
                    owned ? onEquipRelic(relic.id) : onBuyRelic(relic.id)
                  }
                  className="min-h-8 px-2 text-[10px] font-bold text-[#FDE68A] nine-slice-btn-iron disabled:opacity-45"
                >
                  {equipped ? 'Équipée' : owned ? 'Équiper' : `${relic.cost} or`}
                </button>
              </div>
            );
          })}
        </div>
        <div className="pt-2 border-t border-[#64748B]/25 space-y-1.5">
          {CAMPAIGN_BOOSTS.map((boost) => {
            const cost = Math.ceil(boost.cost * discount);
            const disabled = !canBuyBoosts || profile.gold < cost;
            const count =
              boost.id === 'rune-hint'
                ? run?.freeHints ?? 0
                : boost.id === 'iron-ward'
                  ? run?.wardCharges ?? 0
                  : run && run.rewardMultiplier > 1
                    ? `×${run.rewardMultiplier.toFixed(1)}`
                    : 0;
            return (
              <button
                key={boost.id}
                type="button"
                disabled={disabled}
                onClick={() => onBuyBoost(boost.id)}
                className="w-full min-h-12 p-2 flex items-center gap-2 text-left bg-[#171B23] border border-[#80603A]/50 disabled:opacity-45"
              >
                <PixelSprite
                  src={boost.sprite}
                  alt=""
                  className="w-7 h-7 shrink-0"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold text-[#FDE68A]">
                    {boost.title}
                  </span>
                  <span className="block text-[10px] text-[#94A3B8]">
                    {boost.description}
                  </span>
                </span>
                <span className="text-right font-mono text-[10px] text-[#FBBF24]">
                  {count}
                  <span className="block text-[#CBD5E1]">{cost} or</span>
                </span>
              </button>
            );
          })}
        </div>
        {run && !canManageRelics && (
          <p className="text-[10px] text-[#64748B]">
            La boutique est fermée pendant un étage.
          </p>
        )}
        {!canBuyBoosts && (
          <p className="text-[10px] text-[#64748B]">
            Termine l’étage pour accéder aux boosts temporaires.
          </p>
        )}
      </div>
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
          <PixelSprite
            src={PIXEL_ASSETS.trophy}
            alt=""
            className="dwarf-icon-sprite w-5 h-5 shrink-0"
          />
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
  musicEnabled: boolean;
  musicVolume: number;
  onToggleAutoCheck: () => void;
  onToggleAutoCross: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onMusicVolumeChange: (volume: number) => void;
}

export const SettingsRulesPanel: React.FC<SettingsRulesPanelProps> = ({
  autoCheck,
  autoCrossCompleted,
  soundEnabled,
  musicEnabled,
  musicVolume,
  onToggleAutoCheck,
  onToggleAutoCross,
  onToggleSound,
  onToggleMusic,
  onMusicVolumeChange,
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
                Effets sonores
              </div>
              <div className="text-xs text-[#94A3B8]">
                Bruitages de la forge et des actions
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

        <div className="border-t border-[#64748B]/20 px-3 py-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#F1F5F9]">Musique de fond</div>
              <div className="text-xs text-[#94A3B8]">The Old Tower Inn · lecture en boucle</div>
            </div>
            <button
              type="button"
              onClick={onToggleMusic}
              aria-pressed={musicEnabled}
              aria-label={musicEnabled ? 'Désactiver la musique' : 'Activer la musique'}
              className={`w-11 h-6 p-0.5 transition-colors shrink-0 ${musicEnabled ? 'bg-[#F59E0B]' : 'bg-[#1E2636]'}`}
            >
              <span className={`block w-5 h-5 bg-[#0B0E14] transition-transform ${musicEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>
          <label className="flex items-center gap-3 text-xs text-[#CBD5E1]">
            <span className="shrink-0">Volume</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={musicVolume}
              onChange={(event) => onMusicVolumeChange(Number(event.currentTarget.value))}
              disabled={!musicEnabled}
              aria-label="Volume de la musique de fond"
              className="w-full accent-[#F59E0B] disabled:opacity-40"
            />
            <span className="w-9 text-right tabular-nums">{Math.round(musicVolume * 100)}%</span>
          </label>
        </div>
      </div>

      <div className="relative p-3 sm:p-4 space-y-3 text-sm text-[#CBD5E1] leading-relaxed nine-slice-panel">
        <div className="flex items-center gap-2 text-[#FDE68A] font-semibold">
          <PixelSprite
            src={PIXEL_ASSETS.scroll}
            alt=""
            className="dwarf-icon-sprite w-5 h-5 shrink-0"
          />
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
