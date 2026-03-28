"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./AdminTicketTable.module.css";
import { QRCodeSVG } from "qrcode.react";
import ShareTicketButton from "./ShareTicketButton";

interface Ticket {
    id: string;
    uniqueToken: string;
    eventId?: string;
    order: {
        user: {
            name: string | null;
            email: string | null;
        }
    };
    seat: {
        identifier: string;
    };
    event: {
        id: string;
        name: string;
        date: Date | string;
        location: string;
    };
    status: string;
    validations?: {
        timestamp: Date | string;
        operatorId: string;
    }[];
}

interface AdminTicketTableProps {
    title: string;
    tickets: Ticket[];
    type: 'PENDING' | 'USED';
}

export default function AdminTicketTable({ title, tickets, type }: AdminTicketTableProps) {
    const router = useRouter();
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [filter, setFilter] = useState("");
    const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const handleDeletePurchase = async (ticket: Ticket) => {
        if (!confirm(`Excluir compra do assento ${ticket.seat.identifier} de ${ticket.order.user.name || 'usuário'}? O assento voltará a ser disponível.`)) return;
        setDeletingId(ticket.id);
        try {
            const res = await fetch(`/api/admin/tickets/${ticket.id}`, { method: "DELETE" });
            if (res.ok) {
                setSelectedTicket(null);
                router.refresh();
            } else {
                alert("Erro ao excluir compra. Tente novamente.");
            }
        } finally {
            setDeletingId(null);
        }
    };

    const filteredTickets = tickets.filter(t => {
        const searchStr = filter.toLowerCase();
        return (
            (t.order.user.name?.toLowerCase().includes(searchStr)) ||
            (t.order.user.email?.toLowerCase().includes(searchStr)) ||
            (t.seat.identifier.toLowerCase().includes(searchStr)) ||
            (t.event.name.toLowerCase().includes(searchStr))
        );
    });


    return (
        <section className={styles.tableSection}>
            <div className={styles.tableHeader}>
                <div className={styles.titleInfo}>
                    <button
                        className={styles.collapseToggle}
                        onClick={() => setIsCollapsed(!isCollapsed)}
                        aria-label={isCollapsed ? "Expandir" : "Recolher"}
                    >
                        {isCollapsed ? "▶" : "▼"}
                    </button>
                    <h2>{title} ({filteredTickets.length})</h2>
                </div>

                {!isCollapsed && (
                    <div className={styles.filterWrapper}>
                        <input
                            type="text"
                            placeholder="Filtrar por nome, assento ou email..."
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            className={styles.filterInput}
                        />
                    </div>
                )}
            </div>

            {!isCollapsed && (
                <div className={styles.tableWrapper}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Comprador</th>
                                <th>Assento</th>
                                {type === 'PENDING' ? (
                                    <>
                                        <th>Email</th>
                                        <th>Ações</th>
                                    </>
                                ) : (
                                    <>
                                        <th>Horário Entrada</th>
                                        <th>Operador ID</th>
                                        <th>Ações</th>
                                    </>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredTickets.length > 0 ? (
                                filteredTickets.map((ticket) => (
                                    <tr key={ticket.id}>
                                        <td>{ticket.order.user.name || 'N/A'}</td>
                                        <td><span className={styles.seatBadge}>{ticket.seat.identifier}</span></td>

                                        {type === 'PENDING' ? (
                                            <>
                                                <td>{ticket.order.user.email}</td>
                                                <td>
                                                    <button
                                                        className={styles.actionButton}
                                                        onClick={() => setSelectedTicket(ticket)}
                                                    >
                                                        Ver QR
                                                    </button>
                                                    <button
                                                        className={styles.deleteButton}
                                                        onClick={() => handleDeletePurchase(ticket)}
                                                        disabled={deletingId === ticket.id}
                                                    >
                                                        {deletingId === ticket.id ? "..." : "Excluir"}
                                                    </button>
                                                </td>
                                            </>
                                        ) : (
                                            <>
                                                <td>
                                                    {ticket.validations && ticket.validations[0]
                                                        ? new Date(ticket.validations[0].timestamp).toLocaleTimeString('pt-BR')
                                                        : 'N/A'}
                                                </td>
                                                <td className={styles.operatorId}>
                                                    {ticket.validations && ticket.validations[0]
                                                        ? ticket.validations[0].operatorId.slice(0, 8)
                                                        : 'N/A'}
                                                </td>
                                                <td>
                                                    <button
                                                        className={styles.actionButton}
                                                        onClick={() => setSelectedTicket(ticket)}
                                                    >
                                                        Ver QR
                                                    </button>
                                                    <button
                                                        className={styles.deleteButton}
                                                        onClick={() => handleDeletePurchase(ticket)}
                                                        disabled={deletingId === ticket.id}
                                                    >
                                                        {deletingId === ticket.id ? "..." : "Excluir"}
                                                    </button>
                                                </td>
                                            </>
                                        )}
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={6} className={styles.emptyRow}>Nenhum ingresso encontrado.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {selectedTicket && (
                <div className={styles.modalOverlay} onClick={() => setSelectedTicket(null)}>
                    <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h3>Ingresso: {selectedTicket.seat.identifier}</h3>
                            <button className={styles.closeX} onClick={() => setSelectedTicket(null)}>&times;</button>
                        </div>

                        <div className={styles.modalBody}>
                            <div className={styles.ticketSummary}>
                                <strong>{selectedTicket.order.user.name || 'Sem nome'}</strong>
                                <span>{selectedTicket.order.user.email}</span>
                            </div>

                            <div className={styles.qrWrapper}>
                                <QRCodeSVG
                                    value={JSON.stringify({
                                        ticket_id: selectedTicket.id,
                                        token_unico: selectedTicket.uniqueToken,
                                        evento_id: selectedTicket.event.id
                                    })}
                                    size={220}
                                    level="L"
                                    includeMargin={true}
                                />
                            </div>

                            <p className={styles.qrHint}>Este QR Code pode ser escaneado na entrada.</p>
                        </div>

                        <div className={styles.modalActions}>
                            <ShareTicketButton
                                ticket={{
                                    id: selectedTicket.id,
                                    uniqueToken: selectedTicket.uniqueToken,
                                    seat: {
                                        identifier: selectedTicket.seat.identifier,
                                        eventId: selectedTicket.event.id,
                                        event: selectedTicket.event
                                    }
                                }}
                                variant="secondary"
                                label="Compartilhar via WhatsApp"
                            />
                            <button
                                className={styles.deleteButton}
                                onClick={() => handleDeletePurchase(selectedTicket)}
                                disabled={deletingId === selectedTicket.id}
                            >
                                {deletingId === selectedTicket.id ? "Excluindo..." : "🗑 Excluir Compra"}
                            </button>
                            <button
                                className={styles.cancelButton}
                                onClick={() => setSelectedTicket(null)}
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
