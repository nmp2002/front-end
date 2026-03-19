export class TblLaundryInvoice {
    id?: number; 
    invoiceNumber: string;
    sameDayService: number;
    regularService: number;
    service: number;
    total: number;
    currencyId?: number | null;
    note: string;
    isVat: number;
    isService: number;
    createdDate: string | number | Date;
    createdTime: number;
    packageId?: number | null;
    amount: number;
    vat: number | null;
    serviceCharge: number | null;
    voucher: string;
    resId: number | null; 
    staffId: number | null;
    selected?: boolean;
}
    //paymentOptionId: number;
    //isCancel: boolean;
    //cancelDate: Date;
    //cancelTime: number;
    //cancelById: number;
    //cancelNote: string;
    //isDeleted: boolean;
    //deletedDate: Date;
    //deletedTime: number;
    //deletedId: number;
    //deletedNote: string; 
    //dateCreate: null;
    //
    //
    //paid: number;
    //blankDue: number;
    //nightAuditUserId: number | null;
    //reDate: Date;
    //reTime: number;
    //reNote: string; 
    //linkInvoiceId: number; 
    //createdId: number;
    //updatedDate: Date;
    //updatedTime: number;
    //updatedId: number;
    //
    //discountPercent: number;
    //discount: number;
    //included: number;