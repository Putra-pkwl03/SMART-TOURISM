'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAxiosError } from 'axios';
import { Mail, Lock, User, ArrowRight, Loader2, ShieldCheck, Ticket, MapPin, PencilLine } from 'lucide-react';
import { apiClient } from '@/app/lib/axios';
import { persistAuthSession } from '@/app/lib/auth-session';
import { toast } from 'sonner';

import PublicNavbar from '@/app/components/public/PublicNavbar';
import PublicFooter from '@/app/components/public/PublicFooter';

export default function UserAuthPage() {
    const router = useRouter();
    const [isLogin, setIsLogin] = useState(true); // true = Login, false = Register
    const [loading, setLoading] = useState(false);
    const [typedText, setTypedText] = useState('');
    const [entrancePhase, setEntrancePhase] = useState<'writing' | 'split'>('writing');
    const introText = 'Jelajahi, Nikmati,\nDukung Lokal';

    // Form States
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const timeoutId = window.setTimeout(() => {
                setTypedText(introText);
                setEntrancePhase('split');
            }, 0);

            return () => window.clearTimeout(timeoutId);
        }

        let characterIndex = 0;
        let splitTimeoutId: number | undefined;
        const typingIntervalId = window.setInterval(() => {
            characterIndex += 1;
            setTypedText(introText.slice(0, characterIndex));

            if (characterIndex >= introText.length) {
                window.clearInterval(typingIntervalId);
                splitTimeoutId = window.setTimeout(() => setEntrancePhase('split'), 360);
            }
        }, 42);

        return () => {
            window.clearInterval(typingIntervalId);
            if (splitTimeoutId) window.clearTimeout(splitTimeoutId);
        };
    }, []);

    const handleAuthSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            if (isLogin) {
                // Proses Login
                const res = await apiClient.post('/auth/login', { email, password });
                const { access_token, expires_in, user } = res.data;
                persistAuthSession(access_token, user, expires_in);

                toast.success(`Selamat datang kembali, ${user.name}!`);
                
                switch (user.role) {
                    case 'admin':
                        router.push('/dashboard/admin');
                        break;
                    case 'ticketing_officer':
                        router.push('/dashboard/loket');
                        break;
                    case 'umkm_mitra':
                        router.push('/dashboard/umkm');
                        break;
                    default:
                        router.push('/');
                        break;
                }
            } else {
                // Proses Registrasi (Pastikan endpoint /auth/register tersedia di Laravel)
                if (password !== passwordConfirmation) {
                    toast.error('Konfirmasi password tidak cocok.');
                    setLoading(false);
                    return;
                }

                await apiClient.post('/auth/register', {
                    name,
                    email,
                    password,
                    password_confirmation: passwordConfirmation,
                    role: 'visitor' // Default role sebagai visitor
                });

                toast.success('Registrasi berhasil! Silakan masuk dengan akun Anda.');
                setIsLogin(true); // Pindah ke tab login
                setPassword('');
                setPasswordConfirmation('');
            }
        } catch (error: unknown) {
            console.error(error);
            const message = isAxiosError<{ message?: string }>(error)
                ? error.response?.data?.message
                : undefined;
            toast.error(message || 'Terjadi kesalahan pada sistem.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="relative isolate flex min-h-screen flex-col bg-slate-950"
            style={{
                backgroundColor: '#102a36',
                backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 48px, rgba(255, 255, 255, 0.025) 49px 50px), linear-gradient(125deg, #102337 0%, #075747 48%, #126d70 76%, #173b58 100%)',
            }}
        >
            {/* Navbar Publik */}
            <PublicNavbar />

            {/* Konten Utama Auth */}
            <main className="relative z-10 flex flex-1 items-center justify-center overflow-hidden px-4 py-7 sm:px-6 sm:py-8 lg:px-18">
                <div className="auth-entrance-stage mx-auto" data-phase={entrancePhase}>
                    <section
                        className="auth-entrance-copy flex flex-col justify-center py-8 text-white lg:py-0"
                    >
                        <div className="auth-entrance-copy-inner relative z-10">
                            <p className="auth-entrance-location flex items-center gap-2 text-xs font-semibold text-emerald-100">
                                <MapPin className="h-4 w-4" />
                                Jurug Gedhe, Gunungkidul
                            </p>
                            <h1
                                aria-label={introText.replace('\n', ' ')}
                                className="auth-entrance-title mt-6 whitespace-pre-line text-4xl font-black leading-[1.08] sm:text-5xl lg:text-6xl"
                            >
                                <span>{typedText}</span>
                                <PencilLine
                                    aria-hidden="true"
                                    className={`auth-entrance-pen ml-2 inline-block h-5 w-5 align-middle text-amber-300 sm:h-6 sm:w-6 ${entrancePhase === 'writing' ? 'opacity-100' : 'opacity-0'}`}
                                    style={{
                                        transform: `translateY(${typedText.length % 2 ? '-3px' : '1px'}) rotate(${typedText.length % 2 ? '-14deg' : '3deg'})`,
                                    }}
                                />
                            </h1>
                            <p className="auth-entrance-description mt-5 max-w-md text-sm leading-6 text-white/75 sm:text-base">
                                Nikmati pengalaman desa wisata dan temukan produk terbaik dari warga Ngoro-oro.
                            </p>
                        </div>
                        <div className="auth-entrance-signoff relative z-10 mt-8 flex items-center gap-3 text-xs font-semibold text-white/80 sm:text-sm">
                            <span className="h-px w-10 bg-amber-300" />
                            <span>Dukung usaha lokal, mulai dari sini.</span>
                        </div>
                    </section>

                    <section
                        className="auth-entrance-form w-full space-y-5 rounded-3xl border border-white/45 bg-white/80 p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl sm:p-8"
                    >
                    
                    {/* Header Info */}
                    <div className="text-center space-y-2">
                        <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-2xl mx-auto flex items-center justify-center shadow-inner">
                            <Ticket className="w-6 h-6" />
                        </div>
                        <h2 className="text-2xl font-extrabold text-slate-900">
                            {isLogin ? 'Masuk ke Akun Anda' : 'Daftar Akun Wisatawan'}
                        </h2>
                        <p className="text-xs text-slate-500">
                            {isLogin 
                                ? 'Kelola pemesanan tiket wisata dan paket UMKM Sedyo Maju dengan mudah' 
                                : 'Buat akun baru untuk mulai memesan tiket destinasi wisata secara online'}
                        </p>
                    </div>

                    {/* Tab Switcher (Masuk / Daftar) */}
                    <div className="flex bg-slate-100 p-1.5 rounded-2xl">
                        <button
                            type="button"
                            onClick={() => setIsLogin(true)}
                            className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                                isLogin ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            Masuk
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsLogin(false)}
                            className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                                !isLogin ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            Daftar
                        </button>
                    </div>

                    {/* Form Input */}
                    <form
                        onSubmit={handleAuthSubmit}
                        className={`grid grid-cols-1 gap-4 ${isLogin ? '' : 'md:grid-cols-2 md:gap-x-5'}`}
                    >
                        {!isLogin && (
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Nama Lengkap</label>
                                <div className="relative">
                                    <User className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                                    <input 
                                        type="text"
                                        required
                                        placeholder="Nama lengkap Anda"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:bg-white focus:ring-2 focus:ring-emerald-600 outline-none transition"
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Alamat Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                                <input 
                                    type="email"
                                    required
                                    placeholder="nama@email.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:bg-white focus:ring-2 focus:ring-emerald-600 outline-none transition"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Kata Sandi (Password)</label>
                            <div className="relative">
                                <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                                <input 
                                    type="password"
                                    required
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:bg-white focus:ring-2 focus:ring-emerald-600 outline-none transition"
                                />
                            </div>
                        </div>

                        {!isLogin && (
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">Konfirmasi Kata Sandi</label>
                                <div className="relative">
                                    <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                                    <input 
                                        type="password"
                                        required
                                        placeholder="Ulangi kata sandi"
                                        value={passwordConfirmation}
                                        onChange={(e) => setPasswordConfirmation(e.target.value)}
                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:bg-white focus:ring-2 focus:ring-emerald-600 outline-none transition"
                                    />
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className={`mt-1 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 py-3 text-xs font-bold text-white shadow-lg shadow-emerald-900/20 transition hover:bg-emerald-800 ${isLogin ? '' : 'md:col-span-2'}`}
                        >
                            {loading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <>
                                    <span>{isLogin ? 'Masuk Sekarang' : 'Daftar Akun Baru'}</span>
                                    <ArrowRight className="w-4 h-4" />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Footer Info Tambahan */}
                    <div className="border-t border-slate-200/80 pt-4 text-center">
                        <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Keamanan data transaksi & akun terenkripsi</span>
                        </p>
                    </div>

                    </section>
                </div>
            </main>

            {/* Footer Publik */}
            <div className="relative z-10"><PublicFooter /></div>
        </div>
    );
}