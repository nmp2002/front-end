import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_PATH } from './hvnhconst';
import { LaundryList } from '../model/LaundryList';
import { ReservationInfoDTO } from '../model/ReservationInfoDTO';
import { TblLaundryInvoice } from '../model/TblLaundryInvoice';
import { TblLaundryInvoiceDetail } from '../model/TblLaundryInvoiceDetail';
import { add } from 'date-fns';

const httpOptions = {
  headers: new HttpHeaders({
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    'Access-Control-Allow-Origin': '*',
  }),
};


export interface LaundryInvoiceSaveRequest {
  laundryInvoiceRequest: TblLaundryInvoice;
  laundryInvoiceDetailRequest: TblLaundryInvoiceDetail[];
}
@Injectable({
  providedIn: 'root',
})
export class LaundryListService { 
      private baseURL = API_PATH + '/laundryList/';
      constructor(private http: HttpClient) {}
      getlaundryList(): Observable<LaundryList[]> {
        return this.http.get<LaundryList[]>(
          this.baseURL + 'getLaundryList',
          httpOptions
        );
      }
      getAllReservationWithPackage(): Observable<ReservationInfoDTO[]> {
          return this.http.get<ReservationInfoDTO[]>(
            this.baseURL + 'getAllResPackage',
            httpOptions
          );
        }

      getMaxInvoice(): Observable<any> {
          console.log('URL gọi đến:', this.baseURL + 'max-invoice');
         return this.http.get(this.baseURL + 'max-invoice', { responseType: 'text' });
        }

      saveMultiple(data: LaundryInvoiceSaveRequest): Observable<any> {
        console.log('FE gửi save-multiple:',  this.baseURL + 'save-multiple');
            return this.http.post<any>( this.baseURL + 'save-multiple',  data,httpOptions );
     
      }  

      getResIdInvoice(): Observable<any> {
          console.log('URL gọi đến:', this.baseURL + 'resId-invoice');
         return this.http.get(this.baseURL + 'resId-invoice', httpOptions);
        }

      getUserIdInvoice(): Observable<any> {
          console.log('URL gọi đến:', this.baseURL + 'userId-invoice');
         return this.http.get(this.baseURL + 'userId-invoice', httpOptions);
        }
      
     createOrUpdateLaundryInvoice(
      request:{
          laundryInvoiceRequest: {
              id?: number; 
              invoiceNumber?: string;
              sameDayService?: number;
              regularService?: number;
              service?: number;
              total?: number;
              currencyId?: number | null;
              note?: string;
              isVat?: number;
              isService?: number;
              createdDate?: string | number | Date;
              createdTime?: number;
              packageId?: number | null;
              amount?: number;
              vat?: number | null;
              serviceCharge?: number | null;
              voucher?: string; 
   
          };

          laundryInvoiceDetailRequest:  Array<{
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
          }>;
     },
     isUpdate: boolean
): Observable<any> {
    const url = this.baseURL + (isUpdate ? 'updateInvoice' : 'save-multiple');
    return this.http.post(url, request, httpOptions);
  }     



}



