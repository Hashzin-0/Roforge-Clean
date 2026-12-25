import {AuthorProfile} from "@/components/community/author-profile";

export const dynamic = "force-static";

type Props = {params:Promise<{username:string}>};

export default async function Page({params}:Props) {
  const {username} = await params;
  return (
    <div className="profile-workspace">
      <AuthorProfile username={username} publicView/>
    </div>
  );
}
