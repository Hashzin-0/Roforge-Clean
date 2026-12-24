import type { Metadata } from "next";
import { DiscordConnectPage } from "./view";

export const metadata: Metadata = {
  title: "Conectar Discord · Roforge",
  referrer: "no-referrer",
  robots: { index: false, follow: false }
};

export default function Page() {
  return <DiscordConnectPage />;
}
