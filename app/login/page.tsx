import type { Metadata } from "next";
import { LoginForm } from "@/features/Auth";

export const metadata: Metadata = { title: "Log in | Predictra" };

export default function LoginPage() {
  return <LoginForm />;
}
