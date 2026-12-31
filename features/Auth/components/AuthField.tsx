import { useId } from "react";
import type { ElementProps } from "@/shared/components/types/ElementProps.types";

type AuthFieldProps = ElementProps<"input"> & {
    label: string;
};

export const AuthField = ({ label, ...inputProps }: AuthFieldProps) => {
    const inputId = useId();

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={inputId} className="text-sm font-medium">{label}</label>
            <input
                id={inputId}
                required
                className="h-10 w-full rounded-lg border bg-card px-3 text-base outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-sm"
                {...inputProps}
            />
        </div>
    );
};
