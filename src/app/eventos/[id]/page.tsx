import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import styles from "./page.module.css";
import SeatMap from "@/components/SeatMap";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";

export default async function EventoPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const session = await getServerSession(authOptions);
    if (!session) {
        redirect(`/login?callbackUrl=/eventos/${id}`);
    }

    const event = await prisma.event.findUnique({
        where: { id },
        include: {
            seats: {
                orderBy: { identifier: 'asc' }
            }
        }
    });

    if (!event) {
        notFound();
    }

    if (!event.salesEnabled) {
        return (
            <div className={styles.container}>
                <header className={styles.header}>
                    <div className={styles.eventInfo}>
                        <h1>{event.name}</h1>
                        <p className={styles.eventDate}>
                            {new Date(event.date).toLocaleDateString("pt-BR", {
                                day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                            })}
                        </p>
                        <p className={styles.eventLocation}>{event.location}</p>
                    </div>
                </header>
                <main className={styles.main}>
                    <section className={styles.seatsSection} style={{ textAlign: 'center', padding: '4rem 2rem' }}>
                        <h2>Vendas Pausadas</h2>
                        <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>
                            As vendas para este evento estão temporariamente pausadas ou ainda não foram iniciadas.
                        </p>
                    </section>
                </main>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div className={styles.headerContent}>
                    <div className={styles.eventInfo}>
                        <h1>{event.name}</h1>
                        <p className={styles.eventDate}>
                            {new Date(event.date).toLocaleDateString("pt-BR", {
                                day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                            })}
                        </p>
                        <p className={styles.eventLocation}>{event.location}</p>
                        <p className={styles.eventDescription}>{event.description}</p>
                    </div>
                </div>
            </header>

            <main className={styles.main}>
                <section className={styles.seatsSection}>
                    <h2>Compre seu ingresso</h2>
                    <div className={styles.mapContainer}>
                        <SeatMap seats={event.seats} eventId={event.id} eventName={event.name} basePrice={event.basePrice} />
                    </div>
                </section>
            </main>
        </div>
    );
}
