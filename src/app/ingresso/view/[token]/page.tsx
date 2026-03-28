import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import styles from "./page.module.css";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";

export default async function PublicTicketPage({ params }: { params: Promise<{ token: string }> }) {
    const { token } = await params;
    const session = await getServerSession(authOptions);
    const isAdmin = session?.user && (session.user as any).role === 'ADMIN';

    const ticket = await prisma.ticket.findUnique({
        where: { uniqueToken: token },
        include: {
            seat: {
                include: {
                    event: true
                }
            },
            order: { include: { user: true } }
        }
    });

    if (!ticket) {
        notFound();
    }

    const qrPayload = JSON.stringify({
        ticket_id: ticket.id,
        token_unico: ticket.uniqueToken,
        evento_id: ticket.seat.eventId
    });

    return (
        <div className={styles.container}>
            <div className={styles.ticketCard}>
                <div className={styles.header}>
                    <h1>{ticket.event.name}</h1>
                    {isAdmin && (
                        <div className={styles.statusBadge}>
                            {ticket.status === 'ACTIVE' ? 'Ingresso Ativo' : 'Ingresso Utilizado'}
                        </div>
                    )}
                </div>

                <div className={styles.body}>
                    <div className={styles.infoGrid}>
                        <div className={styles.infoItem}>
                            <label>Convidado</label>
                            <strong>{ticket.order.user.name || 'Convidado'}</strong>
                        </div>
                        <div className={styles.infoItem}>
                            <label>Assento</label>
                            <span className={styles.seatBadge}>{ticket.seat.identifier}</span>
                        </div>
                        <div className={styles.infoItem}>
                            <label>Data e Hora</label>
                            <strong>
                                {new Date(ticket.seat.event.date).toLocaleDateString("pt-BR", {
                                    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
                                })}
                            </strong>
                        </div>
                        <div className={styles.infoItem}>
                            <label>Local</label>
                            <strong>{ticket.seat.event.location}</strong>
                        </div>
                    </div>

                    <div className={styles.qrSection}>
                        {ticket.status === 'ACTIVE' ? (
                            <>
                                <QRCodeSVG value={qrPayload} size={250} includeMargin={true} />
                                <p>Apresente este código na entrada do evento.</p>
                            </>
                        ) : (
                            <div className={styles.usedIcon}>
                                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                {isAdmin ? (
                                    <p>Este ingresso já foi validado.</p>
                                ) : (
                                    <p>Este ingresso não está mais ativo.</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className={styles.footer}>
                    <p>ID: {ticket.id.toUpperCase()}</p>
                    <small>Bilheteria Online</small>
                </div>
            </div>
        </div>
    );
}
