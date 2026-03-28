"use client";

import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import styles from "./QRScanner.module.css";

interface QRScannerProps {
    onPluginSuccess: (decodedText: string) => void;
    onReset: () => void;
    result: any;
    loading: boolean;
}

export default function QRScanner({ onPluginSuccess, onReset, result, loading }: QRScannerProps) {
    const scannerRef = useRef<Html5QrcodeScanner | null>(null);

    useEffect(() => {
        if (!scannerRef.current && !result) {
            scannerRef.current = new Html5QrcodeScanner(
                "reader",
                { fps: 10, qrbox: { width: 250, height: 250 } },
                /* verbose= */ false
            );
            scannerRef.current.render(onPluginSuccess, (error) => {
                // Ignore errors
            });
        }

        return () => {
            if (scannerRef.current) {
                scannerRef.current.clear().catch(error => {
                    console.error("Failed to clear scanner", error);
                });
                scannerRef.current = null;
            }
        };
    }, [onPluginSuccess, result]);

    if (result) {
        return (
            <div className={styles.resultContainer}>
                <div className={`${styles.statusIcon} ${styles[result.status.toLowerCase()]}`}>
                    {result.status === "SUCCESS" && (
                        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                    )}
                    {result.status === "ALREADY_USED" && "⚠️"}
                    {result.status === "INVALID" && "❌"}
                </div>

                <h2 className={styles.resultTitle}>{result.message}</h2>

                {result.ticketDetails && (
                    <div className={styles.ticketDetails}>
                        <p><strong>Evento:</strong> {result.ticketDetails.event}</p>
                        <p><strong>Comprador:</strong> {result.ticketDetails.buyerName}</p>
                        <p><strong>Assento:</strong> <span className={styles.seatHighlight}>{result.ticketDetails.seat}</span></p>
                    </div>
                )}

                {result.firstValidationTime && (
                    <p className={styles.validationTime}>Validado em: {new Date(result.firstValidationTime).toLocaleString('pt-BR')}</p>
                )}

                <button onClick={onReset} className={styles.resetButton}>Escanear Próximo</button>
            </div>
        );
    }

    return (
        <div className={styles.scannerBox}>
            <div id="reader" className={styles.reader}></div>
            {loading && <div className={styles.scannerOverlay}>Validando...</div>}
        </div>
    );
}
