export type AuthErrorMessage = string | null;

export type AuthFormRequest = (formData: FormData) => Promise<AuthErrorMessage>;
