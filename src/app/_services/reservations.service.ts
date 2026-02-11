import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { catchError, Observable, Subject } from 'rxjs';
import { API_PATH } from '../_services/hvnhconst';
import { TblMarketSource } from '../model/TblMarketSource';
import { TblGuestType } from '../model/TblGuestType';
import { TblBorderGate } from '../model/TblBorderGate';
import { TblNationality } from '../model/TblNationality';
import { TblRooms } from '../model/tblRooms';
import { TblReservations } from '../model/TblReservations';
import { TblPaymentOptions } from '../model/TblPaymentOptions';
import { TblCreditCard } from '../model/TblCreditCard';
import { TblRateType } from '../model/TblRateType';
import { TblDiscounts } from '../model/tblDiscounts';
import { TblRackRate } from '../model/TblRackRate';
import { TblBookingSource } from '../model/TblBookingSource';
import { TblRegion } from '../model/TblRegion';
import { TblCompanies } from '../model/TblCompanies';
import { TblVisaOffice } from '../model/TblVisaOffice';
import { TblVisaType } from '../model/TblVisaType';
import { TblGuests } from '../model/tblGuests';
import { ReservationInfoDTO } from '../model/ReservationInfoDTO';
import { TblRoomArea } from '../model/TblRoomArea';
import { TblRoomTypes } from '../model/TblRoomTypes';
import { TblCurrency } from '../model/TblCurrency';
import { AccountPaymentInfo } from '../model/AccountPaymentInfo';
import { TblGuestInvoice } from '../model/TblGuestInvoice';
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
  private baseURL = API_PATH + '/reservations/';

  constructor(private http: HttpClient) { }

  // Lấy chi tiết reservation theo reservation ID (DB id)
  getReservationById(id: number): Observable<ReservationInfoDTO> {
    return this.http.get<ReservationInfoDTO>(
      `${this.baseURL}by-id/${id}`,
      httpOptions
    );
  }

  // Tìm kiếm theo ID
  findById(id: number): Observable<any> {
    // Prefer true reservation-id endpoint if backend supports it.
    // Fallback to legacy resCode-based endpoint for compatibility.
    return this.http
      .get<any>(`${this.baseURL}by-id/${id}`, httpOptions)
      .pipe(
        catchError(() =>
          this.http.get<any>(
            `${this.baseURL}getrescode?resCode=${id}`,
            httpOptions
          )
        )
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

  //search guest
  searchGuests(model: any): Observable<TblGuests[]> {
    return this.http.put<any>(
      `${this.baseURL}searchGuests`,
      model,
      httpOptions
    );
  }

  // Lấy danh sách reservations theo arrivalDate và departureDate (POST - Existing)
  getReservationByArrivalDeparture(
    arrivalDate: Date,
    departureDate: Date
  ): Observable<any> {
    console.log('Arrival Date (raw):', arrivalDate);
    console.log('Departure Date (raw):', departureDate);

    // Định dạng ngày trước khi gửi request
    const reservationRequest = {
      arrivalDate: this.formatDateToDDMMMYY(arrivalDate),
      departureDate: this.formatDateToDDMMMYY(departureDate),
    };

    console.log('Formatted Reservation Request:', reservationRequest);

    return this.http.post<any>(
      `${this.baseURL}getReservations`,
      reservationRequest,
      httpOptions
    );
  }

  // New method for Pagination/Lazy Loading (GET params)
  getReservationByDateRange(
    fromDate: Date,
    toDate: Date
  ): Observable<ReservationInfoDTO[]> {
    const fromStr = this.formatDateToDDMMMYY(fromDate);
    const toStr = this.formatDateToDDMMMYY(toDate);
    return this.http.get<ReservationInfoDTO[]>(
      `${this.baseURL}getReservations?fromDate=${fromStr}&toDate=${toStr}`,
      httpOptions
    );
  }

  getReservationByRoomId(roomId: number): Observable<any> {
    return this.http.get<any>(
      this.baseURL + 'getReservationsByRoomId?roomId=' + roomId,
      httpOptions
    );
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
  createOrUpdateReservation(
    addReservationRequest: {
      reservationRequest: {
        id?: number;
        resCode: string;
        guestId: number;
        guestTypeId?: number;
        groupId?: number;
        roomId: number;
        roomNo?: number;
        status?: number;
        fromDate?: string;
        toDate?: string;
        arrivalDate?: string;
        departureDate?: string;
        arrivalTime?: number;
        departureTime?: number;
        nights?: number;
        noAdults?: number;
        noChildren?: number;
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
        rateId?: number;
        discountId?: number;
        discount?: number;
        discountAmount?: number;
        tax?: number;
        taxTotal?: number;
        depositPaid?: number;
        totalDue?: number;
        credit?: number;
        blankDue?: number;
        isLockMove?: string;
        isWait?: string;
        isCancel?: string;
        isDelete?: string;
        isConfirmed?: string;
        earlyCheckIn?: string;
        note?: string;
        vehicleRegisId?: number;
        referralId?: number;
        bookerId?: number;
        commission?: number;
        locked?: string;
        vat?: number;
        service?: number;
        tranToId?: number;
        groupResId?: number;
        bookingManagerId?: number;
        dateCreate?: string;
        bookingId?: number;
        moveFromId?: number;
        business?: number;
        tourist?: number;
        hArrivalDate?: string;
        hArrivalTime?: number;
        hDepartureDate?: string;
        hDepartureTime?: number;
        hNote?: string;
        companyId?: number;
        marketSourceId?: number;
        bookingSourceId?: number;
        consign?: number;
        isEdit?: number;
        isChecked?: number;
        dateChecked?: string;
        timeChecked?: number;
        overStay?: string;
        underStay?: string;
        exDepartureDate?: string;
        noBreakfast?: number;
        hiddenRate?: number;
        showName?: number;
        lateCheckout?: number;
        isRatePerHours?: number;
        isBreakfast?: number;
        confirmNum?: string;
        externalFolioNumber?: string;
        shareNum?: number;
        folioSubNum?: string;
        checkInDate?: string;
        checkInTime?: number;
        checkInId?: number;
        checkOutDate?: string;
        checkOutTime?: number;
        checkOutId?: number;
        createdId?: number;
        createdDate?: string;
        createdTime?: number;
        updatedId?: number;
        updatedDate?: string;
        updatedTime?: number;
        cancelId?: number;
        cancelCharge?: number;
        cancelDate?: string;
        cancelTime?: number;
        cancelNote?: string;
        deleteId?: number;
        deleteDate?: string;
        deleteTime?: number;
        deleteNote?: string;
        isSmoker?: string;
        isNoShow?: string;
        isHouseUse?: string;
        isComplimentary?: string;
        isRoomChargeToGroup?: string;
        isPackageToGroup?: string;
        isUpdateExRateAtCI?: string;
        isNoPost?: string;
        arrivalAirDate?: string;
        arrivalAirTime?: number;
        arrivalAirCode?: string;
        arrivalAirFlight?: string;
        departureAirDate?: string;
        departureAirTime?: number;
        departureAirCode?: string;
        departureAirFlight?: string;
      };
      linkPaymentRequest: {
        id?: number;
        datePayment?: string;
        timePayment?: number;
        linkId?: number;
        paymentId?: number;
        cashierId?: number;
        guestId?: number;
        companyId?: number;
        creditCardId?: number;
        deptorId?: number;
        cardNumber?: string;
        expiredDate?: string;
        cvv?: string;
        amount: number;
        exchangeRate?: number;
        currencyId: number;
        note?: string;
      };
      guestRequest: Array<{
        id?: number;
        titleId?: number;
        firstName: string;
        lastName: string;
        vietnamName?: string;
        vietnam?: string;
        gender?: number;
        companyId?: number;
        postal?: string;
        identifyNo?: string;
        identifyDate?: string;
        identifyRegionId?: number;
        address?: string;
        address1?: string;
        address2?: string;
        address3?: string;
        address4?: string;
        nationalityId?: number;
        countryId?: number;
        regionId?: number;
        birthday?: string;
        exactBirthday?: string;
        visaNo?: string;
        job?: string;
        state?: string;
        postcode?: string;
        phone?: string;
        mobile?: string;
        fax?: string;
        mail?: string;
        website?: string;
        guestTypeId?: number;
        languageId?: number;
        personType?: string;
        note?: string;
        identifyTypeId?: number;
        ethnicId?: number;
        religionId?: number;
        residenceCard?: string;
        profilePic?: any;
        identifyPic?: any;
        createdId?: number;
        createdDate?: string;
        createdTime?: number;
        updatedId?: number;
        updatedDate?: string;
        updatedTime?: number;
        active?: string;
        isContact?: string;
        isHistory?: string;
      }>;

      linkGuestRequest: Array<{
        id?: number;
        guestId: number;
        resId: number;
        status?: number;
        fromDate?: string;
        toDate?: string;
        arrivalDate?: string;
        departureDate?: string;
        nights?: number;
        arrivalTime?: number;
        departureTime?: number;
        personType?: string;
        manager?: number;
        countryEnterDate?: string;
        borderGateId?: number;
        xncNo?: string;
        inVietnamToDate?: string;
        topA18?: string;
        bookingId?: number;
        roomTypeId?: number;
        roomDescriptionId?: number;
        rateId?: number;
        nightRate?: number;
        extraBed?: number;
        currencyId?: number;
        orders?: number;
        visaNo?: string;
        visaFromDate?: string;
        visaToDate?: string;
        visaOfficeId?: number;
        visaTypeId?: number;
        visaFree?: number;
        purposeOfEntryId?: number;
        extraBedPrice?: number;
        extraBedQty?: number;
        extrasPerson?: number;
        extraPersonQty?: number;
        extraPersonPrice?: number;
        linkBookingId?: number;
        folioNum?: string;
        rowIndex?: number;
      }>;
      rackRateRequest: Array<{
        id?: number;
        resid?: number;
        roomId?: number;
        roomNo?: number;
        status?: number;
        nightDate?: string;
        arrivalTime?: number;
        nightRate?: number;
        extraPersonQty?: number;
        extraPersonPrice?: number;
        extrasPerson?: number;
        extraBedQty?: number;
        extraBedPrice?: number;
        extras?: number;
        currencyId?: number;
        paid?: number;
        discount?: number;
        blankDue?: number;
        description?: string;
        vat?: number;
        service?: number;
        tranToId?: number;
        invoiceId?: number;
        rateTypeId?: number;
      }>;
    },
    isUpdate: boolean
  ): Observable<any> {
    const url =
      this.baseURL + (isUpdate ? 'updateReservation' : 'addReservation');
    return this.http.put(url, addReservationRequest, httpOptions);
  }

  // Backend: PUT /reservations/transferRoom
  // Body uses AddReservationRequest; backend currently relies on reservationRequest.moveFromId + reservationRequest.roomId
  transferRoom(addReservationRequest: {
    reservationRequest: {
      moveFromId: number;
      roomId: number;
      rateTypeId?: number;
      note?: string;
      arrivalDate?: string;
      departureDate?: string;
    };
  }): Observable<any> {
    return this.http.put<any>(`${this.baseURL}transferRoom`, addReservationRequest, httpOptions);
  }
  // Lấy danh sách thành phố
  getMarketSource(): Observable<TblMarketSource[]> {
    return this.http.get<TblMarketSource[]>(
      this.baseURL + 'getMarketSource',
      httpOptions
    );
  }
  getByResCode(resCode: number): Observable<TblReservations[]> {
    return this.http.get<TblReservations[]>(
      this.baseURL + 'getByResCode?resCode=' + resCode,
      httpOptions
    );
  }
  getGuestType(): Observable<TblGuestType[]> {
    return this.http.get<TblGuestType[]>(
      this.baseURL + 'getGuestType',
      httpOptions
    );
  }
  getBorderGate(): Observable<TblBorderGate[]> {
    return this.http.get<TblBorderGate[]>(
      this.baseURL + 'getBorderGate',
      httpOptions
    );
  }
  getBookingSource(): Observable<TblBookingSource[]> {
    return this.http.get<TblBookingSource[]>(
      this.baseURL + 'getBookingSource',
      httpOptions
    );
  }
  getVisaOffice(): Observable<TblVisaOffice[]> {
    return this.http.get<TblVisaOffice[]>(
      this.baseURL + 'getVisaOffice',
      httpOptions
    );
  }
  getVisaType(): Observable<TblVisaType[]> {
    return this.http.get<TblVisaType[]>(
      this.baseURL + 'getVisaType',
      httpOptions
    );
  }
  getNationality(): Observable<TblNationality[]> {
    return this.http.get<TblNationality[]>(
      this.baseURL + 'getNationality',
      httpOptions
    );
  }
  getPayment(): Observable<TblPaymentOptions[]> {
    return this.http.get<TblPaymentOptions[]>(
      this.baseURL + 'getPaymentOptions',
      httpOptions
    );
  }
  getRoomArea(): Observable<TblRoomArea[]> {
    return this.http.get<TblRoomArea[]>(
      this.baseURL + 'getRoomArea',
      httpOptions
    );
  }
  getRoomType(): Observable<TblRoomTypes[]> {
    return this.http.get<TblRoomTypes[]>(
      this.baseURL + 'getRoomTypes',
      httpOptions
    );
  }
  getCredit(): Observable<TblCreditCard[]> {
    return this.http.get<TblCreditCard[]>(
      this.baseURL + 'getCreditCard',
      httpOptions
    );
  }
  getRateType(): Observable<TblRateType[]> {
    return this.http.get<TblRateType[]>(
      this.baseURL + 'getRateType',
      httpOptions
    );
  }
  getDiscount(): Observable<TblDiscounts[]> {
    return this.http.get<TblDiscounts[]>(
      this.baseURL + 'getDiscount',
      httpOptions
    );
  }
  getCurrency(): Observable<TblCurrency[]> {
    return this.http.get<TblCurrency[]>(
      this.baseURL + 'getCurrency',
      httpOptions
    );
  }
  getCompanies(): Observable<TblCompanies[]> {
    return this.http.get<TblCompanies[]>(
      this.baseURL + 'getCompanies',
      httpOptions
    );
  }
  getAllReservation(): Observable<ReservationInfoDTO[]> {
    return this.http.get<ReservationInfoDTO[]>(
      this.baseURL + 'getAll',
      httpOptions
    );
  }
  getAllReservationWithPackage(): Observable<ReservationInfoDTO[]> {
    return this.http.get<ReservationInfoDTO[]>(
      this.baseURL + 'getAllResPackage',
      httpOptions
    );
  }
  getRegion(nationalityId: number): Observable<TblRegion[]> {
    return this.http.get<TblRegion[]>(
      `${this.baseURL}getRegion?nationalityId=${nationalityId}`,
      httpOptions
    );
  }
  getByIdentifyNo(identifyNo: string): Observable<TblGuests[]> {
    return this.http.get<TblGuests[]>(
      `${this.baseURL}getByIdentifyNo?identifyNo=${identifyNo}`,
      httpOptions
    );
  }
  private newEventCreatedSubject = new Subject<any>();
  newEventCreated$ = this.newEventCreatedSubject.asObservable();

  emitNewEventCreated(event: any): void {
    this.newEventCreatedSubject.next(event);
  }
  getRoomsAvailable(
    arrivalDate: Date,
    departureDate: Date
  ): Observable<TblRooms[]> {
    // Chuyển đổi ngày về định dạng DD-MMM-YY
    const formattedArrivalDate = this.formatDateToDDMMMYY(arrivalDate);
    const formattedDepartureDate = this.formatDateToDDMMMYY(departureDate);
    return this.http.get<TblRooms[]>(`${this.baseURL}available`, {
      params: {
        arrivalDate: formattedArrivalDate,
        departureDate: formattedDepartureDate,
      },
      ...httpOptions,
    });
  }
  checkRoomAvailableForUpdate(
    roomId: number,
    arrivalDate: Date,
    departureDate: Date,
    resCode: number
  ): Observable<boolean> {
    const formattedArrivalDate = this.formatDateToDDMMMYY(arrivalDate);
    const formattedDepartureDate = this.formatDateToDDMMMYY(departureDate);

    return this.http.get<boolean>(`${this.baseURL}check-room-available`, {
      params: {
        roomId: roomId.toString(),
        arrivalDate: formattedArrivalDate,
        departureDate: formattedDepartureDate,
        resCode: resCode.toString(),
      },
      ...httpOptions,
    });
  }

  // 🔹 API lấy thông tin giá phòng theo roomId, arrivalDate, rateTypeId
  getRoomDetails(
    roomId: number,
    arrivalDate: string,
    rateTypeId?: number
  ): Observable<any> {
    let url = `${this.baseURL}cost?roomId=${roomId}&arrivalDate=${arrivalDate}`;

    if (rateTypeId) {
      url += `&rateTypeId=${rateTypeId}`;
    }

    return this.http.get<any>(url, httpOptions);
  }

  getReservationWithGuests(resCode: number): Observable<any> {
    return this.http.get<any>(
      `${this.baseURL}getrescode?resCode=${resCode}`,
      httpOptions
    );
  }
  getRackRateOfReservation(resCode: number): Observable<any> {
    return this.http.get<any>(
      `${this.baseURL}rackRateReservation?resCode=${resCode}`,
      httpOptions
    );
  }
  updateRackRates(requestList: TblRackRate[]): Observable<TblRackRate[]> {
    return this.http.put<TblRackRate[]>(
      `${this.baseURL}update`,
      requestList,
      httpOptions
    );
  }
  updateRackRatesPrice(
    groupResId: number,
    rackRates: TblRackRate[],
    resCode: number,
    nightRate: any
  ): Observable<any> {
    const rackRateRequest = {
      groupResId: groupResId,
      rackRates: rackRates,
      resCode: resCode,
      nightRate: nightRate,
    };
    return this.http.put<TblRackRate[]>(
      `${this.baseURL}updateRackRate`,
      rackRateRequest,
      httpOptions
    );
  }
  updateReservationDates(
    resCode: number,
    arrivalDate: Date,
    departureDate: Date
  ): Observable<any> {
    const formattedArrivalDate = this.formatDateToDDMMMYY(arrivalDate);
    const formattedDepartureDate = this.formatDateToDDMMMYY(departureDate);

    return this.http.put<any>(
      `${this.baseURL}update-dates`,
      {},
      {
        params: {
          resCode: resCode.toString(),
          arrivalDate: formattedArrivalDate,
          departureDate: formattedDepartureDate,
        },
        ...httpOptions,
      }
    );
  }
  // Backend: GET /reservations/getAccountPayment?id=...
  // Legacy fallback: some deployments used resId or resCode.
  getAccountPayment(id: number): Observable<AccountPaymentInfo> {
    return this.http
      .get<AccountPaymentInfo>(`${this.baseURL}getAccountPayment?id=${id}`, httpOptions)
      .pipe(
        catchError(() =>
          this.http.get<AccountPaymentInfo>(
            `${this.baseURL}getAccountPayment?resId=${id}`,
            httpOptions
          )
        ),
        catchError(() =>
          this.http.get<AccountPaymentInfo>(
            `${this.baseURL}getAccountPayment?resCode=${id}`,
            httpOptions
          )
        )
      );
  }

  // Convenience alias used by some components.
  getAccountPaymentById(reservationId: number): Observable<AccountPaymentInfo> {
    return this.getAccountPayment(reservationId);
  }
  searchGuestInvoice(model: any): Observable<TblGuestInvoice[]> {
    const url = this.baseURL + 'searchCashier';
    return this.http.post<TblGuestInvoice[]>(url, model, httpOptions);
  }

  roomChargeRequest(
    resCode: number,
    startDay: Date,
    nights: number,
    nightRate: number,
    reserList: Array<any>,
    currency: string
  ): Observable<any> {
    const request = {
      resCode: resCode,
      startDay: startDay,
      nights: nights,
      nightRate: nightRate,
      reserList: reserList,
      currency: currency,
    };
    return this.http.put<any>(`${this.baseURL}roomPrice`, request, httpOptions);
  }
  getMaxInvoice(): Observable<any> {
    console.log('URL gọi đến:', this.baseURL + 'max-invoice');
    return this.http.get<any>(this.baseURL + 'max-invoice', httpOptions);
  }

  // Checkout reservation: POST /reservations/checkout/reservation?resId=..&roomId=..
  checkoutReservation(resId: number, roomId: number): Observable<any> {
    const url = `${this.baseURL}checkout/reservation`;
    return this.http.post<any>(
      url,
      {},
      {
        params: {
          resId: String(resId),
          roomId: String(roomId),
        },
        ...httpOptions,
      }
    );
  }

  // Restore check-in: PUT /reservations/restore-checkin?resCode=..
  restoreCheckIn(resCode: number): Observable<any> {
    const url = `${this.baseURL}restore-checkin`;
    return this.http.put<any>(
      url,
      {},
      {
        params: {
          resCode: String(resCode),
        },
        ...httpOptions,
      }
    );
  }

  // Unlock reservation for edit: POST /reservations/unlock?resCode=..
  unlockReservation(resCode: number): Observable<any> {
    const url = `${this.baseURL}unlock`;
    return this.http.post<any>(
      url,
      {},
      {
        params: {
          resCode: String(resCode),
        },
        ...httpOptions,
      }
    );
  }

  // Delete reservation: DELETE /reservations/delete/{resCode}
  deleteReservation(resCode: number): Observable<any> {
    const url = `${this.baseURL}delete/${resCode}`;
    return this.http.delete<any>(url, httpOptions);
  }
}
