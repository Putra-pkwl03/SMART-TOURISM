'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Search } from 'lucide-react';
import PublicNavbar from '@/app/components/public/PublicNavbar';
import PublicFooter from '@/app/components/public/PublicFooter';
import DestinationCatalog from '@/app/components/public/DestinationCatalog';
import CatalogPagination from '@/app/components/public/CatalogPagination';
import CatalogImageHero from '@/app/components/public/CatalogImageHero';
import { getBackendUrl } from '@/app/lib/backend-url';
import { apiClient } from '@/app/lib/axios';

interface DestinationItem {
    id: number;
    name: string;
    type?: string;
    location?: string;
    description?: string;
    ticket_price?: number;
    image_url?: string;
    images?: { id: number; image_url: string }[];
    umkm_products?: {
        id: number;
        name: string;
        price: number;
        image_url?: string;
        image_path?: string;
        images?: { image_url?: string; image_path?: string; is_primary?: boolean }[];
    }[];
}

export default function DestinationsPage() {
    const pageSize = 9;
    const [destinations, setDestinations] = useState<DestinationItem[]>([]);
    const [totalDestinations, setTotalDestinations] = useState(0);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const backendUrl = getBackendUrl();
    const imageSlides = useMemo(() => {
        const seen = new Set<string>();
        return destinations.flatMap((destination) => {
            const rawImages = [
                destination.image_url,
                ...(destination.images ?? []).map((image) => image.image_url),
            ].filter((url): url is string => Boolean(url));

            return rawImages.flatMap((rawUrl) => {
                const url = rawUrl.startsWith('http')
                    ? rawUrl
                    : `${backendUrl}${rawUrl.startsWith('/storage') ? rawUrl : `/storage/${rawUrl.replace(/^\/+/, '')}`}`;
                if (seen.has(url)) return [];
                seen.add(url);
                return [{ src: url, title: destination.name }];
            });
        });
    }, [backendUrl, destinations]);
    useEffect(() => {
        let isActive = true;
        const timeoutId = window.setTimeout(() => {
            setLoading(true);
            apiClient.get<{
                data: DestinationItem[];
                pagination: { current_page: number; total: number };
            }>('/destinations', {
                params: { page: currentPage, per_page: pageSize, search: search.trim() || undefined },
            })
                .then((response) => {
                    if (isActive) {
                        setDestinations(response.data.data);
                        setTotalDestinations(response.data.pagination.total);
                        setCurrentPage(response.data.pagination.current_page);
                    }
                })
                .catch((error: unknown) => {
                    console.error('Gagal memuat semua destinasi:', error);
                    if (isActive) toast.error('Gagal memuat katalog destinasi.');
                })
                .finally(() => {
                    if (isActive) setLoading(false);
                });
        }, 250);

        return () => {
            isActive = false;
            window.clearTimeout(timeoutId);
        };
    }, [currentPage, pageSize, search]);

    const handleSearchChange = (value: string) => {
        setSearch(value);
        setCurrentPage(1);
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">
            <PublicNavbar />
            <main className="min-h-[65vh] pb-16">
                <CatalogImageHero
                    backHref="/"
                    eyebrow="Jelajahi Ngoro-oro"
                    title="Destinasi Wisata"
                    description="Temukan pesona alam, pengalaman budaya, dan paket wisata unggulan di sekitar Ngoro-oro."
                    itemCount={totalDestinations}
                    countLabel="destinasi tersedia"
                    slides={imageSlides}
                    search={search}
                    onSearchChange={handleSearchChange}
                    searchPlaceholder="Cari nama atau lokasi destinasi..."
                    searchLabel="Cari destinasi wisata"
                />
                <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
                    <p className="mb-5 text-sm font-semibold text-slate-600">
                        {loading ? 'Memuat destinasi...' : `${totalDestinations} destinasi tersedia`}
                    </p>
                    {!loading && search.trim() && destinations.length === 0 ? (
                        <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center">
                            <Search className="mx-auto h-10 w-10 text-slate-300" />
                            <h2 className="mt-4 text-lg font-bold text-slate-800">Destinasi tidak ditemukan</h2>
                            <p className="mt-1 text-sm text-slate-500">Coba gunakan kata kunci yang berbeda.</p>
                        </div>
                    ) : (
                        <>
                            <DestinationCatalog destinations={destinations} loading={loading} />
                            {!loading && (
                                <CatalogPagination
                                    currentPage={currentPage}
                                    pageSize={pageSize}
                                    totalItems={totalDestinations}
                                    onPageChange={setCurrentPage}
                                />
                            )}
                        </>
                    )}
                </div>
            </main>
            <PublicFooter />
        </div>
    );
}
