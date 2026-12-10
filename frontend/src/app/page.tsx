import { redirect } from "next/navigation";

// Root route redirects to login; dashboard handles auth guard.
export default function RootPage() {
  redirect("/login");
}
