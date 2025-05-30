import { TblGuests } from "./tblGuests";
import { TblLinkGuests } from "./tblLinkGuests";
import { TblReservations } from "./TblReservations";

export interface ReservationInfoDTO {
  reservation: TblReservations;
  linkGuests: TblLinkGuests[];
  guests: TblGuests[];
}
