'use client';

import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { useState } from 'react';
import styles from './Navigation.module.css';

export function Navigation() {
    const { data: session } = useSession();
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
    const closeMenu = () => setIsMenuOpen(false);

    return (
        <nav className={styles.nav}>
            <div className={styles.container}>
                {/* Logo Section */}
                <div className={styles.logoArea}>
                    <Link href="/" className={styles.logo} onClick={closeMenu}>
                        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                            <rect width="32" height="32" rx="8" fill="#2563eb" />
                            <path d="M9 11C9 9.89543 9.89543 9 11 9H21C22.1046 9 23 9.89543 23 11V21C23 22.1046 22.1046 23 21 23H11C9.89543 23 9 22.1046 9 21V11Z" stroke="white" strokeWidth="2" />
                            <path d="M13 14H19M13 18H17" stroke="white" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                        BILHETERIA
                    </Link>
                </div>

                {/* Desktop Menu */}
                <div className={styles.menuDesktop}>
                    {session ? (
                        <>
                            {(session.user as any)?.role === 'ADMIN' ? (
                                <Link href="/admin" className={styles.navLink}>Painel Admin</Link>
                            ) : (
                                <Link href="/meus-ingressos" className={styles.navLink}>Meus Ingressos</Link>
                            )}
                            <div className={styles.profileInfo}>
                                <div className="flex flex-col text-right mr-2">
                                    <span className={styles.userName}>{session.user?.name || session.user?.email}</span>
                                </div>
                                <button onClick={() => signOut()} className={styles.logoutBtn}> Sair </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <Link href="/meus-ingressos" className={styles.navLink}>Meus Ingressos</Link>
                            <Link href="/login" className={`${styles.navLink} ${styles.loginBtn}`}> Entrar </Link>
                        </>
                    )}
                </div>

                {/* Mobile Hamburger */}
                <div className={styles.mobileControls}>
                    <button className={styles.hamburger} onClick={toggleMenu} aria-label="Menu">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                            <line x1="3" y1="12" x2="21" y2="12"></line>
                            <line x1="3" y1="6" x2="21" y2="6"></line>
                            <line x1="3" y1="18" x2="21" y2="18"></line>
                        </svg>
                    </button>
                </div>
            </div>

            {/* Mobile Menu Overlay */}
            <div className={`${styles.mobileMenuOverlay} ${isMenuOpen ? styles.mobileMenuOpen : ''}`}>
                <div className={styles.mobileHeader}>
                    <Link href="/" className={styles.logo} onClick={closeMenu}>BILHETERIA</Link>
                    <button className={styles.closeBtn} onClick={closeMenu}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>

                <div className={styles.mobileLinks}>
                    {session ? (
                        <>
                            {(session.user as any)?.role === 'ADMIN' ? (
                                <Link href="/admin" className={styles.mobileNavLink} onClick={closeMenu}>Painel Admin</Link>
                            ) : (
                                <Link href="/meus-ingressos" className={styles.mobileNavLink} onClick={closeMenu}>Meus Ingressos</Link>
                            )}
                            <div className="py-4 border-b border-gray-100">
                                <p className="text-xs uppercase font-bold text-gray-400 mb-1">Logado como</p>
                                <p className="font-bold text-gray-900">{session.user?.name || session.user?.email}</p>
                            </div>
                            <button
                                onClick={() => { signOut(); closeMenu(); }}
                                className="mt-4 text-left font-bold text-red-600"
                            >
                                Sair da Conta
                            </button>
                        </>
                    ) : (
                        <>
                            <Link href="/meus-ingressos" className={styles.mobileNavLink} onClick={closeMenu}>Meus Ingressos</Link>
                            <Link href="/login" className={styles.mobileLoginBtn} onClick={closeMenu}> Entrar </Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}
