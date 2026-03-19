export class TblLaundryInvoiceDetail { 
    id?: number;
    laundryInvoiceId?: number;
    laundryId?: number;
    currencyId?: number | null;
    amount?: number;
    discount?: number;
    discountPercent?: number;
    dryCleaning?: number;
    iron?: number;
    note?: string;
    qty?: number;
    service?: number;
    selected?: boolean;
}