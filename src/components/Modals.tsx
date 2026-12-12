import React, { useRef, useState } from 'react';
import {
  Anchor,
  Backpack,
  BookOpen,
  CheckCircle2,
  Compass,
  Crosshair,
  Crown,
  Download,
  Droplets,
  Flame,
  Gamepad2,
  Globe,
  Hammer,
  HeartCrack,
  HelpCircle,
  Home,
  Lock,
  LogOut,
  Map as MapIcon,
  MinusCircle,
  Moon,
  Navigation,
  Play,
  Radar,
  RotateCcw,
  Save,
  Settings,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sprout,
  Sun,
  Swords,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  ASHPEAK_WORLD_HEIGHT,
  ASHPEAK_WORLD_WIDTH,
  DEFAULT_SETTINGS,
  EMERALD_WORLD_HEIGHT,
  EMERALD_WORLD_WIDTH,
  ITEMS,
  MIST_WORLD_HEIGHT,
  MIST_WORLD_WIDTH,
  RECIPES,
  REGION_META,
  SHADOW_WORLD_HEIGHT,
  SHADOW_WORLD_WIDTH,
  VAULT_WORLD_HEIGHT,
  VAULT_WORLD_WIDTH,
  WAYSTONES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  detectDeviceGraphicsTier,
} from '../data/gameData';
import {
  t,
  trAchievement,
  trAnimal,
  trBook,
  trClue,
  trItem,
  trRegion,
  trWaystone,
  trZone,
} from '../i18n/translations';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  ControlSize,
  CrosshairSize,
  CrosshairStyle,
  Difficulty,
  GameSettings,
  GameState,
  GraphicsQuality,
  GrassDetail,
  ItemCategory,
  ItemId,
  LanguageCode,
  MilestoneBanner,
  OverlayId,
  RaidIntensityMode,
  RegionId,
  ShadowQuality,
  SkillLevels,
  VfxQuality,
  ViewDistanceMode,
  WindStrengthMode,
} from '../types/game';
import {
  CASCADE_STREAM_POINTS,
  getAchievementProgress,
  getIslandCoastlinePoints,
  getSecondaryMainIslandCoastlinePoints,
  MAIN_SEA_BRIDGE,
  MAIN_STREAM_POINTS,
} from '../utils/gameSimulation';
import { AnimalIcon, ItemIcon } from './GameIcons';

const ModalShell: React.FC<{
  label: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ label, maxWidth = 'max-w-5xl', children }) => (
  <div
    role="dialog"
    aria-label={label}
    className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 safe-hud"
  >
    <section
      className={`w-full ${maxWidth} max-h-[92vh] rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-wood-border shadow-2xl p-3.5 sm:p-5 flex flex-col gap-3 overflow-y-auto game-scroll`}
    >
      {children}
    </section>
  </div>
);

