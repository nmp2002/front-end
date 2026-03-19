import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_PATH } from './hvnhconst';
import { TblResItem } from '../model/TblResItem';
import { TblDiscounts } from '../model/tblDiscounts';

const httpOptions = {
  headers: new HttpHeaders({
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    'Access-Control-Allow-Origin': '*',
  }),
};

@Injectable({
  providedIn: 'root',
})
export class ResItemService {
  private baseURL = API_PATH + '/resItem/';

  constructor(private http: HttpClient) { }

  getResItemTypeKind(): Observable<TblResItem[]> {
    return this.http.get<TblResItem[]>(
      this.baseURL + 'getResitemTypeKind',
      httpOptions
    );
  }

  getResitemType(): Observable<any[]> {
    return this.http.get<any[]>(
      this.baseURL + 'getResitemType',
      httpOptions
    );
  }

  // New methods for Minibar
  getResItemTypeByKind(kindId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseURL}getResitemTypeByKind?kindId=${kindId}`, httpOptions);
  }

  getResourceItems(typeId?: number, kindId?: number, invoiceId?: number, searchText?: string): Observable<any[]> {
    let url = `${this.baseURL}getResourceItems?`;
    if (typeId != null) url += `typeId=${typeId}&`;
    if (kindId != null) url += `kindId=${kindId}&`;
    if (invoiceId != null && String(invoiceId) !== 'undefined') url += `invoiceId=${invoiceId}&`;
    if (searchText) url += `searchText=${encodeURIComponent(searchText)}&`;
    return this.http.get<any[]>(url, httpOptions);
  }

  savePayoutDetail(payoutDetail: any): Observable<any> {
    // Assuming a new controller or endpoint for payout
    return this.http.post<any>(API_PATH + '/payout/savepayoutdetail', payoutDetail, httpOptions);
  }

  savePayoutDetailList(payoutDetails: any[]): Observable<any> {
    return this.http.post<any>(API_PATH + '/payout/savepayoutdetaillist', payoutDetails, httpOptions);
  }

  updateMinibarDetails(payoutDetails: any[]): Observable<any> {
    return this.http.post<any>(API_PATH + '/payout/updateMinibarDetails', payoutDetails, httpOptions);
  }

  getUnits(): Observable<any[]> {
    return this.http.get<any[]>(this.baseURL + 'getUnit', httpOptions);
  }

  getPayoutDetailsByInvoice(invoiceId: number): Observable<any[]> {
    return this.http.get<any[]>(API_PATH + `/payout/getDetailsByInvoice?invoiceId=${invoiceId}`, httpOptions);
  }
  savePayoutInvoice(payoutInvoice: any): Observable<any> {
    return this.http.post<any>(API_PATH + '/payout/savepayoutinvoice', payoutInvoice, httpOptions);
  }

  getPayoutInvoice(resId: number, typeId: number): Observable<any> {
    return this.http.get<any>(API_PATH + `/payout/getpayoutinvoice?resId=${resId}&typeId=${typeId}`, httpOptions);
  }
  getNewInvoiceNumber(): Observable<string> {
    return this.http.get(API_PATH + '/payout/getNewInvoiceNumber', { ...httpOptions, responseType: 'text' });
  }

  getDiscount(): Observable<TblDiscounts[]> {
    return this.http.get<TblDiscounts[]>(
      API_PATH + '/reservations/getDiscount',
      httpOptions
    );
  }

  searchPayoutInvoices(criteria: any): Observable<any[]> {
    return this.http.post<any[]>(API_PATH + '/payout/search', criteria, httpOptions);
  }

  deleteInvoice(id: number): Observable<any> {
    return this.http.post<any>(`${API_PATH}/payout/deleteInvoice?id=${id}`, {}, httpOptions);
  }

  cancelInvoice(id: number): Observable<any> {
    return this.http.post<any>(`${API_PATH}/payout/cancelInvoice?id=${id}`, {}, httpOptions);
  }

  deletePayoutDetail(id: number): Observable<any> {
    return this.http.post<any>(`${API_PATH}/payout/deleteDetail?id=${id}`, {}, httpOptions);
  }
}
