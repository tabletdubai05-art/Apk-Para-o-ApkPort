import {
  AdMob,
  NativeAdFeed,
  NativeAdTemplate,
  type NativeAdFeedOptions,
  type NativeAdStyle,
} from '@capacitor-community/admob';
import { isNativeApp } from '../lib/communitySupabase';

export const TEST_ADMOB_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
export const TEST_NATIVE_AD_UNIT_ID = 'ca-app-pub-3940256099942544/2247696110';
export const NATIVE_AD_INTERVAL = 3;
/** Desativa toda exibição e inicialização de anúncios até que os anúncios reais sejam configurados. */
export const NATIVE_ADS_ENABLED: boolean = false;

export interface AdMobNativeConfig {
  adId: string;
  isTesting: boolean;
}

export interface AdMobEnvSource {
  VITE_ADMOB_NATIVE_AD_UNIT_ID?: string;
  VITE_ADMOB_TESTING?: string;
}

const ADMOB_UNIT_ID_REGEX = /^ca-app-pub-\d{10,20}\/\d{8,15}$/;

export function isValidAdMobUnitId(value?: string | null): boolean {
  if (typeof value !== 'string') return false;
  return ADMOB_UNIT_ID_REGEX.test(value.trim());
}

export function resolveAdMobNativeConfig(
  env?: AdMobEnvSource
): AdMobNativeConfig {
  const source: AdMobEnvSource =
    env ??
    (typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as AdMobEnvSource)
      : {});

  const forceTesting =
    String(source.VITE_ADMOB_TESTING ?? '')
      .trim()
      .toLowerCase() === 'true';

  const configuredUnitId =
    typeof source.VITE_ADMOB_NATIVE_AD_UNIT_ID === 'string'
      ? source.VITE_ADMOB_NATIVE_AD_UNIT_ID.trim()
      : '';

  if (
    !forceTesting &&
    isValidAdMobUnitId(configuredUnitId) &&
    configuredUnitId !== TEST_NATIVE_AD_UNIT_ID
  ) {
    return {
      adId: configuredUnitId,
      isTesting: false,
    };
  }

  return {
    adId: TEST_NATIVE_AD_UNIT_ID,
    isTesting: true,
  };
}

export function shouldRenderNativeAdAfterIndex(
  index: number,
  totalCount: number,
  interval = NATIVE_AD_INTERVAL
): boolean {
  if (interval <= 0 || index < 0 || index >= totalCount) {
    return false;
  }
  return (index + 1) % interval === 0;
}

export function getNativeAdStyleForTheme(
  theme: 'dark' | 'light' | 'purple'
): NativeAdStyle {
  if (theme === 'light') {
    return {
      backgroundColor: '#FFFFFF',
      borderColor: '#E2E4EC',
      borderWidth: 1,
      cornerRadius: 12,
      headlineColor: '#111827',
      headlineFontSize: 15,
      bodyColor: '#525866',
      bodyFontSize: 12,
      callToActionBackgroundColor: '#6366F1',
      callToActionTextColor: '#FFFFFF',
      callToActionFontSize: 13,
    };
  }

  if (theme === 'purple') {
    return {
      backgroundColor: '#20143A',
      borderColor: '#392466',
      borderWidth: 1,
      cornerRadius: 12,
      headlineColor: '#FFFFFF',
      headlineFontSize: 15,
      bodyColor: '#C4B5FD',
      bodyFontSize: 12,
      callToActionBackgroundColor: '#9333EA',
      callToActionTextColor: '#FFFFFF',
      callToActionFontSize: 13,
    };
  }

  return {
    backgroundColor: '#1B1924',
    borderColor: '#2A2738',
    borderWidth: 1,
    cornerRadius: 12,
    headlineColor: '#FFFFFF',
    headlineFontSize: 15,
    bodyColor: '#9CA3AF',
    bodyFontSize: 12,
    callToActionBackgroundColor: '#6366F1',
    callToActionTextColor: '#FFFFFF',
    callToActionFontSize: 13,
  };
}

type SafeVisibleRect = ReturnType<
  NonNullable<NativeAdFeedOptions['visibleArea']>
>;

export function getSafeNativeAdVisibleArea(): SafeVisibleRect {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return undefined;
  }
  const navEl = document.querySelector('nav[aria-label="Navegação principal"]');
  const bottomLimit = navEl
    ? Math.max(0, Math.floor(navEl.getBoundingClientRect().top))
    : window.innerHeight;

  if (bottomLimit <= 0 || window.innerWidth <= 0) {
    return undefined;
  }

  return {
    x: 0,
    y: 0,
    width: window.innerWidth,
    height: bottomLimit,
  };
}

let admobInitPromise: Promise<boolean> | null = null;
let feedLifecycleQueue: Promise<void> = Promise.resolve();
const activeManagedFeeds = new Map<string, NativeAdFeed>();

function enqueueFeedOperation<T>(operation: () => Promise<T>): Promise<T> {
  const next = feedLifecycleQueue.then(operation, operation);
  feedLifecycleQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function ensureAdMobInitialized(): Promise<boolean> {
  if (!NATIVE_ADS_ENABLED || !isNativeApp()) {
    return Promise.resolve(false);
  }

  if (admobInitPromise) {
    return admobInitPromise;
  }

  const config = resolveAdMobNativeConfig();
  admobInitPromise = AdMob.initialize({
    initializeForTesting: config.isTesting,
  })
    .then(() => true)
    .catch((err) => {
      console.warn('[DroidPort AdMob] Falha ao inicializar SDK:', err);
      admobInitPromise = null;
      return false;
    });

  return admobInitPromise;
}

export async function createManagedNativeAdFeed(options: {
  feedId: string;
  theme: 'dark' | 'light' | 'purple';
}): Promise<NativeAdFeed | null> {
  if (!NATIVE_ADS_ENABLED || !isNativeApp()) {
    return null;
  }

  const ready = await ensureAdMobInitialized();
  if (!ready) {
    return null;
  }

  return enqueueFeedOperation(async () => {
    // O plugin limita MAX_ACTIVE_FEEDS = 2; mantemos no máximo 1 feed ativo por tela
    // e garantimos que feeds antigos sejam destruídos antes de recriar.
    const existingEntries = Array.from(activeManagedFeeds.entries());
    for (const [id, existingFeed] of existingEntries) {
      activeManagedFeeds.delete(id);
      try {
        await existingFeed.destroy();
      } catch {
        // Ignora falhas de limpeza de feed antigo
      }
    }

    const config = resolveAdMobNativeConfig();
    try {
      const feed = await NativeAdFeed.create({
        feedId: options.feedId,
        adId: config.adId,
        isTesting: config.isTesting,
        template: NativeAdTemplate.Medium,
        style: getNativeAdStyleForTheme(options.theme),
        visibleArea: getSafeNativeAdVisibleArea,
      });
      activeManagedFeeds.set(options.feedId, feed);
      return feed;
    } catch (err) {
      console.warn('[DroidPort AdMob] Falha ao criar feed de anúncios:', err);
      return null;
    }
  });
}

export async function destroyManagedNativeAdFeed(
  feed: NativeAdFeed | null
): Promise<void> {
  if (!feed) return;

  await enqueueFeedOperation(async () => {
    if (activeManagedFeeds.get(feed.feedId) === feed) {
      activeManagedFeeds.delete(feed.feedId);
    }
    try {
      await feed.destroy();
    } catch {
      // Feed já destruído
    }
  });
}