/* 1. INVENTORY MODAL */
export const InventoryModal: React.FC<{
  language?: LanguageCode;
  gameState: GameState;
  onClose: () => void;
  onOpenCrafting: () => void;
  onUseOrEat: (id: ItemId) => void;
  onEquip: (id: ItemId) => void;
  onPinToHotbar: (id: ItemId) => void;
}> = ({ language = 'en', gameState, onClose, onOpenCrafting, onUseOrEat, onEquip, onPinToHotbar }) => {
  const [tab, setTab] = useState<'all' | ItemCategory>('all');
  const ownedIds = (Object.keys(gameState.inventory) as ItemId[]).filter(
    (id) => (gameState.inventory[id] || 0) > 0 && ITEMS[id]
  );
  const filtered = ownedIds.filter((id) => tab === 'all' || ITEMS[id].category === tab);
  const [selectedId, setSelectedId] = useState<ItemId>(filtered[0] || ownedIds[0] || 'wood');
  const activeItem = ITEMS[selectedId] || ITEMS.wood;
  const trActive = trItem(
    language,
    activeItem.id,
    activeItem.name,
    activeItem.description,
    activeItem.usageNote
  );
  const activeQty = gameState.inventory[activeItem.id] || 0;
  const isEquipped =
    gameState.player.equippedTool === activeItem.id ||
    gameState.player.equippedArmor === activeItem.id;
  const isPinned = gameState.player.hotbar.includes(activeItem.id);
  const equippedToolDef = ITEMS[gameState.player.equippedTool] || ITEMS.wood_axe;
  const equippedToolTr = trItem(
    language,
    equippedToolDef.id,
    equippedToolDef.name,
    equippedToolDef.description,
    equippedToolDef.usageNote
  );
  const equippedArmorDef = gameState.player.equippedArmor
    ? ITEMS[gameState.player.equippedArmor]
    : null;
  const equippedArmorTr = equippedArmorDef
    ? trItem(
        language,
        equippedArmorDef.id,
        equippedArmorDef.name,
        equippedArmorDef.description,
        equippedArmorDef.usageNote
      )
    : null;

  return (
    <ModalShell label={t(language, 'inventoryTitle')}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <Backpack className="w-7 h-7 text-light-secondary" />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">
              {t(language, 'inventoryTitle')}
            </h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              {t(language, 'inventorySubtitle')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCrafting}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
          >
            <Hammer className="w-4 h-4" />
            <span>{t(language, 'openCrafting')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
          >
            <X className="w-4 h-4" />
            <span>{t(language, 'close')}</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-8 flex flex-col gap-3">
          <div
            role="tablist"
            aria-label="Inventory categories"
            className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-light-surface-dim border-2 border-wood-border"
          >
            {(
              [
                ['all', t(language, 'all')],
                ['resources', t(language, 'resources')],
                ['food', t(language, 'food')],
                ['tools', t(language, 'tools')],
                ['ammo', t(language, 'ammo')],
                ['equipment', t(language, 'equipment')],
                ['seeds', t(language, 'seeds')],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`px-3 min-h-10 rounded-lg font-label text-xs sm:text-sm transition-colors ${
                  tab === key
                    ? 'bg-light-primary-container text-light-on-primary border border-wood-border'
                    : 'text-light-on-surface hover:bg-light-surface-container-high'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {filtered.map((id) => {
              const def = ITEMS[id];
              const trDef = trItem(language, id, def.name, def.description, def.usageNote);
              const qty = gameState.inventory[id] || 0;
              const selected = activeItem.id === id;
              const eq =
                gameState.player.equippedTool === id || gameState.player.equippedArmor === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedId(id)}
                  className={`relative p-2.5 rounded-xl border-2 flex flex-col items-center justify-center gap-1 min-h-22 transition-transform active:scale-95 ${
                    selected
                      ? 'bg-light-primary-container/15 border-light-primary'
                      : 'bg-light-surface-container-low border-wood-border hover:bg-light-surface-container-high'
                  }`}
                >
                  <ItemIcon id={id} className="w-9 h-9" />
                  <span className="font-label text-[11px] text-center leading-tight line-clamp-1">
                    {trDef.name}
                  </span>
                  <span className="absolute top-1.5 right-1.5 px-1.5 rounded-full bg-gold text-on-gold border border-wood-border font-mono text-[11px] font-bold tabular-nums">
                    {eq ? (language === 'fa' ? 'فعال' : 'Eq') : qty}
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="col-span-full p-6 rounded-xl bg-light-surface-dim/50 border-2 border-dashed border-light-outline-variant text-center font-body text-sm text-light-on-surface-variant">
                {t(language, 'noItemsInCategory')}
              </div>
            )}
          </div>
        </div>

        <aside className="md:col-span-4 p-4 rounded-xl bg-light-surface-container-low border-2 border-wood-border shadow flex flex-col gap-3">
          <header className="flex items-center gap-3 border-b border-light-outline-variant pb-2.5">
            <div className="w-14 h-14 rounded-xl bg-light-surface-container-high border-2 border-wood-border flex items-center justify-center shrink-0">
              <ItemIcon id={activeItem.id} className="w-10 h-10" />
            </div>
            <div>
              <h2 className="font-headline text-xl leading-tight">{trActive.name}</h2>
              <span className="font-label text-xs text-light-on-surface-variant">
                {t(language, activeItem.category)} · ×{activeQty}
              </span>
            </div>
          </header>

          <p className="font-body text-xs sm:text-sm text-light-on-surface leading-relaxed">
            {trActive.description}
          </p>
          <div className="p-2.5 rounded-lg bg-light-surface-dim border border-light-outline-variant font-label text-xs text-light-on-surface-variant">
            {trActive.usageNote}
          </div>

          <div className="p-2.5 rounded-lg bg-light-surface-container border border-wood-border flex flex-col gap-1 text-xs">
            <div className="flex items-center justify-between font-label gap-2">
              <span className="inline-flex items-center gap-1 text-light-on-surface-variant">
                <Swords className="w-3.5 h-3.5 text-health" />
                {t(language, 'tools')}
              </span>
              <span className="text-light-on-surface truncate">{equippedToolTr.name}</span>
            </div>
            <div className="flex items-center justify-between font-label gap-2">
              <span className="inline-flex items-center gap-1 text-light-on-surface-variant">
                <Shield className="w-3.5 h-3.5 text-light-tertiary" />
                {t(language, 'equipment')}
              </span>
              <span className="text-light-on-surface truncate">
                {equippedArmorDef && equippedArmorTr
                  ? `${equippedArmorTr.name} (${Math.round((equippedArmorDef.defenseBonus || 0) * 100)}%)`
                  : language === 'fa'
                  ? 'بدون زره (۰٪)'
                  : 'None (0%)'}
              </span>
            </div>
          </div>

          <footer className="flex flex-col gap-2 pt-1">
            {activeItem.edible && activeQty > 0 && (
              <button
                type="button"
                onClick={() => onUseOrEat(activeItem.id)}
                className="w-full min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
              >
                {t(language, 'eatUse')}
              </button>
            )}
            {activeItem.equipSlot && activeQty > 0 && (
              <button
                type="button"
                disabled={isEquipped}
                onClick={() => onEquip(activeItem.id)}
                className={`w-full min-h-11 rounded-xl border-2 border-wood-border border-b-4 font-label text-sm ${
                  isEquipped
                    ? 'bg-light-surface-dim text-light-on-surface-variant cursor-default'
                    : 'bg-light-primary-container text-light-on-primary active:translate-y-0.5'
                }`}
              >
                {isEquipped ? t(language, 'equipped') : t(language, 'equip')}
              </button>
            )}
            <button
              type="button"
              onClick={() => onPinToHotbar(activeItem.id)}
              className="w-full min-h-11 rounded-xl bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
            >
              {isPinned ? t(language, 'pinned') : t(language, 'pinBar')}
            </button>
          </footer>
        </aside>
      </div>
    </ModalShell>
  );
};

/* 2. CRAFTING MODAL */
export const CraftingModal: React.FC<{
  language?: LanguageCode;
  gameState: GameState;
  onClose: () => void;
  onOpenInventory: () => void;
  onCraft: (recipeId: string) => void;
}> = ({ language = 'en', gameState, onClose, onOpenInventory, onCraft }) => {
  const [cat, setCat] = useState<'all' | 'tools' | 'camp_gear' | 'food'>('all');
  const [selectedId, setSelectedId] = useState<string>(RECIPES[0].id);
  const hasWorkshop = gameState.structures.some((s) => s.type === 'workshop');

  const filtered = RECIPES.filter((r) => cat === 'all' || r.category === cat);
  const activeRecipe = RECIPES.find((r) => r.id === selectedId) || filtered[0] || RECIPES[0];
  const outputDef = ITEMS[activeRecipe.outputId];
  const trOutput = trItem(
    language,
    outputDef.id,
    outputDef.name,
    outputDef.description,
    outputDef.usageNote
  );

  const canCraftRecipe = (r: typeof activeRecipe) => {
    if (r.requiresWorkshop && !hasWorkshop) return false;
    return r.ingredients.every((ing) => (gameState.inventory[ing.itemId] || 0) >= ing.qty);
  };

  const activeReady = canCraftRecipe(activeRecipe);

  return (
    <ModalShell label={t(language, 'craftingTitle')}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <Hammer className="w-7 h-7 text-light-primary" />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">
              {t(language, 'craftingTitle')}
            </h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              {hasWorkshop ? t(language, 'workshopNearby') : t(language, 'workshopNeeded')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenInventory}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
          >
            <Backpack className="w-4 h-4" />
            <span>{t(language, 'bag')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
          >
            <X className="w-4 h-4" />
            <span>{t(language, 'close')}</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-7 flex flex-col gap-2">
          <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-light-surface-dim border-2 border-wood-border">
            {(
              [
                ['all', t(language, 'all')],
                ['tools', t(language, 'catToolsWeapons')],
                ['camp_gear', t(language, 'catCampGear')],
                ['food', t(language, 'catFoodMeds')],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setCat(k)}
                className={`px-3 min-h-9 rounded-lg font-label text-xs sm:text-sm ${
                  cat === k
                    ? 'bg-light-primary-container text-light-on-primary border border-wood-border'
                    : 'text-light-on-surface hover:bg-light-surface-container-high'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 max-h-[54vh] overflow-y-auto game-scroll pr-1">
            {filtered.map((r) => {
              const out = ITEMS[r.outputId];
              const trOut = trItem(language, out.id, out.name, out.description, out.usageNote);
              const ready = canCraftRecipe(r);
              const selected = activeRecipe.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedId(r.id)}
                  className={`w-full p-3 rounded-xl border-2 flex items-center justify-between gap-2 text-start transition-transform active:scale-[0.99] ${
                    selected
                      ? 'bg-light-primary-container/15 border-light-primary'
                      : ready
                      ? 'bg-light-surface-container-low border-wood-border'
                      : 'bg-light-surface-dim border-light-outline-variant opacity-80'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ItemIcon id={r.outputId} className="w-9 h-9 shrink-0" />
                    <div>
                      <h2 className="font-title text-sm sm:text-base leading-tight">
                        {trOut.name} {r.outputQty > 1 ? `×${r.outputQty}` : ''}
                      </h2>
                      <p className="font-label text-xs text-light-on-surface-variant">
                        {r.ingredients
                          .map(
                            (i) =>
                              `${trItem(language, i.itemId, ITEMS[i.itemId].name, '', '').name} ×${i.qty}`
                          )
                          .join(' · ')}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 font-label text-xs px-2.5 py-1 rounded-full ${
                      ready
                        ? 'bg-light-primary-container text-light-on-primary'
                        : r.requiresWorkshop && !hasWorkshop
                        ? 'bg-light-error-container text-light-on-error-container'
                        : 'bg-light-surface-container text-light-on-surface-variant'
                    }`}
                  >
                    {ready
                      ? t(language, 'craftBtn')
                      : r.requiresWorkshop && !hasWorkshop
                      ? t(language, 'needWorkshop')
                      : t(language, 'missingMats')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <aside className="md:col-span-5 p-4 rounded-xl bg-light-surface-container-low border-2 border-wood-border shadow flex flex-col gap-3">
          <header className="flex items-center gap-3 border-b border-light-outline-variant pb-2.5">
            <div className="w-14 h-14 rounded-xl bg-light-surface-container-high border-2 border-wood-border flex items-center justify-center shrink-0">
              <ItemIcon id={activeRecipe.outputId} className="w-10 h-10" />
            </div>
            <div>
              <h2 className="font-headline text-xl leading-tight">
                {trOutput.name} {activeRecipe.outputQty > 1 ? `×${activeRecipe.outputQty}` : ''}
              </h2>
              <span className="font-label text-xs text-light-on-surface-variant">
                +{activeRecipe.xpReward} XP
              </span>
            </div>
          </header>

          <p className="font-body text-xs sm:text-sm text-light-on-surface leading-relaxed">
            {language === 'fa' ? trOutput.description : activeRecipe.description}
          </p>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-xs text-light-on-surface-variant">
              {t(language, 'resources')}
            </span>
            {activeRecipe.ingredients.map((ing) => {
              const have = gameState.inventory[ing.itemId] || 0;
              const enough = have >= ing.qty;
              const ingTr = trItem(language, ing.itemId, ITEMS[ing.itemId].name, '', '');
              return (
                <div
                  key={ing.itemId}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-light-surface-container border border-wood-border"
                >
                  <span className="font-body text-xs sm:text-sm">{ingTr.name}</span>
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      enough ? 'text-light-primary' : 'text-light-error'
                    }`}
                  >
                    {have} / {ing.qty}
                  </span>
                </div>
              );
            })}
            {activeRecipe.requiresWorkshop && !hasWorkshop && (
              <div className="p-2 rounded-lg bg-light-error-container text-light-on-error-container font-label text-xs">
                {t(language, 'workshopNeeded')}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!activeReady}
            onClick={() => onCraft(activeRecipe.id)}
            className={`w-full inline-flex items-center justify-center gap-2 min-h-12 rounded-xl border-2 border-wood-border border-b-4 font-label text-sm transition-transform ${
              activeReady
                ? 'bg-light-primary-container text-light-on-primary active:translate-y-0.5'
                : 'bg-light-surface-dim text-light-on-surface-variant opacity-60 cursor-not-allowed'
            }`}
          >
            <Hammer className="w-4 h-4" />
            <span>
              {t(language, 'craftBtn')} · {trOutput.name}
            </span>
          </button>
        </aside>
      </div>
    </ModalShell>
  );
};

/* 3. FARMING & ANIMAL CARE MODAL */
export const FarmingModal: React.FC<{
  language?: LanguageCode;
  gameState: GameState;
  onClose: () => void;
  onPlantPlot: (plotId: string, crop: 'carrots' | 'berries' | 'wheat') => void;
  onWaterPlot: (plotId: string) => void;
  onHarvestPlot: (plotId: string) => void;
  onFeedAnimal: (animalId: string) => void;
  onCollectAnimal: (animalId: string) => void;
}> = ({
  language = 'en',
  gameState,
  onClose,
  onPlantPlot,
  onWaterPlot,
  onHarvestPlot,
  onFeedAnimal,
  onCollectAnimal,
}) => {
  const [selectedSeed, setSelectedSeed] = useState<'carrots' | 'berries' | 'wheat'>('carrots');
  const seedCounts = {
    carrots: gameState.inventory.carrot_seed || 0,
    berries: gameState.inventory.berry_seed || 0,
    wheat: gameState.inventory.wheat_seed || 0,
  };
  const tamedAnimals = gameState.animals.filter((a) => a.tamed);

  const cropLabel = (c: 'carrots' | 'berries' | 'wheat') =>
    trItem(language, c, ITEMS[c].name, '', '').name;

  return (
    <ModalShell label={t(language, 'farmingTitle')}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <Sprout className="w-7 h-7 text-hunger" />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">
              {t(language, 'farmingTitle')}
            </h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              {t(language, 'farmingSubtitle')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
        >
          <X className="w-4 h-4" />
          <span>{t(language, 'close')}</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-7 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-xl">{t(language, 'cropPlotsTab')}</h2>
            <div className="flex items-center gap-1.5">
              {(['carrots', 'berries', 'wheat'] as const).map((crop) => (
                <button
                  key={crop}
                  type="button"
                  onClick={() => setSelectedSeed(crop)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-label ${
                    selectedSeed === crop
                      ? 'bg-light-primary-container text-light-on-primary border-wood-border'
                      : 'bg-light-surface-container-low border-wood-border'
                  }`}
                >
                  {cropLabel(crop)} ({seedCounts[crop]})
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {gameState.plots.map((plot, idx) => {
              const cName = plot.cropId ? cropLabel(plot.cropId) : t(language, 'emptyPlot');

              return (
                <article
                  key={plot.id}
                  className={`p-3 rounded-xl border-2 flex flex-col gap-2 ${
                    plot.state === 'ready'
                      ? 'bg-light-surface-container-low border-light-primary'
                      : plot.state === 'needs_water'
                      ? 'bg-light-surface-container-low border-light-tertiary'
                      : plot.state === 'empty'
                      ? 'bg-light-surface-dim/60 border-dashed border-wood-border'
                      : 'bg-light-surface-container-low border-wood-border'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-title text-sm sm:text-base">
                      {language === 'fa' ? `باغچه ${idx + 1}` : plot.name} · {cName}
                    </span>
                    <span
                      className={`font-label text-[11px] px-2 py-0.5 rounded-full ${
                        plot.state === 'ready'
                          ? 'bg-light-primary-container text-light-on-primary'
                          : plot.state === 'needs_water'
                          ? 'bg-light-tertiary text-light-on-tertiary'
                          : 'bg-light-surface-dim text-light-on-surface'
                      }`}
                    >
                      {plot.state === 'ready'
                        ? t(language, 'readyToHarvest')
                        : plot.state === 'needs_water'
                        ? t(language, 'needsWater')
                        : plot.state === 'growing'
                        ? `${Math.round(plot.progress)}%`
                        : t(language, 'emptyPlot')}
                    </span>
                  </div>

                  {plot.state === 'ready' && (
                    <button
                      type="button"
                      onClick={() => onHarvestPlot(plot.id)}
                      className="w-full min-h-10 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
                    >
                      {t(language, 'harvestCrop')} · {cName}
                    </button>
                  )}

                  {plot.state === 'needs_water' && (
                    <button
                      type="button"
                      onClick={() => onWaterPlot(plot.id)}
                      className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-light-tertiary text-light-on-tertiary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
                    >
                      <Droplets className="w-4 h-4" />
                      <span>{t(language, 'waterCrop')}</span>
                    </button>
                  )}

                  {plot.state === 'growing' && (
                    <div className="w-full h-3 rounded-full bg-light-surface-dim border border-wood-border overflow-hidden">
                      <div
                        className="h-full bg-hunger transition-all"
                        style={{ width: `${plot.progress}%` }}
                      />
                    </div>
                  )}

                  {plot.state === 'empty' && (
                    <button
                      type="button"
                      disabled={seedCounts[selectedSeed] <= 0}
                      onClick={() => onPlantPlot(plot.id, selectedSeed)}
                      className={`w-full min-h-10 rounded-xl border-2 border-wood-border border-b-4 font-label text-sm ${
                        seedCounts[selectedSeed] > 0
                          ? 'bg-light-secondary text-light-on-secondary active:translate-y-0.5'
                          : 'bg-light-surface-dim text-light-on-surface-variant opacity-60 cursor-not-allowed'
                      }`}
                    >
                      {t(language, 'plantSeed')} ({cropLabel(selectedSeed)})
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </div>

        <aside className="md:col-span-5 flex flex-col gap-2.5">
          <h2 className="font-headline text-xl">{t(language, 'animalsTab')}</h2>
          <div className="p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-3">
            {tamedAnimals.map((animal) => (
              <div
                key={animal.id}
                className="flex items-center justify-between gap-2 pb-2.5 border-b last:border-b-0 last:pb-0 border-light-outline-variant"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-12 h-12 rounded-xl bg-light-surface-container border-2 border-wood-border flex items-center justify-center shrink-0">
                    <AnimalIcon species={animal.species} className="w-10 h-10" />
                  </div>
                  <div>
                    <h3 className="font-title text-sm sm:text-base">{trAnimal(language, animal.name)}</h3>
                    <p className="font-label text-xs text-light-primary">
                      {animal.produceReady
                        ? t(language, 'readyToHarvest')
                        : animal.happy
                        ? t(language, 'happy')
                        : t(language, 'hungry')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {animal.produceReady && (
                    <button
                      type="button"
                      onClick={() => onCollectAnimal(animal.id)}
                      className="px-3 min-h-10 rounded-xl bg-gold text-on-gold border-2 border-wood-border border-b-4 font-label text-xs active:translate-y-0.5"
                    >
                      {t(language, 'collectProduce')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onFeedAnimal(animal.id)}
                    className="px-3 min-h-10 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-xs active:translate-y-0.5"
                  >
                    {t(language, 'feedAnimal')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </ModalShell>
  );
};

/* 4. MAP & ISLAND DISCOVERY MODAL */
export const MapModal: React.FC<{
  language?: LanguageCode;
  gameState: GameState;
  onClose: () => void;
  onLaunchBoat: () => void;
  onVoyage: (destination: RegionId) => void;
  onFastTravel: (waystoneId: string) => void;
}> = ({ language = 'en', gameState, onClose, onLaunchBoat, onVoyage, onFastTravel }) => {
  const hasBoatKit = (gameState.inventory.boat_kit || 0) > 0;
  const activeRegion: RegionId = gameState.activeRegion || 'main';
  const isScouting = gameState.scoutTimer > 0;
  const boatsReady = gameState.mistReefUnlocked;
  const discoveredWaystones = gameState.discoveredWaystones || [];

  const projectMain = (wx: number, wy: number) => ({
    x: 224 + (wx / WORLD_WIDTH) * 320,
    y: 44 + (wy / WORLD_HEIGHT) * 165,
  });

  const projectEmerald = (wx: number, wy: number) => ({
    x: 24 + (wx / EMERALD_WORLD_WIDTH) * 195,
    y: 36 + (wy / EMERALD_WORLD_HEIGHT) * 144,
  });

  const projectMist = (wx: number, wy: number) => ({
    x: 560 + (wx / MIST_WORLD_WIDTH) * 200,
    y: 38 + (wy / MIST_WORLD_HEIGHT) * 140,
  });

  const projectShadow = (wx: number, wy: number) => ({
    x: 24 + (wx / SHADOW_WORLD_WIDTH) * 205,
    y: 256 + (wy / SHADOW_WORLD_HEIGHT) * 172,
  });

  const projectAshpeak = (wx: number, wy: number) => ({
    x: 545 + (wx / ASHPEAK_WORLD_WIDTH) * 215,
    y: 252 + (wy / ASHPEAK_WORLD_HEIGHT) * 172,
  });

  const projectVault = (wx: number, wy: number) => ({
    x: 308 + (wx / VAULT_WORLD_WIDTH) * 190,
    y: 318 + (wy / VAULT_WORLD_HEIGHT) * 130,
  });

  const projectByRegion = (reg: RegionId, wx: number, wy: number) => {
    switch (reg) {
      case 'mist_reef':
        return projectMist(wx, wy);
      case 'shadow_hollow':
        return projectShadow(wx, wy);
      case 'ashpeak_isle':
        return projectAshpeak(wx, wy);
      case 'emerald_jungle':
        return projectEmerald(wx, wy);
      case 'sunken_vault':
        return projectVault(wx, wy);
      default:
        return projectMain(wx, wy);
    }
  };

  const toPolygonPoints = (
    pts: { x: number; y: number }[],
    projector: (wx: number, wy: number) => { x: number; y: number }
  ) =>
    pts
      .map((p) => {
        const mapped = projector(p.x, p.y);
        return `${mapped.x.toFixed(1)},${mapped.y.toFixed(1)}`;
      })
      .join(' ');

  const mainShallowPts = toPolygonPoints(getIslandCoastlinePoints('main', 56, 48), projectMain);
  const mainSandPts = toPolygonPoints(getIslandCoastlinePoints('main', 56, 0), projectMain);
  const mainGrassPts = toPolygonPoints(getIslandCoastlinePoints('main', 56, -75), projectMain);
  const stormShallowPts = toPolygonPoints(
    getSecondaryMainIslandCoastlinePoints(48, 44),
    projectMain
  );
  const stormSandPts = toPolygonPoints(getSecondaryMainIslandCoastlinePoints(48, 0), projectMain);
  const stormGrassPts = toPolygonPoints(
    getSecondaryMainIslandCoastlinePoints(48, -68),
    projectMain
  );

  const emeraldShallowPts = toPolygonPoints(getIslandCoastlinePoints('emerald_jungle', 44, 42), projectEmerald);
  const emeraldSandPts = toPolygonPoints(getIslandCoastlinePoints('emerald_jungle', 44, 0), projectEmerald);
  const emeraldGrassPts = toPolygonPoints(getIslandCoastlinePoints('emerald_jungle', 44, -62), projectEmerald);

  const mistShallowPts = toPolygonPoints(getIslandCoastlinePoints('mist_reef', 44, 42), projectMist);
  const mistSandPts = toPolygonPoints(getIslandCoastlinePoints('mist_reef', 44, 0), projectMist);
  const mistGrassPts = toPolygonPoints(getIslandCoastlinePoints('mist_reef', 44, -60), projectMist);

  const shadowShallowPts = toPolygonPoints(getIslandCoastlinePoints('shadow_hollow', 48, 44), projectShadow);
  const shadowSandPts = toPolygonPoints(getIslandCoastlinePoints('shadow_hollow', 48, 0), projectShadow);
  const shadowGrassPts = toPolygonPoints(getIslandCoastlinePoints('shadow_hollow', 48, -65), projectShadow);

  const ashShallowPts = toPolygonPoints(getIslandCoastlinePoints('ashpeak_isle', 48, 42), projectAshpeak);
  const ashSandPts = toPolygonPoints(getIslandCoastlinePoints('ashpeak_isle', 48, 0), projectAshpeak);
  const ashGrassPts = toPolygonPoints(getIslandCoastlinePoints('ashpeak_isle', 48, -65), projectAshpeak);

  const vaultPts = toPolygonPoints(getIslandCoastlinePoints('sunken_vault', 44, 0), projectVault);

  const streamPath = MAIN_STREAM_POINTS.map(([wx, wy], idx) => {
    const p = projectMain(wx, wy);
    return `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(' ');

  const cascadePath = CASCADE_STREAM_POINTS.map(([wx, wy], idx) => {
    const p = projectMain(wx, wy);
    return `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(' ');

  const ruinsPin = projectMain(1950, 810);
  const pondPin = projectMain(2160, 1360);
  const lakeNePin = projectMain(2820, 840);
  const dockPin = projectMain(1920, 2240);
  const palace1Pin = projectMain(2620, 2130);
  const palace2Pin = projectMain(6080, 1480);
  const emeraldDockPin = projectEmerald(390, 960);
  const emeraldTemplePin = projectEmerald(1580, 680);
  const mistDockPin = projectMist(425, 750);
  const mistObeliskPin = projectMist(1210, 510);
  const shadowDockPin = projectShadow(430, 1090);
  const ashDockPin = projectAshpeak(430, 1010);

  const playerPin = projectByRegion(activeRegion, gameState.player.x, gameState.player.y);

  const scoutNodes = isScouting
    ? gameState.nodes.filter(
        (n) =>
          (n.region || 'main') === activeRegion &&
          n.hp > 0 &&
          (Boolean(n.clueId || n.bookId) ||
            n.type === 'ruin_relic' ||
            n.type === 'metal_vein' ||
            n.type === 'obsidian_vein' ||
            n.type === 'ancient_chest' ||
            n.type === 'treasure_buried' ||
            n.type === 'reef_crystal' ||
            n.type === 'mist_obelisk')
      )
    : [];

  const surfaceIslands: { id: RegionId; buttonColor: string }[] = [
    { id: 'main', buttonColor: 'bg-light-primary-container text-light-on-primary' },
    { id: 'mist_reef', buttonColor: 'bg-light-tertiary text-light-on-tertiary' },
    { id: 'shadow_hollow', buttonColor: 'bg-light-secondary text-light-on-secondary' },
    { id: 'ashpeak_isle', buttonColor: 'bg-light-error text-light-on-error' },
    { id: 'emerald_jungle', buttonColor: 'bg-light-primary text-light-on-primary' },
  ];

  const activeRegionTr = trRegion(language, activeRegion, REGION_META[activeRegion]);

  return (
    <ModalShell label={t(language, 'mapTitle')}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <MapIcon className="w-7 h-7 text-light-tertiary" />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">
              {t(language, 'mapTitle')}
            </h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              {t(language, 'discoveredZones')}: {gameState.discoveredZones.length} ·{' '}
              {t(language, 'waystonesLabel')}: {discoveredWaystones.length}/{WAYSTONES.length} ·{' '}
              {activeRegionTr.name}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
        >
          <X className="w-4 h-4" />
          <span>{t(language, 'close')}</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <div className="md:col-span-8 flex flex-col gap-2">
          <div className="relative rounded-xl border-2 border-wood-border overflow-hidden bg-light-tertiary-container flex items-center justify-center">
            <svg viewBox="0 0 800 480" className="w-full h-full" aria-label={t(language, 'mapTitle')}>
              <defs>
                <clipPath id="playerPortraitClip">
                  <circle cx={playerPin.x} cy={playerPin.y} r="14" />
                </clipPath>
              </defs>
              <rect width="800" height="480" fill="#0B5E9C" />

              {/* Starter Island + Titan's Bridge + Stormfang Citadel Isle */}
              <polygon points={mainShallowPts} fill="#2BB5E8" />
              <polygon points={stormShallowPts} fill="#2297C9" />
              <polygon points={mainSandPts} fill="#F2CF7E" />
              <polygon points={mainGrassPts} fill="#5CA232" />
              <polygon points={stormSandPts} fill="#D8BD7F" />
              <polygon points={stormGrassPts} fill="#366E3E" />
              <line
                x1={projectMain(MAIN_SEA_BRIDGE.xMin, MAIN_SEA_BRIDGE.yCenter).x}
                y1={projectMain(MAIN_SEA_BRIDGE.xMin, MAIN_SEA_BRIDGE.yCenter).y}
                x2={projectMain(MAIN_SEA_BRIDGE.xMax, MAIN_SEA_BRIDGE.yCenter).x}
                y2={projectMain(MAIN_SEA_BRIDGE.xMax, MAIN_SEA_BRIDGE.yCenter).y}
                stroke="#C97E3B"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <line
                x1={projectMain(MAIN_SEA_BRIDGE.xMin, MAIN_SEA_BRIDGE.yCenter).x}
                y1={projectMain(MAIN_SEA_BRIDGE.xMin, MAIN_SEA_BRIDGE.yCenter).y}
                x2={projectMain(MAIN_SEA_BRIDGE.xMax, MAIN_SEA_BRIDGE.yCenter).x}
                y2={projectMain(MAIN_SEA_BRIDGE.xMax, MAIN_SEA_BRIDGE.yCenter).y}
                stroke="#FFE082"
                strokeWidth="1.4"
                strokeDasharray="3 3"
              />
              <path d={streamPath} stroke="#1E88E5" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <path d={cascadePath} stroke="#29B6F6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <ellipse cx={pondPin.x} cy={pondPin.y} rx="9" ry="6" fill="#1E88E5" stroke="#FFFFFF" strokeWidth="1" />
              <ellipse cx={lakeNePin.x} cy={lakeNePin.y} rx="8" ry="6" fill="#29B6F6" stroke="#FFFFFF" strokeWidth="1" />
              <rect x={ruinsPin.x - 13} y={ruinsPin.y - 7} width="26" height="14" rx="3" fill="#90A4AE" stroke="#37474F" strokeWidth="1.4" />
              <rect x={dockPin.x - 8} y={dockPin.y - 5} width="16" height="10" rx="3" fill="#A05A2C" stroke="#4C2700" strokeWidth="1.4" />

              {/* TWO GRAND LUXURY PALACES */}
              <g>
                <rect x={palace1Pin.x - 12} y={palace1Pin.y - 9} width="24" height="18" rx="3" fill="#F5B82E" stroke="#4C2700" strokeWidth="2" />
                <polygon points={`${palace1Pin.x},${palace1Pin.y - 13} ${palace1Pin.x + 6},${palace1Pin.y - 6} ${palace1Pin.x - 6},${palace1Pin.y - 6}`} fill="#FFF8E1" stroke="#4C2700" strokeWidth="1.2" />
                <text x={palace1Pin.x} y={palace1Pin.y + 19} textAnchor="middle" fill="#FFE082" fontSize="8.5" fontWeight="bold">
                  {t(language, 'palace1Name')}
                </text>
              </g>
              <g>
                <rect x={palace2Pin.x - 12} y={palace2Pin.y - 9} width="24" height="18" rx="3" fill="#10B981" stroke="#064E3B" strokeWidth="2" />
                <polygon points={`${palace2Pin.x},${palace2Pin.y - 13} ${palace2Pin.x + 6},${palace2Pin.y - 6} ${palace2Pin.x - 6},${palace2Pin.y - 6}`} fill="#A7F3D0" stroke="#064E3B" strokeWidth="1.2" />
                <text x={palace2Pin.x} y={palace2Pin.y + 19} textAnchor="middle" fill="#A7F3D0" fontSize="8.5" fontWeight="bold">
                  {t(language, 'palace2Name')}
                </text>
              </g>

              <text x={ruinsPin.x} y={ruinsPin.y - 11} textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="bold">
                {trZone(language, 'Northern Stone Ruins')}
              </text>
              <text x="315" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="bold">
                {trZone(language, 'Central Base Camp')}
              </text>
              <text x="485" y="24" textAnchor="middle" fill="#FFCCBC" fontSize="10" fontWeight="bold">
                {trZone(language, 'Stormfang Citadel Isle')}
              </text>

              {/* Placed Player Structures */}
              {gameState.structures.map((st) => {
                const p = projectMain(st.x, st.y);
                const color =
                  st.type === 'campfire' || st.type === 'torch_post'
                    ? '#FF7043'
                    : st.type === 'house'
                    ? '#FFB74D'
                    : st.type === 'watchtower'
                    ? '#F5B82E'
                    : st.type === 'well' || st.type === 'bridge'
                    ? '#4DD0E1'
                    : '#D7CCC8';
                return (
                  <circle
                    key={st.id}
                    cx={p.x}
                    cy={p.y}
                    r={st.type === 'house' || st.type === 'watchtower' ? 4 : 2.8}
                    fill={color}
                    stroke="#3E2723"
                    strokeWidth="1.1"
                  />
                );
              })}

              {/* Emerald Canopy */}
              <g opacity={boatsReady ? 1 : 0.7}>
                <polygon points={emeraldShallowPts} fill="#1CA9C9" />
                <polygon points={emeraldSandPts} fill="#EED08B" />
                <polygon points={emeraldGrassPts} fill="#257D3B" />
                <rect x={emeraldDockPin.x - 6} y={emeraldDockPin.y - 5} width="12" height="10" rx="2" fill="#A05A2C" stroke="#4C2700" strokeWidth="1.2" />
                <circle cx={emeraldTemplePin.x} cy={emeraldTemplePin.y} r="4.5" fill="#69F0AE" stroke="#1B5E20" strokeWidth="1.2" />
                <text x="122" y="24" textAnchor="middle" fill="#E8F5E9" fontSize="10" fontWeight="bold">
                  {trRegion(language, 'emerald_jungle', REGION_META.emerald_jungle).name}
                </text>
              </g>

              {/* Mist Reef */}
              <g opacity={boatsReady ? 1 : 0.7}>
                <polygon points={mistShallowPts} fill="#2BB5E8" />
                <polygon points={mistSandPts} fill="#F2CF7E" />
                <polygon points={mistGrassPts} fill="#388E3C" />
                <rect x={mistDockPin.x - 6} y={mistDockPin.y - 5} width="12" height="10" rx="2" fill="#A05A2C" stroke="#4C2700" strokeWidth="1.2" />
                <circle cx={mistObeliskPin.x} cy={mistObeliskPin.y} r="4.5" fill="#4DD0E1" stroke="#FFFFFF" strokeWidth="1.2" />
                <text x="660" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="bold">
                  {trRegion(language, 'mist_reef', REGION_META.mist_reef).name}
                </text>
              </g>

              {/* Shadow Hollow */}
              <g opacity={boatsReady ? 1 : 0.7}>
                <polygon points={shadowShallowPts} fill="#1E5252" />
                <polygon points={shadowSandPts} fill="#8E7D60" />
                <polygon points={shadowGrassPts} fill="#3D5C3A" />
                <rect x={shadowDockPin.x - 6} y={shadowDockPin.y - 5} width="12" height="10" rx="2" fill="#A05A2C" stroke="#4C2700" strokeWidth="1.2" />
                <text x="126" y="245" textAnchor="middle" fill="#E0F2F1" fontSize="10" fontWeight="bold">
                  {trRegion(language, 'shadow_hollow', REGION_META.shadow_hollow).name}
                </text>
              </g>

              {/* Ashpeak Isle */}
              <g opacity={boatsReady ? 1 : 0.7}>
                <polygon points={ashShallowPts} fill="#37474F" />
                <polygon points={ashSandPts} fill="#524C48" />
                <polygon points={ashGrassPts} fill="#332F2D" />
                <circle cx={projectAshpeak(1560, 810).x} cy={projectAshpeak(1560, 810).y} r="9" fill="#FF5722" fillOpacity="0.8" />
                <rect x={ashDockPin.x - 6} y={ashDockPin.y - 5} width="12" height="10" rx="2" fill="#A05A2C" stroke="#4C2700" strokeWidth="1.2" />
                <text x="652" y="242" textAnchor="middle" fill="#FFCCBC" fontSize="10" fontWeight="bold">
                  {trRegion(language, 'ashpeak_isle', REGION_META.ashpeak_isle).name}
                </text>
              </g>

              {/* Sunken Vault */}
              <g opacity={gameState.sunkenVaultUnlocked || activeRegion === 'sunken_vault' ? 1 : 0.72}>
                <rect x="292" y="302" width="222" height="162" rx="12" fill="#11141E" stroke="#4DD0E1" strokeWidth="1.8" strokeDasharray="4 4" />
                <polygon points={vaultPts} fill="#363C4E" stroke="#1B1E28" strokeWidth="2" />
                <text x="403" y="456" textAnchor="middle" fill="#80DEEA" fontSize="9.5" fontWeight="bold">
                  {trRegion(language, 'sunken_vault', REGION_META.sunken_vault).name}
                </text>
              </g>

              {/* Sailing Routes */}
              <g stroke="#F5B82E" strokeWidth="2" strokeDasharray="6 6" fill="none" opacity="0.85">
                <path d={`M${dockPin.x - 8} ${dockPin.y} Q230 190 ${emeraldDockPin.x + 8} ${emeraldDockPin.y}`} />
                <path d={`M${dockPin.x + 8} ${dockPin.y} Q520 180 ${mistDockPin.x} ${mistDockPin.y}`} />
                <path d={`M${dockPin.x - 8} ${dockPin.y} Q265 280 ${shadowDockPin.x + 8} ${shadowDockPin.y}`} />
                <path d={`M${dockPin.x + 8} ${dockPin.y} Q515 275 ${ashDockPin.x - 8} ${ashDockPin.y}`} />
              </g>

              {/* Waystone Markers */}
              {WAYSTONES.map((ws) => {
                const p = projectByRegion(ws.region, ws.x, ws.y);
                const attuned = discoveredWaystones.includes(ws.id);
                return (
                  <polygon
                    key={ws.id}
                    points={`${p.x},${p.y - 5} ${p.x + 4},${p.y} ${p.x},${p.y + 5} ${p.x - 4},${p.y}`}
                    fill={attuned ? '#4DD0E1' : '#90A4AE'}
                    stroke="#0F172A"
                    strokeWidth="1.1"
                  />
                );
              })}

              {/* Watchtower Scouted Clues & Rare Nodes */}
              {scoutNodes.map((n) => {
                const p = projectByRegion(activeRegion, n.x, n.y);
                const isClue =
                  Boolean(n.clueId || n.bookId) ||
                  n.type === 'mist_obelisk' ||
                  n.type === 'ancient_chest' ||
                  n.type === 'treasure_buried';
                return (
                  <g key={n.id}>
                    <circle cx={p.x} cy={p.y} r="8" fill="none" stroke={isClue ? '#F5B82E' : '#4DD0E1'} strokeWidth="2" />
                    <circle cx={p.x} cy={p.y} r="3" fill={isClue ? '#F5B82E' : '#4DD0E1'} />
                  </g>
                );
              })}

              {/* Live Player Pin */}
              <g>
                <circle cx={playerPin.x} cy={playerPin.y} r="17" fill="#F5B82E" stroke="#3E2723" strokeWidth="2.5" />
                <image
                  href="/assets/game/explorer_portrait.png"
                  x={playerPin.x - 14}
                  y={playerPin.y - 14}
                  width="28"
                  height="28"
                  clipPath="url(#playerPortraitClip)"
                  preserveAspectRatio="xMidYMid slice"
                />
                <rect x={playerPin.x - 24} y={playerPin.y + 18} width="48" height="14" rx="5" fill="#1B1108" stroke="#F5B82E" strokeWidth="1" />
                <text x={playerPin.x} y={playerPin.y + 28} textAnchor="middle" fill="#F5B82E" fontSize="8.5" fontWeight="bold">
                  {t(language, 'currentLocation')}
                </text>
              </g>
            </svg>
          </div>

          {/* Map Legend */}
          <div className="flex flex-wrap items-center gap-3 px-3 py-2 rounded-xl bg-light-surface-container-low border-2 border-wood-border text-xs font-label">
            <span className="inline-flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-gold" />
              {t(language, 'legendPalace')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-gold border border-wood-border" />
              {t(language, 'legendCamp')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rotate-45 bg-[#4DD0E1] border border-wood-border" />
              {t(language, 'legendWaystone')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-1 rounded bg-[#C97E3B]" />
              {t(language, 'legendBridge')}
            </span>
          </div>
        </div>

        <aside className="md:col-span-4 flex flex-col gap-2 max-h-[60vh] overflow-y-auto game-scroll pr-1">
          {!boatsReady && (
            <article className="p-3 rounded-xl bg-light-surface-container-low border-2 border-gold flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-sm">{t(language, 'prepareBoatTitle')}</h2>
                <Anchor className="w-4 h-4 text-light-tertiary" />
              </div>
              <p className="font-body text-xs text-light-on-surface-variant">
                {hasBoatKit || gameState.boatBuilt
                  ? t(language, 'boatReadyDesc')
                  : t(language, 'boatNeedDesc')}
              </p>
              {(hasBoatKit || gameState.boatBuilt) && (
                <button
                  type="button"
                  onClick={onLaunchBoat}
                  className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-xs active:translate-y-0.5"
                >
                  <Anchor className="w-4 h-4" />
                  <span>{t(language, 'launchBoatBtn')}</span>
                </button>
              )}
            </article>
          )}

          {/* Ancient Waystones Fast Travel */}
          <article className="p-2.5 rounded-xl bg-light-surface-container-low border-2 border-light-tertiary flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-sm inline-flex items-center gap-1.5">
                <Navigation className="w-4 h-4 text-light-tertiary" />
                <span>{t(language, 'waystonesLabel')}</span>
              </h2>
              <span className="font-mono text-[11px] font-bold text-light-tertiary">
                {discoveredWaystones.length}/{WAYSTONES.length}
              </span>
            </div>
            {discoveredWaystones.length === 0 ? (
              <p className="font-body text-[11px] text-light-on-surface-variant">
                {t(language, 'lockedWaystone')}
              </p>
            ) : (
              <div className="flex flex-col gap-1">
                {WAYSTONES.filter((ws) => discoveredWaystones.includes(ws.id)).map((ws) => (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => onFastTravel(ws.id)}
                    className="w-full px-2.5 min-h-9 rounded-lg bg-light-tertiary text-light-on-tertiary border border-wood-border font-label text-[11px] flex items-center justify-between active:translate-y-0.5"
                  >
                    <span className="truncate">{trWaystone(language, ws.name)}</span>
                    <span className="shrink-0 opacity-90">{t(language, 'fastTravel')}</span>
                  </button>
                ))}
              </div>
            )}
          </article>

          {surfaceIslands.map(({ id, buttonColor }) => {
            const meta = trRegion(language, id, REGION_META[id]);
            const isHere = activeRegion === id;
            const unlocked = id === 'main' || boatsReady;
            return (
              <article
                key={id}
                className={`p-2.5 rounded-xl border-2 ${
                  isHere
                    ? 'bg-light-surface-container-low border-light-primary'
                    : unlocked
                    ? 'bg-light-surface-container-low border-wood-border'
                    : 'bg-light-surface-dim border-wood-border opacity-85'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-title text-sm">{meta.name}</h2>
                  <span className="font-label text-[10px] px-2 py-0.5 rounded-full bg-light-surface-dim border border-wood-border">
                    {isHere ? t(language, 'dockedHere') : meta.danger}
                  </span>
                </div>
                <p className="mt-0.5 font-body text-[11px] text-light-on-surface-variant">
                  {meta.environmentNote}
                </p>
                {unlocked && !isHere && (
                  <button
                    type="button"
                    onClick={() => onVoyage(id)}
                    className={`mt-2 w-full min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg ${buttonColor} border-2 border-wood-border border-b-4 font-label text-xs active:translate-y-0.5`}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>{t(language, 'voyageAction')}</span>
                  </button>
                )}
              </article>
            );
          })}

          <article className="p-2.5 rounded-xl bg-light-surface-dim border-2 border-wood-border">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-sm">
                {trRegion(language, 'sunken_vault', REGION_META.sunken_vault).name}
              </h2>
              <Radar className={`w-4 h-4 ${isScouting ? 'text-gold' : 'text-light-on-surface-variant'}`} />
            </div>
            <p className="mt-0.5 font-body text-[11px] text-light-on-surface-variant">
              {trRegion(language, 'sunken_vault', REGION_META.sunken_vault).environmentNote}
            </p>
          </article>
        </aside>
      </div>
    </ModalShell>
  );
};

/* 5. SKILLS & PROGRESSION MODAL */
export const SkillsModal: React.FC<{
  language?: LanguageCode;
  gameState: GameState;
  onClose: () => void;
  onUpgradeSkill: (key: keyof SkillLevels) => void;
}> = ({ language = 'en', gameState, onClose, onUpgradeSkill }) => {
  const { player, skills, books } = gameState;
  const xpPct = Math.min(100, Math.round((player.xp / player.xpToNext) * 100));

  const skillMeta: { key: keyof SkillLevels; title: string; desc: string }[] = [
    { key: 'gathering', title: t(language, 'gatheringSkill'), desc: t(language, 'gatheringDesc') },
    { key: 'crafting', title: t(language, 'craftingSkill'), desc: t(language, 'craftingDesc') },
    { key: 'farming', title: t(language, 'farmingSkill'), desc: t(language, 'farmingDesc') },
    { key: 'combat', title: t(language, 'combatSkill'), desc: t(language, 'combatDesc') },
  ];

  return (
    <ModalShell label={t(language, 'skillsTitle')}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-3">
          <img
            src="/assets/game/explorer_portrait.png"
            alt="Explorer"
            className="w-12 h-12 rounded-full object-cover border-2 border-wood-border"
          />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">
              {t(language, 'skillsTitle')}
            </h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              {t(language, 'skillPointsAvail')}:{' '}
              <strong className="text-light-primary">{player.skillPoints}</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
        >
          <X className="w-4 h-4" />
          <span>{t(language, 'close')}</span>
        </button>
      </header>

      <div className="p-3 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-gold text-on-gold border-2 border-wood-border font-mono text-sm font-bold tabular-nums">
            {t(language, 'levelShort')} {player.level}
          </span>
          <span className="font-title text-sm sm:text-base">{t(language, 'skillsSubtitle')}</span>
        </div>
        <div className="flex-1 min-w-[160px] h-4 rounded-full bg-light-surface-dim border-2 border-wood-border overflow-hidden">
          <div className="h-full bg-light-primary-container transition-all" style={{ width: `${xpPct}%` }} />
        </div>
        <span className="font-mono text-xs sm:text-sm font-bold tabular-nums">
          {player.xp} / {player.xpToNext} XP
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {skillMeta.map((s) => {
            const tier = skills[s.key];
            const canUpgrade = player.skillPoints > 0 && tier < 5;
            return (
              <article
                key={s.key}
                className="p-3 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-title text-base">{s.title}</h2>
                  <span className="font-label text-xs px-2.5 py-0.5 rounded-full bg-light-primary-container text-light-on-primary">
                    {tier} / 5
                  </span>
                </div>
                <p className="font-body text-xs text-light-on-surface-variant leading-relaxed">{s.desc}</p>
                <button
                  type="button"
                  disabled={!canUpgrade}
                  onClick={() => onUpgradeSkill(s.key)}
                  className={`w-full min-h-10 rounded-xl border-2 border-b-4 font-label text-xs ${
                    canUpgrade
                      ? 'bg-light-primary-container text-light-on-primary border-wood-border active:translate-y-0.5'
                      : 'bg-light-surface-dim text-light-on-surface-variant border-light-outline-variant cursor-not-allowed'
                  }`}
                >
                  {tier >= 5 ? t(language, 'maxedSkill') : t(language, 'upgradeSkill')}
                </button>
              </article>
            );
          })}
        </div>

        <aside className="md:col-span-5 p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-2.5">
          <div className="flex items-center gap-2 border-b border-light-outline-variant pb-2">
            <BookOpen className="w-5 h-5 text-light-secondary" />
            <h2 className="font-headline text-xl">{t(language, 'tabBooks')}</h2>
          </div>
          {books.map((b) => {
            const tb = trBook(language, b.id, b);
            return (
              <div
                key={b.id}
                className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                  b.discovered
                    ? 'bg-light-surface-container border-wood-border'
                    : 'bg-light-surface-dim border-light-outline-variant'
                }`}
              >
                <div>
                  <h3 className="font-title text-sm">{tb.title}</h3>
                  <p className="font-label text-xs text-light-on-surface-variant">
                    {b.discovered
                      ? `${t(language, 'discovered')} · ${tb.bonusText}`
                      : `${t(language, 'undiscovered')} · ${tb.locationHint}`}
                  </p>
                </div>
                {b.discovered ? (
                  <CheckCircle2 className="w-5 h-5 text-light-primary shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-light-on-surface-variant shrink-0" />
                )}
              </div>
            );
          })}
        </aside>
      </div>

      <section className="p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-2.5">
        <div className="flex items-center justify-between border-b border-light-outline-variant pb-1.5">
          <h2 className="font-headline text-xl">{t(language, 'missionsTitle')}</h2>
          <span className="font-label text-xs text-light-on-surface-variant">
            {t(language, 'dayLabel')} {gameState.day} · {gameState.discoveredZones.length}{' '}
            {t(language, 'discoveredZones')}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: language === 'fa' ? 'محصول برداشت‌شده' : 'Crops Harvested', value: gameState.stats.cropsHarvested },
            { label: language === 'fa' ? 'ماهی صیدشده' : 'Reef Fish Caught', value: gameState.stats.fishCaught || 0 },
            { label: language === 'fa' ? 'حیوانات اهلی' : 'Animals Tamed', value: gameState.stats.animalsTamed },
            { label: language === 'fa' ? 'دشمنان شکست‌خورده' : 'Threats Defeated', value: gameState.stats.enemiesDefeated },
            { label: language === 'fa' ? 'صندوق‌ها و گنج' : 'Chests & Treasures', value: gameState.stats.chestsLooted || 0 },
            { label: language === 'fa' ? 'سنگ‌راه‌های فعال' : 'Waystones Attuned', value: gameState.discoveredWaystones?.length || 0 },
            { label: language === 'fa' ? 'اقلام ساخته‌شده' : 'Items Crafted', value: gameState.stats.itemsCrafted },
            { label: language === 'fa' ? 'سازه‌های پایگاه' : 'Base Structures', value: gameState.structures.length },
          ].map((entry) => (
            <div
              key={entry.label}
              className="p-2.5 rounded-lg bg-light-surface-container border border-light-outline-variant flex items-center justify-between gap-2"
            >
              <span className="font-label text-xs text-light-on-surface-variant">{entry.label}</span>
              <span className="font-mono text-sm font-bold tabular-nums text-light-primary">
                {entry.value}
              </span>
            </div>
          ))}
        </div>
      </section>
    </ModalShell>
  );
};

/* 6. MISSIONS, STORY CLUES & ACHIEVEMENTS MODAL */
export const MissionsModal: React.FC<{
  language?: LanguageCode;
  gameState: GameState;
  onClose: () => void;
}> = ({ language = 'en', gameState, onClose }) => {
  const [viewTab, setViewTab] = useState<'journal' | 'achievements'>('journal');
  const hasShelterOrFire =
    gameState.structures.some((s) => s.type === 'house') &&
    gameState.structures.some((s) => s.type === 'campfire');

  const discoveredClueCount = gameState.clues.filter((c) => c.discovered).length;
  const unlockedAchs = gameState.achievementsUnlocked || [];
  const isFa = language === 'fa';
  const tasks = [
    {
      title: isFa ? 'ساخت پناهگاه و آتش اردوگاه' : 'Build a Shelter & Campfire',
      desc: isFa ? 'یک کلبه پناهگاه و آتش اردوگاه در پایگاه بسازید.' : 'Establish a safe base with a Shelter House and Campfire.',
      done: hasShelterOrFire,
      badge: hasShelterOrFire ? t(language, 'discovered') : '...',
    },
    {
      title: isFa ? 'ورود به کاخ سلطنتی سولاریوم' : 'Explore Solarium Royal Palace',
      desc: isFa
        ? 'از دروازه جنوبی کاخ سولاریوم در جزیره اصلی وارد شوید و از راه‌پله طبقه بالا بالا بروید.'
        : 'Enter the grand gates of Solarium Palace on Starter Island and climb to the upper floor.',
      done: gameState.discoveredZones.includes('Solarium Royal Estate'),
      badge: gameState.discoveredZones.includes('Solarium Royal Estate') ? t(language, 'discovered') : t(language, 'palace1Name'),
    },
    {
      title: isFa ? 'کاوش کاخ امپراتوری یشم و ابسیدین' : 'Explore Obsidian-Jade Imperial Palace',
      desc: isFa
        ? 'از پل تایتان عبور کرده و وارد کاخ امپراتوری در جزیره شرقی استورم‌فنگ شوید.'
        : "Cross Titan's Bridge to Stormfang Isle and explore both floors of the Imperial Palace.",
      done: gameState.discoveredZones.includes('Obsidian-Jade Imperial Palace'),
      badge: gameState.discoveredZones.includes('Obsidian-Jade Imperial Palace') ? t(language, 'discovered') : t(language, 'palace2Name'),
    },
    {
      title: isFa ? 'سفر دریایی به مجمع‌الجزایر' : 'Sail Across the Archipelago',
      desc: isFa
        ? 'کیت قایق بادی را بسازید و به صخره‌های مه، دره سایه، اش‌پیک و جنگل زمرد بروید.'
        : 'Craft an Outrigger Boat Kit and sail to Mist Reef, Shadow Hollow, Ashpeak & Emerald Canopy.',
      done: gameState.discoveredZones.includes('Mist Reef Outpost'),
      badge: gameState.mistReefUnlocked ? t(language, 'voyageAction') : t(language, 'boatKitCount', { count: gameState.inventory.boat_kit || 0 }),
    },
    {
      title: isFa ? 'کشف تمام خاطرات گمشده' : 'Recover All Lost Memories',
      desc: isFa
        ? 'ویرانه‌ها، معابد، اردوگاه‌ها و دخمه‌های زیرزمینی را برای یافتن سرنخ‌ها بگردید.'
        : 'Inspect ruins, temples, abandoned camps, and ancient shrines to piece together your past.',
      done: discoveredClueCount >= gameState.clues.length,
      badge: `${discoveredClueCount}/${gameState.clues.length}`,
    },
  ];

  return (
    <ModalShell label={t(language, 'missionsTitle')}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-7 h-7 text-light-secondary" />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">
              {t(language, 'missionsTitle')}
            </h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              {t(language, 'cluesLabel')}: {discoveredClueCount}/{gameState.clues.length} ·{' '}
              {t(language, 'tabAchievements')}: {unlockedAchs.length}/{ACHIEVEMENTS.length} ·{' '}
              {t(language, 'discoveredZones')}: {gameState.discoveredZones.length}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-light-surface-dim border-2 border-wood-border">
            <button
              type="button"
              onClick={() => setViewTab('journal')}
              className={`px-3 min-h-9 rounded-lg font-label text-xs ${
                viewTab === 'journal'
                  ? 'bg-light-primary-container text-light-on-primary border border-wood-border'
                  : 'text-light-on-surface'
              }`}
            >
              {t(language, 'tabClues')}
            </button>
            <button
              type="button"
              onClick={() => setViewTab('achievements')}
              className={`px-3 min-h-9 rounded-lg font-label text-xs inline-flex items-center gap-1 ${
                viewTab === 'achievements'
                  ? 'bg-gold text-on-gold border border-wood-border'
                  : 'text-light-on-surface'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>
                {t(language, 'tabAchievements')} ({unlockedAchs.length}/{ACHIEVEMENTS.length})
              </span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
          >
            <X className="w-4 h-4" />
            <span>{t(language, 'close')}</span>
          </button>
        </div>
      </header>

      {viewTab === 'journal' ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-6 flex flex-col gap-2.5">
            <h2 className="font-headline text-xl">{t(language, 'tabClues')}</h2>
            {gameState.clues.map((clue) => {
              const tc = trClue(language, clue.id, clue);
              return clue.discovered ? (
                <article
                  key={clue.id}
                  className="p-3 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-title text-sm sm:text-base">{tc.title}</h3>
                    <span className="font-label text-xs px-2 py-0.5 rounded-full bg-light-primary-container text-light-on-primary">
                      #{clue.number}
                    </span>
                  </div>
                  <p className="font-body text-xs text-light-on-surface-variant leading-relaxed">
                    {tc.summary}
                  </p>
                </article>
              ) : (
                <article
                  key={clue.id}
                  className="p-3 rounded-xl bg-light-surface-dim border-2 border-dashed border-light-outline-variant flex items-center justify-between gap-2"
                >
                  <div>
                    <h3 className="font-title text-sm text-light-on-surface-variant">
                      {t(language, 'undiscovered')} #{clue.number}
                    </h3>
                    <p className="font-label text-xs text-light-on-surface-variant">
                      {t(language, 'hintPrefix')} {tc.locationHint}
                    </p>
                  </div>
                  <HelpCircle className="w-5 h-5 text-light-on-surface-variant shrink-0" />
                </article>
              );
            })}
          </div>

          <div className="md:col-span-6 flex flex-col gap-2.5">
            <h2 className="font-headline text-xl">{t(language, 'missionsSubtitle')}</h2>
            {tasks.map((task) => (
              <article
                key={task.title}
                className="p-3 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex items-center justify-between gap-2"
              >
                <div>
                  <h3 className="font-title text-sm sm:text-base">{task.title}</h3>
                  <p className="font-body text-xs text-light-on-surface-variant leading-relaxed">
                    {task.desc}
                  </p>
                </div>
                {task.done ? (
                  <CheckCircle2 className="w-6 h-6 text-light-primary shrink-0" />
                ) : (
                  <span className="shrink-0 font-label text-xs px-2.5 py-1 rounded-full bg-gold text-on-gold border border-wood-border">
                    {task.badge}
                  </span>
                )}
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const done = unlockedAchs.includes(ach.id);
            const prog = Math.min(ach.target, getAchievementProgress(ach, gameState));
            const pct = Math.round((prog / ach.target) * 100);
            const ta = trAchievement(language, ach.id, ach);
            return (
              <article
                key={ach.id}
                className={`p-3.5 rounded-xl border-2 flex flex-col gap-2 ${
                  done
                    ? 'bg-light-surface-container-low border-gold'
                    : 'bg-light-surface-dim border-wood-border'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Trophy className={`w-4 h-4 shrink-0 ${done ? 'text-gold' : 'text-light-on-surface-variant'}`} />
                      <h2 className="font-title text-sm sm:text-base">{ta.title}</h2>
                    </div>
                    <p className="mt-0.5 font-body text-xs text-light-on-surface-variant">{ta.description}</p>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                      done
                        ? 'bg-gold text-on-gold border-wood-border'
                        : 'bg-light-surface-container text-light-on-surface border-light-outline-variant'
                    }`}
                  >
                    {done ? t(language, 'unlockedBadge') : `+${ach.xpReward} XP`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2.5 rounded-full bg-light-surface-container border border-wood-border overflow-hidden">
                    <div
                      className={`h-full transition-all ${done ? 'bg-gold' : 'bg-light-primary-container'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums">
                    {prog} / {ach.target}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};

/* 6B. SHELTER HOUSE REST MODAL */
export const ShelterRestModal: React.FC<{
  language?: LanguageCode;
  gameState: GameState;
  onClose: () => void;
  onRest: (mode: 'quick' | 'dawn') => void;
}> = ({ language = 'en', gameState, onClose, onRest }) => (
  <ModalShell label={t(language, 'shelterTitle')} maxWidth="max-w-lg">
    <header className="flex items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
      <div className="flex items-center gap-2.5">
        <Home className="w-7 h-7 text-light-secondary" />
        <div>
          <h1 className="font-headline text-2xl leading-none">{t(language, 'shelterTitle')}</h1>
          <p className="font-label text-xs text-light-on-surface-variant">
            {t(language, 'dayLabel')} {gameState.day} · {t(language, 'health')}{' '}
            {Math.round(gameState.meters.health)}% · {t(language, 'energy')}{' '}
            {Math.round(gameState.meters.energy)}%
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="inline-flex items-center gap-1.5 px-3 min-h-11 rounded-xl bg-light-surface-dim text-light-on-surface border-2 border-wood-border font-label text-xs"
      >
        <X className="w-4 h-4" />
        <span>{t(language, 'close')}</span>
      </button>
    </header>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <article className="p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-light-primary">
            <Flame className="w-5 h-5" />
            <h2 className="font-title text-base">{t(language, 'quickRestTitle')}</h2>
          </div>
          <p className="mt-1 font-body text-xs text-light-on-surface-variant leading-relaxed">
            {t(language, 'quickRestDesc')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onRest('quick')}
          className="w-full min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
        >
          {t(language, 'quickRestBtn')}
        </button>
      </article>

      <article className="p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-light-tertiary">
            {gameState.timeOfDay > 0.6 ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            <h2 className="font-title text-base">{t(language, 'sleepDawnTitle')}</h2>
          </div>
          <p className="mt-1 font-body text-xs text-light-on-surface-variant leading-relaxed">
            {t(language, 'sleepDawnDesc')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onRest('dawn')}
          className="w-full min-h-11 rounded-xl bg-gold text-on-gold border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
        >
          {t(language, 'sleepDawnBtn')}
        </button>
      </article>
    </div>
  </ModalShell>
);

/* 6C. SHORE DOCK & VOYAGE MODAL */
export const VoyageModal: React.FC<{
  language?: LanguageCode;
  gameState: GameState;
  onClose: () => void;
  onLaunchBoat: () => void;
  onVoyage: (destination: RegionId) => void;
}> = ({ language = 'en', gameState, onClose, onLaunchBoat, onVoyage }) => {
  const activeRegion: RegionId = gameState.activeRegion || 'main';
  const hasBoatKit = (gameState.inventory.boat_kit || 0) > 0;
  const activeMeta = trRegion(language, activeRegion, REGION_META[activeRegion]);
  const sailRegions: { id: RegionId; btnClass: string }[] = [
    { id: 'main', btnClass: 'bg-light-primary-container text-light-on-primary' },
    { id: 'mist_reef', btnClass: 'bg-light-tertiary text-light-on-tertiary' },
    { id: 'shadow_hollow', btnClass: 'bg-light-secondary text-light-on-secondary' },
    { id: 'ashpeak_isle', btnClass: 'bg-light-error text-light-on-error' },
    { id: 'emerald_jungle', btnClass: 'bg-light-primary text-light-on-primary' },
  ];

  return (
    <ModalShell label={t(language, 'voyageTitle')} maxWidth="max-w-xl">
      <header className="flex items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <Anchor className="w-7 h-7 text-light-tertiary" />
          <div>
            <h1 className="font-headline text-2xl leading-none">{t(language, 'voyageTitle')}</h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              {t(language, 'mooredAt', { region: activeMeta.name })}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3 min-h-11 rounded-xl bg-light-surface-dim text-light-on-surface border-2 border-wood-border font-label text-xs"
        >
          <X className="w-4 h-4" />
          <span>{t(language, 'close')}</span>
        </button>
      </header>

      {!gameState.mistReefUnlocked ? (
        <div className="p-4 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-3">
          <h2 className="font-title text-base">{t(language, 'prepareBoatTitle')}</h2>
          <p className="font-body text-xs sm:text-sm text-light-on-surface-variant leading-relaxed">
            {hasBoatKit || gameState.boatBuilt
              ? t(language, 'boatReadyDesc')
              : t(language, 'boatNeedDesc')}
          </p>
          {hasBoatKit || gameState.boatBuilt ? (
            <button
              type="button"
              onClick={onLaunchBoat}
              className="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
            >
              <Anchor className="w-4 h-4" />
              <span>{t(language, 'launchBoatBtn')}</span>
            </button>
          ) : (
            <div className="p-2.5 rounded-lg bg-light-surface-dim border border-light-outline-variant font-label text-xs text-light-on-surface-variant">
              {t(language, 'boatKitCount', { count: gameState.inventory.boat_kit || 0 })}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 max-h-[58vh] overflow-y-auto game-scroll pr-1">
          {sailRegions.map(({ id, btnClass }) => {
            const meta = trRegion(language, id, REGION_META[id]);
            const isHere = activeRegion === id;
            return (
              <article
                key={id}
                className="p-3 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-title text-base">{meta.name}</h2>
                    <span className="font-label text-[10px] px-2 py-0.5 rounded-full bg-light-surface-dim border border-wood-border">
                      {meta.danger}
                    </span>
                  </div>
                  <p className="font-body text-xs text-light-on-surface-variant">
                    {meta.environmentNote}
                  </p>
                </div>
                {isHere ? (
                  <span className="shrink-0 px-3 py-1.5 rounded-full bg-light-surface-dim border border-wood-border font-label text-xs">
                    {t(language, 'dockedHere')}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onVoyage(id)}
                    className={`shrink-0 px-3.5 min-h-11 rounded-xl ${btnClass} border-2 border-wood-border border-b-4 font-label text-xs active:translate-y-0.5`}
                  >
                    {t(language, 'voyageAction')}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};

/* 7. PROFESSIONAL 4-TAB PAUSE & SETTINGS STUDIO MODAL */
export const PauseSettingsModal: React.FC<{
  inActiveGame: boolean;
  lastSavedAt: string | null;
  hasUnsavedChanges: boolean;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onManualSave: () => void;
  onClose: () => void;
  onReturnToMainMenu: () => void;
}> = ({
  inActiveGame,
  lastSavedAt,
  hasUnsavedChanges,
  settings,
  onUpdateSettings,
  onManualSave,
  onClose,
  onReturnToMainMenu,
}) => {
  const lang: LanguageCode = settings.language || 'en';
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [settingsTab, setSettingsTab] = useState<'graphics' | 'audio' | 'controls' | 'gameplay'>(
    'graphics'
  );
  const confirmDialogRef = useRef<HTMLDialogElement | null>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const activeControlSize: ControlSize =
    settings.controlSize || (settings.largeControls ? 'large' : 'standard');
  const activeGrassDetail: GrassDetail = settings.grassDetail || 'extreme';
  const activeViewDistance: ViewDistanceMode = settings.viewDistance || 'far';
  const activeWind: WindStrengthMode = settings.windStrength || 'breezy';
  const activeRaidIntensity: RaidIntensityMode = settings.raidIntensity || 'fierce';
  const activeFov = settings.cameraFov ?? 66;
  const activeSens = settings.lookSensitivity ?? 1.0;
  const activeAimSens = settings.aimSensitivity ?? 0.65;
  const activeTouchOpacity = settings.touchControlOpacity ?? 85;
  const activeZoom = settings.cameraZoom || 1.0;
  const activeShadowQuality: ShadowQuality = settings.shadowQuality || 'high';
  const activeResScale = settings.resolutionScale ?? 1.0;
  const activeVfx: VfxQuality = settings.vfxQuality || 'high';
  const activeMaster = settings.masterVolume ?? 90;
  const activeChStyle: CrosshairStyle = settings.crosshairStyle || 'tactical';
  const activeChSize: CrosshairSize = settings.crosshairSize || 'md';
  const activeChColor = settings.crosshairColor || '#F5B82E';

  const handleSave = () => {
    onManualSave();
    setSaveToast(t(lang, 'savedLocallyToast'));
  };

  const handleRequestLeave = () => {
    if (hasUnsavedChanges && confirmDialogRef.current) {
      confirmDialogRef.current.showModal();
    } else {
      onReturnToMainMenu();
    }
  };

  return (
    <ModalShell label={t(lang, 'settingsStudioTitle')} maxWidth="max-w-4xl">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-light-outline-variant pb-2.5">
        <div className="flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-light-secondary" />
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl leading-none">
              {inActiveGame ? t(lang, 'pausedSettingsTitle') : t(lang, 'settingsStudioTitle')}
            </h1>
            <p className="font-label text-xs text-light-on-surface-variant">
              {t(lang, 'settingsSubline')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-4 min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{inActiveGame ? t(lang, 'resumeGame') : t(lang, 'back')}</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {inActiveGame && (
          <div className="md:col-span-4 flex flex-col gap-3">
            <div className="p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-2">
              <h2 className="font-headline text-xl">{t(lang, 'localSaveTitle')}</h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                {saveToast ||
                  (lastSavedAt
                    ? t(lang, 'lastSavedAt', { time: lastSavedAt })
                    : t(lang, 'deviceOnlySave'))}
              </p>
              <button
                type="button"
                onClick={handleSave}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
              >
                <Save className="w-4 h-4" />
                <span>{t(lang, 'saveNowBtn')}</span>
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-2">
              <h2 className="font-headline text-xl">{t(lang, 'exitSessionTitle')}</h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                {t(lang, 'exitSessionDesc')}
              </p>
              <button
                type="button"
                onClick={handleRequestLeave}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-light-error text-light-on-error border-2 border-wood-border border-b-4 font-label text-sm active:translate-y-0.5"
              >
                <LogOut className="w-4 h-4" />
                <span>{t(lang, 'returnMainMenuBtn')}</span>
              </button>
            </div>
          </div>
        )}

        <div
          className={`${
            inActiveGame ? 'md:col-span-8' : 'md:col-span-12'
          } p-3.5 rounded-xl bg-light-surface-container-low border-2 border-wood-border flex flex-col gap-3`}
        >
          {/* 4-Tab Studio Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-light-surface-dim border border-wood-border">
            {[
              { id: 'graphics' as const, label: t(lang, 'tabGraphics'), icon: <Sliders className="w-4 h-4" /> },
              { id: 'audio' as const, label: t(lang, 'tabAudio'), icon: <Volume2 className="w-4 h-4" /> },
              { id: 'controls' as const, label: t(lang, 'tabControls'), icon: <Gamepad2 className="w-4 h-4" /> },
              { id: 'gameplay' as const, label: t(lang, 'tabGameplay'), icon: <Globe className="w-4 h-4" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSettingsTab(tab.id)}
                className={`min-h-10 px-2 rounded-lg font-label text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors ${
                  settingsTab === tab.id
                    ? 'bg-light-primary-container text-light-on-primary border-2 border-wood-border shadow-sm'
                    : 'text-light-on-surface hover:bg-light-surface-container'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            ))}
          </div>

          {settingsTab === 'graphics' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-sm">{t(lang, 'graphicsPreset')}</span>
                  <span className="font-label text-[11px] text-light-on-surface-variant capitalize">
                    {t(lang, 'deviceTier')}: {detectDeviceGraphicsTier()}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'auto', label: t(lang, 'presetAuto') },
                      { id: 'low', label: t(lang, 'presetLow') },
                      { id: 'medium', label: t(lang, 'presetMedium') },
                      { id: 'high', label: t(lang, 'presetHigh') },
                      { id: 'ultra', label: t(lang, 'presetUltra') },
                    ] as { id: GraphicsQuality; label: string }[]
                  ).map((gq) => (
                    <button
                      key={gq.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, graphicsQuality: gq.id })}
                      className={`min-h-10 rounded-lg border-2 border-wood-border font-label text-xs ${
                        (settings.graphicsQuality || 'ultra') === gq.id
                          ? 'bg-light-primary-container text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      {gq.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 border-t border-light-outline-variant pt-2.5">
                <div className="flex flex-col gap-1">
                  <span className="font-title text-xs sm:text-sm">{t(lang, 'shadowQualityLabel')}</span>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'off', label: t(lang, 'shadowOff') },
                        { id: 'low', label: t(lang, 'shadowLow') },
                        { id: 'medium', label: t(lang, 'shadowMed') },
                        { id: 'high', label: t(lang, 'shadowHigh') },
                      ] as { id: ShadowQuality; label: string }[]
                    ).map((sq) => (
                      <button
                        key={sq.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, shadowQuality: sq.id })}
                        className={`min-h-9 rounded-lg border-2 border-wood-border font-label text-[11px] ${
                          activeShadowQuality === sq.id
                            ? 'bg-light-primary-container text-light-on-primary'
                            : 'bg-light-surface-container text-light-on-surface'
                        }`}
                      >
                        {sq.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="font-title text-xs sm:text-sm">{t(lang, 'resolutionScaleLabel')}</span>
                  <div className="grid grid-cols-4 gap-1">
                    {[0.65, 0.85, 1.0, 1.25].map((rs) => (
                      <button
                        key={rs}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, resolutionScale: rs })}
                        className={`min-h-9 rounded-lg border-2 border-wood-border font-mono text-[11px] font-bold ${
                          Math.abs(activeResScale - rs) < 0.05
                            ? 'bg-light-primary-container text-light-on-primary'
                            : 'bg-light-surface-container text-light-on-surface'
                        }`}
                      >
                        {Math.round(rs * 100)}%
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="font-title text-xs sm:text-sm">{t(lang, 'vfxQualityLabel')}</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'low', label: t(lang, 'presetLow') },
                        { id: 'medium', label: t(lang, 'presetMedium') },
                        { id: 'high', label: t(lang, 'presetHigh') },
                      ] as { id: VfxQuality; label: string }[]
                    ).map((vq) => (
                      <button
                        key={vq.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, vfxQuality: vq.id })}
                        className={`min-h-9 rounded-lg border-2 border-wood-border font-label text-[11px] ${
                          activeVfx === vq.id
                            ? 'bg-light-primary-container text-light-on-primary'
                            : 'bg-light-surface-container text-light-on-surface'
                        }`}
                      >
                        {vq.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-2.5">
                <span className="font-title text-sm">{t(lang, 'grassQualityLabel')}</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'standard', label: t(lang, 'grassStandard') },
                      { id: 'dense', label: t(lang, 'grassDense') },
                      { id: 'ultra', label: t(lang, 'grassUltra') },
                      { id: 'extreme', label: t(lang, 'grassExtreme') },
                    ] as { id: GrassDetail; label: string }[]
                  ).map((gd) => (
                    <button
                      key={gd.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, grassDetail: gd.id })}
                      className={`min-h-10 rounded-xl border-2 border-wood-border font-label text-xs ${
                        activeGrassDetail === gd.id
                          ? 'bg-light-primary-container text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      {gd.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-light-outline-variant pt-2.5">
                <div className="flex flex-col gap-1.5">
                  <span className="font-title text-sm">{t(lang, 'viewDistanceLabel')}</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'standard', label: t(lang, 'viewStandard') },
                        { id: 'far', label: t(lang, 'viewFar') },
                        { id: 'crystal', label: t(lang, 'viewCrystal') },
                      ] as { id: ViewDistanceMode; label: string }[]
                    ).map((vd) => (
                      <button
                        key={vd.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, viewDistance: vd.id })}
                        className={`min-h-9 rounded-lg border-2 border-wood-border font-label text-xs ${
                          activeViewDistance === vd.id
                            ? 'bg-light-primary-container text-light-on-primary'
                            : 'bg-light-surface-container text-light-on-surface'
                        }`}
                      >
                        {vd.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="font-title text-sm">{t(lang, 'windSwayLabel')}</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'calm', label: t(lang, 'windCalm') },
                        { id: 'breezy', label: t(lang, 'windBreezy') },
                        { id: 'gale', label: t(lang, 'windGale') },
                      ] as { id: WindStrengthMode; label: string }[]
                    ).map((wm) => (
                      <button
                        key={wm.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, windStrength: wm.id })}
                        className={`min-h-9 rounded-lg border-2 border-wood-border font-label text-xs ${
                          activeWind === wm.id
                            ? 'bg-light-primary-container text-light-on-primary'
                            : 'bg-light-surface-container text-light-on-surface'
                        }`}
                      >
                        {wm.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-light-outline-variant pt-2.5">
                <div className="flex flex-col gap-1.5">
                  <span className="font-title text-sm">{t(lang, 'cameraModeLabel')}</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'third_person', label: t(lang, 'camThird') },
                        { id: 'first_person', label: t(lang, 'camFirst') },
                        { id: 'isometric', label: t(lang, 'camIso') },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, cameraMode: mode.id })}
                        className={`min-h-9 rounded-lg border-2 border-wood-border font-label text-[11px] px-1 ${
                          (settings.cameraMode || 'third_person') === mode.id
                            ? 'bg-light-primary-container text-light-on-primary'
                            : 'bg-light-surface-container text-light-on-surface'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="font-title text-sm">{t(lang, 'cameraZoomLabel')}</span>
                  <div className="grid grid-cols-4 gap-1">
                    {[0.85, 1.0, 1.15, 1.3].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, cameraZoom: val })}
                        className={`min-h-9 rounded-lg border-2 border-wood-border font-mono text-xs font-bold ${
                          Math.abs(activeZoom - val) < 0.03
                            ? 'bg-light-primary-container text-light-on-primary'
                            : 'bg-light-surface-container text-light-on-surface'
                        }`}
                      >
                        {val}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 border-t border-light-outline-variant pt-2.5">
                <span className="font-title text-sm tabular-nums">
                  {t(lang, 'cameraFovLabel')} ({activeFov}°)
                </span>
                <input
                  type="range"
                  min={54}
                  max={86}
                  step={2}
                  value={activeFov}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, cameraFov: Number(e.target.value) })
                  }
                  className="w-44 accent-light-primary"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-light-outline-variant pt-2.5">
                {[
                  { key: 'dynamicShadows' as const, label: t(lang, 'optDynamicShadows'), val: settings.dynamicShadows !== false },
                  { key: 'waterEffects' as const, label: t(lang, 'optWaterEffects'), val: settings.waterEffects !== false },
                  { key: 'bloomGlow' as const, label: t(lang, 'optBloomGlow'), val: settings.bloomGlow !== false },
                  { key: 'weatherParticles' as const, label: t(lang, 'optWeatherParticles'), val: settings.weatherParticles !== false },
                  { key: 'ambientWildlife' as const, label: t(lang, 'optAmbientWildlife'), val: settings.ambientWildlife !== false },
                  { key: 'screenShake' as const, label: t(lang, 'optScreenShake'), val: settings.screenShake !== false },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-light-surface-container border border-wood-border cursor-pointer"
                  >
                    <span className="font-body text-xs">{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={opt.val}
                      onChange={(e) => onUpdateSettings({ ...settings, [opt.key]: e.target.checked })}
                      className="w-5 h-5 accent-light-primary shrink-0"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {settingsTab === 'audio' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2.5">
                <label className="flex items-center justify-between gap-3">
                  <span className="font-body text-xs sm:text-sm tabular-nums">
                    {t(lang, 'masterVolLabel')} ({activeMaster}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={activeMaster}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, masterVolume: Number(e.target.value) })
                    }
                    className="w-44 accent-light-primary"
                  />
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span className="font-body text-xs sm:text-sm tabular-nums">
                    {t(lang, 'musicVolLabel')} ({settings.musicVolume}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.musicVolume}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, musicVolume: Number(e.target.value) })
                    }
                    className="w-44 accent-light-primary"
                  />
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span className="font-body text-xs sm:text-sm tabular-nums">
                    {t(lang, 'sfxVolLabel')} ({settings.sfxVolume}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.sfxVolume}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, sfxVolume: Number(e.target.value) })
                    }
                    className="w-44 accent-light-primary"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-2 border-t border-light-outline-variant pt-2.5">
                <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-light-surface-container border border-wood-border cursor-pointer">
                  <span className="font-label text-xs sm:text-sm">{t(lang, 'optShowMinimap')}</span>
                  <input
                    type="checkbox"
                    checked={settings.showMinimap !== false}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, showMinimap: e.target.checked })
                    }
                    className="w-5 h-5 accent-light-primary"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-light-surface-container border border-wood-border cursor-pointer">
                  <span className="font-label text-xs sm:text-sm">{t(lang, 'optShowFloating')}</span>
                  <input
                    type="checkbox"
                    checked={settings.showFloatingNumbers !== false}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, showFloatingNumbers: e.target.checked })
                    }
                    className="w-5 h-5 accent-light-primary"
                  />
                </label>
              </div>
            </div>
          )}

          {settingsTab === 'controls' && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 px-3 py-2 rounded-xl bg-light-surface-container border border-wood-border">
                  <span className="font-title text-xs sm:text-sm tabular-nums">
                    {t(lang, 'cameraSensLabel')} ({activeSens.toFixed(2)}x)
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={activeSens}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, lookSensitivity: Number(e.target.value) })
                    }
                    className="w-full accent-light-primary"
                  />
                </label>

                <label className="flex flex-col gap-1 px-3 py-2 rounded-xl bg-light-surface-container border border-wood-border">
                  <span className="font-title text-xs sm:text-sm tabular-nums">
                    {t(lang, 'aimSensLabel')} ({activeAimSens.toFixed(2)}x)
                  </span>
                  <input
                    type="range"
                    min={0.25}
                    max={1.5}
                    step={0.05}
                    value={activeAimSens}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, aimSensitivity: Number(e.target.value) })
                    }
                    className="w-full accent-light-primary"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-light-outline-variant pt-2.5">
                <div className="flex flex-col gap-1.5">
                  <span className="font-title text-sm">{t(lang, 'controlSizeLabel')}</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'compact', label: t(lang, 'sizeCompact') },
                        { id: 'standard', label: t(lang, 'sizeStandard') },
                        { id: 'large', label: t(lang, 'sizeLarge') },
                      ] as { id: ControlSize; label: string }[]
                    ).map((sz) => (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            ...settings,
                            controlSize: sz.id,
                            largeControls: sz.id === 'large',
                          })
                        }
                        className={`min-h-10 rounded-xl border-2 border-wood-border font-label text-xs ${
                          activeControlSize === sz.id
                            ? 'bg-light-primary-container text-light-on-primary'
                            : 'bg-light-surface-container text-light-on-surface'
                        }`}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex flex-col justify-center gap-1 px-3 py-2 rounded-xl bg-light-surface-container border border-wood-border">
                  <span className="font-title text-xs sm:text-sm tabular-nums">
                    {t(lang, 'touchOpacityLabel')} ({activeTouchOpacity}%)
                  </span>
                  <input
                    type="range"
                    min={35}
                    max={100}
                    step={5}
                    value={activeTouchOpacity}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, touchControlOpacity: Number(e.target.value) })
                    }
                    className="w-full accent-light-primary"
                  />
                </label>
              </div>

              {/* Crosshair Customization */}
              <div className="p-3 rounded-xl bg-light-surface-container border-2 border-wood-border flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-title text-sm inline-flex items-center gap-1.5">
                    <Crosshair className="w-4 h-4 text-gold" />
                    {t(lang, 'crosshairSection')}
                  </span>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <span className="font-label text-xs">{t(lang, 'optShowCrosshair')}</span>
                    <input
                      type="checkbox"
                      checked={settings.showCrosshair !== false}
                      onChange={(e) =>
                        onUpdateSettings({ ...settings, showCrosshair: e.target.checked })
                      }
                      className="w-4 h-4 accent-light-primary"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-xs text-light-on-surface-variant">
                      {t(lang, 'crosshairStyleLabel')}
                    </span>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          { id: 'classic', label: t(lang, 'styleClassic') },
                          { id: 'tactical', label: t(lang, 'styleTactical') },
                          { id: 'dot', label: t(lang, 'styleDot') },
                          { id: 'circle', label: t(lang, 'styleCircle') },
                        ] as { id: CrosshairStyle; label: string }[]
                      ).map((cs) => (
                        <button
                          key={cs.id}
                          type="button"
                          onClick={() => onUpdateSettings({ ...settings, crosshairStyle: cs.id })}
                          className={`min-h-8 rounded-lg border font-label text-[11px] ${
                            activeChStyle === cs.id
                              ? 'bg-light-primary-container text-light-on-primary border-wood-border'
                              : 'bg-light-surface-container-low border-light-outline-variant'
                          }`}
                        >
                          {cs.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="font-label text-xs text-light-on-surface-variant">
                      {t(lang, 'crosshairSizeLabel')} &amp; {t(lang, 'crosshairColorLabel')}
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <div className="grid grid-cols-3 gap-1 flex-1">
                        {(
                          [
                            { id: 'sm', label: t(lang, 'sizeCompact') },
                            { id: 'md', label: t(lang, 'sizeStandard') },
                            { id: 'lg', label: t(lang, 'sizeLarge') },
                          ] as { id: CrosshairSize; label: string }[]
                        ).map((sz) => (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => onUpdateSettings({ ...settings, crosshairSize: sz.id })}
                            className={`min-h-8 rounded-lg border font-label text-[11px] ${
                              activeChSize === sz.id
                                ? 'bg-light-primary-container text-light-on-primary border-wood-border'
                                : 'bg-light-surface-container-low border-light-outline-variant'
                            }`}
                          >
                            {sz.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {['#F5B82E', '#FFFFFF', '#22C55E', '#38BDF8', '#EF4444'].map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            aria-label={hex}
                            onClick={() => onUpdateSettings({ ...settings, crosshairColor: hex })}
                            className={`w-6 h-6 rounded-full border-2 ${
                              activeChColor === hex ? 'border-wood-border ring-2 ring-light-primary' : 'border-black/40'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { key: 'invertLookY' as const, label: t(lang, 'optInvertY'), val: !!settings.invertLookY },
                  { key: 'autoSprint' as const, label: t(lang, 'optAutoSprint'), val: !!settings.autoSprint },
                  { key: 'crosshairAssist' as const, label: t(lang, 'optAutoAim'), val: settings.crosshairAssist !== false },
                  { key: 'autoReload' as const, label: t(lang, 'optAutoReload'), val: settings.autoReload !== false },
                  { key: 'highContrastMeters' as const, label: t(lang, 'optHighContrast'), val: !!settings.highContrastMeters },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-light-surface-container border border-wood-border cursor-pointer"
                  >
                    <span className="font-body text-xs">{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={opt.val}
                      onChange={(e) => onUpdateSettings({ ...settings, [opt.key]: e.target.checked })}
                      className="w-5 h-5 accent-light-primary shrink-0"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {settingsTab === 'gameplay' && (
            <div className="flex flex-col gap-3">
              {/* Language Switcher */}
              <div className="p-3.5 rounded-xl bg-light-secondary/15 border-2 border-gold flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-light-secondary" />
                  <div>
                    <h2 className="font-title text-sm sm:text-base">{t(lang, 'languageSectionTitle')}</h2>
                    <p className="font-body text-xs text-light-on-surface-variant">
                      {t(lang, 'languageSectionDesc')}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, language: 'en' })}
                    className={`min-h-11 rounded-xl border-2 border-wood-border font-label text-sm ${
                      lang === 'en'
                        ? 'bg-light-primary-container text-light-on-primary shadow'
                        : 'bg-light-surface-container text-light-on-surface'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, language: 'fa' })}
                    className={`min-h-11 rounded-xl border-2 border-wood-border font-label text-sm ${
                      lang === 'fa'
                        ? 'bg-light-primary-container text-light-on-primary shadow'
                        : 'bg-light-surface-container text-light-on-surface'
                    }`}
                  >
                    فارسی (Persian)
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-2.5">
                <span className="font-title text-sm">{t(lang, 'difficultyLabel')}</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'easy', label: t(lang, 'diffEasy') },
                      { id: 'normal', label: t(lang, 'diffNormal') },
                      { id: 'hard', label: t(lang, 'diffHard') },
                      { id: 'nightmare', label: t(lang, 'diffNightmare') },
                    ] as { id: Difficulty; label: string }[]
                  ).map((diff) => (
                    <button
                      key={diff.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, difficulty: diff.id })}
                      className={`min-h-10 rounded-xl border-2 border-wood-border font-label text-xs sm:text-sm ${
                        settings.difficulty === diff.id
                          ? diff.id === 'nightmare'
                            ? 'bg-light-error text-light-on-error'
                            : 'bg-light-primary-container text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      {diff.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-2.5">
                <span className="font-title text-sm">{t(lang, 'raidFreqLabel')}</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'classic', label: t(lang, 'raidClassic') },
                      { id: 'fierce', label: t(lang, 'raidFierce') },
                      { id: 'relentless', label: t(lang, 'raidRelentless') },
                    ] as { id: RaidIntensityMode; label: string }[]
                  ).map((ri) => (
                    <button
                      key={ri.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, raidIntensity: ri.id })}
                      className={`min-h-10 rounded-xl border-2 border-wood-border font-label text-xs ${
                        activeRaidIntensity === ri.id
                          ? 'bg-light-primary-container text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      {ri.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-light-outline-variant pt-2.5 flex justify-end">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...DEFAULT_SETTINGS, language: lang })}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-10 rounded-xl bg-light-surface-container text-light-on-surface border-2 border-wood-border font-label text-xs hover:bg-light-surface-dim"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t(lang, 'resetDefaultsBtn')}</span>
                </button>
              </div>
            </div>
          )}

          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="mt-1 w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-light-tertiary text-light-on-tertiary border-2 border-wood-border border-b-4 font-label text-sm"
            >
              <Download className="w-4 h-4" />
              <span>{t(lang, 'installAppBtn')}</span>
            </button>
          )}
        </div>
      </div>

      <dialog
        ref={confirmDialogRef}
        className="w-full max-w-md p-5 rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-wood-border shadow-2xl m-auto"
      >
        <div className="flex flex-col gap-3">
          <h2 className="font-headline text-2xl text-light-error">{t(lang, 'leaveConfirmTitle')}</h2>
          <p className="font-body text-sm text-light-on-surface">{t(lang, 'leaveConfirmDesc')}</p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => confirmDialogRef.current?.close()}
              className="px-4 min-h-11 rounded-xl bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 font-label text-sm"
            >
              {t(lang, 'stayBtn')}
            </button>
            <button
              type="button"
              onClick={() => {
                confirmDialogRef.current?.close();
                onReturnToMainMenu();
              }}
              className="px-4 min-h-11 rounded-xl bg-light-error text-light-on-error border-2 border-wood-border border-b-4 font-label text-sm"
            >
              {t(lang, 'leaveBtn')}
            </button>
          </div>
        </div>
      </dialog>
    </ModalShell>
  );
};

/* 8. DEFEAT & RECOVERY SCREEN */
export const DefeatRecoveryScreen: React.FC<{
  language?: LanguageCode;
  lostSummary: string;
  onRecover: () => void;
}> = ({ language = 'en', lostSummary, onRecover }) => (
  <main className="relative w-full h-full flex items-center justify-center safe-hud overflow-hidden bg-dark-surface">
    <img
      src="/assets/game/biome_night.png"
      alt="Night forest"
      className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
    />
    <div className="absolute inset-0 bg-dark-scrim/80 pointer-events-none" />

    <section
      aria-label={t(language, 'defeatTitle')}
      className="relative z-10 w-full max-w-xl rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-wood-border shadow-2xl p-5 flex flex-col gap-4 text-center"
    >
      <header className="flex flex-col items-center gap-2 border-b-2 border-light-outline-variant pb-3">
        <div className="w-14 h-14 rounded-full bg-light-error-container text-light-on-error-container border-2 border-wood-border flex items-center justify-center">
          <HeartCrack className="w-7 h-7" />
        </div>
        <h1 className="font-headline text-3xl text-light-error">{t(language, 'defeatTitle')}</h1>
        <p className="font-body text-xs sm:text-sm text-light-on-surface-variant">
          {t(language, 'defeatSub')}
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-start">
        <div className="p-3 rounded-xl bg-light-error-container border-2 border-wood-border flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-light-on-error-container">
            <MinusCircle className="w-4 h-4" />
            <h2 className="font-title text-sm">{t(language, 'itemsLostTitle')}</h2>
          </div>
          <p className="font-body text-xs text-light-on-error-container">
            {lostSummary || (language === 'fa' ? 'مقدار اندکی از منابع همراه افتاد.' : 'A small portion of loose carried resources were dropped.')}
          </p>
        </div>

        <div className="p-3 rounded-xl bg-light-surface-variant border-2 border-wood-border flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-light-primary">
            <ShieldCheck className="w-4 h-4" />
            <h2 className="font-title text-sm">{t(language, 'baseSafeTitle')}</h2>
          </div>
          <p className="font-body text-xs text-light-on-surface">
            {t(language, 'baseSafeDesc')}
          </p>
        </div>
      </div>

      <footer className="flex justify-center pt-1">
        <button
          type="button"
          onClick={onRecover}
          className="inline-flex items-center justify-center gap-2 px-7 min-h-12 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 shadow-lg font-label text-base active:translate-y-0.5"
        >
          <Home className="w-5 h-5" />
          <span>{t(language, 'recoverBtn')}</span>
        </button>
      </footer>
    </section>
  </main>
);

/* 9. MILESTONE / UNLOCK BANNER */
export const MilestoneToast: React.FC<{
  language?: LanguageCode;
  banner: MilestoneBanner;
  onDismiss: () => void;
}> = ({ language = 'en', banner, onDismiss }) => (
  <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md pointer-events-auto">
    <div className="rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-gold shadow-2xl p-3.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-xl bg-gold text-on-gold border-2 border-wood-border flex items-center justify-center shrink-0">
          {banner.kind === 'island' ? (
            <Anchor className="w-5 h-5" />
          ) : banner.kind === 'clue' ? (
            <Compass className="w-5 h-5" />
          ) : banner.kind === 'achievement' ? (
            <Trophy className="w-5 h-5" />
          ) : banner.kind === 'waystone' ? (
            <Navigation className="w-5 h-5" />
          ) : (
            <Sparkles className="w-5 h-5" />
          )}
        </div>
        <div>
          <h3 className="font-headline text-lg leading-tight">{banner.title}</h3>
          <p className="font-body text-xs text-light-on-surface-variant">{banner.subtitle}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="px-3 min-h-9 rounded-lg bg-light-primary-container text-light-on-primary font-label text-xs shrink-0"
      >
        {t(language, 'ok')}
      </button>
    </div>
  </div>
);

export type { OverlayId };
