"use client";

import { useEffect, useState, FormEvent } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shadcn/ui/card";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { Label } from "@/shadcn/ui/label";
import { Loader2, Lock, Mail, User } from "lucide-react";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { FieldError } from "@/components/forms/FieldError";
import { handleFormApiError } from "@/utils/error-handler";
import { EMAIL_REGEX } from "@/utils/form-utils";
import { MIN_PASSWORD_LENGTH } from "@/utils/password-form";

type AuthField = "username" | "email" | "password";
type AuthErrors = Partial<Record<AuthField, string>>;

const AUTH_FIELDS: readonly AuthField[] = ["username", "email", "password"];

export default function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errors, setErrors] = useState<AuthErrors>({});
    const { login, register, loading } = useAuth();
    const [sessionExpired, setSessionExpired] = useState(false);

    useEffect(() => {
        setSessionExpired(new URLSearchParams(window.location.search).get("sessao") === "expirada");
    }, []);

    const clearError = (field: AuthField) => setErrors(prev => ({ ...prev, [field]: undefined }));

    const validate = (): AuthErrors => {
        const result: AuthErrors = {};

        if (!email.trim()) result.email = "Informe o e-mail.";
        else if (!isLogin && !EMAIL_REGEX.test(email.trim())) result.email = "Informe um e-mail válido.";

        if (!password) result.password = "Informe a senha.";
        else if (!isLogin && password.length < MIN_PASSWORD_LENGTH) {
            result.password = `A senha deve ter no mínimo ${MIN_PASSWORD_LENGTH} caracteres.`;
        }

        if (!isLogin && !username.trim()) result.username = "Informe o nome de usuário.";

        return result;
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();

        const validation = validate();
        setErrors(validation);
        if (Object.keys(validation).length > 0) return;

        try {
            if (isLogin) {
                await login({ email: email.trim(), password });
            } else {
                const success = await register({ username: username.trim(), email: email.trim(), password });
                if (success) {
                    toast.success("Conta criada com sucesso! Faça login para continuar.");
                    setIsLogin(true);
                    setPassword("");
                }
            }
        } catch (error) {
            handleFormApiError(error, AUTH_FIELDS, setErrors);
        }
    };

    const toggleMode = () => {
        setIsLogin(!isLogin);
        setErrors({});
    };

    return (
        <div className="relative min-h-screen flex items-center justify-center bg-slate-50/50 dark:bg-transparent p-6">
            <ThemeToggle className="absolute right-6 top-6" />
            <Card className="w-full max-w-md bg-card shadow-sm border-slate-100 dark:border-border rounded-2xl overflow-hidden">
                <CardHeader className="space-y-1 text-center border-b border-slate-50 dark:border-border pb-6">
                    <CardTitle className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                        {isLogin ? "Acessar Conta" : "Criar Nova Conta"}
                    </CardTitle>
                    <CardDescription className="text-slate-500 dark:text-slate-400">
                        {isLogin
                            ? "Informe suas credenciais para entrar no sistema"
                            : "Preencha os campos abaixo para se cadastrar"}
                    </CardDescription>
                </CardHeader>

                <CardContent className="pt-6">
                    {sessionExpired && (
                        <p role="status" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                            Sua sessão expirou. Entre novamente para continuar.
                        </p>
                    )}
                    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                        {!isLogin && (
                            <div className="space-y-2">
                                <Label htmlFor="username">Nome de usuário</Label>
                                <div className="relative">
                                    <User className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                                    <Input
                                        id="username"
                                        type="text"
                                        placeholder="seu_usuario"
                                        value={username}
                                        onChange={(e) => { setUsername(e.target.value); clearError("username"); }}
                                        className="pl-9"
                                        aria-invalid={!!errors.username}
                                    />
                                </div>
                                <FieldError message={errors.username} />
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="email">E-mail</Label>
                            <div className="relative">
                                <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="seu@email.com"
                                    value={email}
                                    onChange={(e) => { setEmail(e.target.value); clearError("email"); }}
                                    className="pl-9"
                                    aria-invalid={!!errors.email}
                                />
                            </div>
                            <FieldError message={errors.email} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="password">Senha</Label>
                            <div className="relative">
                                <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                                <Input
                                    id="password"
                                    type="password"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => { setPassword(e.target.value); clearError("password"); }}
                                    className="pl-9"
                                    aria-invalid={!!errors.password}
                                />
                            </div>
                            {errors.password ? (
                                <FieldError message={errors.password} />
                            ) : !isLogin ? (
                                <p className="text-xs text-muted-foreground">Mínimo de {MIN_PASSWORD_LENGTH} caracteres.</p>
                            ) : null}
                        </div>

                        <Button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-slate-800 dark:bg-primary hover:bg-slate-900 dark:hover:bg-primary/90 h-10 rounded-lg mt-2"
                        >
                            {loading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : isLogin ? (
                                "Entrar"
                            ) : (
                                "Cadastrar"
                            )}
                        </Button>
                    </form>

                    <div className="mt-6 text-center">
                        <button
                            type="button"
                            onClick={toggleMode}
                            className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                        >
                            {isLogin
                                ? "Não tem uma conta? Cadastre-se"
                                : "Já possui uma conta? Faça login"}
                        </button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}