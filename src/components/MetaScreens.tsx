import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Backpack,
  Compass,
  Download,
  FastForward,
  Globe,
  Hand,
  Heart,
  LogOut,
  Play,
  Settings,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { t } from '../i18n/translations';
import { LanguageCode } from '../types/game';
import { MainMenuBackdrop, StoryShoreBackdrop } from './IslandArtwork';

export const SplashScreen: React.FC<{ language?: LanguageCode; onDone: () => void }> = ({
  language = 'en',
  onDone,
}) => {
  const [progress, setProgress] = useState(12);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(timer);
          return 100;
        }
        return Math.min(100, prev + 22);
      });
    }, 220);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (progress >= 100) {
      const doneTimer = window.setTimeout(onDone, 280);
      return () => window.clearTimeout(doneTimer);
    }
  }, [progress, onDone]);

  return (
    <main
      onClick={onDone}
      className="relative w-full h-full flex flex-col items-center justify-between safe-hud overflow-hidden cursor-pointer bg-dark-surface"
    >
      <MainMenuBackdrop />
      <div className="absolute inset-0 bg-dark-scrim/55 pointer-events-none" />

      <header className="relative z-10 w-full flex justify-end">
        <span className="font-label text-xs px-3.5 py-1.5 rounded-full bg-dark-surface/85 text-dark-on-surface border border-wood-border">
          {t(language, 'offlineMode')}
        </span>
      </header>

      <section aria-label="Game logo" className="relative z-10 flex flex-col items-center gap-4 my-auto">
        <img
          src="/assets/game/explorer_portrait.png"
          alt="Island: Lost Memories"
          className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border-4 border-wood-border shadow-2xl"
        />
        <div className="px-8 py-4 rounded-2xl bg-light-secondary text-light-on-secondary border-4 border-wood-border border-b-8 shadow-2xl flex flex-col items-center text-center">
          <h1 className="font-headline text-4xl sm:text-5xl text-gold tracking-wide drop-shadow">
            {t(language, 'gameTitle')}
          </h1>
          <p className="font-label text-sm sm:text-base text-light-on-secondary tracking-wide mt-1">
            {t(language, 'gameSubtitle')}
          </p>
        </div>
      </section>

      <footer className="relative z-10 w-full max-w-md flex flex-col items-center gap-2 pb-2">
        <div className="w-full flex items-center justify-between px-1">
          <span className="font-label text-xs text-dark-on-surface">
            {t(language, 'loadingWorld')}
          </span>
          <span className="font-mono text-sm font-bold text-gold tabular-nums">{progress}%</span>
        </div>
        <div
          role="progressbar"
          aria-label={t(language, 'loadingWorld')}
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="w-full h-4 rounded-full bg-dark-surface-container-lowest border-2 border-wood-border overflow-hidden shadow-lg"
        >
          <div
            className="h-full bg-light-primary-container rounded-full transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      </footer>
    </main>
  );
};

interface MainMenuProps {
  language?: LanguageCode;
  hasSave: boolean;
  savedDay: number;
  savedLevel: number;
  onContinue: () => void;
  onNewGame: () => void;
  onSettings: () => void;
  onToggleLanguage?: () => void;
  onQuitToSplash: () => void;
}

