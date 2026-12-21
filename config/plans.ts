/**
 * Plan capabilities as presented in the UI. The backend is the authority on
 * real entitlements; these values only drive copy and client-side pre-checks.
 */
const MB = 1024 * 1024;

export const PLANS = {
  free: {
    name: "Free",
    priceMonthlyUsd: 0,
    maxFileBytes: 25 * MB,
  }
} as const;

export type PlanId = keyof typeof PLANS;
