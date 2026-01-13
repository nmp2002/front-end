import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_PATH } from './hvnhconst';
import { LaundryList } from '../model/LaundryList';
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
export class CheckoutService {
    private baseURL = API_PATH + '/checkout/';

    constructor(private http: HttpClient) {}

    // Gọi API checkout
  checkoutReservation(resId: number): Observable<any> {
    const url = `${this.baseURL}reservation`;
    return this.http.post(url, {}, {
      params: { resId: String(resId) },
      ...httpOptions
    });
  }
  checkoutGroup(groupId: number): Observable<any> {
    const url = `${this.baseURL}group`;
    return this.http.post(url, {}, {
      params: { groupId: String(groupId) },
      ...httpOptions
    });
  }
}