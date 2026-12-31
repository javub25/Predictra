import Link from "next/link";
import type { ReactNode, SubmitEventHandler } from "react";

import type { AuthErrorMessage } from "@/features/Auth/models/Auth.model";
import { Button } from "@/shared/components/atoms";

type AuthFormProps = {
    title: string;
    submitLabel: string;
    errorMessage: AuthErrorMessage;
    isSubmitting: boolean;
    onSubmit: SubmitEventHandler<HTMLFormElement>;
    children: ReactNode;
    footer: ReactNode;
};

const clearFormOnLeave = (form: HTMLFormElement) => () => form.reset();

export const AuthForm = ({title, submitLabel, errorMessage, isSubmitting, onSubmit, children, footer,
}: AuthFormProps) => (
    <div className="flex min-h-dvh items-center justify-center px-4 py-8">
        <main className="flex w-full max-w-sm flex-col gap-6">
            <h1 className="text-xl font-semibold tracking-tight">{title}</h1>

            <form
                ref={clearFormOnLeave}
                method="post"
                onSubmit={onSubmit}
                className="flex flex-col gap-4">

                {children}

                {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}

                <Button type="submit" size="lg" disabled={isSubmitting}>{submitLabel}</Button>
            </form>

            <p className="text-sm text-muted-foreground">{footer}</p>
            <Link href="/" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
                Back to chat
            </Link>
        </main>
    </div>
);
