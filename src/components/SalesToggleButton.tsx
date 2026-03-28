"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SalesToggleButton({ eventId, initialSalesEnabled }: { eventId: string, initialSalesEnabled: boolean }) {
    const [salesEnabled, setSalesEnabled] = useState(initialSalesEnabled);
    const [toggling, setToggling] = useState(false);
    const router = useRouter();

    const handleToggle = async () => {
        setToggling(true);
        try {
            const res = await fetch(`/api/admin/events/${eventId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ salesEnabled: !salesEnabled }),
            });
            if (res.ok) {
                setSalesEnabled(!salesEnabled);
                router.refresh();
            } else {
                alert("Erro ao alterar o status de vendas.");
            }
        } catch (err) {
            alert("Erro de comunicação ao alterar o status.");
        } finally {
            setToggling(false);
        }
    };

    const statusObj = salesEnabled
        ? { label: "Vendas Abertas", badgeColor: "#10b981", badgeBg: "rgba(16, 185, 129, 0.1)", btnLabel: "Pausar Vendas", btnColor: "#d97706", btnBg: "rgba(245, 158, 11, 0.12)" }
        : { label: "Vendas Pausadas", badgeColor: "#ef4444", badgeBg: "rgba(239, 68, 68, 0.1)", btnLabel: "Liberar Vendas", btnColor: "#10b981", btnBg: "rgba(16, 185, 129, 0.15)" };

    return (
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <span style={{
                color: statusObj.badgeColor,
                backgroundColor: statusObj.badgeBg,
                padding: "0.3rem 0.75rem",
                borderRadius: "20px",
                fontSize: "0.85rem",
                fontWeight: 600,
                border: `1px solid ${statusObj.badgeBg}`
            }}>
                {salesEnabled ? '🟢' : '🔴'} {statusObj.label}
            </span>
            <button
                onClick={handleToggle}
                disabled={toggling}
                style={{
                    backgroundColor: statusObj.btnBg,
                    color: statusObj.btnColor,
                    border: `1px solid ${statusObj.btnColor}`,
                    padding: "0.4rem 1rem",
                    borderRadius: "8px",
                    fontWeight: 600,
                    cursor: toggling ? "not-allowed" : "pointer",
                    opacity: toggling ? 0.6 : 1,
                    transition: "all 0.2s"
                }}
            >
                {toggling ? "Aguarde..." : statusObj.btnLabel}
            </button>
        </div>
    );
}
