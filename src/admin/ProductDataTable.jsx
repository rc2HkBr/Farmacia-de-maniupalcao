import React, { useEffect, useMemo, useState } from 'react';
import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_text,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatBRL } from '../utils/format.js';

const features = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
  },
});

const columnHelper = createColumnHelper();

function productStock(product) {
  return (product.variants || []).reduce((sum, variant) => sum + Number(variant.stock_qty || 0), 0);
}

function productPrice(product) {
  const prices = (product.variants || [])
    .map((variant) => Number(variant.price_cents || 0))
    .filter((price) => price > 0);
  return prices.length ? Math.min(...prices) : 0;
}

function SortHeader({ column, children }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      className="-ml-2 h-8 px-2"
    >
      {children}
      <ArrowUpDown data-icon="inline-end" />
    </Button>
  );
}

export function ProductDataTable({ products = [], onToggle }) {
  const [query, setQuery] = useState('');
  const [sorting, setSorting] = useState([]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return products;
    return products.filter((product) => {
      const haystack = [
        product.name,
        product.slug,
        product.default_stock_mode,
        ...(product.variants || []).map((variant) => `${variant.sku} ${variant.color_name} ${variant.size}`),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [products, query]);

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor('name', {
          header: ({ column }) => <SortHeader column={column}>Produto</SortHeader>,
          cell: ({ row }) => (
            <div className="flex min-w-[190px] flex-col">
              <span className="font-semibold">{row.original.name}</span>
              <span className="text-xs text-muted-foreground">{row.original.slug}</span>
            </div>
          ),
        }),
        columnHelper.accessor('default_stock_mode', {
          header: 'Modalidade',
          cell: ({ row }) => (
            <Badge variant="secondary">
              {row.original.default_stock_mode === 'pronta_entrega_unai'
                ? 'Pronta entrega'
                : 'Dropshipping'}
            </Badge>
          ),
        }),
        columnHelper.accessor((row) => productStock(row), {
          id: 'stock',
          header: ({ column }) => <SortHeader column={column}>Estoque</SortHeader>,
          cell: ({ row }) => (
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold tabular-nums">{productStock(row.original)} un.</span>
              <span className="text-xs text-muted-foreground">
                {(row.original.variants || []).length} variação(ões)
              </span>
            </div>
          ),
        }),
        columnHelper.accessor((row) => productPrice(row), {
          id: 'price',
          header: ({ column }) => <SortHeader column={column}>Preço</SortHeader>,
          cell: ({ row }) => (
            <span className="font-semibold tabular-nums">{formatBRL(productPrice(row.original))}</span>
          ),
        }),
        columnHelper.accessor('active', {
          header: 'Status',
          cell: ({ row }) => (
            <Badge variant={row.original.active ? 'default' : 'outline'}>
              {row.original.active ? 'Ativo' : 'Inativo'}
            </Badge>
          ),
        }),
        columnHelper.display({
          id: 'actions',
          cell: ({ row }) => (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onToggle?.(row.original)}
            >
              {row.original.active ? 'Desativar' : 'Ativar'}
            </Button>
          ),
        }),
      ]),
    [onToggle]
  );

  const table = useTable({
    features,
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
  });

  useEffect(() => {
    table.setPageIndex(0);
  }, [query]);

  const pageIndex = table.state.pagination?.pageIndex ?? 0;
  const pageCount = Math.max(1, table.getPageCount());
  const rows = table.getRowModel().rows;

  return (
    <div className="admin-data-table">
      <div className="admin-data-table__toolbar">
        <div className="admin-data-table__search">
          <Search aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar produto, SKU ou apresentação"
            aria-label="Buscar produtos"
          />
        </div>
        <span className="admin-data-table__count">
          {filtered.length} {filtered.length === 1 ? 'produto' : 'produtos'}
        </span>
      </div>

      <div className="admin-data-table__wrap">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  Nenhum produto encontrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="admin-data-table__footer">
        <span>
          Página {pageIndex + 1} de {pageCount}
        </span>
        <div className="admin-data-table__pagination">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft data-icon="inline-start" /> Anterior
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Próxima <ChevronRight data-icon="inline-end" />
          </Button>
        </div>
      </div>
    </div>
  );
}
