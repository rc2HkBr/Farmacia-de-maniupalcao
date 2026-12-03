import React, { useEffect, useMemo, useState } from 'react';
import { Button, Card, Chip } from '@heroui/react';
import { apiClient } from '../api/client.js';
import { formatBRL } from '../utils/format.js';
import { navigate } from '../router.js';

const FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'pendentes', label: 'Pendentes' },
  { id: 'pagos', label: 'Pagos' },
  { id: 'cancelados', label: 'Cancelados' },
];

const STATUS_META = {
  recebido: { label: 'Aguardando pagamento', tone: 'warning' },
  aprovado: { label: 'Pago', tone: 'success' },
  em_conferencia_farmaceutica: { label: 'Em conferência', tone: 'accent' },
  em_manipulacao: { label: 'Em manipulação', tone: 'accent' },
  controle_de_qualidade: { label: 'Controle de qualidade', tone: 'accent' },
  pronto_para_retirada: { label: 'Pronto para retirada', tone: 'success' },
  saiu_entrega_unai: { label: 'Saiu para entrega', tone: 'success' },
  postado: { label: 'Postado', tone: 'success' },
  entregue: { label: 'Entregue', tone: 'success' },
  cancelado: { label: 'Cancelado', tone: 'danger' },
};

const PAYMENT_LABELS = {
  pix: 'Mercado Pago · Pix',
  credit_card: 'Mercado Pago · Cartão',
  debit_card: 'Mercado Pago · Débito',
  boleto: 'Mercado Pago · Boleto',
  cash: 'Dinheiro na entrega',
  pix_pickup: 'Pix na retirada',
  card_machine_credit: 'Crédito na maquininha',
  card_machine_debit: 'Débito na maquininha',
  whatsapp_arrange: 'Combinado no WhatsApp',
};

function isCancelled(order) {
  return (
    order.order_status === 'cancelado' ||
    ['cancelled', 'expired', 'refunded'].includes(order.payment_status)
  );
}

function statusFor(order) {
  if (isCancelled(order)) return { label: 'Cancelado', tone: 'danger' };
  if (order.payment_status === 'pending' && order.order_status === 'recebido') {
    return { label: 'Aguardando pagamento', tone: 'warning' };
  }
  return STATUS_META[order.order_status] || { label: 'Em andamento', tone: 'accent' };
}

function formatDate(value) {
  if (!value) return '';
  try {
    return new Date(value).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export function CustomerOrders({ profile }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('todos');

  useEffect(() => {
    if (!profile) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    apiClient
      .getCustomerOrders()
      .then((res) => {
        if (active) setOrders(res.orders || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile]);

  const visible = useMemo(() => {
    if (filter === 'pendentes') {
      return orders.filter(
        (order) => order.payment_status === 'pending' && !isCancelled(order)
      );
    }
    if (filter === 'pagos') {
      return orders.filter((order) => order.payment_status === 'approved' && !isCancelled(order));
    }
    if (filter === 'cancelados') {
      return orders.filter(isCancelled);
    }
    return orders;
  }, [orders, filter]);

  if (!profile) return null;

  return (
    <Card className="account-orders-card rounded-none shadow-none">
      <div className="account-orders-head">
        <div>
          <h2 className="display-heading">Meus pedidos</h2>
          <p>Acompanhe pagamento, manipulação e entrega em um só lugar.</p>
        </div>
        <span className="account-orders-count">
          {orders.length} pedido{orders.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="account-tabs" role="tablist" aria-label="Filtrar pedidos">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={`account-tab${filter === item.id ? ' is-active' : ''}`}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="account-orders-empty">
          <strong>Carregando seus pedidos…</strong>
          <span>Buscando o histórico da sua conta.</span>
        </div>
      ) : error ? (
        <div className="account-orders-empty">
          <strong>Não foi possível carregar os pedidos</strong>
          <span>{error}</span>
          <Button type="button" variant="outline" onPress={() => setFilter('todos')}>
            Tentar novamente
          </Button>
        </div>
      ) : visible.length === 0 ? (
        <div className="account-orders-empty">
          <strong>
            {orders.length === 0 ? 'Você ainda não fez nenhum pedido' : 'Nenhum pedido neste filtro'}
          </strong>
          <span>
            {orders.length === 0
              ? 'Quando você comprar ou enviar uma receita, o acompanhamento aparece aqui.'
              : 'Troque o filtro para ver os outros pedidos.'}
          </span>
          <div className="account-orders-empty-actions">
            <Button type="button" variant="primary" onPress={() => navigate('/catalogo')}>
              Ver catálogo
            </Button>
            <Button type="button" variant="outline" onPress={() => navigate('/enviar-receita')}>
              Enviar receita
            </Button>
          </div>
        </div>
      ) : (
        <div className="account-order-list">
          {visible.map((order) => {
            const status = statusFor(order);
            const items = order.items || [];
            return (
              <article key={order.order_number} className="account-order">
                <div className="account-order-top">
                  <div>
                    <strong className="account-order-number">{order.order_number}</strong>
                    <span className="account-order-date">{formatDate(order.created_at)}</span>
                  </div>
                  <Chip size="sm" variant="soft" color={status.tone} className="font-semibold">
                    {status.label}
                  </Chip>
                </div>

                <div className="account-order-items">
                  {items.slice(0, 3).map((item) => (
                    <span key={`${order.order_number}-${item.sku}`}>
                      {item.quantity}× {item.product_name}
                      {item.size ? ` · ${item.size}` : ''}
                    </span>
                  ))}
                  {items.length > 3 ? <span>+{items.length - 3} item(ns)</span> : null}
                  {items.length === 0 ? <span>Pedido de fórmula manipulada</span> : null}
                </div>

                <div className="account-order-footer">
                  <div>
                    <strong className="account-order-total">{formatBRL(order.total_cents)}</strong>
                    <span className="account-order-payment">
                      {PAYMENT_LABELS[order.payment_method] || order.payment_method}
                    </span>
                  </div>
                  <div className="account-order-actions">
                    {order.tracking_code ? (
                      <span className="account-order-tracking">Rastreio {order.tracking_code}</span>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-sm font-semibold"
                      onPress={() => navigate('/rastrear')}
                    >
                      Acompanhar
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Card>
  );
}
