import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { AppState } from 'react-native';

import { features } from '../config/features';
import { buyPlan, checkEntitlement, connectStore, loadPlans, restoreStore } from '../services/store';
import type { PlanId, StorePlan } from '../services/store';

const cacheKey = 'upbible:premium-until:v1';
// 개발 화면에서 유료 기능을 살펴볼 때만 씁니다. 배포한 앱에서는 켜지지 않습니다.
const preview = __DEV__ && process.env.EXPO_PUBLIC_PREMIUM_PREVIEW === '1';

type PremiumState = {
  active: boolean; // 구독을 받지 않을 때(features.premium이 꺼짐)는 누구나 true
  confirmedInactive: boolean; // 구독이 끝난 것을 App Store에서 분명히 확인한 때만 true
  plans: StorePlan[];
  loading: boolean;
  busy: boolean;
  message: string;
  buy: (id: PlanId) => void;
  restore: () => void;
};
const Context = createContext<PremiumState | null>(null);

export function PremiumProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<'unknown' | 'active' | 'inactive'>('unknown');
  const [plans, setPlans] = useState<StorePlan[]>([]);
  const [loading, setLoading] = useState(features.premium);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const refresh = useCallback(async () => {
    try {
      const result = await checkEntitlement();
      setStatus(result.active ? 'active' : 'inactive');
      await AsyncStorage.setItem(cacheKey, String(result.active ? result.until : 0));
      return result.active;
    } catch {
      // 연결이 안 될 때는 마지막으로 확인한 구독 기간까지 계속 쓸 수 있게 합니다.
      const until = Number(await AsyncStorage.getItem(cacheKey).catch(() => null));
      setStatus(until > Date.now() ? 'active' : 'unknown');
      return null;
    }
  }, []);

  useEffect(() => {
    if (!features.premium) return;
    let mounted = true;
    let close: (() => void) | null = null;
    (async () => {
      try {
        const connection = await connectStore({
          onPurchased: () => { void refresh().then(active => {
            if (!mounted) return;
            setBusy(false); setMessage(active ? '업바이블 플러스가 시작되었습니다.' : '구매를 확인하고 있습니다. 잠시 뒤 구매 복원을 눌러 주세요.');
          }); },
          onFailed: cancelled => { if (mounted) { setBusy(false); setMessage(cancelled ? '' : '결제를 완료하지 못했습니다. 잠시 뒤 다시 시도해 주세요.'); } },
        });
        if (!mounted) { connection?.(); return; }
        close = connection;
        await refresh();
        const loaded = connection ? await loadPlans() : [];
        if (mounted) setPlans(loaded);
      } catch { if (mounted) await refresh(); }
      finally { if (mounted) setLoading(false); }
    })();
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void refresh(); });
    return () => { mounted = false; subscription.remove(); close?.(); };
  }, [refresh]);

  const buy = useCallback((id: PlanId) => {
    if (busy) return;
    setBusy(true); setMessage('');
    buyPlan(id).catch(() => { setBusy(false); setMessage('결제 화면을 열지 못했습니다. 잠시 뒤 다시 시도해 주세요.'); });
  }, [busy]);
  const restore = useCallback(() => {
    if (busy) return;
    setBusy(true); setMessage('');
    restoreStore().then(refresh).then(active => setMessage(active ? '구독을 복원했습니다.' : '복원할 구독이 없습니다.'))
      .catch(() => setMessage('구독을 확인하지 못했습니다. 잠시 뒤 다시 시도해 주세요.')).finally(() => setBusy(false));
  }, [busy, refresh]);

  return <Context.Provider value={{ active: !features.premium || preview || status === 'active',
    confirmedInactive: !preview && status === 'inactive', plans, loading, busy, message, buy, restore }}>
    {children}
  </Context.Provider>;
}

export function usePremium() {
  const state = useContext(Context);
  if (!state) throw new Error('구독 상태를 불러올 수 없습니다.');
  return state;
}
