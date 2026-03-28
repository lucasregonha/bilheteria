import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { redirect } from "next/navigation";
import styles from "./page.module.css";
import Link from "next/link";
import AdminEventManager from "@/components/AdminEventManager";

export default async function AdminDashboardPage() {
    const session = await getServerSession(authOptions);

    // Protect route
    if (!session || !session.user || (session.user as any).role !== 'ADMIN') {
        redirect("/");
    }

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div className={styles.headerTitle}>
                    <h1>Painel Administrativo</h1>
                    <p>Gerencie seus eventos e acesse os painéis de controle individuais</p>
                </div>
            </header>

            <section className={styles.eventsSection}>
                <AdminEventManager />
            </section>
        </div>
    );
}
