'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Search } from 'lucide-react';
import PublicNavbar from '@/app/components/public/PublicNavbar';
import PublicFooter from '@/app/components/public/PublicFooter';
import UmkmProductCatalog from '@/app/components/public/UmkmProductCatalog';
import CatalogPagination from '@/app/components/public/CatalogPagination';
import CatalogImageHero from '@/app/components/public/CatalogImageHero';
import type { UmkmCatalogProduct } from '@/app/components/public/UmkmProductDetailModal';
import { getBackendUrl } from '@/app/lib/backend-url';
import { apiClient } from '@/app/lib/axios';

export default function UmkmProductsCatalogPage() {
    const pageSize = 9;
    const [products, setProducts] = useState<UmkmCatalogProduct[]>([]);
    const [totalProducts, setTotalProducts] = useState(0);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const backendUrl = getBackendUrl();
    const imageSlides = useMemo(() => {
        const seen = new Set<string>();
        return products.flatMap((product) => {
            const rawPaths = [
                ...(product.images ?? []).map((image) => image.image_path || image.image_url),
                product.image_url,
                product.image_path,
                product.image,
            ].filter((path): path is string => Boolean(path));
            return rawPaths.flatMap((rawPath) => {
                if (!rawPath) return [];
                const url = rawPath.startsWith('http')
                    ? rawPath
                    : `${backendUrl}/storage/${rawPath.replace(/^\/+/, '')}`;
                if (seen.has(url)) return [];
                seen.add(url);
                return [{ src: url, title: product.name }];
            });
        });
    }, [backendUrl, products]);
    useEffect(() => {
        let isActive = true;
        const timeoutId = window.setTimeout(() => {
            setLoading(true);
            apiClient.get<{
                data: UmkmCatalogProduct[];
                pagination: { current_page: number; total: number };
            }>('/umkm/products', {
                params: { page: currentPage, per_page: pageSize, search: search.trim() || undefined },
            })
                .then((response) => {
                    if (isActive) {
                        setProducts(response.data.data ?? []);
                        setTotalProducts(response.data.pagination.total);
                        setCurrentPage(response.data.pagination.current_page);
                    }
                })
                .catch((error: unknown) => {
                    console.error('Gagal memuat semua produk UMKM:', error);
                    if (isActive) toast.error('Gagal memuat katalog produk UMKM.');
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
                    eyebrow="Produk Lokal Ngoro-oro"
                    title="Katalog Produk UMKM"
                    description="Temukan camilan dan oleh-oleh khas dari produsen lokal. Hubungi penjual melalui WhatsApp untuk bertanya atau memesan."
                    itemCount={totalProducts}
                    countLabel="produk tersedia"
                    slides={imageSlides}
                    search={search}
                    onSearchChange={handleSearchChange}
                    searchPlaceholder="Cari nama produk..."
                    searchLabel="Cari produk UMKM"
                />
                <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
                    <div className="mb-5 flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-600">
                            {loading ? 'Memuat produk...' : `${totalProducts} produk tersedia`}
                        </p>
                    </div>
                    {!loading && search.trim() && products.length === 0 ? (
                        <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center">
                            <Search className="mx-auto h-10 w-10 text-slate-300" />
                            <h2 className="mt-4 text-lg font-bold text-slate-800">Produk tidak ditemukan</h2>
                            <p className="mt-1 text-sm text-slate-500">Coba gunakan kata kunci yang berbeda.</p>
                        </div>
                    ) : (
                        <>
                            <UmkmProductCatalog products={products} loading={loading} />
                            {!loading && (
                                <CatalogPagination
                                    currentPage={currentPage}
                                    pageSize={pageSize}
                                    totalItems={totalProducts}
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
