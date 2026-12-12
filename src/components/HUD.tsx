import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  Backpack,
  BookOpen,
  Building2,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  CloudLightning,
  CloudRain,
  Compass,
  Crosshair,
  Droplets,
  Flame,
  Hammer,
  Hand,
  Heart,
  Map as MapIcon,
  Moon,
  Pause,
  Radar,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Save,
  Sparkles,
  Sprout,
  Sun,
  Swords,
  Target,
  Utensils,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { getRegionBounds, ITEMS, REGION_META, STRUCTURES, WAYSTONES } from '../data/gameData';
import { t, trItem, trRegion, trStructure, WEATHER_FA } from '../i18n/translations';
import { getPalaceAt } from '../three/palaces';
import {
  GameSettings,
  GameState,
  InteractionTarget,
  IslandEvent,
  OverlayId,
  StructureType,
} from '../types/game';
import {
  canPlaceStructure,
  CASCADE_STREAM_POINTS,
  getEffectiveDarkness,
  getIslandCoastlinePoints,
  getSecondaryMainIslandCoastlinePoints,
  MAIN_SEA_BRIDGE,
  MAIN_STREAM_POINTS,
} from '../utils/gameSimulation';
import { ItemIcon, StructureIcon } from './GameIcons';

interface HUDProps {
  gameState: GameState;
  settings: GameSettings;
  nearestTarget: InteractionTarget | null;
  autosaveNotice: string | null;
  buildModeStructure: StructureType | null;
  buildPreviewPos: { x: number; y: number };
  isSprinting: boolean;
  comboCount?: number;
  powerCooldown?: number;
  activeEvent?: IslandEvent | null;
  isAiming?: boolean;
  bowCharge?: number;
  hitMarkerAt?: number;
  onToggleSprint: (val?: boolean) => void;
  onJump: () => void;
  onPowerStrike?: () => void;
  onToggleAim?: (val?: boolean) => void;
  onStartFire?: () => void;
  onReleaseFire?: () => void;
  onReload?: () => void;
  onJoystickMove: (vec: { x: number; y: number }) => void;
  onSelectHotbar: (index: number) => void;
  onOpenOverlay: (overlay: OverlayId) => void;
  onInteract: () => void;
  onAttack: () => void;
  onSelectBuildStructure: (type: StructureType) => void;
  onConfirmBuild: () => void;
  onCancelBuild: () => void;
  onToggleDayNightPreview?: () => void;
  onToggleCameraMode?: () => void;
  onRotateCamera?: (deltaYaw: number) => void;
}

