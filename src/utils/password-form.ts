export const MIN_PASSWORD_LENGTH = 6;

export type PasswordField = "currentPassword" | "newPassword" | "confirmation";
export type PasswordForm = Record<PasswordField, string>;
export type PasswordErrors = Partial<Record<PasswordField, string>>;

export const PASSWORD_FIELDS: readonly PasswordField[] = ["currentPassword", "newPassword", "confirmation"];
export const EMPTY_PASSWORD_FORM: PasswordForm = { currentPassword: "", newPassword: "", confirmation: "" };

export const validatePasswordForm = (form: PasswordForm): PasswordErrors => {
    const errors: PasswordErrors = {};

    if (!form.currentPassword) errors.currentPassword = "Informe a senha atual.";
    if (form.newPassword.length < MIN_PASSWORD_LENGTH) errors.newPassword = `A senha deve ter no mínimo ${MIN_PASSWORD_LENGTH} caracteres.`;
    else if (form.confirmation !== form.newPassword) errors.confirmation = "As senhas não são iguais.";

    return errors;
};
