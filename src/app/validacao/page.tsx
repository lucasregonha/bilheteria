"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";
import QRScanner from "@/components/QRScanner";

type ValidationResult = {
    status: "SUCCESS" | "ALREADY_USED" | "INVALID";
    message: string;
    ticketDetails?: {
        buyerName: string;
        seat: string;
        event: string;
    };
    firstValidationTime?: string;
};

export default function ValidacaoPage() {
    const [result, setResult] = useState<ValidationResult | null>(null);
    const [loading, setLoading] = useState(false);
    const [lastScanned, setLastScanned] = useState<string | null>(null);
    const [manualId, setManualId] = useState("");
    const [showManual, setShowManual] = useState(false);

    const handleManualSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!manualId || loading) return;

        setLoading(true);
        try {
            const res = await fetch("/api/validacao", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ manual_id: manualId }),
            });

            const data = await res.json();
            setResult(data);
            setManualId("");
            setShowManual(false);
        } catch (error) {
            setResult({
                status: "INVALID",
                message: "Erro ao validar ingresso manualmente."
            });
        } finally {
            setLoading(false);
        }
    };

    const handleScan = useCallback(async (decodedText: string) => {
        if (loading || result || decodedText === lastScanned) return;

        setLoading(true);
        setLastScanned(decodedText);

        try {
            const payload = JSON.parse(decodedText);

            const res = await fetch("/api/validacao", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const data = await res.json();
            setResult(data);
        } catch (error) {
            setResult({
                status: "INVALID",
                message: "QR Code não reconhecido pelo sistema."
            });
        } finally {
            setLoading(false);
        }
    }, [loading, result, lastScanned]);

    const handleReset = () => {
        setResult(null);
        setLastScanned(null);
    };

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <h1>Validar Ingressos</h1>
                <p>Escanear QR Code ou usar ID manual</p>
            </header>

            <main className={styles.main}>
                <div className={styles.scannerWrapper}>
                    <div className={styles.scannerContainer}>
                        <QRScanner
                            onPluginSuccess={handleScan}
                            onReset={handleReset}
                            result={result}
                            loading={loading}
                        />
                    </div>

                    <div className={styles.manualInputSection}>
                        {!showManual ? (
                            <button
                                onClick={() => setShowManual(true)}
                                className={styles.manualToggleBtn}
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect x="2" y="4" width="20" height="16" rx="2" />
                                    <path d="M7 8h10M7 12h10M7 16h6" />
                                </svg>
                                Validar por ID Manual
                            </button>
                        ) : (
                            <form onSubmit={handleManualSubmit} className={styles.manualForm}>
                                <input
                                    type="text"
                                    value={manualId}
                                    onChange={(e) => setManualId(e.target.value)}
                                    placeholder="Digite o ID do Ingresso..."
                                    className={styles.manualInput}
                                    autoFocus
                                    disabled={loading}
                                />
                                <div className={styles.manualActions}>
                                    <button
                                        type="submit"
                                        className={styles.manualButton}
                                        disabled={loading || !manualId}
                                    >
                                        Validar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowManual(false)}
                                        className={styles.cancelBtn}
                                    >
                                        Sair
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
