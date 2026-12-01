import type { Order } from '@/types/order';

export const ARAS_CSV_COLUMNS = [
  'Alıcı Adı Soyadı',
  'Alıcı Telefon',
  'İl',
  'İlçe',
  'Adres',
  'Sipariş No',
  'Ödeme Tipi',
  'Tahsilat Tutarı',
  'Kargo İçi Ürün Bilgisi',
] as const;

/**
 * RFC-4180 CSV escaping combined with OWASP spreadsheet formula-injection neutralization.
 */
export function escapeCsvCell(
  value: string | number | null | undefined
): string {
  let str = value === null || value === undefined ? '' : String(value);

  if (/^(?:\s*[=+\-@]|[\t\r])/.test(str)) {
    str = `'${str}`;
  }

  if (/[,"\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

function formatArasPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('90') && digits.length === 12) {
    return `0${digits.slice(2)}`;
  }
  return rawPhone;
}

function formatOrderItemsSummary(order: Order): string {
  return order.items
    .map(
      (item) =>
        `${item.product_name_tr} (${item.color_tr}, EU ${item.size}) x${item.quantity}`
    )
    .join(' / ');
}

function formatFullAddress(order: Order): string {
  const { neighborhood, address_line, postal_code } = order.shipping_address;
  return [neighborhood, address_line, postal_code]
    .filter((part) => Boolean(part && part.trim()))
    .join(', ');
}

/**
 * Generates an Aras Kargo corporate import CSV with UTF-8 BOM and formula protection.
 */
export function generateArasKargoCsv(orders: readonly Order[]): string {
  const headerLine = ARAS_CSV_COLUMNS.map(escapeCsvCell).join(',');

  const rows = orders.map((order) => {
    const paymentTypeLabel =
      order.payment_method === 'cash_on_delivery'
        ? 'Kapıda Ödeme'
        : 'Online Kart';

    const collectionAmount =
      order.payment_method === 'cash_on_delivery'
        ? order.total_amount.toFixed(2)
        : '0';

    const cells = [
      order.customer_name,
      formatArasPhone(order.customer_phone),
      order.shipping_address.city,
      order.shipping_address.district,
      formatFullAddress(order),
      order.order_number,
      paymentTypeLabel,
      collectionAmount,
      formatOrderItemsSummary(order),
    ];

    return cells.map(escapeCsvCell).join(',');
  });

  return `\uFEFF${[headerLine, ...rows].join('\r\n')}\r\n`;
}
