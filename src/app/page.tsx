import styles from "./page.module.css";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";

export default async function Home() {
  const session = await getServerSession(authOptions);
  const isAdmin = (session?.user as any)?.role === 'ADMIN';

  const events = await prisma.event.findMany({
    orderBy: { date: 'asc' }
  });

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerContentMinimal}>
          <h1>Sistema de Bilheteria</h1>
          <p>Acesse ou compre seus ingressos de forma rápida e segura.</p>
        </div>
      </header>
      <main className={styles.main}>
        {events.length === 0 ? (
          <p>Nenhum evento disponível no momento.</p>
        ) : (
          <div className={styles.eventsGrid}>
            {events.map((event: any) => (
              <div key={event.id} className={styles.eventCard}>
                <div className={styles.eventInfo}>
                  <h2>{event.name}</h2>
                  <p className={styles.eventDate}>
                    {new Date(event.date).toLocaleDateString("pt-BR", {
                      day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                    })}
                  </p>
                  <p className={styles.eventLocation}>{event.location}</p>
                  <p className={styles.eventPrice}>A partir de R$ {event.basePrice.toFixed(2)}</p>
                </div>
                <div className={styles.eventActions}>
                  {event.salesEnabled ? (
                    <Link href={`/eventos/${event.id}`} className={styles.primaryButton}>
                      Comprar Ingresso
                    </Link>
                  ) : (
                    <button className={styles.disabledButton} disabled>
                      Vendas em breve
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
