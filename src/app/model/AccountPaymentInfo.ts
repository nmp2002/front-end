import { TblDepositPayment } from "./TblDepositPayment";
import { TblGuestPackage } from "./TblGuestPackage";
import { TblGuests } from "./tblGuests";
import { TblLinkGuests } from "./tblLinkGuests";
import { TblLinkPayment } from "./TblLinkPayment";
import { TblRackRate } from "./TblRackRate";
import { TblReservations } from "./TblReservations";
import { TblRooms } from "./tblRooms";


export interface AccountPaymentInfo {
  reservation: TblReservations;
  linkGuests: TblLinkGuests[];
  guests: TblGuests[];
  room: TblRooms;
  packages:TblGuestPackage[];
  rackrate:TblRackRate[];
  deposit: TblDepositPayment[];
  link: TblLinkPayment;
  
}
