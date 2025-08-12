import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { API_PATH } from "./hvnhconst";
import { TblDepositPayment } from "../model/TblDepositPayment"; // Đảm bảo bạn đã tạo model này đúng path
import { Observable } from "rxjs";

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
export class DepositPaymentService {
  private baseURL = API_PATH + '/deposit/';

  constructor(private http: HttpClient) { }
  saveDeposit(deposit: TblDepositPayment): Observable<any> {
    return this.http.put<any>(
      this.baseURL + 'save',
      deposit,
      httpOptions
    );
  }


  getMaxDepositNumber(): Observable<any> {
    return this.http.get<any>(this.baseURL + 'maxDepositNumber', httpOptions);
  }
  getDepositPaymentByResId(resid: number): Observable<any> {
    return this.http.get<any>(
      this.baseURL + 'getDepositPayment?resid=' + resid,
      httpOptions
    );
  }
  deleteDeposit(depositNumber: number): Observable<any> {
    return this.http.delete<any>(
      this.baseURL + 'delete/' + depositNumber,
      httpOptions
    );
  }
     searchGuestInvoice(model: any): Observable<TblDepositPayment[]> {
        const url = this.baseURL + 'searchDeposit';
        return this.http.post<TblDepositPayment[]>(url, model, httpOptions);
      }

}
