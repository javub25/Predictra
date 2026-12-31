import type { Metadata } from "next";
import { RegisterForm } from "@/features/Auth";

export const metadata: Metadata = { title: "Create account | Predictra" };

export default function RegisterPage() {
  return <RegisterForm />;
}
