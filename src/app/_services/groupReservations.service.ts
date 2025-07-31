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

  constructor(private http: HttpClient, private router: Router) {}

  // Tìm kiếm theo ID
  findById(id: number): Observable<any> {
    return this.http.get<any>(`${this.baseURL}find?id=${id}`, httpOptions).pipe(
      catchError((error) => {
        return of(null); // Trả về Observable null để không làm subscribe bị lỗi
      })
    );
  }
  availableDate(
    arrivalDate: Date,
    departureDate: Date,
    roomNew: any,
    roomOld: any
  ): Observable<any> {
    const request = {
      arrivalDate: this.formatDateToDDMMMYY(arrivalDate),
      departureDate: this.formatDateToDDMMMYY(departureDate),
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
    arrivalDate: Date,
    departureDate: Date,
    resCode: Number
  ): Observable<any> {
    const reservationRequest = {
      arrivalDate: this.formatDateToDDMMMYY(arrivalDate),
      departureDate: this.formatDateToDDMMMYY(departureDate),
      resCode: resCode,
    };
    return this.http.put<any>(
      `${this.baseURL}available`,
      reservationRequest,
      httpOptions
    );
  }

  // Định dạng ngày theo "dd-MMM-yy"
  private formatDateToDDMMMYY(date: Date): string {
    const options = {
      year: '2-digit',
      month: 'short',
      day: '2-digit',
    } as const;
    return date
      .toLocaleDateString('en-GB', options) // Định dạng chuẩn Anh (dd-MMM-yy)
      .replace(/ /g, '-') // Thay khoảng trắng bằng gạch ngang
      .toUpperCase(); // Chuyển toàn bộ thành chữ hoa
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
}
