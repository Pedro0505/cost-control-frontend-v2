"use client";

import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2, UserCircle } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { Label } from "@/shadcn/ui/label";
import { FieldError } from "@/components/forms/FieldError";
import { changePassword, getMe } from "@/services/auth-service";
import { UserProfile } from "@/types/auth";
import { handleFormApiError } from "@/utils/error-handler";
import { EMPTY_PASSWORD_FORM, PASSWORD_FIELDS, PasswordErrors, PasswordField, PasswordForm, validatePasswordForm } from "@/utils/password-form";

const fields: { name: PasswordField; label: string; autoComplete: string }[] = [
    { name: "currentPassword", label: "Senha atual", autoComplete: "current-password" },
    { name: "newPassword", label: "Nova senha", autoComplete: "new-password" },
    { name: "confirmation", label: "Repita a nova senha", autoComplete: "new-password" }
];

export function ProfileView() {
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [form, setForm] = useState<PasswordForm>(EMPTY_PASSWORD_FORM);
    const [errors, setErrors] = useState<PasswordErrors>({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        getMe().then(setProfile).catch(() => undefined);
    }, []);

    const handleChange = (field: PasswordField, value: string) => {
        setForm(prev => ({ ...prev, [field]: value }));
        setErrors(prev => ({ ...prev, [field]: undefined }));
    };

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        const validation = validatePasswordForm(form);
        setErrors(validation);
        if (Object.keys(validation).length > 0) return;

        setSaving(true);
        try {
            await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
            setForm(EMPTY_PASSWORD_FORM);
            toast.success("Senha alterada");
        } catch (error) {
            handleFormApiError(error, PASSWORD_FIELDS, setErrors);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-page">
            <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
                <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <UserCircle className="w-6 h-6 text-blue-500" /> Meu Perfil
                </h1>

                <section className="bg-card rounded-xl border shadow-sm p-6">
                    <h2 className="font-semibold mb-4">Conta</h2>
                    <dl className="grid gap-4 sm:grid-cols-2 text-sm">
                        <div>
                            <dt className="text-muted-foreground">Nome de usuário</dt>
                            <dd className="font-medium break-words">{profile?.username ?? "..."}</dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground">E-mail</dt>
                            <dd className="font-medium break-words">{profile?.email ?? "..."}</dd>
                        </div>
                    </dl>
                </section>

                <section className="bg-card rounded-xl border shadow-sm p-6">
                    <h2 className="font-semibold mb-4 flex items-center gap-2"><KeyRound className="h-4 w-4 text-amber-500" /> Trocar senha</h2>
                    <form onSubmit={handleSubmit} noValidate className="space-y-4 max-w-sm">
                        {fields.map(({ name, label, autoComplete }) => (
                            <div key={name} className="space-y-1.5">
                                <Label htmlFor={name}>{label}</Label>
                                <Input
                                    id={name}
                                    type="password"
                                    autoComplete={autoComplete}
                                    value={form[name]}
                                    onChange={event => handleChange(name, event.target.value)}
                                    aria-invalid={!!errors[name]}
                                />
                                <FieldError message={errors[name]} />
                            </div>
                        ))}
                        <Button type="submit" disabled={saving}>
                            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Trocar senha
                        </Button>
                    </form>
                </section>
            </div>
        </div>
    );
}
