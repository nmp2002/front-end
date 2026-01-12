import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { API_PATH } from './hvnhconst';
import { TblGuestInvoice } from '../model/TblGuestInvoice';
import { Observable } from 'rxjs';
import { TblGuestInvoiceDetail } from '../model/TblGuestInvoiceDetail';
import { TblPaymentDetail } from '../model/tblPaymentDetail';

const httpOptions = {
  headers: new HttpHeaders({
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    'Access-Control-Allow-Origin': '*',
  }),
};
export interface GuestInvoiceSaveRequest {
  guestInvoiceRequest: TblGuestInvoice;
  guestInvoiceDetailRequest: TblGuestInvoiceDetail[];
  paymentDetailRequest: TblPaymentDetail[];
}

// Request chuyên biệt cho lưu hoá đơn đoàn (có thể giống cấu trúc hiện tại nhưng groupResId bắt buộc)
export interface GroupGuestInvoiceSaveRequest extends GuestInvoiceSaveRequest {
  // guestInvoiceRequest.groupResId phải có
}

@Injectable({
  providedIn: 'root',
})
export class GuestInvoiceService {
  private baseURL = API_PATH + '/guest-invoice/';

  constructor(private http: HttpClient) {}
  saveMultipleInvoices(data: GuestInvoiceSaveRequest): Observable<any> {
    return this.http.post<any>(
      this.baseURL + 'save-multiple',
      data,
      httpOptions
    );
  }

  // Lưu hoá đơn đoàn
  saveGroupInvoice(data: GroupGuestInvoiceSaveRequest): Observable<any> {
    return this.http.post<any>(
      this.baseURL + 'save-group-invoice',
      data,
      httpOptions
    );
  }

  indByItemIdsAndTableNames(
    itemIds: number[],
    tableNames: string[]
  ): Observable<TblGuestInvoiceDetail[]> {
    const body = {
      itemIds,
      tableNames,
    };

    return this.http.post<TblGuestInvoiceDetail[]>(
      this.baseURL + 'find-by-item-and-table',
      body,
      httpOptions
    );
  }
  getInvoicesByResId(guestResId: number): Observable<TblGuestInvoice[]> {
    return this.http.get<TblGuestInvoice[]>(
      this.baseURL + `invoices?guestResId=${guestResId}`
    );
  }
  getItemIdsByGuestResId(guestResId: number): Observable<number[]> {
    return this.http.get<number[]>(`${this.baseURL}item-ids`, {
      params: { guestResId: guestResId.toString() },
      ...httpOptions,
    });
  }
  getItemIdsByInvoiceNumber(invoiceNumber: string): Observable<number[]> {
    return this.http.get<number[]>(`${this.baseURL}item-ids`, {
      params: { invoiceNumber },
      ...httpOptions,
    });
  }
  getItemIdsByGuestResIdAndInvoiceNumber(
    guestResId: number,
    invoiceNumber: string
  ): Observable<number[]> {
    return this.http.get<number[]>(`${this.baseURL}item-ids`, {
      params: { guestResId: guestResId.toString(), invoiceNumber },
      ...httpOptions,
    });
  }
  getPaymentDetailByResId(resId: number): Observable<TblPaymentDetail[]> {
    return this.http.get<TblPaymentDetail[]>(
      this.baseURL + 'getPaymentDetail?resId=' + resId,
      httpOptions
    );
  }
  getMaxInvoice(): Observable<string> {
  
    return this.http.get(this.baseURL + 'max-invoice', {
      responseType: 'text',
    });
  }
  // Thêm hàm cập nhật linkvoiceid cho DepositPayment
  updateDepositLinkvoiceId(
    depositIds: number[],
    linkInvoiceId: number
  ): Observable<any> {
    const body = { depositIds, linkInvoiceId };
    return this.http.post<any>(
      this.baseURL + 'deposit-payment/update-linkvoiceid',
      body,
      httpOptions
    );
  }

  // Xóa hoá đơn và hoàn nguyên dữ liệu ở backend
  deleteInvoice(invoiceId: number): Observable<any> {
    return this.http.post<any>(
      this.baseURL + 'delete-invoice',
      null,
      {
        params: { invoiceId: String(invoiceId) },
        ...httpOptions,
      } as any
    );
  }
}
