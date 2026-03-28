import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { redirect } from "next/navigation";
import styles from "./page.module.css";
import TicketCard from "@/components/TicketCard";
import Link from "next/link";

export default async function MeusIngressosPage() {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
        redirect("/login?callbackUrl=/meus-ingressos");
    }

    const userId = (session.user as any).id;
    let tickets: any[] = [];

    try {
        // Find tickets where the parent order belongs to the current user
        tickets = await prisma.ticket.findMany({
            where: {
                order: {
                    userId: userId
                }
            },
            include: {
                seat: {
                    include: {
                        event: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
    } catch (error) {
        console.error("Error fetching tickets:", error);
    }

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div className={styles.headerTop}>
                    <h1>Meus Ingressos</h1>
                    <Link href="/" className={styles.backLink}>← Voltar ao Menu</Link>
                </div>
                <p>Apresente o QR Code na portaria do evento para validação.</p>
            </header>

            <main className={styles.main}>
                {tickets.length === 0 ? (
                    <div className={styles.emptyState}>
                        <p>Você ainda não possui ingressos comprados.</p>
                        <a href="/" className={styles.primaryButton}>Ver Eventos</a>
                    </div>
                ) : (
                    <div className={styles.ticketsGrid}>
                        {tickets.map(ticket => (
                            <TicketCard key={ticket.id} ticket={ticket} />
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
