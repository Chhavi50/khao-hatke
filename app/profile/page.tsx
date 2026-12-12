import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/user-auth";
import { ProfileClient } from "@/components/profile-client";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/signin?redirect=/profile");
  }

  return <ProfileClient user={user} />;
}
