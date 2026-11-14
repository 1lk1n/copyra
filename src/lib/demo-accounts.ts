// Shared demo accounts. The password is public on purpose: anyone can try the product.
export const DEMO_PASSWORD = "copyra-demo-2026"

export const DEMO_ACCOUNTS = {
  follower: { email: "sam@copyra.demo", password: DEMO_PASSWORD, name: "Sam Rivera" },
  trader: { email: "alex@copyra.demo", password: DEMO_PASSWORD, name: "Alex Trades" },
} as const
