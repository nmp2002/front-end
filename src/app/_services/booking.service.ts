import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_PATH } from "../_services/hvnhconst";
import { TblBooking } from '../model/tblBooking';

const httpOptions = {
  headers: new HttpHeaders({
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    "Access-Control-Allow-Origin": "*"
  })
};

@Injectable({
  providedIn: 'root'
})
export class BookingService {
  [x: string]: any;
  private baseURL = API_PATH + '/booking/';

  constructor(private http: HttpClient) { }

  // Method to save or update booking
  saveOrUpdateBooking(   bookingId: number,
    fieldId: number,
    guestId: number,
    shiftFieldId: number,
    smallFieldId:number,
    nameField: string,
    smallFieldName:string,
    nameGuest: string,
    phoneNumberGuest: string,
    totalPayment: string,
    timeStart: string,
    day: Date,
    timeEnd: string,
    statusField: string,
    paymentStatus: string,
    fieldType: string,
    createdDate: Date,
    createdBy: string,
    modifiedDate: Date,
    modifiedBy: string): Observable<any> {
    return this.http.put(this.baseURL +'savebooking', {
      bookingId,
      fieldId,
      guestId,
      shiftFieldId,
      smallFieldId,
      nameField,
      smallFieldName,
      nameGuest,
      phoneNumberGuest,
      totalPayment,
      timeStart,
      day,
      timeEnd,
      statusField,
      paymentStatus,
      fieldType,
      createdDate,
      createdBy,
      modifiedDate,
      modifiedBy
    }, httpOptions);
  }

  getBooking(nameField: string, smallFieldName:string, nameGuest: string, phoneNumberGuest: string,totalPayment: string, timeStart: string, timeEnd: string, day:Date, statusField: string, page: number, size: number): Observable<any> {
    return this.http.post<any>(this.baseURL + 'paging', {
      nameField,smallFieldName, nameGuest, phoneNumberGuest,totalPayment,timeStart,timeEnd,day, statusField, page, size
    }, httpOptions);
  
  }
  getBookingsBySmallFieldId(smallFieldId: number): Observable<any> {
    return this.http.get<any>(this.baseURL + 'bookingid?smallFieldId=' + smallFieldId,httpOptions);
  }

  deleteBooking(id: number): Observable<any>{
    return this.http.get<any>(this.baseURL + 'deletebooking',httpOptions);
  }

  getBookingbyId(bookingId: number): Observable<any>{
    return this.http.get<any>(this.baseURL + 'bookingId?bookingId=' + bookingId, httpOptions);
  }
}
