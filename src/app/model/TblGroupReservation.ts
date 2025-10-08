export class TblGroupReservation {
  // NUMBER(12,0)
  id?: number;
  resCode?: number;

  // VARCHAR2
  groupCode?: string;
  confirmNum?: string;
  note?: string;
  status?: string; // 1 ký tự

  // NUMBER(12,0)
  groupId?: number;
  guestTypeId?: number;

  // DATE
  fromDate?: Date | string;
  toDate?: Date | string;
  arrivalDate?: Date | string;
  departureDate?: Date | string;

  // NUMBER(12,0)
  arrivalTime?: number;
  departureTime?: number;

  // NUMBER(3,0)
  nights?: number;
  rooms?: number;
  adults?: number;
  children?: number;
  extraBedQty?: number;
  extraPersonQty?: number;

  // FLOAT/NUMBER
  extraBedPrice?: number;
  extras?: number;
  extraPersonPrice?: number;
  extrasPerson?: number;
  nightRate?: number;
  totalRate?: number;
  subTotal?: number;
  tax?: number;
  taxTotal?: number;
  depositPaid?: number;
  totalDue?: number;
  commission?: number;
  credit?: number;
  balanceDue?: number;
  discount?: number;        // NUMBER(12,0)
  discountAmount?: number;  // NUMBER(12,2)

  // NUMBER ids
  rateTypeId?: number;     // NUMBER(3,0)
  currencyId?: number;     // NUMBER(5,0)
  discountId?: number;     // NUMBER(5,0)
  vehicleRegisId?: number; // NUMBER(5,0)
  referralId?: number;     // NUMBER(5,0)
  bookerId?: number;       // NUMBER(12,0)
  bookingManagerId?: number; // NUMBER(5,0)
  bookingId?: number;        // NUMBER(12,0)
  marketSourceId?: number;   // NUMBER(5,0)
  bookingSourceId?: number;  // NUMBER(5,0)

  // Cờ 0/1
  isWait?: number;
  isDeleted?: number;
  isCancel?: number;
  isConfirmed?: number;
  tranferRoom?: number;
  tranferService?: number;
  vat?: number;
  service?: number;
  isEdit?: number;      // NUMBER(5,0) theo schema
  hiddenRate?: number;
  showName?: number;
  lateCheckOut?: number;
  earlyCheckIn?: number;
  isBreakfast?: number;


}