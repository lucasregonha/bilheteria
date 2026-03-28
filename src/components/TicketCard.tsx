"use client";

import { QRCodeSVG } from "qrcode.react";
import styles from "./TicketCard.module.css";
import { useState } from "react";
import ShareTicketButton from "./ShareTicketButton";

export default function TicketCard({ ticket }: { ticket: any }) {
    const [showQR, setShowQR] = useState(false);

    // Payload that the scanner will read
    const qrPayload = JSON.stringify({
        ticket_id: ticket.id,
        token_unico: ticket.uniqueToken,
        evento_id: ticket.seat.eventId
    });

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'ACTIVE': return styles.statusActive;
            case 'USED': return styles.statusUsed;
            case 'CANCELLED': return styles.statusCancelled;
            default: return '';
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case 'ACTIVE': return 'Ativo';
            case 'USED': return 'Utilizado';
            case 'CANCELLED': return 'Cancelado';
            default: return status;
        }
    };

    return (
        <div className={`${styles.ticket} ${ticket.status !== 'ACTIVE' ? styles.ticketInactive : ''}`}>
            <div className={styles.ticketHeader}>
                <h3>{ticket.seat.event.name}</h3>
                <span className={`${styles.statusBadge} ${getStatusColor(ticket.status)}`}>
                    {getStatusText(ticket.status)}
                </span>
            </div>

            <div className={styles.ticketBody}>
                <div className={styles.ticketInfo}>
                    <div className={styles.infoRow}>
                        <span className={styles.label}>Data:</span>
                        <span className={styles.value}>
                            {new Date(ticket.seat.event.date).toLocaleDateString("pt-BR", {
                                day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
                            })}
                        </span>
                    </div>
                    <div className={styles.infoRow}>
                        <span className={styles.label}>Local:</span>
                        {ticket.seat.event.locationUrl ? (
                            <a
                                href={ticket.seat.event.locationUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.locationLink}
                            >
                                {ticket.seat.event.location} 🗺️
                            </a>
                        ) : (
                            <span className={styles.value}>{ticket.seat.event.location}</span>
                        )}
                    </div>
                </div>
            </div>

            <div className={styles.ticketFooter}>
                {ticket.status === 'ACTIVE' ? (
                    <div className={styles.qrSection}>
                        <div className={styles.qrWrapper}>
                            <div className={styles.seatBadge}>
                                <span className={styles.seatLabel}>ASSENTO</span>
                                <span className={styles.seatId}>{ticket.seat.identifier}</span>
                            </div>
                            <QRCodeSVG
                                value={qrPayload}
                                size={180}
                                level="M"
                                includeMargin={false}
                                className={styles.qrCode}
                            />
                        </div>
                        <div className={styles.footerActions}>
                            <ShareTicketButton
                                ticket={ticket}
                                variant="secondary"
                                label="Compartilhar"
                            />
                        </div>
                    </div>
                ) : (
                    <div className={styles.inactiveMessage}>
                        Este ingresso já foi {getStatusText(ticket.status).toLowerCase()}
                    </div>
                )}
            </div>

            <div className={styles.tearLine}></div>
            <div className={styles.ticketId}>
                ID: {ticket.id.slice(0, 8).toUpperCase()}
            </div>
        </div>
    );
}
