import Link from "next/link";

import type { AuthErrorMessage } from "@/features/Auth/models/Auth.model";
import { Button, buttonVariants } from "@/shared/components/atoms";

type AuthMenuProps = {
    userName: string;
    errorMessage: AuthErrorMessage;
    isLoggingOut: boolean;
    onLogout: () => void;
};

export const LoginLink = () => (
    <Link href="/login" className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-full" })}>
        Log in
    </Link>
);

export const AuthMenu = ({ userName, errorMessage, isLoggingOut, onLogout }: AuthMenuProps) => (
    <>
        {errorMessage
            ? <span role="alert" className="text-xs text-destructive">{errorMessage}</span>
            : <span className="hidden max-w-32 truncate text-sm sm:inline">{userName}</span>}
        <Button variant="outline" size="sm" onClick={onLogout} disabled={isLoggingOut} className="rounded-full">
            Log out
        </Button>
    </>
);