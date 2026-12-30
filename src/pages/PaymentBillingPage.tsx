import { useLanguage } from "../i18n/LanguageProvider";
import { useState } from "react";
import { Download, Inbox, Loader2, Receipt } from "lucide-react";
import {
  useGetRiderPaymentHistoryQuery,
  useLazyGetRiderPaymentInvoiceQuery,
} from "../store/api/Payment/payment.api";
import type { PaymentRecord } from "../store/api/Payment/payment.type";

const formatDate = (iso: string, language: string) =>
  new Date(iso).toLocaleDateString(language === 'es' ? 'es-US' : 'en-US', {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

function downloadInvoice(value: Blob | { invoiceUrl?: string }) {
  if (value instanceof Blob) {
    const url = URL.createObjectURL(value);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "invoice.pdf";
    anchor.click();
    URL.revokeObjectURL(url);
    return;
  }

  if (value.invoiceUrl) {
    window.open(value.invoiceUrl, "_blank", "noopener,noreferrer");
    return;
  }

  throw new Error("Invoice is not available.");
}

function category(payment: PaymentRecord) {
  return payment.items.some((item) => item.type.toLowerCase().includes("addon"))
    ? "Add-Ons"
    : "Launch Package";
}

function product(payment: PaymentRecord) {
  const addon = payment.items.find((item) => item.type.toLowerCase().includes("addon"));
  if (!addon) return payment.items[0]?.name || "Private Transportation Business";
  // Show what this order was charged; earlier orders were placed at a different price.
  return addon.unitAmount
    ? `Done For You Upgrade — $${addon.unitAmount / 100}`
    : "Done For You Upgrade";
}

export default function PaymentBillingPage() {
  const { t, language } = useLanguage();
  const { data, isLoading, isError } = useGetRiderPaymentHistoryQuery();
  const [getInvoice] = useLazyGetRiderPaymentInvoiceQuery();
  const [invoiceLoadingId, setInvoiceLoadingId] = useState<string | null>(null);
  const [unavailableInvoiceIds, setUnavailableInvoiceIds] = useState<Set<string>>(
    () => new Set(),
  );
  const orders = data?.payments ?? [];

  const handleInvoice = async (id: string) => {
    setInvoiceLoadingId(id);
    try {
      downloadInvoice(await getInvoice({ id, language }).unwrap());
    } catch {
      setUnavailableInvoiceIds((current) => new Set(current).add(id));
    } finally {
      setInvoiceLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("Payment & Billing")}</h2>
        <p className="mt-1 text-sm text-slate-500">
          {t("View your payment history, invoices, and receipts for your one-time purchases.")}</p>
      </div>

      {isLoading && (
        <div className="grid place-items-center py-20 text-dashboard-rider">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
      )}

      {isError && (
        <div className="rounded-xl bg-red-50 p-6 text-center text-sm text-red-700">
          {t("Failed to load payment history. Please try again.")}</div>
      )}

      {!isLoading && !isError && orders.length === 0 && (
        <div className="grid place-items-center gap-2 rounded-xl bg-white p-16 text-slate-500 shadow-sm">
          <Inbox className="h-8 w-8 text-slate-300" />
          <p className="text-sm">{t("No paid payments yet.")}</p>
        </div>
      )}

      <div className="space-y-5">
        {orders.map((payment) => {
          const showInvoiceButton =
            payment.status === "paid" && !unavailableInvoiceIds.has(payment.id);

          return (
            <article key={payment.id} className="rounded-2xl bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-green-50 text-green-600">
                    <Receipt className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-green-600">{t(category(payment))}</p>
                    <h3 className="mt-1 font-semibold text-slate-900">{t(product(payment))}</h3>
                  </div>
                </div>
                <span
                  className={`w-fit rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    payment.status === "paid"
                      ? "bg-green-100 text-green-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {t(payment.status === 'paid' ? 'Paid' : payment.status)}
                </span>
              </div>

              <div className="grid gap-5 pt-5 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <p className="text-xs text-slate-400">{t("Order ID")}</p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {payment.orderNumber || `#QTA-${payment.id.slice(0, 4).toUpperCase()}`}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">{t("Purchase Date")}</p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {formatDate(payment.paidAt || payment.createdAt, language)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">{t("Amount")}</p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    ${(payment.totalAmount / 100).toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">{t("Payment Method")}</p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {payment.paymentBrand || "Stripe"}{" "}
                    {payment.paymentLast4 ? `•••• ${payment.paymentLast4}` : ""}
                  </p>
                </div>
                <div className="flex items-end lg:justify-end">
                  {showInvoiceButton && (
                    <button
                      type="button"
                      onClick={() => handleInvoice(payment.id)}
                      disabled={invoiceLoadingId === payment.id}
                      className="flex items-center gap-2 rounded-lg bg-dashboard-rider px-4 py-2.5 text-xs font-semibold text-white hover:bg-dashboard-rider-dark disabled:opacity-50"
                    >
                      {invoiceLoadingId === payment.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                      {t("Download Invoice")}</button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
