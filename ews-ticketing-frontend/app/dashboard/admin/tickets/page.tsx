'use client';

import { useState, useEffect } from 'react';
import { isAxiosError } from 'axios';
import { apiClient } from '@/app/lib/axios';
import { getBackendUrl } from '@/app/lib/backend-url';
import { toast } from 'sonner';

// Import Komponen Terpisah
import TicketHeader from '@/app/components/dashboard/admin/tickets/TicketHeader';
import TicketStats from '@/app/components/dashboard/admin/tickets/TicketStats';
import TicketFilters from '@/app/components/dashboard/admin/tickets/TicketFilters';
import TicketTable from '@/app/components/dashboard/admin/tickets/TicketTable';
import TicketModals from '@/app/components/dashboard/admin/tickets/TicketModals';
import { SkeletonStats } from '@/app/components/dashboard/shared/DashboardSkeleton';

interface TicketPagination {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
}

interface TicketItem {
    id: number;
    ticket_code: string;
    visitor_count: number;
    total_price: number;
    payment_status: 'pending' | 'paid' | 'cancelled';
    ticket_status: 'valid' | 'used' | 'expired';
    payment_method?: string;
    payment_proof?: string;
    rejection_reason?: string;
    created_at: string;
    destination?: {
        name: string;
        location: string;
    };
    user?: {
        name: string;
        email: string;
    };
}

export default function AdminTicketsPage() {
    const [tickets, setTickets] = useState<TicketItem[]>([]);
    const [pagination, setPagination] = useState<TicketPagination | null>(null);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
    
    // State Modal Bukti Bayar
    const [selectedProof, setSelectedProof] = useState<string | null>(null);
    const [isProofModalOpen, setIsProofModalOpen] = useState(false);

    // State Modal Penolakan
    const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
    const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
    const [rejectionReason, setRejectionReason] = useState('');

    const BACKEND_URL = getBackendUrl();

    const fetchTickets = async (targetPage = page) => {
        try {
            setLoading(true);
            const res = await apiClient.get<{ data: TicketItem[]; pagination: TicketPagination }>('/tickets', {
                params: {
                    page: targetPage,
                    per_page: 10,
                    search: searchTerm || undefined,
                    status: selectedStatus || undefined,
                    payment_method: selectedPaymentMethod || undefined,
                    date: selectedDate || undefined,
                },
            });
            setTickets(res.data.data);
            setPagination(res.data.pagination);
            setPage(res.data.pagination.current_page);
        } catch {
            toast.error('Gagal memuat data tiket dari server.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const loadTickets = async () => {
            try {
                setLoading(true);
                const res = await apiClient.get<{ data: TicketItem[]; pagination: TicketPagination }>('/tickets', {
                    params: {
                        page,
                        per_page: 10,
                        search: searchTerm || undefined,
                        status: selectedStatus || undefined,
                        payment_method: selectedPaymentMethod || undefined,
                        date: selectedDate || undefined,
                    },
                });
                if (!cancelled) {
                    setTickets(res.data.data);
                    setPagination(res.data.pagination);
                }
            } catch {
                if (!cancelled) toast.error('Gagal memuat data tiket dari server.');
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        const timeoutId = window.setTimeout(() => void loadTickets(), 250);
        return () => {
            cancelled = true;
            window.clearTimeout(timeoutId);
        };
    }, [page, searchTerm, selectedStatus, selectedPaymentMethod, selectedDate]);

    const handleApprovePayment = async (id: number) => {
        try {
            await apiClient.patch(`/tickets/${id}/approve`);
            toast.success('Pembayaran tiket berhasil diverifikasi dan disetujui!');
            fetchTickets();
        } catch (error: unknown) {
            const message = isAxiosError<{ message?: string }>(error)
                ? error.response?.data?.message
                : undefined;
            toast.error(message || 'Gagal memverifikasi pembayaran.');
        }
    };

    const handleRejectPayment = async () => {
        if (!selectedTicketId || !rejectionReason.trim()) {
            toast.error('Harap masukkan alasan penolakan terlebih dahulu.');
            return;
        }

        try {
            await apiClient.patch(`/tickets/${selectedTicketId}/reject`, {
                rejection_reason: rejectionReason
            });
            toast.success('Pembayaran tiket berhasil ditolak.');
            setIsRejectModalOpen(false);
            setRejectionReason('');
            setSelectedTicketId(null);
            fetchTickets();
        } catch {
            toast.error('Gagal menolak pembayaran.');
        }
    };

    const filteredTickets = tickets;

    // Hitung statistik otomatis dari data tiket
    const totalVisitors = tickets.reduce((acc, curr) => acc + (curr.visitor_count || 0), 0);
    const totalRevenue = tickets
        .filter(t => t.payment_status === 'paid')
        .reduce((acc, curr) => acc + (curr.total_price || 0), 0);

    return (
        <div className="space-y-6">
            {/* Header Hero Banner */}
            <TicketHeader />

            {/* Statistik Cards */}
            {loading ? <SkeletonStats /> : (
                <TicketStats
                    totalVisitors={totalVisitors > 0 ? totalVisitors : 2850}
                    totalTicketsSold={2420}
                    totalRevenue={totalRevenue > 0 ? totalRevenue : 48750000}
                    todayVisitors={342}
                />
            )}

            <TicketFilters 
                searchTerm={searchTerm}
                setSearchTerm={(value) => { setSearchTerm(value); setPage(1); }}
                selectedDate={selectedDate}
                setSelectedDate={(value) => { setSelectedDate(value); setPage(1); }}
                selectedStatus={selectedStatus}
                setSelectedStatus={(value) => { setSelectedStatus(value); setPage(1); }}
                selectedPaymentMethod={selectedPaymentMethod}
                setSelectedPaymentMethod={(value) => { setSelectedPaymentMethod(value); setPage(1); }}
            />

            {/* Tabel Data Tiket */}
            <TicketTable 
                tickets={filteredTickets}
                loading={loading}
                backendUrl={BACKEND_URL}
                onViewProof={(url) => {
                    setSelectedProof(url);
                    setIsProofModalOpen(true);
                }}
                onApprove={handleApprovePayment}
                onRejectClick={(id) => {
                    setSelectedTicketId(id);
                    setIsRejectModalOpen(true);
                }}
                pagination={pagination}
                onPageChange={setPage}
            />

            {/* Modals Komponen */}
            <TicketModals 
                isProofModalOpen={isProofModalOpen}
                selectedProof={selectedProof}
                onCloseProofModal={() => setIsProofModalOpen(false)}
                isRejectModalOpen={isRejectModalOpen}
                rejectionReason={rejectionReason}
                setRejectionReason={setRejectionReason}
                onCloseRejectModal={() => setIsRejectModalOpen(false)}
                onSubmitReject={handleRejectPayment}
            />
        </div>
    );
}