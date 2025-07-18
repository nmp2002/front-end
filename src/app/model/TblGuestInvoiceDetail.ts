export class TblGuestInvoiceDetail {
  id?: number;
  guestInvoiceId?: number;
  itemId?: number;
  amount?: number;
  discount?: number;
  itemDate?: string;
  accountForPaid?: string;
  tableName?: string;
  isVat?: number;
  isService?: number;
  nights?: number;
  completed?: number;
  datePayment?: Date;
  timePayment?: number;
  currencyId?: number;
  refNumber?: string;
  debtDate?: Date;
  debtTime?: number;
  packageId?: number;
  discountPercent?: number;
   selected?: boolean;
}