export const MainMenuScreen: React.FC<MainMenuProps> = ({
  language = 'en',
  hasSave,
  savedDay,
  savedLevel,
  onContinue,
  onNewGame,
  onSettings,
  onToggleLanguage,
  onQuitToSplash,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const isFa = language === 'fa';

  return (
    <main className="relative w-full h-full flex flex-col items-center justify-between safe-hud overflow-hidden bg-dark-surface">
      <MainMenuBackdrop />
      <div className="absolute inset-0 bg-gradient-to-b from-dark-scrim/35 via-transparent to-dark-scrim/55 pointer-events-none" />

      <header className="relative z-10 w-full flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {!isInstalled && (isInstallable || isIOS) && (
            <button
              type="button"
              onClick={() => (isInstallable ? install() : setShowIOSGuide(true))}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-10 rounded-full bg-light-tertiary text-light-on-tertiary border-2 border-wood-border shadow-lg active:translate-y-0.5 transition-transform"
            >
              <Download className="w-4 h-4" />
              <span className="font-label text-xs whitespace-nowrap">
                {isInstallable
                  ? isFa
                    ? 'نصب آفلاین'
                    : 'Install Offline App'
                  : isFa
                  ? 'نصب در iOS'
                  : 'Install on iOS'}
              </span>
            </button>
          )}

          {onToggleLanguage && (
            <button
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-10 rounded-full bg-light-secondary text-light-on-secondary border-2 border-gold shadow-lg active:translate-y-0.5 transition-transform"
              aria-label={t(language, 'languageLabel')}
            >
              <Globe className="w-4 h-4 text-gold" />
              <span className="font-label text-xs whitespace-nowrap">
                {isFa ? 'English' : 'فارسی'}
              </span>
            </button>
          )}
        </div>

        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-dark-surface/85 text-dark-on-surface border border-wood-highlight/50">
          <Smartphone className="w-4 h-4 text-dark-primary" />
          <span className="font-label text-xs whitespace-nowrap">
            {t(language, 'offlineMode')}
          </span>
        </div>
      </header>

      <section className="relative z-10 flex flex-col items-center gap-4 my-auto px-2">
        <div className="px-7 py-3.5 rounded-2xl bg-light-secondary text-light-on-secondary border-4 border-wood-border border-b-8 shadow-2xl flex flex-col items-center text-center max-w-lg">
          <h1 className="font-headline text-3xl sm:text-5xl text-gold tracking-wide drop-shadow leading-tight">
            {t(language, 'gameTitle')}
          </h1>
          <p className="font-label text-xs sm:text-sm text-light-on-secondary/95 tracking-wide mt-1">
            {t(language, 'menuTagline')}
          </p>
        </div>

        <nav aria-label="Main menu" className="w-72 sm:w-80 flex flex-col gap-2.5">
          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="w-full inline-flex items-center justify-between gap-2 px-5 min-h-12 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 shadow-lg active:translate-y-0.5 transition-transform"
            >
              <span className="inline-flex items-center gap-2">
                <Play className="w-5 h-5 fill-current" />
                <span className="font-label text-base">{t(language, 'continueAdventure')}</span>
              </span>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-dark-surface/45 text-light-on-primary tabular-nums whitespace-nowrap">
                {t(language, 'savedSummary', { day: savedDay, level: savedLevel })}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onNewGame}
            className={`w-full inline-flex items-center justify-center gap-2 px-5 min-h-12 rounded-xl border-2 border-wood-border border-b-4 shadow-lg active:translate-y-0.5 transition-transform ${
              !hasSave
                ? 'bg-light-primary-container text-light-on-primary'
                : 'bg-light-secondary text-light-on-secondary'
            }`}
          >
            <Compass className="w-5 h-5" />
            <span className="font-label text-base">{t(language, 'newSurvival')}</span>
          </button>

          <button
            type="button"
            onClick={onSettings}
            className="w-full inline-flex items-center justify-center gap-2 px-5 min-h-11 rounded-xl bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 shadow-lg active:translate-y-0.5 transition-transform"
          >
            <Settings className="w-5 h-5" />
            <span className="font-label text-base">{t(language, 'settingsStudio')}</span>
          </button>

          <button
            type="button"
            onClick={onQuitToSplash}
            className="w-full inline-flex items-center justify-center gap-2 px-5 min-h-11 rounded-xl bg-dark-surface-container-high text-dark-on-surface border-2 border-wood-border border-b-4 shadow-lg hover:bg-light-error active:translate-y-0.5 transition-transform"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-label text-base">{isFa ? 'خروج به صفحه اول' : 'Back to Title'}</span>
          </button>
        </nav>
      </section>

      <footer className="relative z-10 w-full flex items-center justify-end">
        <span className="font-label text-xs px-2.5 py-1 rounded-md bg-dark-surface/75 text-dark-on-surface">
          {t(language, 'offlineReady')}
        </span>
      </footer>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-wood-border p-5 shadow-2xl">
            <h2 className="font-headline text-2xl text-light-on-surface">
              {isFa ? 'نصب روی آیفون / آیپد' : 'Install on iPhone / iPad'}
            </h2>
            <p className="mt-2 font-body text-sm text-light-on-surface-variant leading-relaxed">
              {isFa
                ? '۱. دکمه اشتراک‌گذاری (Share) را در مرورگر سافاری بزنید.\n۲. گزینه Add to Home Screen را انتخاب کنید تا بازی به‌صورت آفلاین نصب شود.'
                : '1. Tap Share in Safari. 2. Tap Add to Home Screen for full offline play.'}
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full min-h-11 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 font-label text-sm"
            >
              {t(language, 'ok')}
            </button>
          </div>
        </div>
      )}
    </main>
  );
};

