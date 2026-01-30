import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, Subject, catchError, of, throwError } from 'rxjs';
import { API_PATH } from './hvnhconst';
import { TblRackRate } from '../model/TblRackRate';
import { GroupResRequest } from '../model/groupResRequest';
import { TblReservations } from '../model/TblReservations';
import { Router } from '@angular/router';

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
export class GroupReservationsService {
  private baseURL = API_PATH + '/groupReservation/';

  constructor(private http: HttpClient, private router: Router) { }

  // Tìm kiếm theo ID
  findById(id: number, lock: boolean = true): Observable<any> {
    return this.http.get<any>(`${this.baseURL}find?id=${id}&lock=${lock}`, httpOptions).pipe(
      catchError((error) => {
        return of(null); // Trả về Observable null để không làm subscribe bị lỗi
      })
    );
  }

  unlockReservation(id: number): Observable<any> {
    return this.http.put<any>(`${this.baseURL}unlock?resCode=${id}`, {}, httpOptions);
  }
  systemConfig(): Observable<any> {
    return this.http.get<any>(`${this.baseURL}systemConfig`, httpOptions);
  }
  availableDate(
    arrivalDate: Date,
    departureDate: Date,
    resCode: String,
    roomNew: any,
    roomOld: any
  ): Observable<any> {
    const request = {
      arrivalDate: this.formatDateToDDMMYYYY(arrivalDate),
      departureDate: this.formatDateToDDMMYYYY(departureDate),
      resCode: resCode,
      roomNew: roomNew,
      roomOld: roomOld,
    };
    return this.http.put<any>(
      `${this.baseURL}availableDate`,
      request,
      httpOptions
    );
  }
  getAvailableRooms(
    arrivalDate: String,
    departureDate: String,
    resCode: Number
  ): Observable<any> {
    const reservationRequest = {
      arrivalDate: arrivalDate,
      departureDate: departureDate,
      resCode: resCode,
    };
    return this.http.put<any>(
      `${this.baseURL}available`,
      reservationRequest,
      httpOptions
    );
  }

  // Định dạng ngày theo "dd-MMM-yy"
  private formatDateToDDMMYYYY(date: Date): string {
    if (!date) return '';
    const d = new Date(date);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  }

  getMaxResCode(): Observable<any> {
    return this.http.get<any>(this.baseURL + 'max-rescode', httpOptions);
  }
  getAllRoomCost(): Observable<any> {
    return this.http.get<any>(this.baseURL + 'cost', httpOptions);
  }
  getAllRoomOfGroupReservation(resCode: number): Observable<any> {
    return this.http.get<any>(
      `${this.baseURL}rackRate?id=${resCode}`,
      httpOptions
    );
  }
  searchGroups(request: any): Observable<any> {
    return this.http.put<any>(
      `${this.baseURL}searchGroups`,
      request,
      httpOptions
    );
  }
  getDeposit(resCode: number): Observable<any> {
    return this.http.get<any>(
      `${this.baseURL}getDeposit?id=${resCode}`,
      httpOptions
    );
  }
  saveRackRates(rackRates: TblRackRate[]): Observable<TblRackRate[]> {
    return this.http.put<TblRackRate[]>(
      `${this.baseURL}save`,
      rackRates,
      httpOptions
    );
  }
  deleteLinkGuest(id: number): Observable<any> {
    return this.http.get<any>(`${this.baseURL}deletelg?id=${id}`, httpOptions);
  }
  createOrUpdateGroupReservation(
    addGroupResRequest: {
      groupResRequest: GroupResRequest;
      reservationRequests: Array<TblReservations>;
      // rackRateRequest: Array<TblRackRate>;
    },
    isUpdate: boolean
  ): Observable<any> {
    const url = this.baseURL + (isUpdate ? 'updateGroupRes' : 'addGroupRes');
    return this.http.put(url, addGroupResRequest, httpOptions);
  }
  getAccountPaymentByGroup(groupResId: number): Observable<any> {
    return this.http.get<any>(
      `${this.baseURL}group-account-payment?groupResId=${groupResId}`,
      httpOptions
    );
  }

  deleteGroupReservation(groupResId: number): Observable<any> {
    const url = `${this.baseURL}delete/${groupResId}`;
    return this.http.delete<any>(url, httpOptions);
  }
}
