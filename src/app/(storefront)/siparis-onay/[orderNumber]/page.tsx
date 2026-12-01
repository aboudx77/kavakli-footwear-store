import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { OrderConfirmationView } from '@/components/storefront/OrderConfirmationView';
import { getDictionary, parseLocale } from '@/lib/i18n';
import { getOrderRepository } from '@/lib/repositories';

interface OrderConfirmationPageProps {
  readonly params: Promise<{ orderNumber: string }>;
}

export async function generateMetadata({
  params,
}: OrderConfirmationPageProps): Promise<Metadata> {
  const [{ orderNumber }, cookieStore] = await Promise.all([params, cookies()]);
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const dict = getDictionary(locale);
  const titlePrefix = locale === 'en' ? 'Order Confirmed' : 'Sipariş Onayı';

  return {
    title: `${titlePrefix} ${orderNumber} | ${dict.brand.name}`,
  };
}

export default async function OrderConfirmationPage({
  params,
}: OrderConfirmationPageProps) {
  const { orderNumber } = await params;
  const decoded = decodeURIComponent(orderNumber);
  const order = await getOrderRepository().getOrderByNumber(decoded);

  if (!order) {
    notFound();
  }

  // Expose strictly non-PII confirmation details for guest receipt view
  const safeOrder = {
    orderNumber: order.order_number,
    status: order.status,
    paymentMethod: order.payment_method,
    paymentStatus: order.payment_status,
    subtotal: order.subtotal,
    shippingFee: order.shipping_fee,
    codFee: order.cod_fee,
    totalAmount: order.total_amount,
    shippingCity: order.shipping_address.city,
    shippingDistrict: order.shipping_address.district,
    items: order.items,
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-12 md:py-16">
      <OrderConfirmationView order={safeOrder} />
    </div>
  );
}
