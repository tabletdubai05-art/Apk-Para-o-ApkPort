import { memo, useEffect, useRef, useState } from 'react';
import {
  NativeAdPluginEvents,
  type NativeAdFeed,
} from '@capacitor-community/admob';
import { Megaphone } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { NATIVE_ADS_ENABLED } from '../services/admobNative';

interface NativeAdCardProps {
  feed: NativeAdFeed | null;
  slotKey: string;
}

type AdSlotStatus = 'loading' | 'loaded' | 'failed';

function NativeAdCardComponent({ feed, slotKey }: NativeAdCardProps) {
  const { t } = usePreferences();
  const slotRef = useRef<HTMLDivElement | null>(null);
  const currentSlotId = feed ? `${feed.feedId}::${slotKey}` : '';
  const [slotState, setSlotState] = useState<{
    id: string;
    status: AdSlotStatus;
  }>({
    id: currentSlotId,
    status: 'loading',
  });

  const status: AdSlotStatus =
    slotState.id === currentSlotId ? slotState.status : 'loading';

  useEffect(() => {
    if (!NATIVE_ADS_ENABLED || !feed || !currentSlotId) {
      return;
    }

    const slotEl = slotRef.current;
    if (!slotEl) {
      return;
    }

    let active = true;
    let detached = false;
    const handles: Array<{ remove: () => Promise<void> }> = [];

    const cleanupAttachment = () => {
      active = false;
      while (handles.length > 0) {
        const handle = handles.pop();
        if (handle) {
          void handle.remove().catch(() => undefined);
        }
      }
      if (!detached) {
        detached = true;
        try {
          feed.detach(slotEl);
        } catch {
          // Feed já destruído
        }
        void feed.release(slotKey).catch(() => undefined);
      }
    };

    const registerListeners = async () => {
      try {
        const loadedHandle = await feed.addListener(
          NativeAdPluginEvents.Loaded,
          (event) => {
            if (active && event.slotKey === slotKey) {
              setSlotState({ id: currentSlotId, status: 'loaded' });
            }
          }
        );
        if (!active) {
          await loadedHandle.remove();
          return;
        }
        handles.push(loadedHandle);

        const failedHandle = await feed.addListener(
          NativeAdPluginEvents.FailedToLoad,
          (event) => {
            if (active && event.slotKey === slotKey) {
              cleanupAttachment();
              setSlotState({ id: currentSlotId, status: 'failed' });
            }
          }
        );
        if (!active) {
          await failedHandle.remove();
          return;
        }
        handles.push(failedHandle);
      } catch {
        if (active) {
          cleanupAttachment();
          setSlotState({ id: currentSlotId, status: 'failed' });
        }
      }
    };

    void registerListeners();

    try {
      feed.attach(slotKey, slotEl);
    } catch {
      cleanupAttachment();
      setSlotState({ id: currentSlotId, status: 'failed' });
    }

    return cleanupAttachment;
  }, [feed, slotKey, currentSlotId]);

  // Na web, quando o SDK não estiver pronto ou quando o anúncio falhar ao carregar,
  // colapsa completamente sem deixar espaço vazio na listagem.
  if (!NATIVE_ADS_ENABLED || !feed || status === 'failed') {
    return null;
  }

  return (
    <aside
      aria-label={t.ads.sponsoredAriaLabel}
      data-native-ad-slot={slotKey}
      className="col-span-full rounded-2xl bg-white dark:bg-[#1B1924] purple:bg-[#20143A] border border-[#E2E4EC] dark:border-[#2A2738] purple:border-[#392466] overflow-hidden shadow-sm dark:shadow-black/30"
    >
      <div className="px-3.5 py-2 border-b border-[#E2E4EC]/80 dark:border-[#2A2738]/90 purple:border-[#392466]/90 bg-[#F9FAFC] dark:bg-[#15131D] purple:bg-[#180E2E] flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#525866] dark:text-[#9CA3AF] purple:text-[#C4B5FD]">
          <Megaphone className="w-3 h-3 text-[#6366F1] dark:text-[#8B5CF6] purple:text-[#C084FC]" />
          <span>{t.ads.badgeLabel}</span>
        </span>
      </div>

      <div className="relative w-full h-[308px]">
        {status === 'loading' && (
          <div
            aria-hidden="true"
            className="absolute inset-0 p-4 flex flex-col justify-between animate-pulse pointer-events-none"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#E2E4EC]/70 dark:bg-[#2A2738]/80 purple:bg-[#392466]/80 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-2/3 rounded bg-[#E2E4EC]/70 dark:bg-[#2A2738]/80 purple:bg-[#392466]/80" />
                <div className="h-2.5 w-1/3 rounded bg-[#E2E4EC]/60 dark:bg-[#2A2738]/60 purple:bg-[#392466]/60" />
              </div>
            </div>
            <div className="h-36 w-full rounded-xl bg-[#E2E4EC]/60 dark:bg-[#2A2738]/60 purple:bg-[#392466]/60" />
            <div className="h-9 w-full rounded-xl bg-[#6366F1]/25 purple:bg-[#9333EA]/30" />
          </div>
        )}
        <div ref={slotRef} className="w-full h-[308px]" />
      </div>
    </aside>
  );
}

export const NativeAdCard = memo(NativeAdCardComponent);
