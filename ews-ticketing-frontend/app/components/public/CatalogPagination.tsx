'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CatalogPaginationProps {
    currentPage: number;
    pageSize: number;
    totalItems: number;
    onPageChange: (page: number) => void;
}

export default function CatalogPagination({
    currentPage,
    pageSize,
    totalItems,
    onPageChange,
}: CatalogPaginationProps) {
    const pageCount = Math.ceil(totalItems / pageSize);

    if (pageCount < 2) return null;

    const firstItem = (currentPage - 1) * pageSize + 1;
    const lastItem = Math.min(currentPage * pageSize, totalItems);

    return (
        <nav
            aria-label="Navigasi halaman katalog"
            className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-5 sm:flex-row"
        >
            <p className="text-sm text-slate-600" aria-live="polite">
                Menampilkan <span className="font-semibold text-slate-900">{firstItem}–{lastItem}</span> dari{' '}
                <span className="font-semibold text-slate-900">{totalItems}</span>
            </p>
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    aria-label="Halaman sebelumnya"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:border-emerald-600 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <ChevronLeft className="h-5 w-5" />
                </button>
                <span className="min-w-24 text-center text-sm font-semibold text-slate-700" aria-current="page">
                    {currentPage} / {pageCount}
                </span>
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === pageCount}
                    aria-label="Halaman berikutnya"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:border-emerald-600 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <ChevronRight className="h-5 w-5" />
                </button>
            </div>
        </nav>
    );
}