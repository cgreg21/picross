import React from 'react';
import { Difficulty, GridSize, PicrossPuzzle } from '../utils/picross';
import { CampaignReward, PlayerStats } from '../utils/storage';
import { PIXEL_ASSETS, PixelSprite } from './AppPanels';
import {
  PixelCrossIcon,
  PixelResetIcon,
  PixelZoomIcon,
} from './PixelIcons';

export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  facile: 'Mineur',
  moyen: 'Forgeron',
  difficile: 'Roi Nain',
};

function computeGrade(mistakes: number, hintsUsed: number): {
  grade: 'S' | 'A' | 'B';
  label: string;
  colorClass: string;
} {
  if (mistakes === 0 && hintsUsed === 0) {
    return { grade: 'S', label: 'Roi Nain', colorClass: 'text-[#FBBF24]' };
  }
  if (mistakes <= 2 && hintsUsed <= 1) {
    return { grade: 'A', label: 'Forgeron', colorClass: 'text-[#34D399]' };
  }
  return { grade: 'B', label: 'Mineur', colorClass: 'text-[#E2E8F0]' };
}

interface VictoryModalProps {
  puzzle: PicrossPuzzle;
  elapsedSeconds: number;
  mistakes: number;
  hintsUsed: number;
  bestTimeForCategory?: number;
  onReplaySame: () => void;
  onNewPuzzle: () => void;
  onCloseInspect: () => void;
  campaignReward?: CampaignReward | null;
  replayLabel?: string;
  nextLabel?: string;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  puzzle,
  elapsedSeconds,
  mistakes,
  hintsUsed,
  bestTimeForCategory,
  onReplaySame,
  onNewPuzzle,
  onCloseInspect,
  campaignReward,
  replayLabel = 'Rejouer',
  nextLabel = 'Suivante',
}) => {
  const isNewBest =
    bestTimeForCategory !== undefined && elapsedSeconds <= bestTimeForCategory;
  const accuracy = Math.max(
    0,
    Math.round(
      ((puzzle.totalFilled - mistakes) / Math.max(1, puzzle.totalFilled)) * 100
    )
  );
  const rank = computeGrade(mistakes, hintsUsed);

  return (
    <div
      className="dwarf-modal-enter fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div className="relative max-w-md w-full nine-slice-panel overflow-hidden">
        <div className="max-h-[86vh] overflow-y-auto">
        {/* Atmospheric Dwarven Great Forge Banner */}
        <div className="relative h-28 w-full bg-[#0B0E14]">
          <PixelSprite
            src={PIXEL_ASSETS.sanctum}
            alt="Grande forge souterraine des Nains en pixel-art"
            className="w-full h-full"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#141A26] via-[#141A26]/45 to-transparent"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={onCloseInspect}
            className="absolute top-3 right-3 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#E2E8F0] hover:text-white nine-slice-btn-iron transition-colors"
            aria-label="Fermer"
          >
            <PixelCrossIcon className="w-4 h-4" />
          </button>
        </div>
        <div
          aria-hidden="true"
          className="h-1.5 w-full dwarf-frieze-strip"
        />

        <div className="px-4 sm:px-5 pb-5 -mt-6 relative">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="dwarf-victory-relic w-14 h-14 overflow-hidden bg-[#0B0E14] shrink-0 shadow-lg">
                <PixelSprite
                  src={PIXEL_ASSETS.chest}
                  alt="Coffre runique des Nains en pixel-art"
                  className="w-full h-full scale-105"
                />
              </div>
              <div>
                <p className="text-xs font-medium text-[#34D399]">
                  {puzzle.size}×{puzzle.size} ·{' '}
                  {DIFFICULTY_LABELS[puzzle.difficulty]} · {puzzle.metrics.passes}{' '}
                  passes
                </p>
                <h2
                  id="victory-title"
                  className="text-2xl font-bold text-[#FDE68A] tracking-tight"
                >
                  Coffre des Nains
                </h2>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-[11px] text-[#94A3B8]">Rang</div>
              <div
                className={`font-display text-3xl font-bold leading-none ${rank.colorClass}`}
              >
                {rank.grade}
              </div>
              <div className="text-xs text-[#CBD5E1] mt-0.5">
                {rank.label}
              </div>
            </div>
          </div>

          {campaignReward && (
            <div className="mt-4 flex items-center justify-between gap-3 border border-[#FBBF24]/35 bg-[#F59E0B]/10 px-3 py-2 text-sm">
              <span className="font-bold text-[#FDE68A]">
                {campaignReward.boss
                  ? `Boss de l’étage ${campaignReward.floor} vaincu`
                  : `Étage ${campaignReward.floor} terminé`}
              </span>
              <span className="shrink-0 font-mono font-bold text-[#FDE68A]">
                +{campaignReward.gold} PO
                {campaignReward.bossSigils > 0 &&
                  ` · ${campaignReward.bossSigils} sceau`}
              </span>
            </div>
          )}

          {/* Completed Pixel Art Relic Preview */}
          <div className="my-5 flex justify-center">
            <div className="dwarf-relic-socket">
              <div
                className={`grid gap-px bg-[#1E2636] ${
                  puzzle.size === 5
                    ? 'grid-cols-5'
                    : puzzle.size === 10
                      ? 'grid-cols-10'
                      : puzzle.size === 15
                        ? 'grid-cols-15'
                        : 'grid-cols-20'
                }`}
              >
                {puzzle.solution.map((row, r) =>
                  row.map((filled, c) => (
                    <div
                      key={`${r}-${c}`}
                      className={`${
                        puzzle.size === 5
                          ? 'w-7 h-7'
                          : puzzle.size === 10
                            ? 'w-3.5 h-3.5'
                            : puzzle.size === 15
                              ? 'w-2.5 h-2.5'
                              : 'w-2 h-2'
                      } ${
                        filled
                          ? 'bg-[#F59E0B]'
                          : 'bg-[#10141D]'
                      }`}
                    />
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-2 py-3.5 px-2 dwarf-stat-plate text-center">
            <div>
              <div className="text-xs text-[#94A3B8] mb-1">Temps</div>
              <div className="font-mono tabular-nums text-base font-bold text-[#F1F5F9]">
                {formatDuration(elapsedSeconds)}
              </div>
              {isNewBest && (
                <div className="text-[11px] font-bold text-[#34D399] mt-0.5">
                  Record
                </div>
              )}
            </div>
            <div>
              <div className="text-xs text-[#94A3B8] mb-1">Précision</div>
              <div className="font-mono tabular-nums text-base font-bold text-[#FBBF24]">
                {accuracy}%
              </div>
            </div>
            <div>
              <div className="text-xs text-[#94A3B8] mb-1">Erreurs</div>
              <div className="font-mono tabular-nums text-base font-bold text-[#F1F5F9]">
                {mistakes}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#94A3B8] mb-1">Indices</div>
              <div className="font-mono tabular-nums text-base font-bold text-[#F1F5F9]">
                {hintsUsed}
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2">
            <button
              type="button"
              onClick={onCloseInspect}
              aria-label="Voir la grille"
              title="Voir"
              className="relative min-w-[48px] min-h-[48px] inline-flex items-center justify-center text-[#E2E8F0] hover:text-white nine-slice-btn-iron active:translate-y-[1px] transition-all shrink-0"
            >
              <PixelZoomIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onReplaySame}
              aria-label={replayLabel}
              title={replayLabel}
              className="relative min-w-[48px] min-h-[48px] inline-flex items-center justify-center text-[#E2E8F0] hover:text-white nine-slice-btn-iron active:translate-y-[1px] transition-all shrink-0"
            >
              <PixelResetIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onNewPuzzle}
              className="relative flex-1 min-h-[48px] inline-flex items-center justify-center px-4 py-2 text-sm font-bold text-[#0B0E14] hover:brightness-105 nine-slice-btn-gold active:translate-y-[1px] transition-all whitespace-nowrap"
            >
              {nextLabel}
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};

interface RunDefeatModalProps {
  floor: number;
  onReturn: () => void;
  onRestart: () => void;
}

export const RunDefeatModal: React.FC<RunDefeatModalProps> = ({
  floor,
  onReturn,
  onRestart,
}) => (
  <div
    className="dwarf-modal-enter fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="run-defeat-title"
  >
    <div className="max-w-sm w-full p-5 text-center nine-slice-panel">
      <PixelSprite
        src={PIXEL_ASSETS.dragon}
        alt="Couronne de chef nain"
        className="mx-auto mb-3 w-16 h-16"
      />
      <h2
        id="run-defeat-title"
        className="font-display text-xl font-bold text-[#FCA5A5]"
      >
        Expédition brisée
      </h2>
      <p className="mt-2 text-sm text-[#CBD5E1]">
        Les galeries de l’étage {floor} ont eu raison de vous. Vos pièces et
        sceaux restent acquis.
      </p>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onReturn}
          className="min-h-11 px-3 text-sm font-bold text-[#E2E8F0] nine-slice-btn-iron"
        >
          Retour à la carte
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="min-h-11 px-3 text-sm font-bold text-[#451A03] nine-slice-btn-gold"
        >
          Nouvelle run
        </button>
      </div>
    </div>
  </div>
);

interface RulesModalProps {
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ onClose }) => {
  return (
    <div
      className="dwarf-modal-enter fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-title"
    >
      <div className="relative max-w-lg w-full nine-slice-panel overflow-hidden">
        <div className="max-h-[86vh] overflow-y-auto">
        <div className="relative h-24 w-full bg-[#0B0E14]">
          <PixelSprite
            src={PIXEL_ASSETS.grimoire}
            alt="Établi nain avec tablette de runes en pixel-art"
            className="w-full h-full"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#141A26] via-[#141A26]/55 to-transparent"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#E2E8F0] hover:text-white nine-slice-btn-iron transition-colors"
            aria-label="Fermer"
          >
            <PixelCrossIcon className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 left-5 flex items-center gap-2.5">
            <PixelSprite
              src={PIXEL_ASSETS.scroll}
              alt=""
              className="dwarf-icon-sprite w-6 h-6 shrink-0"
            />
            <h2 id="rules-title" className="text-xl font-bold text-[#FDE68A]">
              Grimoire des Nains
            </h2>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="h-1.5 w-full dwarf-frieze-strip"
        />

        <div className="p-5 sm:p-6">
        <div className="space-y-4 text-sm text-[#CBD5E1] leading-relaxed">
          <div>
            <h3 className="font-semibold text-[#F1F5F9] mb-1">
              1. Lire les runes de pierre
            </h3>
            <p>
              Les chiffres gravés à gauche et au-dessus indiquent les longueurs
              des lingots d&apos;or consécutifs. Par exemple, « 3 2 » signifie
              un filon de 3 cases suivi d&apos;au moins une roche vide, puis un
              filon de 2 cases.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#F1F5F9] mb-1">
              2. Marteau et burin
            </h3>
            <p>
              Glissez le doigt ou la souris le long d&apos;une galerie : l&apos;axe
              reste verrouillé automatiquement. Utilisez le burin (×) pour
              marquer la roche certainement vide.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#F1F5F9] mb-1">
              3. Maîtrise de forge garantie
            </h3>
            <p>
              Chaque stèle est éprouvée par le solveur de la guilde : aucune
              supposition n&apos;est requise, même pour le rang Roi Nain.
            </p>
          </div>

          <div className="pt-2 text-xs text-[#94A3B8]">
            Raccourcis : X bascule Marteau/Burin · Ctrl+Z annule · H révèle un
            indice.
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="relative min-h-[44px] px-5 py-1.5 text-sm font-bold text-[#0B0E14] hover:brightness-105 nine-slice-btn-gold transition-colors"
          >
            Compris
          </button>
        </div>
        </div>
        </div>
      </div>
    </div>
  );
};

interface StatsModalProps {
  stats: PlayerStats;
  onResetStats: () => void;
  onClose: () => void;
}

const SIZES: GridSize[] = [5, 10, 15, 20];
const DIFFS: Difficulty[] = ['facile', 'moyen', 'difficile'];

export const StatsModal: React.FC<StatsModalProps> = ({
  stats,
  onResetStats,
  onClose,
}) => {
  return (
    <div
      className="dwarf-modal-enter fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-title"
    >
      <div className="relative max-w-xl w-full nine-slice-panel overflow-hidden">
        <div className="max-h-[86vh] overflow-y-auto">
        <div className="relative h-24 w-full bg-[#0B0E14]">
          <PixelSprite
            src={PIXEL_ASSETS.vault}
            alt="Salle du trésor nain sous la montagne en pixel-art"
            className="w-full h-full"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#141A26] via-[#141A26]/55 to-transparent"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#E2E8F0] hover:text-white nine-slice-btn-iron transition-colors"
            aria-label="Fermer"
          >
            <PixelCrossIcon className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 left-5 flex items-center gap-2.5">
            <PixelSprite
              src={PIXEL_ASSETS.trophy}
              alt=""
              className="dwarf-icon-sprite w-6 h-6 shrink-0"
            />
            <h2 id="stats-title" className="text-xl font-bold text-[#FDE68A]">
              Annales des Nains
            </h2>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="h-1.5 w-full dwarf-frieze-strip"
        />

        <div className="p-5 sm:p-6">
          <div className="grid grid-cols-2 gap-3 pb-5">
            <div className="dwarf-stat-card flex items-center gap-3 p-2">
              <div className="w-10 h-10 overflow-hidden bg-[#10141D] shrink-0">
                <PixelSprite
                  src={PIXEL_ASSETS.trophy}
                  alt="Chope dorée des Nains"
                  className="w-full h-full scale-110"
                />
              </div>
              <div>
                <div className="text-xs text-[#94A3B8]">Stèles forgées</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-[#FBBF24] mt-0.5 leading-none">
                  {stats.totalSolved}
                </div>
              </div>
            </div>
            <div className="dwarf-stat-card flex items-center gap-3 p-2">
              <div className="w-10 h-10 overflow-hidden bg-[#10141D] shrink-0">
                <PixelSprite
                  src={PIXEL_ASSETS.flame}
                  alt="Brasero de mithril"
                  className="w-full h-full scale-110"
                />
              </div>
              <div>
                <div className="text-xs text-[#94A3B8]">Flamme de forge</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-[#34D399] mt-0.5 leading-none">
                  {stats.currentStreak}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2">
            <h3 className="text-sm font-semibold text-[#F1F5F9] mb-3">
              Prouesses des clans
            </h3>
            <div className="overflow-x-auto bg-[#10141D]/55">
              <table className="w-full text-left text-sm">
                <thead className="dwarf-stat-table-head text-xs text-[#CBD5E1]">
                  <tr>
                    <th className="py-2.5 px-3 font-medium">Format</th>
                    {DIFFS.map((d) => (
                      <th key={d} className="py-2.5 px-3 font-medium">
                        {DIFFICULTY_LABELS[d]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SIZES.map((s) => (
                    <tr key={s} className="even:bg-[#10141D]/45">
                      <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-[#F1F5F9]">
                        {s}×{s}
                      </td>
                      {DIFFS.map((d) => {
                        const best = stats.bestTimes[`${s}-${d}`];
                        return (
                          <td
                            key={d}
                            className="py-2.5 px-3 font-mono tabular-nums text-[#CBD5E1]"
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
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-[#F1F5F9] mb-2">
                Expéditions récentes
              </h3>
              <div className="bg-[#10141D]/55">
                {stats.recentHistory.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between px-3.5 py-2.5 text-xs even:bg-[#10141D]/45"
                  >
                    <div className="text-[#E2E8F0] font-medium">
                      {item.size}×{item.size} ·{' '}
                      {DIFFICULTY_LABELS[item.difficulty]}
                    </div>
                    <div className="flex items-center gap-3 font-mono tabular-nums text-[#94A3B8]">
                      <span>{item.mistakes} err.</span>
                      <span className="font-semibold text-[#FBBF24]">
                        {formatDuration(item.seconds)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onResetStats}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-xs font-medium text-[#94A3B8] hover:text-[#F87171] transition-colors"
            >
              <PixelResetIcon className="w-3.5 h-3.5" />
              Effacer
            </button>
            <button
              type="button"
              onClick={onClose}
              className="relative min-h-[44px] px-5 py-1.5 text-sm font-bold text-[#0B0E14] hover:brightness-105 nine-slice-btn-gold transition-colors"
            >
              Fermer
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
