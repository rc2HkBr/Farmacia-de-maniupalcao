import React from 'react';
import * as PaginationPrimitive from '@animate-ui/react/primitives/pagination';

function joinClasses(...parts) {
  return parts.filter(Boolean).join(' ');
}

export function Pagination({ className = '', 'aria-label': ariaLabel = 'Paginação', ...props }) {
  return (
    <PaginationPrimitive.Root
      role="navigation"
      aria-label={ariaLabel}
      data-slot="pagination"
      className={joinClasses('mx-auto flex w-full justify-center', className)}
      {...props}
    />
  );
}

export function PaginationContent({ className = '', ...props }) {
  return (
    <ul
      data-slot="pagination-content"
      className={joinClasses('flex flex-row items-center gap-1.5 list-none m-0 p-0', className)}
      {...props}
    />
  );
}

export function PaginationItem({ className = '', ...props }) {
  return <li data-slot="pagination-item" className={className} {...props} />;
}

export function PaginationLink({
  className = '',
  isActive = false,
  disabled = false,
  size = 'icon',
  onClick,
  href = '#',
  children,
  ...props
}) {
  const sizeClass =
    size === 'default'
      ? 'h-9 px-3 gap-1.5'
      : 'h-9 min-w-9 px-2.5';

  const variantClass = isActive
    ? 'border border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--foreground)] font-bold shadow-xs hover:bg-[var(--bg-muted)]'
    : 'border border-transparent bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--foreground)]';

  return (
    <a
      href={href}
      aria-current={isActive ? 'page' : undefined}
      aria-disabled={disabled ? 'true' : undefined}
      data-slot="pagination-link"
      data-active={isActive ? 'true' : undefined}
      data-disabled={disabled ? 'true' : undefined}
      tabIndex={disabled ? -1 : undefined}
      onClick={(e) => {
        if (disabled) {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
      className={joinClasses(
        'inline-flex items-center justify-center rounded-sm text-sm tabular-nums select-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
        sizeClass,
        variantClass,
        disabled ? 'pointer-events-none opacity-40' : 'cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </a>
  );
}

export function PaginationPrevious({ className = '', label = 'Anterior', ...props }) {
  return (
    <PaginationLink
      aria-label="Ir para a página anterior"
      size="default"
      className={joinClasses('pl-2.5 pr-3', className)}
      {...props}
    >
      <span aria-hidden="true" className="text-base leading-none">
        ‹
      </span>
      <span className="hidden sm:inline">{label}</span>
    </PaginationLink>
  );
}

export function PaginationNext({ className = '', label = 'Próxima', ...props }) {
  return (
    <PaginationLink
      aria-label="Ir para a próxima página"
      size="default"
      className={joinClasses('pl-3 pr-2.5', className)}
      {...props}
    >
      <span className="hidden sm:inline">{label}</span>
      <span aria-hidden="true" className="text-base leading-none">
        ›
      </span>
    </PaginationLink>
  );
}

export function PaginationEllipsis({ className = '', ...props }) {
  return (
    <span
      aria-hidden="true"
      data-slot="pagination-ellipsis"
      className={joinClasses('flex h-9 w-9 items-center justify-center text-sm text-[var(--text-secondary)]', className)}
      {...props}
    >
      …
      <span className="sr-only">Mais páginas</span>
    </span>
  );
}

function buildPageSlots(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const slots = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) slots.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) slots.push(p);
  if (end < totalPages - 1) slots.push('ellipsis-right');
  slots.push(totalPages);
  return slots;
}

/**
 * Paginação pronta para listas/catálogo usando @animate-ui/react/primitives/pagination.
 */
export function CatalogPagination({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  buildHref,
  className = '',
}) {
  if (totalPages <= 1) return null;

  const safeCurrent = Math.max(1, Math.min(totalPages, currentPage));
  const slots = buildPageSlots(safeCurrent, totalPages);

  const handleSelect = (e, targetPage) => {
    e.preventDefault();
    if (targetPage === safeCurrent || targetPage < 1 || targetPage > totalPages) return;
    onPageChange?.(targetPage);
  };

  return (
    <Pagination className={className} aria-label="Paginação do catálogo">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href={buildHref ? buildHref(Math.max(1, safeCurrent - 1)) : '#'}
            disabled={safeCurrent <= 1}
            onClick={(e) => handleSelect(e, safeCurrent - 1)}
          />
        </PaginationItem>

        {slots.map((slot) =>
          typeof slot === 'string' ? (
            <PaginationItem key={slot}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={slot}>
              <PaginationLink
                href={buildHref ? buildHref(slot) : '#'}
                isActive={slot === safeCurrent}
                onClick={(e) => handleSelect(e, slot)}
              >
                {slot}
              </PaginationLink>
            </PaginationItem>
          )
        )}

        <PaginationItem>
          <PaginationNext
            href={buildHref ? buildHref(Math.min(totalPages, safeCurrent + 1)) : '#'}
            disabled={safeCurrent >= totalPages}
            onClick={(e) => handleSelect(e, safeCurrent + 1)}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