export const StoryIntroScreen: React.FC<{
  language?: LanguageCode;
  onContinue: () => void;
  onSkip: () => void;
}> = ({ language = 'en', onContinue, onSkip }) => (
  <main className="relative w-full h-full flex flex-col justify-between safe-hud overflow-hidden bg-dark-surface">
    <StoryShoreBackdrop />
    <div className="absolute inset-0 bg-gradient-to-t from-dark-scrim/80 via-dark-scrim/20 to-transparent pointer-events-none" />

    <header className="relative z-10 w-full flex items-center justify-between gap-2">
      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-dark-surface/85 text-dark-on-surface border-2 border-wood-border">
        <Sparkles className="w-4 h-4 text-gold" />
        <span className="font-label text-xs">{t(language, 'chapterOne')}</span>
      </div>

      <button
        type="button"
        onClick={onSkip}
        className="inline-flex items-center gap-1.5 px-4 min-h-11 rounded-xl bg-dark-surface/85 text-dark-on-surface border-2 border-wood-border active:translate-y-0.5 transition-transform"
      >
        <span className="font-label text-xs">{t(language, 'skipIntro')}</span>
        <FastForward className="w-4 h-4 rtl:rotate-180" />
      </button>
    </header>

    <section
      aria-label="Story introduction"
      className="relative z-10 w-full max-w-4xl mx-auto rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-wood-border shadow-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3.5 flex-1">
        <img
          src="/assets/game/explorer_portrait.png"
          alt="Explorer"
          className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border-2 border-wood-border shrink-0"
        />
        <div className="flex flex-col gap-1.5">
          <h1 className="font-headline text-2xl sm:text-3xl text-light-on-surface leading-tight">
            {t(language, 'storyTitle')}
          </h1>
          <p className="font-body text-xs sm:text-sm text-light-on-surface leading-relaxed max-w-prose">
            {t(language, 'storyBody1')}
          </p>
          <p className="font-body text-xs sm:text-sm text-light-on-surface-variant leading-relaxed max-w-prose">
            {t(language, 'storyBody2')}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-6 min-h-12 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 shadow-md active:translate-y-0.5 transition-transform"
      >
        <span className="font-label text-base">{t(language, 'beginSurvival')}</span>
        <ArrowRight className="w-5 h-5 rtl:rotate-180" />
      </button>
    </section>
  </main>
);

export const TutorialScreen: React.FC<{ language?: LanguageCode; onStartIsland: () => void }> = ({
  language = 'en',
  onStartIsland,
}) => (
  <main className="relative w-full h-full flex flex-col justify-between safe-hud overflow-hidden bg-dark-surface">
    <img
      src="/assets/game/biome_forest.png"
      alt="Island forest"
      className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
    />
    <div className="absolute inset-0 bg-dark-scrim/65 pointer-events-none" />

    <header className="relative z-10 w-full flex flex-wrap items-start justify-between gap-3">
      <article className="w-72 p-3.5 rounded-xl bg-light-surface-container text-light-on-surface border-2 border-gold shadow-xl flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Heart className="w-5 h-5 text-health fill-health" />
          <h2 className="font-title text-base">{t(language, 'controlsGuide')}</h2>
        </div>
        <p className="font-body text-xs text-light-on-surface-variant leading-relaxed">
          {language === 'fa'
            ? 'سلامتی، سیری، آب بدن و انرژی را با غذا، چاه آب، برکه و استراحت در کلبه یا اتاق‌های کاخ حفظ کنید.'
            : 'Keep Health, Hunger, Thirst, and Energy topped up using food, wells, springs, and resting indoors.'}
        </p>
      </article>

      <div className="px-6 py-2.5 rounded-2xl bg-light-secondary text-light-on-secondary border-4 border-wood-border shadow-xl text-center">
        <h1 className="font-headline text-2xl sm:text-3xl text-gold leading-tight">
          {t(language, 'tutorialTitle')}
        </h1>
        <p className="font-label text-xs text-light-on-secondary">
          {t(language, 'offlineReady')}
        </p>
      </div>

      <button
        type="button"
        onClick={onStartIsland}
        className="inline-flex items-center justify-center gap-2 px-6 min-h-12 rounded-xl bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 shadow-xl active:translate-y-0.5 transition-transform"
      >
        <Play className="w-5 h-5 fill-current" />
        <span className="font-label text-base whitespace-nowrap">{t(language, 'startGame')}</span>
      </button>
    </header>

    <footer className="relative z-10 w-full grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
      <article className="p-3.5 rounded-xl bg-light-surface-container text-light-on-surface border-2 border-wood-border shadow-xl flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-dark-surface/85 border-2 border-gold flex items-center justify-center shrink-0">
          <div className="w-5 h-5 rounded-full bg-light-surface" />
        </div>
        <div>
          <h2 className="font-title text-sm">{t(language, 'tutMoveTitle')}</h2>
          <p className="font-body text-xs text-light-on-surface-variant leading-relaxed">
            {t(language, 'tutMoveDesc')}
          </p>
        </div>
      </article>

      <article className="p-3.5 rounded-xl bg-light-surface-container text-light-on-surface border-2 border-wood-border shadow-xl flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-light-secondary text-light-on-secondary border-2 border-wood-border flex items-center justify-center shrink-0">
          <Hand className="w-6 h-6 text-gold" />
        </div>
        <div>
          <h2 className="font-title text-sm">{t(language, 'tutCombatTitle')}</h2>
          <p className="font-body text-xs text-light-on-surface-variant leading-relaxed">
            {t(language, 'tutCombatDesc')}
          </p>
        </div>
      </article>

      <article className="p-3.5 rounded-xl bg-light-surface-container text-light-on-surface border-2 border-wood-border shadow-xl flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-light-primary-container text-light-on-primary border-2 border-gold flex items-center justify-center shrink-0">
          <Backpack className="w-6 h-6" />
        </div>
        <div>
          <h2 className="font-title text-sm">{t(language, 'tutCraftTitle')}</h2>
          <p className="font-body text-xs text-light-on-surface-variant leading-relaxed">
            {t(language, 'tutCraftDesc')}
          </p>
        </div>
      </article>
    </footer>
  </main>
);
