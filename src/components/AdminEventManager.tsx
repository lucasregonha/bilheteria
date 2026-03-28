"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import styles from "./AdminEventManager.module.css";

interface EventWithCount {
    id: string;
    name: string;
    date: string;
    location: string;
    locationUrl?: string | null;
    description: string;
    basePrice: number;
    salesEnabled: boolean;
    _count: {
        seats: number;
        tickets: number;
    };
}

export default function AdminEventManager() {
    const [events, setEvents] = useState<EventWithCount[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const [form, setForm] = useState({
        name: "",
        date: "",
        location: "",
        locationUrl: "",
        description: "",
        basePrice: "",
        rows: "10",
        seatsPerRow: "20",
    });

    const fetchEvents = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/admin/events");
            if (res.ok) {
                const data = await res.json();
                setEvents(data);
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchEvents();
    }, [fetchEvents]);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);
        try {
            const res = await fetch("/api/admin/events", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...form,
                    basePrice: parseFloat(form.basePrice),
                    rows: parseInt(form.rows),
                    seatsPerRow: parseInt(form.seatsPerRow),
                }),
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.message || "Erro ao criar evento");
            }
            setSuccess("Evento criado com sucesso!");
            setShowForm(false);
            setForm({ name: "", date: "", location: "", locationUrl: "", description: "", basePrice: "", rows: "10", seatsPerRow: "20" });
            fetchEvents();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setSubmitting(false);
            setTimeout(() => setSuccess(null), 4000);
        }
    };

    const handleDelete = async (id: string, name: string) => {
        if (!confirm(`Tem certeza que deseja remover o evento "${name}" e todos os seus dados? Esta ação não pode ser desfeita.`)) return;
        setDeletingId(id);
        try {
            const res = await fetch(`/api/admin/events/${id}`, { method: "DELETE" });
            if (res.ok) {
                setEvents(prev => prev.filter(e => e.id !== id));
                setSuccess("Evento removido com sucesso.");
                setTimeout(() => setSuccess(null), 3000);
            }
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <section className={styles.section}>
            <div className={styles.sectionHeader}>
                <div>
                    <h2 className={styles.sectionTitle}>Gerenciar Eventos</h2>
                    <p className={styles.sectionSubtitle}>Crie e controle os eventos disponíveis na plataforma</p>
                </div>
                <button
                    className={styles.createButton}
                    onClick={() => setShowForm(v => !v)}
                >
                    {showForm ? "✕ Cancelar" : "+ Novo Evento"}
                </button>
            </div>

            {error && <div className={styles.alertError}>{error}</div>}
            {success && <div className={styles.alertSuccess}>{success}</div>}

            {showForm && (
                <form className={styles.form} onSubmit={handleCreate}>
                    <div className={styles.formGrid}>
                        <label className={styles.field}>
                            <span>Nome do Evento *</span>
                            <input
                                type="text"
                                required
                                placeholder="Ex: Show de Rock 2025"
                                value={form.name}
                                onChange={e => setForm({ ...form, name: e.target.value })}
                            />
                        </label>
                        <label className={styles.field}>
                            <span>Data e Hora *</span>
                            <input
                                type="datetime-local"
                                required
                                value={form.date}
                                onChange={e => setForm({ ...form, date: e.target.value })}
                            />
                        </label>
                        <label className={styles.field}>
                            <span>Local *</span>
                            <input
                                type="text"
                                required
                                placeholder="Ex: Arena São Paulo, SP"
                                value={form.location}
                                onChange={e => setForm({ ...form, location: e.target.value })}
                            />
                        </label>
                        <label className={styles.field}>
                            <span>Link do Maps (Opcional)</span>
                            <input
                                type="url"
                                placeholder="https://goo.gl/maps/..."
                                value={form.locationUrl}
                                onChange={e => setForm({ ...form, locationUrl: e.target.value })}
                            />
                        </label>
                        <label className={styles.field}>
                            <span>Preço Base (R$) *</span>
                            <input
                                type="number"
                                required
                                min="0"
                                step="0.01"
                                placeholder="150.00"
                                value={form.basePrice}
                                onChange={e => setForm({ ...form, basePrice: e.target.value })}
                            />
                        </label>
                    </div>
                    <label className={styles.field}>
                        <span>Descrição *</span>
                        <textarea
                            required
                            rows={3}
                            placeholder="Descreva o evento..."
                            value={form.description}
                            onChange={e => setForm({ ...form, description: e.target.value })}
                        />
                    </label>
                    <div className={styles.seatsConfig}>
                        <p className={styles.seatsConfigLabel}>⬛ Configuração de Assentos</p>
                        <div className={styles.seatsRow}>
                            <label className={styles.field}>
                                <span>Nº de Fileiras (A, B, C...)</span>
                                <input
                                    type="number"
                                    min="1"
                                    max="26"
                                    value={form.rows}
                                    onChange={e => setForm({ ...form, rows: e.target.value })}
                                />
                            </label>
                            <label className={styles.field}>
                                <span>Assentos por Fileira</span>
                                <input
                                    type="number"
                                    min="1"
                                    max="100"
                                    value={form.seatsPerRow}
                                    onChange={e => setForm({ ...form, seatsPerRow: e.target.value })}
                                />
                            </label>
                            <div className={styles.seatPreview}>
                                <span>Total de Assentos</span>
                                <strong>{(parseInt(form.rows) || 0) * (parseInt(form.seatsPerRow) || 0)}</strong>
                            </div>
                        </div>
                    </div>
                    <div className={styles.formActions}>
                        <button type="submit" className={styles.submitButton} disabled={submitting}>
                            {submitting ? "Criando..." : "Criar Evento e Gerar Assentos"}
                        </button>
                    </div>
                </form>
            )}

            {loading ? (
                <div className={styles.loading}>Carregando eventos...</div>
            ) : events.length === 0 ? (
                <div className={styles.empty}>Nenhum evento cadastrado. Crie o primeiro!</div>
            ) : (
                <div className={styles.eventList}>
                    {events.map(event => (
                        <div key={event.id} className={styles.eventCard}>
                            <div className={styles.eventInfo}>
                                <div className={styles.eventName}>{event.name}</div>
                                <div className={styles.eventMeta}>
                                    <span>📅 {new Date(event.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                                    <span>📍 {event.location} {event.locationUrl && "🔗"}</span>
                                    <span>💺 {event._count.tickets}/{event._count.seats} vendidos</span>
                                    <span>💰 R$ {event.basePrice.toFixed(2)}</span>
                                </div>
                            </div>
                            <div className={styles.eventActions}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginRight: 'auto' }}>
                                    <span style={{ fontSize: '0.8rem', fontWeight: 600, color: event.salesEnabled ? '#10b981' : '#ef4444' }}>
                                        {event.salesEnabled ? "🟢 Abertas" : "🔴 Pausadas"}
                                    </span>
                                </div>
                                <Link href={`/admin/${event.id}`} className={styles.dashboardLinkButton}>
                                    Acessar Painel
                                </Link>
                                <button
                                    className={styles.deleteButton}
                                    onClick={() => handleDelete(event.id, event.name)}
                                    disabled={deletingId === event.id}
                                >
                                    {deletingId === event.id ? "..." : "Remover"}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
