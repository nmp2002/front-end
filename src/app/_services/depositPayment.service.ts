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
export class ReservationsService {
  private baseURL = API_PATH + '/deposit/';

  constructor(private http: HttpClient) { }
  saveDeposit(depositList: TblDepositPayment[]): Observable<any> {
    return this.http.put<any>(
      this.baseURL + 'save',
      depositList,
      httpOptions
    );
  }

  getMaxId(): Observable<any> {
      return this.http.get<any>(this.baseURL + 'maxId', httpOptions);
  }
}
