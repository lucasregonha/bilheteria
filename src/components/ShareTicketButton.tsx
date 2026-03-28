"use client";

import { useState } from "react";

interface ShareTicketButtonProps {
    ticket: {
        id: string;
        uniqueToken: string;
        seat: {
            identifier: string;
            eventId: string;
            event: {
                name: string;
                date: Date | string;
                location: string;
            };
        };
    };
    variant?: "primary" | "secondary" | "whatsapp";
    label?: string;
}

export default function ShareTicketButton({ ticket, variant = "primary", label }: ShareTicketButtonProps) {
    const [sharing, setSharing] = useState(false);

    const handleShare = async () => {
        setSharing(true);
        const pdfUrl = `/api/ticket/pdf/${ticket.uniqueToken}`;
        const fileName = `ingresso-${ticket.seat.identifier}.pdf`;

        const formattedDate = new Date(ticket.seat.event.date).toLocaleDateString("pt-BR", {
            day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });

        const shareText = `🎟️ *Ingresso Confirmado*
*Evento:* ${ticket.seat.event.name}
*Data:* ${formattedDate}
*Local:* ${ticket.seat.event.location}
*Assento:* ${ticket.seat.identifier}

Acesse seu ingresso digital aqui:`;

        try {
            const response = await fetch(pdfUrl);
            const blob = await response.blob();
            const file = new File([blob], fileName, { type: "application/pdf" });

            if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                    files: [file],
                    title: `Ingresso - ${ticket.seat.event.name}`,
                    text: shareText,
                });
            } else if (navigator.share) {
                await navigator.share({
                    title: `Ingresso - ${ticket.seat.event.name}`,
                    text: `${shareText} ${window.location.origin}${pdfUrl}`,
                    url: `${window.location.origin}${pdfUrl}`
                });
            } else {
                const shareLink = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${window.location.origin}${pdfUrl}`)}`;
                window.open(shareLink, "_blank");
            }
        } catch (error) {
            const shareLink = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${window.location.origin}${pdfUrl}`)}`;
            window.open(shareLink, "_blank");
        } finally {
            setSharing(false);
        }
    };

    const getStyles = () => {
        const baseStyles = {
            padding: "0.75rem 1.25rem",
            borderRadius: "8px",
            border: "none",
            fontWeight: "bold",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            fontSize: "0.9rem",
            transition: "all 0.2s ease",
            width: "100%",
        };

        if (variant === "whatsapp") {
            return { ...baseStyles, backgroundColor: "#25d366", color: "white" };
        }
        if (variant === "secondary") {
            return { ...baseStyles, backgroundColor: "#f3f4f6", color: "#374151", border: "1px solid #d1d5db" };
        }
        return { ...baseStyles, backgroundColor: "#6366f1", color: "white" };
    };

    return (
        <button
            onClick={handleShare}
            disabled={sharing}
            style={getStyles()}
        >
            {sharing ? "Processando..." : (
                <>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                        <polyline points="16 6 12 2 8 6" />
                        <line x1="12" y1="2" x2="12" y2="15" />
                    </svg>
                    {label || "Compartilhar PDF"}
                </>
            )}
        </button>
    );
}
