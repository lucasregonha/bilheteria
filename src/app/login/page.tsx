"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import styles from "./page.module.css";
import { useRouter, useSearchParams } from "next/navigation";

export default function Login() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get("callbackUrl") || "/";

    const [isRegistering, setIsRegistering] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        if (isRegistering) {
            if (!name || !email || !password) {
                setError("Preencha todos os campos");
                setLoading(false);
                return;
            }

            try {
                const res = await fetch("/api/auth/register", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, email, password }),
                });

                if (!res.ok) {
                    const data = await res.json();
                    throw new Error(data.message || "Erro ao registrar");
                }

                // Auto sign in after register
                const signInRes = await signIn("credentials", {
                    redirect: false,
                    email,
                    password
                });

                if (signInRes?.error) {
                    setError("Erro ao fazer login automaticamente.");
                } else {
                    router.push(callbackUrl);
                    router.refresh();
                }
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        } else {
            // Login
            if (!email || !password) {
                setError("Preencha todos os campos");
                setLoading(false);
                return;
            }

            const res = await signIn("credentials", {
                redirect: false,
                email,
                password,
            });

            if (res?.error) {
                setError("As credenciais não são válidas.");
            } else {
                router.push(callbackUrl);
                router.refresh();
            }
            setLoading(false);
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <div className={styles.header}>
                    <h1>{isRegistering ? "Criar Conta" : "Bem-vindo de volta"}</h1>
                    <p>{isRegistering ? "Preencha seus dados para continuar" : "Faça login em sua conta"}</p>
                </div>

                {error && <div className={styles.error}>{error}</div>}

                <form onSubmit={handleSubmit} className={styles.form}>
                    {isRegistering && (
                        <div className={styles.inputGroup}>
                            <label htmlFor="name">Nome completo</label>
                            <input
                                id="name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Seu nome"
                                disabled={loading}
                            />
                        </div>
                    )}

                    <div className={styles.inputGroup}>
                        <label htmlFor="email">Email</label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="exemplo@email.com"
                            disabled={loading}
                        />
                    </div>

                    <div className={styles.inputGroup}>
                        <label htmlFor="password">Senha</label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Sua senha"
                            disabled={loading}
                        />
                    </div>

                    <button type="submit" className={styles.submitButton} disabled={loading}>
                        {loading ? "Aguarde..." : isRegistering ? "Criar conta" : "Entrar"}
                    </button>
                </form>

                <div className={styles.divider}>
                    <span>Ou</span>
                </div>

                <button
                    type="button"
                    className={styles.googleButton}
                    onClick={() => signIn("google", { callbackUrl })}
                    disabled={loading}
                >
                    {/* ... google icon ... */}
                    Continuar com Google
                </button>

                <p className={styles.toggleText}>
                    {isRegistering ? "Já tem uma conta?" : "Ainda não tem conta?"}
                    <button
                        type="button"
                        className={styles.toggleButton}
                        onClick={() => setIsRegistering(!isRegistering)}
                        disabled={loading}
                    >
                        {isRegistering ? "Faça login" : "Crie uma"}
                    </button>
                </p>
            </div>
        </div>
    );
}
