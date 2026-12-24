import Link from "next/link";

export const metadata = { title: "Falha no login Google — Roforge" };

export default function AuthenticationErrorPage() {
  return <main className="roforge-auth-error">
    <h1>Não foi possível concluir o login.</h1>
    <p>Verifique se o provedor Google e a URL de retorno estão autorizados no Supabase e tente novamente.</p>
    <Link href="/engine?tab=interfaces">Voltar ao editor</Link>
  </main>;
}
