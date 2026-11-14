import { Page } from "@/components/motion/page"
import { Wallet } from "./wallet"

export const metadata = { title: "Wallet" }

export default function WalletPage() {
  return (
    <Page>
      <Wallet />
    </Page>
  )
}
