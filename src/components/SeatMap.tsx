"use client";

import { useState, useEffect, useRef } from "react";
import styles from "./SeatMap.module.css";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";

export type Seat = {
    id: string;
    identifier: string;
    status: string;
    ticket?: {
        id: string;
        uniqueToken: string;
        status: string;
        event: {
            name: string;
            date: string | Date;
            location: string;
        };
        order: {
            user: {
                name: string | null;
                email: string | null;
            }
        }
    }
};

type Step = 'map' | 'summary' | 'payment';

export default function SeatMap({
    seats,
    eventId,
    eventName,
    basePrice
}: {
    seats: Seat[],
    eventId: string,
    eventName: string,
    basePrice: number
}) {
    const { data: session } = useSession();
    const router = useRouter();
    const [selectedSeats, setSelectedSeats] = useState<Seat[]>([]);
    const [loading, setLoading] = useState(false);
    const [detailSeat, setDetailSeat] = useState<Seat | null>(null);
    const [step, setStep] = useState<Step>('map');
    const [timeLeft, setTimeLeft] = useState(900); // 15 minutes in seconds
    const [scale, setScale] = useState(0.8);
    const containerRef = useRef<HTMLDivElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [startX, setStartX] = useState(0);
    const [startY, setStartY] = useState(0);
    const [scrollLeft, setScrollLeft] = useState(0);
    const [scrollTop, setScrollTop] = useState(0);
    const [dragDistance, setDragDistance] = useState(0);
    const [showNumbers, setShowNumbers] = useState(false);

    const isAdmin = (session?.user as any)?.role === 'ADMIN';

    // Wheel zoom logic
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const handleWheel = (e: WheelEvent) => {
            // Only zoom if the mouse is over the container
            if (e.deltaY !== 0) {
                e.preventDefault();
                const zoomSpeed = 0.001;
                setScale(prev => {
                    const newScale = prev - e.deltaY * zoomSpeed;
                    return Math.min(Math.max(newScale, 0.4), 2.5);
                });
            }
        };

        container.addEventListener('wheel', handleWheel, { passive: false });
        return () => container.removeEventListener('wheel', handleWheel);
    }, []);

    useEffect(() => {
        if (containerRef.current) {
            const container = containerRef.current;
            container.scrollLeft = (container.scrollWidth - container.clientWidth) / 2;
            container.scrollTop = (container.scrollHeight - container.clientHeight) / 2;
        }
    }, []);

    // Timer logic
    useEffect(() => {
        if (step !== 'payment') return;
        if (timeLeft <= 0) return;

        const timer = setInterval(() => {
            setTimeLeft(prev => prev - 1);
        }, 1000);

        return () => clearInterval(timer);
    }, [step, timeLeft]);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    // Group seats by row
    const rows = seats.reduce((acc, seat) => {
        const row = seat.identifier.charAt(0);
        if (!acc[row]) acc[row] = [];
        acc[row].push(seat);
        return acc;
    }, {} as Record<string, Seat[]>);

    const handleSeatClick = (seat: Seat) => {
        if (isAdmin && seat.status !== 'AVAILABLE' && !isSelected(seat)) {
            setDetailSeat(seat);
            return;
        }
        if (!isAdmin && seat.status !== 'AVAILABLE') return;

        if (selectedSeats.find(s => s.id === seat.id)) {
            setSelectedSeats(selectedSeats.filter(s => s.id !== seat.id));
        } else {
            setSelectedSeats([...selectedSeats, seat]);
        }
    };

    const getSeatIcon = (identifier: string, status: string) => {
        const row = identifier.charAt(0).toUpperCase();

        if (status === 'SOLD' || status === 'USED') {
            return (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /></svg>
            );
        }

        switch (row) {
            case 'M':
                return (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                );
            case 'L':
                return (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 00 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>
                );
            case 'K':
            case 'J':
            case 'I':
            case 'H':
            case 'G':
            case 'F':
                return (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                );
            case 'B':
                return (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="4" r="2" /><path d="M16 11l-2-1H9l-2 1v3.5l3 1V20h2v-4.5h2l.5-5H16l.5 2h2l-1-4.5z" /></svg>
                );
            default:
                return null;
        }
    };

    const isSelected = (seat: Seat) => !!selectedSeats.find(s => s.id === seat.id);

    const getSeatClass = (seat: Seat) => {
        if (isSelected(seat)) return styles.seatSelected;
        if (seat.ticket?.status === 'USED') return styles.seatUsed;
        if (seat.status === 'AVAILABLE') return styles.seatAvailable;
        if (seat.status === 'RESERVED') {
            return isAdmin ? styles.seatReserved : styles.seatSold;
        }
        return styles.seatSold;
    };

    const totalPrice = selectedSeats.length * basePrice;

    const handleProcessPayment = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    eventId,
                    seatIds: selectedSeats.map(s => s.id),
                }),
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.message || "Erro ao processar compra");
            }

            const { orderId } = await res.json();
            router.push(`/checkout/${orderId}`);
        } catch (error: any) {
            alert(error.message || "Erro ao processar o pagamento.");
            setLoading(false);
        }
    };

    const handleDragEnd = () => {
        setIsDragging(false);
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        if (!containerRef.current) return;
        setIsDragging(true);
        setStartX(e.pageX - containerRef.current.offsetLeft);
        setStartY(e.pageY - containerRef.current.offsetTop);
        setScrollLeft(containerRef.current.scrollLeft);
        setScrollTop(containerRef.current.scrollTop);
        setDragDistance(0);
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging || !containerRef.current) return;
        e.preventDefault();
        const x = e.pageX - containerRef.current.offsetLeft;
        const y = e.pageY - containerRef.current.offsetTop;
        const walkX = (x - startX);
        const walkY = (y - startY);

        containerRef.current.scrollLeft = scrollLeft - walkX;
        containerRef.current.scrollTop = scrollTop - walkY;
        setDragDistance(prev => prev + Math.abs(walkX) + Math.abs(walkY));
    };

    const handleTouchStart = (e: React.TouchEvent) => {
        if (!containerRef.current) return;
        setIsDragging(true);
        const touch = e.touches[0];
        setStartX(touch.pageX - containerRef.current.offsetLeft);
        setStartY(touch.pageY - containerRef.current.offsetTop);
        setScrollLeft(containerRef.current.scrollLeft);
        setScrollTop(containerRef.current.scrollTop);
        setDragDistance(0);
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (!isDragging || !containerRef.current) return;
        const touch = e.touches[0];
        const x = touch.pageX - containerRef.current.offsetLeft;
        const y = touch.pageY - containerRef.current.offsetTop;
        const walkX = (x - startX);
        const walkY = (y - startY);

        containerRef.current.scrollLeft = scrollLeft - walkX;
        containerRef.current.scrollTop = scrollTop - walkY;
        setDragDistance(prev => prev + Math.abs(walkX) + Math.abs(walkY));
    };

    const handleAdminAction = async (action: 'RESERVE' | 'SELL' | 'CANCEL_RESERVATION') => {
        setLoading(true);
        try {
            const res = await fetch("/api/admin/seats/action", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    eventId,
                    seatIds: selectedSeats.map(s => s.id),
                    action
                }),
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.message || "Erro ao processar ação");
            }

            const data = await res.json();
            alert(data.message);
            setSelectedSeats([]);
            router.refresh();
        } catch (error: any) {
            alert(error.message || "Erro ao processar ação administrativa.");
        } finally {
            setLoading(false);
        }
    };

    const renderStepMenu = () => (
        <div className={styles.stepMenu}>
            <div className={`${styles.stepItem} ${step === 'map' ? styles.active : ''} ${step !== 'map' ? styles.completed : ''}`}>
                <div className={styles.stepCircle}>1</div>
                <span>Selecionar assento</span>
            </div>
            <div className={styles.stepConnector}></div>
            <div className={`${styles.stepItem} ${step === 'summary' ? styles.active : ''} ${step === 'payment' ? styles.completed : ''}`}>
                <div className={styles.stepCircle}>2</div>
                <span>Resumo</span>
            </div>
            <div className={styles.stepConnector}></div>
            <div className={`${styles.stepItem} ${step === 'payment' ? styles.active : ''}`}>
                <div className={styles.stepCircle}>3</div>
                <span>Pagamento</span>
            </div>
        </div>
    );

    if (step === 'summary') {
        return (
            <div className={styles.containerWithMenu}>
                {renderStepMenu()}
                <div className={styles.summaryContainer}>
                    <div className={styles.stepCard}>
                        <h2>Resumo da Compra</h2>
                        <p className={styles.stepSubtitle}>Confirme os detalhes antes de prosseguir.</p>

                        <div className={styles.summaryDetails}>
                            <div className={styles.summaryRow}>
                                <span>Evento:</span>
                                <strong>{eventName}</strong>
                            </div>
                            <div className={styles.summaryRow}>
                                <span>Assentos:</span>
                                <strong>{selectedSeats.map(s => s.identifier).join(', ')}</strong>
                            </div>
                            <div className={styles.summaryRow}>
                                <span>Quantidade:</span>
                                <strong>{selectedSeats.length} ingresso(s)</strong>
                            </div>
                            <div className={styles.summaryTotal}>
                                <span>Total a pagar:</span>
                                <strong>R$ {totalPrice.toFixed(2)}</strong>
                            </div>
                        </div>

                        <div className={styles.stepActions}>
                            <button className={styles.backButton} onClick={() => setStep('map')}>Voltar</button>
                            <button className={styles.primaryButton} onClick={() => setStep('payment')}>Ir para Pagamento</button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (step === 'payment') {
        return (
            <div className={styles.containerWithMenu}>
                {renderStepMenu()}
                <div className={styles.paymentContainer}>
                    <div className={styles.stepCard}>
                        <h2>Pagamento via PIX</h2>
                        <p className={styles.stepSubtitle}>Escaneie o QR Code abaixo para pagar.</p>

                        <div className={styles.pixSection}>
                            <div className={styles.pixQrContainer}>
                                <QRCodeSVG value="00020101021226850014BR.GOV.BCB.PIX0136...simulated_pix_payload..." size={200} />
                            </div>
                            <div className={styles.pixInfo}>
                                <div className={styles.timerContainer}>
                                    <span className={styles.pixExpiry}>Este código expira em:</span>
                                    <span className={styles.countdown}>{formatTime(timeLeft)}</span>
                                </div>
                                <button className={styles.copyButton} onClick={() => alert("Código copiado!")}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                                    Copiar Código PIX
                                </button>
                            </div>
                        </div>

                        <div className={styles.paymentInstruction}>
                            <p>Após realizar o pagamento no seu banco, clique no botão abaixo para concluir sua reserva.</p>
                        </div>

                        <div className={styles.stepActions}>
                            <button className={styles.backButton} onClick={() => setStep('summary')}>Voltar</button>
                            <button className={styles.primaryButton} onClick={handleProcessPayment} disabled={loading || timeLeft <= 0}>
                                {loading ? "Processando..." : (timeLeft <= 0 ? "Código Expirado" : "Simular Pagamento")}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.wrapper}>
            {!isAdmin && renderStepMenu()}

            <div className={styles.topActions}>
                <div className={styles.toggleContainer}>
                    <span>Exibir números de assentos</span>
                    <label className={styles.switch}>
                        <input
                            type="checkbox"
                            checked={showNumbers}
                            onChange={(e) => setShowNumbers(e.target.checked)}
                        />
                        <span className={styles.slider}></span>
                    </label>
                </div>
            </div>

            <div className={styles.mapSection}>
                <div className={styles.zoomSpacer}></div>
                <div
                    className={`${styles.mapContainer} ${isDragging ? styles.grabbing : ''}`}
                    ref={containerRef}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleDragEnd}
                    onMouseLeave={handleDragEnd}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleDragEnd}
                >
                    <div className={styles.mapViewport}>
                        <div className={styles.map} style={{ transform: `scale(${scale})`, transformOrigin: 'center center' }}>
                            <div className={styles.stage}>
                                <span>PALCO</span>
                            </div>

                            {Object.entries(rows).map(([rowLetter, rowSeats]) => (
                                <div key={rowLetter} className={styles.row}>
                                    <span className={styles.rowLabel}>{rowLetter}</span>
                                    <div className={styles.seats}>
                                        {rowSeats.map(seat => (
                                            <button
                                                key={seat.id}
                                                className={`${styles.seat} ${getSeatClass(seat)}`}
                                                onClick={(e) => {
                                                    if (dragDistance < 5) handleSeatClick(seat);
                                                }}
                                                disabled={(seat.status !== 'AVAILABLE' && !isAdmin && !isSelected(seat))}
                                                title={`Assento ${seat.identifier}`}
                                            >
                                                {(showNumbers || isSelected(seat)) && seat.identifier}
                                            </button>
                                        ))}
                                    </div>
                                    <span className={styles.rowLabel}>{rowLetter}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className={styles.zoomControls}>
                    <div className={styles.zoomLabel}>
                        <span>Zoom</span>
                        <strong>{Math.round(scale * 100)}%</strong>
                    </div>
                    <input
                        type="range"
                        min="0.5"
                        max="2"
                        step="0.05"
                        value={scale}
                        onChange={(e) => setScale(parseFloat(e.target.value))}
                        className={styles.zoomSlider}
                    />
                    <button
                        className={styles.resetButton}
                        onClick={() => setScale(1)}
                        title="Resetar Zoom"
                    >
                        Resetar
                    </button>
                </div>
            </div>

            <div className={styles.legend}>
                <div className={styles.legendItem}><div className={`${styles.seatLegend} ${styles.seatAvailable}`}></div><span>Disponível</span></div>
                <div className={styles.legendItem}><div className={`${styles.seatLegend} ${styles.seatSelected}`}></div><span>Selecionado</span></div>
                <div className={styles.legendItem}><div className={`${styles.seatLegend} ${styles.seatSold}`}></div><span>Vendido</span></div>
            </div>

            {selectedSeats.length > 0 && (
                <div className={styles.summaryBarFixed}>
                    <div className={styles.summaryBarContent}>
                        <div className={styles.summaryBarInfo}>
                            <span className={styles.quantity}>{selectedSeats.length} assento(s) selecionado(s)</span>
                            {!isAdmin && <span className={styles.totalValue}>Total: R$ {totalPrice.toFixed(2)}</span>}
                        </div>

                        {isAdmin ? (
                            <div className={styles.adminActions}>
                                <button
                                    className={styles.backButton}
                                    onClick={() => handleAdminAction('RESERVE')}
                                    disabled={loading}
                                >
                                    Reservar Lugar
                                </button>
                                <button
                                    className={styles.primaryButton}
                                    onClick={() => handleAdminAction('SELL')}
                                    disabled={loading}
                                >
                                    Marcar como Vendido
                                </button>
                            </div>
                        ) : (
                            <button
                                className={styles.continueButton}
                                onClick={() => {
                                    if (!session) router.push(`/login?callbackUrl=/eventos/${eventId}`);
                                    else setStep('summary');
                                }}
                            >
                                Continuar
                            </button>
                        )}
                    </div>
                </div>
            )}

            {detailSeat && isAdmin && (
                <div className={styles.modalOverlay} onClick={() => setDetailSeat(null)}>
                    <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h3>Assento {detailSeat.identifier}</h3>
                            <button className={styles.closeX} onClick={() => setDetailSeat(null)}>&times;</button>
                        </div>

                        <div className={styles.modalBody}>
                            {(detailSeat.status === 'SOLD' || detailSeat.status === 'RESERVED' || detailSeat.ticket) ? (
                                <>
                                    <div className={styles.ticketSummary}>
                                        <p><strong>Status:</strong> {detailSeat.status === 'RESERVED' ? 'RESERVADO' : 'VENDIDO'}</p>
                                        <p><strong>Comprador:</strong> {detailSeat.ticket?.order.user.name || 'N/A'}</p>
                                        <p><strong>Email:</strong> {detailSeat.ticket?.order.user.email || 'N/A'}</p>
                                    </div>

                                    {detailSeat.ticket && (
                                        <div className={styles.qrContainer}>
                                            <p className={styles.qrLabel}>QR Code do Ingresso:</p>
                                            <QRCodeSVG
                                                value={JSON.stringify({
                                                    ticket_id: detailSeat.ticket.id,
                                                    token_unico: detailSeat.ticket.uniqueToken,
                                                    evento_id: eventId
                                                })}
                                                size={180}
                                                level="L"
                                                includeMargin={true}
                                            />
                                        </div>
                                    )}
                                </>
                            ) : (
                                <p>Este assento está disponível.</p>
                            )}
                        </div>

                        <div className={styles.modalActions}>
                            {detailSeat.status === 'RESERVED' && (
                                <button
                                    className={styles.primaryButton}
                                    onClick={() => {
                                        setSelectedSeats([detailSeat]);
                                        handleAdminAction('SELL');
                                        setDetailSeat(null);
                                    }}
                                >
                                    Confirmar Venda
                                </button>
                            )}
                            <button className={styles.closeButton} onClick={() => setDetailSeat(null)}>Fechar</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
