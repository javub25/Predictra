"use client";

import { authClient } from "@/app/api/auth/client";
import { AuthMenu, LoginLink } from "@/features/Auth/components/AuthMenu";
import { useLogout } from "@/features/Auth/components/useLogout";

const LoggedInMenu = ({ userName }: { userName: string }) => {
    const { errorMessage, isLoggingOut, handleLogout } = useLogout();

    return (
        <AuthMenu
            userName={userName}
            errorMessage={errorMessage}
            isLoggingOut={isLoggingOut}
            onLogout={handleLogout}
        />
    );
};

export const AuthMenuContainer = () => {
    const { data: session, isPending } = authClient.useSession();
    const isNoSession = !session;

    if (isPending)
        return null;

    if (isNoSession)
        return <LoginLink />;

    return <LoggedInMenu userName={session.user.name} />;
};
