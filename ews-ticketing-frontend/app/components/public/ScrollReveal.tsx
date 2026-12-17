'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface ScrollRevealProps {
    children: ReactNode;
    className?: string;
}

export default function ScrollReveal({ children, className = '' }: ScrollRevealProps) {
    const elementRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const element = elementRef.current;
        if (!element) return;

        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReducedMotion || !('IntersectionObserver' in window)) {
            element.style.transition = 'none';
            element.style.opacity = '1';
            element.style.transform = 'none';
            return;
        }

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting || entry.boundingClientRect.bottom <= 0) {
                element.style.opacity = '1';
                element.style.transform = 'translateY(0)';
                observer.unobserve(element);
            }
        }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });

        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={elementRef}
            className={className}
            style={{
                opacity: 0,
                transform: 'translateY(22px)',
                transition: 'opacity 650ms cubic-bezier(0.2, 0.7, 0.2, 1), transform 650ms cubic-bezier(0.2, 0.7, 0.2, 1)',
            }}
        >
            {children}
        </div>
    );
}