// 웹과 Android에는 아직 구독 상품이 없습니다. iPhone 구현은 store.ios.ts에 있습니다.
export type PlanId = 'yearly' | 'monthly';
export type StorePlan = { id: PlanId; price: string; trial: boolean };
export type Entitlement = { active: boolean; until: number };
export type StoreEvents = { onPurchased: () => void; onFailed: (cancelled: boolean) => void };

export async function connectStore(_events: StoreEvents): Promise<(() => void) | null> { return null; }
export async function loadPlans(): Promise<StorePlan[]> { return []; }
export async function checkEntitlement(): Promise<Entitlement> { return { active: false, until: 0 }; }
export async function buyPlan(_id: PlanId): Promise<void> { throw new Error('구독은 iPhone 앱에서 이용할 수 있습니다.'); }
export async function restoreStore(): Promise<void> {}
export async function manageSubscription(): Promise<void> {}
