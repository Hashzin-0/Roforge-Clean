import { StudioConnect } from "./studio-connect";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ request?: string }> }) {
  const { request = "" } = await searchParams;
  return <StudioConnect requestId={request} />;
}
