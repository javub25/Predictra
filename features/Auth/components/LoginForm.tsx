"use client";

import Link from "next/link";

import { AuthField } from "@/features/Auth/components/AuthField";
import { AuthForm } from "@/features/Auth/components/AuthForm";
import { useAuthSubmit } from "@/features/Auth/components/useAuthSubmit";
import { AuthData } from "@/features/Auth/data/Auth.data";

const RegisterLink = () => (
    <>
        No account yet?{" "}
        <Link href="/register" className="text-foreground underline underline-offset-4">Create one</Link>
    </>
);

export const LoginForm = () => {
    const { errorMessage, isSubmitting, handleSubmit } = useAuthSubmit(AuthData.login);

    return (
        <AuthForm 
            title="Log in to Predictra" 
            submitLabel="Log in" 
            errorMessage={errorMessage}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit}
            footer={<RegisterLink />}
        >
            <AuthField 
                label="Email" 
                name="email" 
                type="email" 
                autoComplete="email" 
            />
            <AuthField 
                label="Password" 
                name="password" 
                type="password" 
                autoComplete="current-password" 
            />
        </AuthForm>
    );
};
