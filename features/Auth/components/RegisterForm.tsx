"use client";

import Link from "next/link";

import { AuthField } from "@/features/Auth/components/AuthField";
import { AuthForm } from "@/features/Auth/components/AuthForm";
import { useAuthSubmit } from "@/features/Auth/components/useAuthSubmit";
import { AuthData } from "@/features/Auth/data/Auth.data";

const PASSWORD_LENGTH = 
{
    MIN: 8,
    MAX: 128
}

const LoginLink = () => (
    <>
        Already have an account?{" "}
        <Link href="/login" className="text-foreground underline underline-offset-4">Log in</Link>
    </>
);

export const RegisterForm = () => {
    const { errorMessage, isSubmitting, handleSubmit } = useAuthSubmit(AuthData.register);

    return (
        <AuthForm 
            title="Create your account" 
            submitLabel="Create account" 
            errorMessage={errorMessage}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit}
            footer={<LoginLink />}
        >
            <AuthField 
                label="Name" 
                name="name" 
                autoComplete="name" 
            />
            <AuthField 
                label="Email" 
                name="email" 
                type="email" 
                autoComplete="email" 
            />
            <AuthField
                label={`Password (at least ${PASSWORD_LENGTH.MIN} characters)`}
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={PASSWORD_LENGTH.MIN}
                maxLength={PASSWORD_LENGTH.MAX}
            />
        </AuthForm>
    );
};
