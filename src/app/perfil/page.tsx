import {Suspense} from "react";
import {AccountHub} from "@/components/profile/account-hub";

import {AccountSkeleton} from "@/components/profile/profile-skeleton";

export const metadata = {title:"Meu perfil e configurações — Roforge"};

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountSkeleton/>}>
      <AccountHub/>
    </Suspense>
  );
}
