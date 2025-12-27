import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function AppIndex() {
  const user = await getCurrentUser();
  const role = (user?.role ?? "").toUpperCase();
  if (role === "EMPLOYEE") {
    redirect("/app/my/home");
  }
  redirect("/app/overview");
}
