import { TblGroup } from "./TblGroup";
import { TblGroupReservation } from "./TblGroupReservation";
import { TblGuestPackage } from "./TblGuestPackage";
import { TblGuests } from "./tblGuests";
import { TblLinkGuests } from "./tblLinkGuests";
import { TblReservations } from "./TblReservations";
import { TblRooms } from "./tblRooms";

export interface ReservationInfoDTO {
  reservation: TblReservations;
  linkGuests: TblLinkGuests[];
  guests: TblGuests[];
  room: TblRooms;
  packages:TblGuestPackage[];
  groupReservation:TblGroupReservation;
  group:TblGroup;
}
