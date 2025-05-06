import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { API_PATH } from './hvnhconst';
import { TblRackRate } from '../model/TblRackRate';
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
  private baseURL = API_PATH + '/reservations/';

  constructor(private http: HttpClient) {}

  // Tìm kiếm theo ID
  findById(id: number): Observable<any> {
    return this.http.get<any>(
      `${this.baseURL}getreservations?id=${id}`,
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

  saveRackRates(rackRates: TblRackRate[]): Observable<TblRackRate[]> {
    return this.http.put<TblRackRate[]>(
      `${this.baseURL}save`,
      rackRates,
      httpOptions
    );
  }
  createOrUpdateGroupReservation(
    addGroupResRequest: {
      groupResRequest: {
        resCode?: string;
        groupCode?: number;
        groupId?: number;
        guestTypeId?: number;
        fromDate?: string;
        toDate?: string;
        arrivalDate?: string;
        departureDate?: string;
        arrivalTime?: number;
        departureTime?: number;
        nights?: number;
        status?: string;
        rooms?: number;
        adults?: number;
        children?: number;
        extraBedQty?: number;
        extraBedPrice?: number;
        extras?: number;
        extraPersonQty?: number;
        extraPersonPrice?: number;
        extrasPerson?: number;
        rateTypeId?: number;
        nightRate?: number;
        totalRate?: number;
        currencyId?: number;
        discountId?: number;
        discount?: number;
        subTotal?: number;
        tax?: number;
        taxTotal?: number;
        depositPaid?: number;
        totalDue?: number;
        isWait?: boolean;
        isDeleted?: boolean;
        isCancel?: boolean;
        isConfirmed?: boolean;
        tranferRoom?: boolean;
        tranferService?: boolean;
        vehicleRegisId?: number;
        referralId?: number;
        bookerId?: number;
        commission?: number;
        credit?: number;
        balancedue?: number;
        note?: string;
        vat?: boolean;
        service?: boolean;
        bookingManagerId?: number;
        bookingId?: number;
        marketSourceId?: number;
        bookingSourceId?: number;
        isEdit?: boolean;
        hiddenRate?: boolean;
        showName?: boolean;
        lateCheckout?: boolean;
        earlyCheckin?: boolean;
        isBreakfast?: boolean;
        confirmNum?: string;
      };
      reservationRequests: Array<{}>;
      // rackRateRequest: Array<{
      //   id?: number;
      //   resid?: number;
      //   roomId?: number;
      //   roomNo?: number;
      //   status?: number;
      //   nightDate?: string;
      //   arrivalTime?: number;
      //   nightRate?: number;
      //   extraPersonQty?: number;
      //   extraPersonPrice?: number;
      //   extrasPerson?: number;
      //   extraBedQty?: number;
      //   extraBedPrice?: number;
      //   extras?: number;
      //   currencyId?: number;
      //   paid?: number;
      //   discount?: number;
      //   blankDue?: number;
      //   description?: string;
      //   vat?: number;
      //   service?: number;
      //   tranToId?: number;
      //   invoiceId?: number;
      //   rateTypeId?: number;
      // }>;
    },
    isUpdate: boolean
  ): Observable<any> {
    const url = this.baseURL + (isUpdate ? 'updateGroupRes' : 'addGroupRes');
    return this.http.put(url, addGroupResRequest, httpOptions);
  }
  // Lấy danh sách thành phố
}
