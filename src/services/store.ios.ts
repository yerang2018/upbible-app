import {
  deepLinkToSubscriptions, endConnection, ErrorCode, fetchProducts, finishTransaction, getActiveSubscriptions,
  initConnection, purchaseErrorListener, purchaseUpdatedListener, requestPurchase, restorePurchases,
} from 'expo-iap';
import type { ProductSubscriptionIOS } from 'expo-iap';
import type { Entitlement, PlanId, StoreEvents, StorePlan } from './store';

// App Store Connect에 등록할 상품 이름과 똑같아야 합니다.
export const productIds: Record<PlanId, string> = {
  yearly: 'com.kangducheol.malsseumfeed.premium.yearly',
  monthly: 'com.kangducheol.malsseumfeed.premium.monthly',
};
const skus = Object.values(productIds);

// 결제 확인은 아이폰의 StoreKit이 서명한 구독 상태로 합니다. 별도 서버에 구매 정보를 보내지 않습니다.
export async function connectStore(events: StoreEvents): Promise<(() => void) | null> {
  if (!await initConnection()) return null;
  const updated = purchaseUpdatedListener(purchase => {
    if (!skus.includes(purchase.productId) || purchase.purchaseState !== 'purchased') return;
    finishTransaction({ purchase, isConsumable: false }).catch(() => {}).finally(events.onPurchased);
  });
  const failed = purchaseErrorListener(error => events.onFailed(error.code === ErrorCode.UserCancelled));
  return () => { updated.remove(); failed.remove(); void endConnection(); };
}

export async function loadPlans(): Promise<StorePlan[]> {
  const products = (await fetchProducts({ skus, type: 'subs' }) ?? []) as ProductSubscriptionIOS[];
  return (['yearly', 'monthly'] as const).flatMap(id => {
    const product = products.find(item => item.id === productIds[id]);
    return product ? [{ id, price: product.displayPrice, trial: product.introductoryPricePaymentModeIOS === 'free-trial' }] : [];
  });
}

export async function checkEntitlement(): Promise<Entitlement> {
  const active = (await getActiveSubscriptions(skus)).filter(item => item.isActive && skus.includes(item.productId));
  return { active: active.length > 0, until: Math.max(0, ...active.map(item => item.expirationDateIOS ?? 0)) };
}
export async function buyPlan(id: PlanId): Promise<void> {
  await requestPurchase({ type: 'subs', request: { apple: { sku: productIds[id] } } });
}
export async function restoreStore(): Promise<void> { await restorePurchases(); }
export async function manageSubscription(): Promise<void> { await deepLinkToSubscriptions({}); }
