import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { redirect, notFound } from "next/navigation";
import styles from "../page.module.css";
import Link from "next/link";
import SeatMap from "@/components/SeatMap";
import AdminTicketTable from "@/components/AdminTicketTable";
import SalesToggleButton from "@/components/SalesToggleButton";

export default async function EventDashboardPage({ params }: { params: Promise<{ eventId: string }> }) {
    const session = await getServerSession(authOptions);
    const { eventId } = await params;

    // Protect route
    if (!session || !session.user || (session.user as any).role !== 'ADMIN') {
        redirect("/");
    }

    const selectedEvent = await prisma.event.findUnique({
        where: { id: eventId },
        include: {
            seats: {
                orderBy: { identifier: 'asc' },
                include: {
                    ticket: {
                        where: { status: { in: ['ACTIVE', 'USED'] } },
                        include: {
                            order: {
                                include: { user: true }
                            }
                        }
                    }
                }
            }
        }
    });

    if (!selectedEvent) {
        notFound();
    }

    // Transform seats for mapping
    const mapSeats = selectedEvent.seats.map((s: any) => ({
        id: s.id,
        identifier: s.identifier,
        status: s.status,
        ticket: s.ticket ? {
            id: s.ticket.id,
            uniqueToken: s.ticket.uniqueToken,
            status: s.ticket.status,
            event: {
                name: selectedEvent.name,
                date: selectedEvent.date,
                location: selectedEvent.location
            },
            order: {
                user: {
                    name: s.ticket.order.user.name,
                    email: s.ticket.order.user.email
                }
            }
        } : undefined
    }));

    // Fetch all tickets for this specific event for stats and tables
    const tickets = await prisma.ticket.findMany({
        where: { seat: { eventId } },
        include: {
            order: { include: { user: true } },
            seat: {
                include: {
                    event: true
                }
            }
        },
        orderBy: { createdAt: 'desc' },
    });

    // Flatten event fields to match AdminTicketTable's Ticket interface
    const ticketsForTable = tickets.map((t: any) => ({
        ...t,
        event: {
            id: t.seat.event.id,
            name: t.seat.event.name,
            date: t.seat.event.date,
            location: t.seat.event.location,
        }
    }));

    const totalSold = tickets.filter((t: any) => t.status !== 'CANCELLED').length;
    const utilizedTickets = tickets.filter((t: any) => t.status === 'USED');
    const totalUtilized = utilizedTickets.length;
    const totalUnused = tickets.filter((t: any) => t.status === 'ACTIVE').length;

    const allSeatsCount = selectedEvent.seats.length;
    const occupancyPercentage = allSeatsCount > 0 ? (totalSold / allSeatsCount) * 100 : 0;

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div className={styles.headerTitle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                        <Link href="/admin" className={styles.backButton} style={{ textDecoration: 'none', color: 'var(--text-muted)', fontSize: '1.25rem' }}>←</Link>
                        <h1>Painel: {selectedEvent.name}</h1>
                    </div>
                    <p>Monitoramento em tempo real do evento</p>
                </div>
                <div className={styles.actions} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <SalesToggleButton eventId={selectedEvent.id} initialSalesEnabled={selectedEvent.salesEnabled} />
                    <Link href={`/validacao?eventId=${selectedEvent.id}`} className={styles.primaryButton}>Abrir Validador</Link>
                </div>
            </header>

            <section className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <h3>Vendas</h3>
                    <p className={styles.statValue}>{totalSold}</p>
                    <p className={styles.statLabel}>Ingressos ativos/usados</p>
                </div>
                <div className={styles.statCard}>
                    <h3>Entradas</h3>
                    <p className={styles.statValue}>{totalUtilized}</p>
                    <p className={styles.statLabel}>Ingressos utilizados</p>
                </div>
                <div className={styles.statCard}>
                    <h3>Restantes</h3>
                    <p className={styles.statValue}>{totalUnused}</p>
                    <p className={styles.statLabel}>Não utilizados</p>
                </div>
                <div className={styles.statCard}>
                    <h3>Ocupação</h3>
                    <p className={styles.statValue}>{occupancyPercentage.toFixed(1)}%</p>
                    <p className={styles.statLabel}>da capacidade total</p>
                </div>
            </section>

            <section className={styles.mapSection}>
                <div style={{ marginBottom: '1.5rem' }}>
                    <h2>Mapa de Assentos</h2>
                </div>
                <SeatMap seats={mapSeats} eventId={selectedEvent.id} eventName={selectedEvent.name} basePrice={selectedEvent.basePrice} />
            </section>

            <div className={styles.tablesContainer}>
                <AdminTicketTable
                    title="Ingressos Pendentes"
                    tickets={ticketsForTable.filter((t: any) => t.status === 'ACTIVE')}
                    type="PENDING"
                />

                <AdminTicketTable
                    title="Ingressos Utilizados"
                    tickets={ticketsForTable.filter((t: any) => t.status === 'USED')}
                    type="USED"
                />
            </div>
        </div>
    );
}
