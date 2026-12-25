import {Suspense} from "react";
import {AccountHub} from "@/components/profile/account-hub";
import {DiscordConnection} from "@/components/profile/discord-connection";

export const metadata = {title:"Meu perfil e configurações — Roforge"};

export default function AccountPage() {
  return (
    <Suspense fallback={<p>Carregando perfil…</p>}>
      <AccountHub/>
      <DiscordConnection/>
    </Suspense>
  );
}
