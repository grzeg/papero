import { Button, Checkbox, defineDashboardExtension, Input, Label, api, toast } from '@vendure/dashboard';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

// Untyped documents on purpose: the generated schema types appear only after the dashboard has seen the server.

interface OrderView {
    id: string;
    state: string;
    currencyCode: string;
    customFields: { refundDue: boolean | null } | null;
    lines: { id: string; quantity: number; productVariant: { name: string }; proratedLinePriceWithTax: number }[];
}

interface Refund {
    id: string;
    orderLineId: string;
    quantity: number;
    amount: number;
    restocked: boolean;
}

const orderQuery = `
    query OrderForRefunds($id: ID!) {
        order(id: $id) {
            id
            state
            currencyCode
            customFields { refundDue }
            lines { id quantity productVariant { name } proratedLinePriceWithTax }
        }
        orderLineRefunds(orderId: $id) { id orderLineId quantity amount restocked }
    }
`;

const recordRefundMutation = `
    mutation RecordLineRefund($input: RecordLineRefundInput!) {
        recordLineRefund(input: $input) { id }
    }
`;
const markRefundDoneMutation = `mutation MarkRefundDone($orderId: ID!) { markRefundDone(orderId: $orderId) }`;
const cancelUnpaidMutation = `mutation CancelUnpaidOrder($orderId: ID!) { cancelUnpaidOrder(orderId: $orderId) }`;

const RETURNABLE = ['ReadyForPickup', 'Shipped', 'PartiallyShipped', 'PartiallyDelivered', 'Delivered'];

const money = (amount: number, currency: string) =>
    new Intl.NumberFormat('pl-PL', { style: 'currency', currency }).format(amount / 100);

/** "400,50" or "400.50" to the smallest unit. NaN when it is not a number. */
const toMinorUnits = (text: string) => Math.round(Number(text.trim().replace(',', '.')) * 100);

function useOrderData(orderId: string) {
    return useQuery({
        queryKey: ['order-refunds', orderId],
        queryFn: () => api.query<{ order: OrderView | null; orderLineRefunds: Refund[] }>(orderQuery, { id: orderId }),
    });
}

function useAction<V>(orderId: string, run: (variables: V) => Promise<unknown>, success: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: run,
        onSuccess: () => {
            toast.success(success);
            // The built-in order page reads the same order, so refresh everything.
            void queryClient.invalidateQueries();
        },
        onError: (error: Error) => toast.error('Nie udało się', { description: error.message }),
    });
}

function RefundForm({ order, refunds }: { order: OrderView; refunds: Refund[] }) {
    const [lineId, setLineId] = useState(order.lines[0]?.id ?? '');
    const [quantity, setQuantity] = useState('1');
    const [amount, setAmount] = useState('');
    const [restock, setRestock] = useState(true);
    const save = useAction(
        order.id,
        (input: { orderLineId: string; quantity: number; amount: number; restock: boolean }) =>
            api.mutate(recordRefundMutation, { input }),
        'Zwrot zapisany',
    );
    const refundedOf = (id: string) => refunds.filter(refund => refund.orderLineId === id);

    return (
        // Not a <form>: the order page already wraps blocks in one, and nested forms are invalid.
        <div className="space-y-3">
            <div className="space-y-1">
                <Label htmlFor="refund-line">Pozycja</Label>
                <select
                    id="refund-line"
                    className="border-input bg-background h-9 w-full rounded-md border px-2 text-sm"
                    value={lineId}
                    onChange={event => setLineId(event.target.value)}
                >
                    {order.lines.map(line => {
                        const back = refundedOf(line.id).reduce((sum, refund) => sum + refund.quantity, 0);
                        return (
                            <option key={line.id} value={line.id}>
                                {line.productVariant.name} ({back}/{line.quantity} zwrócone)
                            </option>
                        );
                    })}
                </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                    <Label htmlFor="refund-quantity">Sztuki</Label>
                    <Input
                        id="refund-quantity"
                        inputMode="numeric"
                        value={quantity}
                        onChange={event => setQuantity(event.target.value)}
                    />
                </div>
                <div className="space-y-1">
                    <Label htmlFor="refund-amount">Kwota zwrotu ({order.currencyCode})</Label>
                    <Input
                        id="refund-amount"
                        inputMode="decimal"
                        placeholder="400,00"
                        value={amount}
                        onChange={event => setAmount(event.target.value)}
                    />
                </div>
            </div>
            <div className="flex items-center gap-2">
                <Checkbox id="refund-restock" checked={restock} onCheckedChange={value => setRestock(value === true)} />
                <Label htmlFor="refund-restock">Sztuki wracają do oferty</Label>
            </div>
            <Button
                type="button"
                disabled={save.isPending || !lineId || !amount}
                onClick={() =>
                    save.mutate({ orderLineId: lineId, quantity: Number(quantity), amount: toMinorUnits(amount), restock })
                }
            >
                Zapisz zwrot
            </Button>
            <p className="text-muted-foreground text-xs">
                Najpierw zwróć pieniądze w panelu operatora płatności, potem zapisz je tutaj.
            </p>
        </div>
    );
}

