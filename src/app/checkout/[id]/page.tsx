import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import styles from "./page.module.css";
import ShareTicketButton from "@/components/ShareTicketButton";
import { QRCodeSVG } from "qrcode.react";

export default async function CheckoutSuccessPage({ params }: { params: Promise<{ id: string }> }) {
    // ... same logic for session and id ...
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
        redirect("/login");
    }

    const { id } = await params;

    const order = await prisma.order.findUnique({
        where: {
            id,
            userId: (session.user as any).id
        },
        include: {
            tickets: {
                include: {
                    seat: {
                        include: {
                            event: true
                        }
                    }
                }
            }
        }
    });

    if (!order) {
        notFound();
    }

    return (
        <div className={styles.container}>
            <div className={styles.successCard}>
                <div className={styles.iconContainer}>
                    <svg className={styles.checkIcon} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                </div>

                <h1>Compra Confirmada!</h1>
                <p className={styles.subtitle}>
                    Sua compra foi processada com sucesso. Os ingressos já estão na sua conta e foram enviados para o seu e-mail.
                </p>

                <div className={styles.orderDetails}>
                    <div className={styles.orderRow}>
                        <span>Pedido:</span>
                        <strong>#{order.id.slice(-6).toUpperCase()}</strong>
                    </div>
                    <div className={styles.orderRow}>
                        <span>Valor Total:</span>
                        <strong>R$ {order.totalAmount.toFixed(2)}</strong>
                    </div>
                </div>

                <div className={styles.ticketSharingList}>
                    <h3>Seus Ingressos:</h3>
                    {order.tickets.map(ticket => {
                        const qrPayload = JSON.stringify({
                            ticket_id: ticket.id,
                            token_unico: ticket.uniqueToken,
                            evento_id: ticket.seat.eventId
                        });

                        return (
                            <div key={ticket.id} className={styles.ticketShareItem}>
                                <div className={styles.qrContainer}>
                                    <QRCodeSVG value={qrPayload} size={80} includeMargin={false} />
                                </div>
                                <div className={styles.ticketInfo}>
                                    <strong>Assento {ticket.seat.identifier}</strong>
                                    <span>{ticket.seat.event.name}</span>
                                </div>
                                <ShareTicketButton
                                    ticket={{
                                        id: ticket.id,
                                        uniqueToken: ticket.uniqueToken,
                                        event: {
                                            name: ticket.seat.event.name,
                                            date: ticket.seat.event.date,
                                            location: ticket.seat.event.location
                                        },
                                        seat: { identifier: ticket.seat.identifier }
                                    }}
                                    variant="whatsapp"
                                    label="Compartilhar PDF"
                                />
                            </div>
                        );
                    })}
                </div>

                <div className={styles.actions}>
                    <Link href="/meus-ingressos" className={styles.primaryButton}>
                        Meus Ingressos
                    </Link>
                    <Link href="/" className={styles.secondaryButton}>
                        Início
                    </Link>
                </div>
            </div>
        </div>
    );
}
