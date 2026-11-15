import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

export const FAQ_GENERAL: [string, string][] = [
  ["Does Copyra hold my money?", "No. When you connect an exchange or broker, Copyra only gets permission to read your balance and place trades. Withdrawals are never enabled, so your funds stay in your own account. Deposits go through a regulated payment partner."],
  ["How do you verify traders?", "Traders connect their exchange or broker accounts with read-only keys. We pull their real trade history, compute returns and drawdowns ourselves, and re-check continuously. No screenshots, no self-reported numbers."],
  ["What’s the difference between Signals and Autopilot?", "Signals sends you every trade idea on Telegram and Gmail and lets you execute in one tap. Autopilot places the trades for you on your connected account, within the limits you set, so you don’t need to watch the screen."],
  ["Can I lose money?", "Yes. Trading carries risk and even great traders have losing periods. That’s why every signal has a stop, and why you can set per-trade amounts, daily caps and auto-pause rules."],
  ["How do traders get paid?", "Traders on the Creator plan receive 70% of the subscription revenue their followers bring, plus 85% of their course sales, paid out monthly."],
  ["What does it cost to sell signals?", "The Creator plan is $29 a month, and it is free for the first 30 sellers who join."],
  ["Can I cancel anytime?", "Yes. Plans are monthly or yearly and you can cancel or switch plans at any time from Settings."],
]

export function Faq({ items = FAQ_GENERAL }: { items?: [string, string][] }) {
  return (
    <Accordion type="single" collapsible className="mx-auto max-w-3xl">
      {items.map(([q, a]) => (
        <AccordionItem key={q} value={q} className="border-white/8">
          <AccordionTrigger className="py-5 text-left text-base font-semibold text-white hover:no-underline">{q}</AccordionTrigger>
          <AccordionContent className="pb-5 text-[15px] leading-relaxed text-muted-foreground">{a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}