function RefundsBlock({ orderId }: { orderId: string }) {
    const { data } = useOrderData(orderId);
    const markDone = useAction(orderId, () => api.mutate(markRefundDoneMutation, { orderId }), 'Zwrot oznaczony jako wykonany');
    const cancelUnpaid = useAction(orderId, () => api.mutate(cancelUnpaidMutation, { orderId }), 'Zamówienie anulowane');
    const order = data?.order;
    if (!order) return null;
    const refunds = data.orderLineRefunds;
    const nameOf = (lineId: string) => order.lines.find(line => line.id === lineId)?.productVariant.name ?? '';

    return (
        <div className="space-y-4 text-sm">
            {order.customFields?.refundDue && (
                <div className="space-y-2 rounded-md border border-amber-500 p-3">
                    <p className="font-medium">Zwrot do wykonania</p>
                    <p>Zwróć pieniądze klientowi w panelu operatora płatności, potem oznacz to tutaj.</p>
                    <Button disabled={markDone.isPending} onClick={() => markDone.mutate(undefined)}>
                        Oznacz zwrot wykonany
                    </Button>
                </div>
            )}
            {order.state === 'ArrangingPayment' && (
                <div className="space-y-2">
                    <p>Zamówienie czeka na wpłatę. Anulowanie oddaje sztuki do oferty i zamyka link do zapłaty.</p>
                    <Button variant="destructive" disabled={cancelUnpaid.isPending} onClick={() => cancelUnpaid.mutate(undefined)}>
                        Anuluj nieopłacone zamówienie
                    </Button>
                </div>
            )}
            {order.state === 'Refunded' && <p className="font-medium">Wszystkie pozycje zwrócone.</p>}
            {refunds.length > 0 && (
                <ul className="space-y-1">
                    {refunds.map(refund => (
                        <li key={refund.id}>
                            {nameOf(refund.orderLineId)}: zwrócone {refund.quantity} szt., {money(refund.amount, order.currencyCode)}
                            {refund.restocked ? ', wróciły do oferty' : ''}
                        </li>
                    ))}
                </ul>
            )}
            {RETURNABLE.includes(order.state) && <RefundForm order={order} refunds={refunds} />}
        </div>
    );
}

defineDashboardExtension({
    dataTables: [
        {
            pageId: 'order-list',
            // Same top-level field as the built-in list query; the Dashboard merges the two.
            extendListDocument: `query { orders { items { customFields { refundDue } } } }`,
            // The owner sees pending refunds without opening each order.
            viewOptionDefaults: { columnVisibility: { refundDue: true } },
            displayComponents: [
                {
                    column: 'refundDue',
                    component: ({ value }) =>
                        value ? <span className="font-semibold text-destructive">Zwrot do wykonania</span> : null,
                },
            ],
        },
    ],
    pageBlocks: [
        {
            id: 'order-refunds',
            title: 'Zwroty',
            location: {
                pageId: 'order-detail',
                column: 'side',
                position: { blockId: 'customer', order: 'after' },
            },
            requiresPermission: ['UpdateOrder'],
            component: ({ context }) => (context.entity ? <RefundsBlock orderId={context.entity.id} /> : null),
        },
    ],
});