export const HUD: React.FC<HUDProps> = ({
  gameState,
  settings,
  nearestTarget,
  autosaveNotice,
  buildModeStructure,
  buildPreviewPos,
  isSprinting,
  comboCount = 0,
  powerCooldown = 0,
  activeEvent = null,
  isAiming = false,
  bowCharge = 0,
  hitMarkerAt = 0,
  onToggleSprint,
  onJump,
  onPowerStrike,
  onToggleAim,
  onStartFire,
  onReleaseFire,
  onReload,
  onJoystickMove,
  onSelectHotbar,
  onOpenOverlay,
  onInteract,
  onAttack,
  onSelectBuildStructure,
  onConfirmBuild,
  onCancelBuild,
  onToggleDayNightPreview,
  onToggleCameraMode,
  onRotateCamera,
}) => {
  const { meters, player, inventory, day, timeOfDay, activeRegion, scoutTimer, clues } = gameState;
  const lang = settings.language || 'en';
  const region = activeRegion || 'main';
  const weather = gameState.weather || 'clear';
  const dayInfo = getEffectiveDarkness(timeOfDay, region, weather);
  const foodTotal =
    (inventory.berries || 0) +
    (inventory.carrots || 0) +
    (inventory.stew || 0) +
    (inventory.egg || 0) +
    (inventory.coconut || 0) +
    (inventory.tropical_fish || 0) +
    (inventory.grilled_fish || 0);
  const hasUndiscoveredClues = clues.some((c) => !c.discovered);
  const regionLabel = trRegion(lang, region, REGION_META[region]).name;
  const tensionLevel = gameState.tensionLevel || 0;
  const jumpCooldown = player.jumpCooldown || 0;
  const showMinimap = settings.showMinimap !== false;

  const phaseTranslated =
    dayInfo.phaseName === 'Dawn'
      ? t(lang, 'dawn')
      : dayInfo.phaseName === 'Dusk'
      ? t(lang, 'dusk')
      : dayInfo.phaseName === 'Night'
      ? t(lang, 'night')
      : t(lang, 'daytime');

  const weatherLabel =
    lang === 'fa'
      ? WEATHER_FA[weather]
      : t(
          lang,
          weather === 'clear'
            ? 'weatherClear'
            : weather === 'cloudy'
            ? 'weatherCloudy'
            : weather === 'mist'
            ? 'weatherMist'
            : weather === 'rain'
            ? 'weatherRain'
            : weather === 'storm'
            ? 'weatherStorm'
            : 'weatherAshfall'
        );

  const equippedDef = ITEMS[player.equippedTool];
  const equippedTp = equippedDef?.toolPower;
  const isFirearm = Boolean(equippedTp?.firearm);
  const isBow = Boolean(equippedTp?.ranged);
  const isRangedWeapon = isFirearm || isBow;
  const magSize = equippedTp?.magSize || 0;
  const magLoaded = isFirearm ? player.magazine?.[player.equippedTool] ?? magSize : 0;
  const reserveAmmo = equippedTp?.ammoId ? inventory[equippedTp.ammoId] || 0 : 0;
  const isReloading = (player.reloadTimer || 0) > 0;

  const currentPalace = useMemo(
    () => (region === 'main' ? getPalaceAt(player.x, player.y) : null),
    [player.x, player.y, region]
  );

  const showHitMarker = hitMarkerAt > 0 && Date.now() - hitMarkerAt < 230;
  const touchOpacity = Math.max(0.35, Math.min(1, (settings.touchControlOpacity ?? 85) / 100));

  const minimapData = useMemo(() => {
    const bounds = getRegionBounds(region);
    const steps = region === 'main' ? 42 : 34;
    const mapPts = (pts: { x: number; y: number }[]) =>
      pts
        .map((p) => `${((p.x / bounds.width) * 100).toFixed(1)},${((p.y / bounds.height) * 70).toFixed(1)}`)
        .join(' ');
    const coastPts = mapPts(getIslandCoastlinePoints(region, steps, 0));
    const grassPts = mapPts(
      getIslandCoastlinePoints(region, steps, region === 'sunken_vault' ? -15 : -62)
    );
    const secondaryCoastPts =
      region === 'main' ? mapPts(getSecondaryMainIslandCoastlinePoints(32, 0)) : '';
    const secondaryGrassPts =
      region === 'main' ? mapPts(getSecondaryMainIslandCoastlinePoints(32, -55)) : '';
    return { bounds, coastPts, grassPts, secondaryCoastPts, secondaryGrassPts };
  }, [region]);

  // Virtual Joystick state
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const activePointerRef = useRef<number | null>(null);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 2 ? Math.sin(angle) * clamped : 0;
    setKnobOffset({ x: kx, y: ky });
    onJoystickMove({
      x: maxR > 0 ? kx / maxR : 0,
      y: maxR > 0 ? ky / maxR : 0,
    });
  };

  const resetJoystick = () => {
    activePointerRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove({ x: 0, y: 0 });
  };

  if (buildModeStructure) {
    const check = canPlaceStructure(buildModeStructure, buildPreviewPos.x, buildPreviewPos.y, gameState);
    const structureList: StructureType[] = [
      'house',
      'storage',
      'farm',
      'workshop',
      'wall',
      'watchtower',
      'arrow_tower',
      'campfire',
      'well',
      'torch_post',
      'bridge',
    ];

    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between safe-hud">
        <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-hud-scrim/90 border-2 border-wood-border shadow-lg">
            <Hammer className="w-5 h-5 text-gold shrink-0" />
            <div>
              <h2 className="font-headline text-xl leading-tight text-on-hud-scrim">
                {t(lang, 'buildModeTitle')}
              </h2>
              <p className="text-xs text-dark-primary">
                {check.valid ? t(lang, 'selectStructure') : t(lang, 'invalidSpot')} · {check.reason}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancelBuild}
            className="inline-flex items-center gap-1.5 px-4 min-h-11 rounded-xl bg-light-error text-light-on-error border-2 border-wood-border border-b-4 shadow-lg active:translate-y-0.5 active:border-b-2 transition-transform duration-75"
          >
            <X className="w-4 h-4" />
            <span className="font-label text-sm whitespace-nowrap">{t(lang, 'cancel')}</span>
          </button>
        </header>

        <footer className="pointer-events-auto flex flex-wrap items-end justify-between gap-3">
          <nav
            aria-label={t(lang, 'selectStructure')}
            className="flex items-center gap-1.5 p-2 rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-wood-border shadow-2xl overflow-x-auto max-w-full"
          >
            {structureList.map((stType) => {
              const def = STRUCTURES[stType];
              const trDef = trStructure(lang, stType, def.name, def.description);
              const selected = buildModeStructure === stType;
              const canAfford = def.costs.every((c) => (inventory[c.itemId] || 0) >= c.qty);
              return (
                <button
                  key={stType}
                  type="button"
                  onClick={() => onSelectBuildStructure(stType)}
                  className={`min-w-[82px] px-2 py-1.5 rounded-xl border-2 flex flex-col items-center gap-0.5 transition-transform active:translate-y-0.5 ${
                    selected
                      ? 'bg-light-primary-container text-light-on-primary border-gold shadow'
                      : canAfford
                      ? 'bg-light-surface-container-low text-light-on-surface border-wood-border'
                      : 'bg-light-surface-dim text-light-on-surface-variant border-light-outline-variant opacity-75'
                  }`}
                >
                  <StructureIcon type={stType} className="w-7 h-7" />
                  <span className="font-label text-[11px] whitespace-nowrap">{trDef.name}</span>
                  <span className="font-mono text-[10px] tabular-nums opacity-90">
                    {def.costs.map((c) => `${c.qty}${c.itemId[0].toUpperCase()}`).join(' ')}
                  </span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            disabled={!check.valid}
            onClick={onConfirmBuild}
            className={`inline-flex items-center justify-center gap-2 px-5 min-h-12 rounded-xl border-2 border-wood-border border-b-4 shadow-xl transition-transform ${
              check.valid
                ? 'bg-light-primary-container text-light-on-primary active:translate-y-0.5 active:border-b-2'
                : 'bg-dark-surface-container-high text-dark-on-surface-variant opacity-60 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-label text-sm whitespace-nowrap">{t(lang, 'placeHere')}</span>
          </button>
        </footer>
      </div>
    );
  }

  const meterTrackClass = settings.highContrastMeters
    ? 'bg-black border-2 border-white'
    : 'bg-dark-surface-container-lowest border border-wood-border';

  const controlSize = settings.controlSize || (settings.largeControls ? 'large' : 'standard');
  const joySize =
    controlSize === 'compact'
      ? 'w-26 h-26 sm:w-32 sm:h-32'
      : controlSize === 'large'
      ? 'w-34 h-34 sm:w-40 sm:h-40'
      : 'w-30 h-30 sm:w-36 sm:h-36';
  const interactSize =
    controlSize === 'compact'
      ? 'w-14 h-14 sm:w-16 sm:h-16'
      : controlSize === 'large'
      ? 'w-18 h-18 sm:w-20 sm:h-20'
      : 'w-16 h-16 sm:w-18 sm:h-18';
  const secondaryActionSize =
    controlSize === 'compact'
      ? 'w-11 h-11 sm:w-12 sm:h-12'
      : controlSize === 'large'
      ? 'w-13 h-13 sm:w-15 sm:h-15'
      : 'w-12 h-12 sm:w-14 sm:h-14';
  const miniActionSize =
    controlSize === 'large' ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-10 h-10 sm:w-11 sm:h-11';

  const eventCompass = useMemo(() => {
    if (!activeEvent) return null;
    const dx = activeEvent.x - player.x;
    const dy = activeEvent.y - player.y;
    const dist = Math.round(Math.hypot(dx, dy) / 10);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const dirs =
      lang === 'fa'
        ? ['شرق', 'جنوب‌شرق', 'جنوب', 'جنوب‌غرب', 'غرب', 'شمال‌غرب', 'شمال', 'شمال‌شرق']
        : ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
    const idx = Math.round((((angle % 360) + 360) % 360) / 45) % 8;
    return { dist, dir: dirs[idx] };
  }, [activeEvent, player.x, player.y, lang]);

  const renderWeatherIcon = () => {
    if (region === 'sunken_vault') return null;
    if (weather === 'storm') return <CloudLightning className="w-3.5 h-3.5 text-gold shrink-0" />;
    if (weather === 'rain') return <CloudRain className="w-3.5 h-3.5 text-thirst shrink-0" />;
    if (weather === 'mist' || weather === 'cloudy') {
      return <Cloud className="w-3.5 h-3.5 text-dark-on-surface-variant shrink-0" />;
    }
    if (weather === 'ashfall') return <Flame className="w-3.5 h-3.5 text-health shrink-0" />;
    return null;
  };

  // Crosshair visual styling
  const chStyle = settings.crosshairStyle || 'tactical';
  const chSize = settings.crosshairSize || 'md';
  const chColor = settings.crosshairColor || '#F5B82E';
  const chSpreadPx = isAiming
    ? chSize === 'sm'
      ? 4
      : chSize === 'lg'
      ? 7
      : 5
    : chSize === 'sm'
    ? 7
    : chSize === 'lg'
    ? 14
    : 10;
  const chBarLen = chSize === 'sm' ? 5 : chSize === 'lg' ? 10 : 7;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between safe-hud">
      {/* Subtle top-and-bottom edge scrims for guaranteed HUD legibility */}
      <div
        className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-hud-scrim/55 to-transparent pointer-events-none -z-10"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-hud-scrim/55 to-transparent pointer-events-none -z-10"
        aria-hidden="true"
      />

      {/* Customizable Center Crosshair & Hitmarker */}
      {settings.showCrosshair !== false && (settings.cameraMode || 'third_person') !== 'isometric' && (
        <div
          className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-10 h-10 flex items-center justify-center"
          aria-hidden="true"
        >
          {/* Center Dot */}
          <span
            className="rounded-full shadow-[0_0_3px_rgba(0,0,0,0.95)]"
            style={{
              width: chStyle === 'dot' ? (chSize === 'lg' ? 7 : 5) : 4,
              height: chStyle === 'dot' ? (chSize === 'lg' ? 7 : 5) : 4,
              backgroundColor: chColor,
            }}
          />

          {/* Circle Ring */}
          {(chStyle === 'circle' || isAiming) && (
            <span
              className="absolute rounded-full border-2 shadow-[0_0_2px_rgba(0,0,0,0.85)] transition-all duration-100"
              style={{
                width: chSpreadPx * 2 + 6,
                height: chSpreadPx * 2 + 6,
                borderColor: chColor,
                opacity: isAiming ? 0.95 : 0.72,
              }}
            />
          )}

          {/* Crosshair Arms */}
          {(chStyle === 'classic' || chStyle === 'tactical') && (
            <>
              <span
                className="absolute rounded-full shadow-[0_0_2px_rgba(0,0,0,0.9)] transition-all duration-100"
                style={{
                  width: 2,
                  height: chBarLen,
                  backgroundColor: chColor,
                  transform: `translateY(-${chSpreadPx}px)`,
                }}
              />
              <span
                className="absolute rounded-full shadow-[0_0_2px_rgba(0,0,0,0.9)] transition-all duration-100"
                style={{
                  width: 2,
                  height: chBarLen,
                  backgroundColor: chColor,
                  transform: `translateY(${chSpreadPx}px)`,
                }}
              />
              <span
                className="absolute rounded-full shadow-[0_0_2px_rgba(0,0,0,0.9)] transition-all duration-100"
                style={{
                  height: 2,
                  width: chBarLen,
                  backgroundColor: chColor,
                  transform: `translateX(-${chSpreadPx}px)`,
                }}
              />
              <span
                className="absolute rounded-full shadow-[0_0_2px_rgba(0,0,0,0.9)] transition-all duration-100"
                style={{
                  height: 2,
                  width: chBarLen,
                  backgroundColor: chColor,
                  transform: `translateX(${chSpreadPx}px)`,
                }}
              />
            </>
          )}

          {/* Hitmarker Flash */}
          {showHitMarker && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="absolute w-4 h-0.5 bg-health rotate-45 -translate-x-2 -translate-y-2 rounded-full" />
              <span className="absolute w-4 h-0.5 bg-health -rotate-45 translate-x-2 -translate-y-2 rounded-full" />
              <span className="absolute w-4 h-0.5 bg-health -rotate-45 -translate-x-2 translate-y-2 rounded-full" />
              <span className="absolute w-4 h-0.5 bg-health rotate-45 translate-x-2 translate-y-2 rounded-full" />
            </div>
          )}
        </div>
      )}

      {/* TOP HUD ROW */}
      <header className="flex items-start justify-between gap-2 sm:gap-3">
        {/* TOP-LEFT: Explorer Portrait, Gold Level Pill & 2x2 Survival Meters */}
        <section
          aria-label="Explorer status and survival meters"
          className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 bg-hud-scrim/85 border-2 border-wood-border rounded-lg p-1.5 sm:p-2 shadow-md shrink-0"
        >
          <button
            type="button"
            onClick={() => onOpenOverlay('skills')}
            aria-label={t(lang, 'skillsTitle')}
            title={t(lang, 'skillsTitle')}
            className="relative shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-gold active:scale-95 transition-transform"
          >
            <div className="w-12 h-12 sm:w-15 sm:h-15 rounded-full overflow-hidden border-2 border-gold bg-light-secondary">
              <img
                src="/assets/game/explorer_portrait.png"
                alt="Explorer"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="absolute -bottom-1 -right-1 inline-flex items-center justify-center min-w-6 h-6 px-1 rounded-full bg-gold text-on-gold border-2 border-wood-border font-mono text-xs font-bold tabular-nums shadow-sm">
              {player.level}
            </span>
            {player.skillPoints > 0 && (
              <span
                aria-label={t(lang, 'skillPointsAvail')}
                className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-light-primary-container border-2 border-wood-border"
              />
            )}
          </button>

          {/* 2x2 Compact Survival Meters */}
          <div className="grid grid-cols-2 gap-x-2.5 sm:gap-x-3.5 gap-y-1 min-w-[158px] sm:min-w-[216px]">
            {[
              { label: t(lang, 'health'), val: meters.health, color: 'bg-health', icon: <Heart className="w-3.5 h-3.5 text-health fill-health" /> },
              { label: t(lang, 'hunger'), val: meters.hunger, color: 'bg-hunger', icon: <Utensils className="w-3.5 h-3.5 text-hunger" /> },
              { label: t(lang, 'thirst'), val: meters.thirst, color: 'bg-thirst', icon: <Droplets className="w-3.5 h-3.5 text-thirst fill-thirst" /> },
              { label: t(lang, 'energy'), val: meters.energy, color: 'bg-energy', icon: <Zap className="w-3.5 h-3.5 text-energy fill-energy" /> },
            ].map((m) => (
              <div key={m.label} className="flex items-center gap-1" title={m.label}>
                <span className="shrink-0">{m.icon}</span>
                <div
                  className={`w-12 sm:w-19 h-2.5 sm:h-3 rounded-full overflow-hidden ${meterTrackClass}`}
                  role="progressbar"
                  aria-label={m.label}
                  aria-valuenow={Math.round(m.val)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`h-full ${m.color} rounded-full transition-all duration-200`}
                    style={{ width: `${Math.max(0, Math.min(100, m.val))}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] text-on-hud-scrim font-bold w-6 text-right tabular-nums">
                  {Math.round(m.val)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* TOP-CENTER: Carried Resource Counters + Day/Phase/Weather/Region + Palace Floor + Alerts */}
        <section
          aria-label="Carried resources and island time"
          className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5"
        >
          <div className="flex items-center gap-1 sm:gap-1.5 bg-hud-scrim/85 border-2 border-wood-border rounded-full px-2.5 py-1 shadow-md">
            <div className="flex items-center gap-1" title={trItem(lang, 'wood', ITEMS.wood.name, '', '').name}>
              <ItemIcon id="wood" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="font-mono text-xs sm:text-sm text-on-hud-scrim font-bold tabular-nums">
                {inventory.wood || 0}
              </span>
            </div>
            <span className="w-px h-3.5 bg-wood-highlight/40" />
            <div className="flex items-center gap-1" title={trItem(lang, 'stone', ITEMS.stone.name, '', '').name}>
              <ItemIcon id="stone" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="font-mono text-xs sm:text-sm text-on-hud-scrim font-bold tabular-nums">
                {inventory.stone || 0}
              </span>
            </div>
            <span className="w-px h-3.5 bg-wood-highlight/40" />
            <div className="flex items-center gap-1" title={t(lang, 'food')}>
              <ItemIcon id="berries" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="font-mono text-xs sm:text-sm text-on-hud-scrim font-bold tabular-nums">
                {foodTotal}
              </span>
            </div>
            <span className="hidden lg:inline-block w-px h-3.5 bg-wood-highlight/40" />
            <div className="hidden lg:flex items-center gap-1" title={trItem(lang, 'metal', ITEMS.metal.name, '', '').name}>
              <ItemIcon id="metal" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="font-mono text-xs sm:text-sm text-on-hud-scrim font-bold tabular-nums">
                {inventory.metal || 0}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDayNightPreview}
            title={`${phaseTranslated} · ${weatherLabel} · ${regionLabel}`}
            className="inline-flex items-center gap-1.5 bg-hud-scrim/85 border-2 border-wood-border rounded-full px-2.5 sm:px-3 py-1 shadow-md hover:border-gold active:translate-y-0.5 transition-transform duration-75"
          >
            {dayInfo.isNight ? (
              <Moon className="w-4 h-4 text-dark-tertiary shrink-0" />
            ) : (
              <Sun className="w-4 h-4 text-gold shrink-0" />
            )}
            {renderWeatherIcon()}
            <span className="font-label text-[11px] sm:text-xs text-on-hud-scrim whitespace-nowrap">
              {t(lang, 'dayLabel')} {day} · {phaseTranslated} · {regionLabel}
            </span>
          </button>

          {currentPalace && (
            <div className="inline-flex items-center gap-1.5 bg-light-secondary/95 text-light-on-secondary border-2 border-gold rounded-full px-2.5 py-1 shadow-md">
              <Building2 className="w-3.5 h-3.5 text-gold shrink-0" />
              <span className="font-label text-[11px] whitespace-nowrap">
                {currentPalace.palace.id === 'solarium' ? t(lang, 'palace1Name') : t(lang, 'palace2Name')} ·{' '}
                {(player.floor || 0) === 1 || (player.elevation || 0) > 4
                  ? t(lang, 'upperFloor')
                  : t(lang, 'groundFloor')}
              </span>
            </div>
          )}

          {player.isSwimming && (
            <div className="inline-flex items-center gap-1 bg-thirst/90 border-2 border-wood-border rounded-full px-2.5 py-1 shadow-md">
              <Waves className="w-3.5 h-3.5 text-white shrink-0" />
              <span className="font-label text-[11px] text-white whitespace-nowrap">
                {lang === 'fa' ? 'در حال شنا' : 'Swimming'}
              </span>
            </div>
          )}

          {tensionLevel > 0.35 && (
            <div className="inline-flex items-center gap-1 bg-health/95 border-2 border-wood-border rounded-full px-2.5 py-1 shadow-md">
              <AlertTriangle className="w-3.5 h-3.5 text-white shrink-0" />
              <span className="font-label text-[11px] text-white whitespace-nowrap">
                {dayInfo.isNight ? t(lang, 'dangerNight') : t(lang, 'dangerRaid')}
              </span>
            </div>
          )}

          {scoutTimer > 0 && (
            <div className="inline-flex items-center gap-1 bg-hud-scrim/90 border-2 border-gold rounded-full px-2.5 py-1 shadow-md">
              <Radar className="w-3.5 h-3.5 text-gold" />
              <span className="font-mono text-[11px] font-bold text-gold tabular-nums">
                {t(lang, 'scoutActive')} {Math.ceil(scoutTimer)}s
              </span>
            </div>
          )}
        </section>

        {/* TOP-RIGHT: Quick Navigation + Optional Live Minimap */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          <nav aria-label="Game menus" className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenOverlay('farming')}
              aria-label={t(lang, 'farm')}
              title={t(lang, 'farmingTitle')}
              className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <Sprout className="w-5 h-5 text-dark-primary" />
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay('building')}
              aria-label={t(lang, 'build')}
              title={t(lang, 'buildModeTitle')}
              className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <Hammer className="w-5 h-5 text-gold" />
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay('map')}
              aria-label={t(lang, 'map')}
              title={t(lang, 'mapTitle')}
              className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <MapIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay('missions')}
              aria-label={t(lang, 'journal')}
              title={t(lang, 'missionsTitle')}
              className="relative w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <BookOpen className="w-5 h-5" />
              {hasUndiscoveredClues && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 inline-block w-3.5 h-3.5 rounded-full bg-gold border-2 border-wood-border"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay('pause_settings')}
              aria-label={t(lang, 'settings')}
              title={t(lang, 'pausedSettingsTitle')}
              className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <Pause className="w-5 h-5" />
            </button>
          </nav>

          {showMinimap && (
            <button
              type="button"
              onClick={() => onOpenOverlay('map')}
              aria-label={t(lang, 'mapTitle')}
              title={t(lang, 'mapTitle')}
              className="hidden sm:block w-28 h-20 rounded-lg bg-[#084C7F]/90 border-2 border-wood-border shadow-lg overflow-hidden hover:border-gold active:scale-95 transition-transform"
            >
              <svg viewBox="0 0 100 70" className="w-full h-full">
                <rect
                  width="100"
                  height="70"
                  fill={
                    region === 'sunken_vault'
                      ? '#101422'
                      : region === 'ashpeak_isle'
                      ? '#242930'
                      : region === 'shadow_hollow'
                      ? '#133131'
                      : '#0B5E9C'
                  }
                />
                <polygon
                  points={minimapData.coastPts}
                  fill={
                    region === 'sunken_vault'
                      ? '#2A3042'
                      : region === 'ashpeak_isle'
                      ? '#5D5650'
                      : region === 'shadow_hollow'
                      ? '#8E7D60'
                      : '#EED08B'
                  }
                />
                <polygon
                  points={minimapData.grassPts}
                  fill={
                    region === 'sunken_vault'
                      ? '#3A4159'
                      : region === 'ashpeak_isle'
                      ? '#383330'
                      : region === 'shadow_hollow'
                      ? '#3D5C3A'
                      : region === 'emerald_jungle'
                      ? '#2E7D32'
                      : '#589D32'
                  }
                />
                {region === 'main' && (
                  <>
                    <polygon points={minimapData.secondaryCoastPts} fill="#D8BD7F" />
                    <polygon points={minimapData.secondaryGrassPts} fill="#366E3E" />
                    <line
                      x1={(MAIN_SEA_BRIDGE.xMin / minimapData.bounds.width) * 100}
                      y1={(MAIN_SEA_BRIDGE.yCenter / minimapData.bounds.height) * 70}
                      x2={(MAIN_SEA_BRIDGE.xMax / minimapData.bounds.width) * 100}
                      y2={(MAIN_SEA_BRIDGE.yCenter / minimapData.bounds.height) * 70}
                      stroke="#E3AA6B"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <polyline
                      fill="none"
                      stroke="#29B6F6"
                      strokeWidth="1.6"
                      points={MAIN_STREAM_POINTS.map(
                        ([wx, wy]) =>
                          `${((wx / minimapData.bounds.width) * 100).toFixed(1)},${((wy / minimapData.bounds.height) * 70).toFixed(1)}`
                      ).join(' ')}
                    />
                    <polyline
                      fill="none"
                      stroke="#29B6F6"
                      strokeWidth="1.4"
                      points={CASCADE_STREAM_POINTS.map(
                        ([wx, wy]) =>
                          `${((wx / minimapData.bounds.width) * 100).toFixed(1)},${((wy / minimapData.bounds.height) * 70).toFixed(1)}`
                      ).join(' ')}
                    />
                    {/* Palace markers on Minimap */}
                    <rect
                      x={(2620 / minimapData.bounds.width) * 100 - 2.6}
                      y={(2130 / minimapData.bounds.height) * 70 - 2}
                      width="5.2"
                      height="4"
                      fill="#F5B82E"
                      stroke="#4C2700"
                      strokeWidth="0.6"
                    />
                    <rect
                      x={(6080 / minimapData.bounds.width) * 100 - 2.6}
                      y={(1480 / minimapData.bounds.height) * 70 - 2}
                      width="5.2"
                      height="4"
                      fill="#10B981"
                      stroke="#064E3B"
                      strokeWidth="0.6"
                    />
                    {gameState.structures.map((st) => (
                      <rect
                        key={st.id}
                        x={(st.x / minimapData.bounds.width) * 100 - 1.1}
                        y={(st.y / minimapData.bounds.height) * 70 - 1.1}
                        width="2.2"
                        height="2.2"
                        fill={st.type === 'campfire' ? '#FF7043' : '#FFD54F'}
                      />
                    ))}
                  </>
                )}
                {WAYSTONES.filter((w) => w.region === region).map((ws) => {
                  const active = (gameState.discoveredWaystones || []).includes(ws.id);
                  return (
                    <circle
                      key={ws.id}
                      cx={(ws.x / minimapData.bounds.width) * 100}
                      cy={(ws.y / minimapData.bounds.height) * 70}
                      r="1.9"
                      fill={active ? '#4DD0E1' : '#90A4AE'}
                      stroke="#0F172A"
                      strokeWidth="0.6"
                    />
                  );
                })}
                <circle
                  cx={(player.x / minimapData.bounds.width) * 100}
                  cy={(player.y / minimapData.bounds.height) * 70}
                  r="3"
                  fill="#F5B82E"
                  stroke="#1B1108"
                  strokeWidth="1"
                />
              </svg>
            </button>
          )}

          {/* Compact 3D Camera Perspective & Orbit Controls */}
          <div className="flex items-center gap-1 ltr-controls">
            {onRotateCamera && (
              <button
                type="button"
                onClick={() => onRotateCamera(Math.PI / 4)}
                aria-label="Orbit 3D camera left"
                title="Rotate Camera Left ([)"
                className="w-8 h-8 rounded bg-hud-scrim/85 text-on-hud-scrim border border-wood-border flex items-center justify-center hover:border-gold active:scale-95 shadow"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            {onToggleCameraMode && (
              <button
                type="button"
                onClick={onToggleCameraMode}
                aria-label={t(lang, 'camera')}
                title={`${t(lang, 'camera')} (V)`}
                className="px-2 h-8 rounded bg-hud-scrim/85 text-gold border border-wood-border inline-flex items-center gap-1 font-label text-[10px] hover:border-gold active:scale-95 shadow"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>
                  {settings.cameraMode === 'first_person'
                    ? t(lang, 'camFirst')
                    : settings.cameraMode === 'isometric'
                    ? t(lang, 'camIso')
                    : t(lang, 'camThird')}
                </span>
              </button>
            )}
            {onRotateCamera && (
              <button
                type="button"
                onClick={() => onRotateCamera(-Math.PI / 4)}
                aria-label="Orbit 3D camera right"
                title="Rotate Camera Right (])"
                className="w-8 h-8 rounded bg-hud-scrim/85 text-on-hud-scrim border border-wood-border flex items-center justify-center hover:border-gold active:scale-95 shadow"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* FLOATING PROXIMITY PROMPT, WEAPON/AMMO READOUT, COMBO, EVENT & AUTOSAVE */}
      <div className="flex flex-col items-center justify-center gap-1.5 relative px-2">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {comboCount >= 2 && (
            <div className="inline-flex items-center gap-1.5 bg-gold text-on-gold border-2 border-wood-border rounded-full px-3 py-0.5 shadow-lg">
              <Flame className="w-3.5 h-3.5 fill-current shrink-0" />
              <span className="font-mono text-xs font-extrabold tabular-nums whitespace-nowrap">
                {comboCount}
                {t(lang, 'comboSuffix')}
              </span>
            </div>
          )}

          {isRangedWeapon && (
            <div className="inline-flex items-center gap-2 bg-hud-scrim/90 border-2 border-gold rounded-full px-3 py-0.5 shadow-lg">
              <ItemIcon id={player.equippedTool} className="w-4 h-4 shrink-0" />
              {isFirearm ? (
                <span className="font-mono text-xs font-bold text-on-hud-scrim tabular-nums whitespace-nowrap">
                  {isReloading
                    ? t(lang, 'reloading')
                    : `${magLoaded} / ${magSize} · ${reserveAmmo}`}
                </span>
              ) : (
                <span className="font-mono text-xs font-bold text-on-hud-scrim tabular-nums whitespace-nowrap">
                  {trItem(lang, 'arrow_bundle', ITEMS.arrow_bundle.name, '', '').name}: {reserveAmmo}
                  {bowCharge > 0.05 ? ` · ${t(lang, 'bowCharge')} ${Math.round(bowCharge * 100)}%` : ''}
                </span>
              )}
              {isAiming && (
                <span className="font-label text-[10px] px-1.5 py-0.5 rounded bg-gold text-on-gold">
                  {t(lang, 'aiming')}
                </span>
              )}
            </div>
          )}

          {activeEvent && eventCompass && (
            <div
              className={`inline-flex items-center gap-1.5 bg-hud-scrim/90 border-2 ${
                activeEvent.kind === 'raid' ? 'border-health' : 'border-gold'
              } rounded-full px-3 py-0.5 shadow-lg`}
            >
              {activeEvent.kind === 'raid' ? (
                <Swords className="w-3.5 h-3.5 text-health shrink-0" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-gold shrink-0" />
              )}
              <span className="font-label text-xs text-on-hud-scrim whitespace-nowrap">
                {activeEvent.title} ·{' '}
                <span
                  className={`font-mono font-bold tabular-nums ${
                    activeEvent.kind === 'raid' ? 'text-health' : 'text-gold'
                  }`}
                >
                  {activeEvent.kind === 'frenzy'
                    ? lang === 'fa'
                      ? 'اسکله مرجانی'
                      : 'Reef Docks'
                    : `${eventCompass.dist}m ${eventCompass.dir}`}
                </span>
              </span>
            </div>
          )}
        </div>

        {/* Bow Draw Progress Bar */}
        {isBow && bowCharge > 0.03 && (
          <div className="w-32 h-2 rounded-full bg-dark-surface/90 border border-gold overflow-hidden shadow">
            <div
              className="h-full bg-gold transition-all duration-75"
              style={{ width: `${Math.min(100, Math.round(bowCharge * 100))}%` }}
            />
          </div>
        )}

        {nearestTarget && (
          <div className="inline-flex items-center gap-1.5 bg-hud-scrim/85 border-2 border-gold rounded-full px-3.5 py-1 shadow-md">
            <Compass className="w-4 h-4 text-gold shrink-0" />
            <span className="font-label text-xs sm:text-sm text-on-hud-scrim whitespace-nowrap">
              {nearestTarget.label} · {nearestTarget.actionLabel}
            </span>
          </div>
        )}

        {autosaveNotice && (
          <div className="absolute right-1 top-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-hud-scrim/90 text-dark-primary border border-wood-border shadow">
            <Save className="w-3.5 h-3.5" />
            <span className="font-label text-xs whitespace-nowrap">{autosaveNotice}</span>
          </div>
        )}
      </div>

      {/* BOTTOM CONTROLS ROW (Locked LTR for reliable ergonomic mobile thumb layout) */}
      <footer className="ltr-controls flex items-end justify-between gap-2 sm:gap-4" dir="ltr">
        {/* BOTTOM-LEFT: Touch Virtual Joystick */}
        <div
          ref={joyBaseRef}
          aria-label="Virtual movement joystick"
          role="application"
          style={{ opacity: touchOpacity }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            activePointerRef.current = e.pointerId;
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (activePointerRef.current === e.pointerId) {
              updateJoystick(e.clientX, e.clientY);
            }
          }}
          onPointerUp={(e) => {
            if (activePointerRef.current === e.pointerId) {
              resetJoystick();
            }
          }}
          onPointerCancel={resetJoystick}
          className={`pointer-events-auto relative ${joySize} rounded-full bg-hud-scrim/55 border-2 border-wood-highlight/75 flex items-center justify-center shadow-lg touch-none select-none shrink-0`}
        >
          <ChevronUp className="w-4 h-4 absolute top-1.5 text-on-hud-scrim/70 pointer-events-none" />
          <ChevronDown className="w-4 h-4 absolute bottom-1.5 text-on-hud-scrim/70 pointer-events-none" />
          <ChevronLeft className="w-4 h-4 absolute left-1.5 text-on-hud-scrim/70 pointer-events-none" />
          <ChevronRight className="w-4 h-4 absolute right-1.5 text-on-hud-scrim/70 pointer-events-none" />
          <div
            style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
            className="w-13 h-13 sm:w-16 sm:h-16 rounded-full bg-light-surface-container/95 border-4 border-wood-border shadow-md flex items-center justify-center pointer-events-none"
          >
            <div className="w-5 h-5 rounded-full bg-wood-highlight/40" />
          </div>
        </div>

        {/* BOTTOM-CENTER: 6-Slot Numbered Hotbar + Backpack + Craft */}
        <nav
          aria-label="Quick access hotbar"
          className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 bg-hud-scrim/85 border-2 border-wood-border rounded-lg p-1.5 shadow-md overflow-x-auto max-w-[44vw] sm:max-w-none"
        >
          {player.hotbar.slice(0, 6).map((itemId, idx) => {
            const active = player.activeHotbarIndex === idx;
            const count = itemId ? inventory[itemId] || 0 : 0;
            const itemDef = itemId ? ITEMS[itemId] : null;
            const trName = itemDef
              ? trItem(lang, itemDef.id, itemDef.name, itemDef.description, itemDef.usageNote).name
              : '';
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectHotbar(idx)}
                aria-label={itemDef ? trName : `Slot ${idx + 1}`}
                aria-pressed={active}
                title={trName || undefined}
                className={`relative w-11 h-11 sm:w-13 sm:h-13 rounded border-2 flex items-center justify-center shrink-0 active:translate-y-0.5 transition-transform duration-75 ${
                  active
                    ? 'bg-light-secondary-container border-gold ring-2 ring-gold'
                    : 'bg-dark-surface-container-high border-wood-border hover:border-wood-highlight'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-1 font-mono text-[10px] font-bold leading-none ${
                    active ? 'text-wood-border' : 'text-on-hud-scrim/70'
                  }`}
                >
                  {idx + 1}
                </span>

                {itemId && count > 0 ? (
                  <>
                    <ItemIcon id={itemId} className="w-7 h-7 sm:w-8 sm:h-8" />
                    {itemDef && itemDef.toolPower?.firearm ? (
                      <span className="absolute bottom-0.5 right-1 font-mono text-[10px] font-bold text-gold leading-none tabular-nums drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                        {player.magazine?.[itemId] ?? itemDef.toolPower.magSize ?? 0}
                      </span>
                    ) : (
                      itemDef &&
                      !itemDef.equipSlot && (
                        <span className="absolute bottom-0.5 right-1 font-mono text-[11px] font-bold text-gold leading-none tabular-nums drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                          {count}
                        </span>
                      )
                    )}
                  </>
                ) : (
                  <span className="w-2 h-2 rounded-full bg-wood-highlight/25" />
                )}
              </button>
            );
          })}

          <div className="w-px h-8 bg-wood-highlight/40 mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={() => onOpenOverlay('inventory')}
            aria-label={t(lang, 'bag')}
            title={t(lang, 'inventoryTitle')}
            className="w-11 h-11 sm:w-13 sm:h-13 rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 flex items-center justify-center shrink-0 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75"
          >
            <Backpack className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          <button
            type="button"
            onClick={() => onOpenOverlay('crafting')}
            aria-label={t(lang, 'craft')}
            title={t(lang, 'craftingTitle')}
            className="w-11 h-11 sm:w-13 sm:h-13 rounded bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 flex items-center justify-center shrink-0 hover:bg-light-primary active:translate-y-0.5 active:border-b-2 transition-transform duration-75"
          >
            <Flame className="w-5 h-5 sm:w-6 sm:h-6 text-gold" />
          </button>
        </nav>

        {/* BOTTOM-RIGHT: Sprint / Dodge / Reload / Aim / Fire or Attack / Interact */}
        <section
          aria-label="Action buttons"
          style={{ opacity: touchOpacity }}
          className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0"
        >
          <div className="flex items-center gap-1.5">
            {isFirearm && onReload && (
              <button
                type="button"
                onClick={onReload}
                disabled={isReloading}
                aria-label={t(lang, 'reload')}
                title={`${t(lang, 'reload')} (R)`}
                className={`${miniActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                  isReloading
                    ? 'bg-dark-surface-container-high text-gold border-gold opacity-80'
                    : 'bg-light-secondary text-light-on-secondary border-wood-border'
                }`}
              >
                <RefreshCw className={`w-4 h-4 ${isReloading ? 'animate-spin' : ''}`} />
                <span className="font-label text-[9px] leading-none">{t(lang, 'reload')}</span>
              </button>
            )}

            {isRangedWeapon && onToggleAim && (
              <button
                type="button"
                onClick={() => onToggleAim()}
                aria-label={t(lang, 'aim')}
                aria-pressed={isAiming}
                title={`${t(lang, 'aim')} (Z)`}
                className={`${miniActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                  isAiming
                    ? 'bg-gold text-on-gold border-wood-border ring-2 ring-white'
                    : 'bg-hud-scrim/85 text-on-hud-scrim border-wood-border'
                }`}
              >
                <Target className="w-4 h-4" />
                <span className="font-label text-[9px] leading-none">{t(lang, 'aim')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleSprint()}
              aria-label={t(lang, 'sprint')}
              aria-pressed={isSprinting}
              title={`${t(lang, 'sprint')} (Shift)`}
              className={`${miniActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                isSprinting
                  ? 'bg-gold text-on-gold border-wood-border ring-2 ring-white/70'
                  : 'bg-hud-scrim/85 text-on-hud-scrim border-wood-border'
              }`}
            >
              <Wind className="w-4 h-4" />
              <span className="font-label text-[9px] leading-none">{t(lang, 'sprint')}</span>
            </button>

            <button
              type="button"
              onClick={onJump}
              disabled={jumpCooldown > 0}
              aria-label={t(lang, 'jump')}
              title={`${t(lang, 'jump')} (Q)`}
              className={`${miniActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                jumpCooldown > 0
                  ? 'bg-dark-surface-container-high text-dark-on-surface-variant border-wood-border opacity-70'
                  : 'bg-light-tertiary text-light-on-tertiary border-wood-border'
              }`}
            >
              <ArrowUp className="w-4 h-4" />
              <span className="font-label text-[9px] leading-none">
                {jumpCooldown > 0 ? `${jumpCooldown.toFixed(1)}s` : t(lang, 'jump')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenOverlay('building')}
              aria-label={t(lang, 'build')}
              title={t(lang, 'buildModeTitle')}
              className={`hidden sm:flex ${miniActionSize} rounded-full bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 shadow-md flex-col items-center justify-center hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75`}
            >
              <Hammer className="w-4 h-4" />
              <span className="font-label text-[9px] leading-none">{t(lang, 'build')}</span>
            </button>
          </div>

          <div className="flex items-end gap-1.5 sm:gap-2.5">
            {onPowerStrike && (
              <button
                type="button"
                onClick={onPowerStrike}
                disabled={powerCooldown > 0}
                aria-label={t(lang, 'spin')}
                title={`${t(lang, 'spin')} (X)`}
                className={`${secondaryActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center gap-0.5 active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                  powerCooldown > 0
                    ? 'bg-dark-surface-container-high text-dark-on-surface-variant border-wood-border opacity-70'
                    : meters.energy >= 18
                    ? 'bg-gold text-on-gold border-wood-border ring-2 ring-white/60'
                    : 'bg-hud-scrim/85 text-on-hud-scrim border-wood-border opacity-80'
                }`}
              >
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="font-label text-[10px] leading-none tabular-nums">
                  {powerCooldown > 0 ? `${powerCooldown.toFixed(1)}s` : t(lang, 'spin')}
                </span>
              </button>
            )}

            {isRangedWeapon && onStartFire && onReleaseFire ? (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onStartFire();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  onReleaseFire();
                }}
                onPointerCancel={onReleaseFire}
                aria-label={isBow ? t(lang, 'drawBow') : t(lang, 'fire')}
                className={`${secondaryActionSize} rounded-full bg-health text-white border-2 border-gold border-b-4 shadow-md flex flex-col items-center justify-center gap-0.5 active:translate-y-0.5 active:border-b-2 transition-transform duration-75 touch-none select-none`}
              >
                <Crosshair className="w-5 h-5 sm:w-6 sm:h-6" />
                <span className="font-label text-[10px] sm:text-[11px] leading-none">
                  {isBow ? t(lang, 'drawBow') : t(lang, 'fire')}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onAttack}
                aria-label={t(lang, 'attack')}
                className={`${secondaryActionSize} rounded-full bg-health text-white border-2 border-wood-border border-b-4 shadow-md flex flex-col items-center justify-center gap-0.5 active:translate-y-0.5 active:border-b-2 transition-transform duration-75`}
              >
                <Swords className="w-5 h-5 sm:w-6 sm:h-6" />
                <span className="font-label text-[10px] sm:text-[11px] leading-none">
                  {t(lang, 'attack')}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onInteract}
              aria-label={nearestTarget ? `${nearestTarget.label} ${nearestTarget.actionLabel}` : t(lang, 'interact')}
              className={`${interactSize} rounded-full border-2 border-b-4 shadow-lg flex flex-col items-center justify-center gap-0.5 active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                nearestTarget
                  ? 'bg-light-primary hover:bg-light-primary-container text-light-on-primary border-wood-border ring-2 ring-gold/60'
                  : 'bg-dark-surface-container-high text-dark-on-surface-variant border-wood-border opacity-85'
              }`}
            >
              <Hand className="w-6 h-6 sm:w-7 sm:h-7" />
              <span className="font-label text-[10px] sm:text-xs leading-none px-1 text-center truncate max-w-full">
                {nearestTarget ? nearestTarget.actionLabel : t(lang, 'interact')}
              </span>
            </button>
          </div>
        </section>
      </footer>
    </div>
  );
};
