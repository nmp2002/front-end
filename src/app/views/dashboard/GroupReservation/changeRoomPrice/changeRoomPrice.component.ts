import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnInit,
  ViewEncapsulation,
  ChangeDetectorRef,
} from '@angular/core';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { parse } from 'date-fns';
import { GroupReservationsService } from 'src/app/_services/groupReservations.service';
@Component({
  selector: 'change-room-price',
  templateUrl: './changeRoomPrice.component.html',
  styleUrls: ['./changeRoomPrice.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class ChangeRoomPriceComponent implements OnInit {
  @Input() isOpenChangePrice: boolean = false;
  @Input() roomPriceData: any;
  @Input() khoiTao: () => void;
  @Output() isOpenChangePriceChange = new EventEmitter<boolean>();
  @Output() roomPriceDataChange = new EventEmitter<any>();
  roomTypes: any[] = [];
  popupRackRate: boolean = false;
  rackRateData: any[] = [];
  arrivalDate: Date;
  departureDate: Date;
  firstName: string = '';
  nightRate: number = 0;
  nights: number = 0;
  roomCode: string = '';
  noAdults: number = 0;
  noChildren: number = 0;
  rateTypeId: number = 0;
  id: number = 0;
  resCode: number = 0;
  newNightRate: number = 0;
  noti: string = '';
  startDay: Date;
  nightsOfApi: number = 0;
  currencyId: number = 0;
  constructor(
    private reservationsService: ReservationsService,
    private groupResService: GroupReservationsService,
    private cdr: ChangeDetectorRef // Injected
  ) { }

  ngOnInit(): void { }
  ngOnChanges() {
    this.startDay = this.roomPriceData?.arrivalDate;
    this.nightsOfApi = this.roomPriceData?.nights;
    if (this.roomPriceData?.id && this.roomPriceData?.resCode) {
      this.getAllRoomOfGroup();
    }
  }

  selectedRowKeys: string[] = []; // chứa các roomCode đã chọn
  selectedRooms: any[] = []; // chứa object đầy đủ đã chọn

  onRowSelected(event: any) {
    this.selectedRooms = event.selectedRowsData || [];
  }
  selectedRoomTypeId: string = 'All';
  filteredRoomsData: any[] = [];

  filterByRoomType() {
    if (!this.selectedRoomTypeId || this.selectedRoomTypeId === 'All') {
      this.filteredRoomsData = [...(this.roomPriceData?.roomsData || [])]; // hiển thị tất cả
    } else {
      this.filteredRoomsData = (this.roomPriceData?.roomsData || []).filter(
        (room: any) => room.roomTypeCode === this.selectedRoomTypeId
      );
    }
  }
  getAllRoomOfGroup = () => {
    // console.log('lấy dữ liệu mới nè');
    this.groupResService
      .getAllRoomOfGroupReservation(this.roomPriceData.id)
      .subscribe((rooms) => {
        if (this.roomPriceData) {
          this.roomPriceData.roomsData = rooms.rackrate;
          this.roomPriceData.roomTypes = rooms.roomTypes;
          this.filteredRoomsData = [...this.roomPriceData.roomsData];
          this.filterByRoomType();
          this.cdr.markForCheck(); // Update UI
        }
      });
  };
  // Hàm xử lý khi click vào cột action
  handleActionColumnClick(rowData: any) {
    // console.log('Action column clicked for row:', rowData);
    this.openDetailDialog(rowData.data);
  }

  // Hàm mở dialog chi tiết (ví dụ)
  openDetailDialog(rowData: any) {
    this.popupRackRate = false; // Reset first
    this.rackRateData = [];

    this.reservationsService
      .getRackRateOfReservation(rowData.id)
      .subscribe((data) => {
        if (data && data.length > 0) {
          this.rackRateData = data;
          this.arrivalDate = parse(
            rowData.arrivalDate,
            'dd/MM/yyyy',
            new Date()
          );
          this.departureDate = parse(
            rowData.departureDate,
            'dd/MM/yyyy',
            new Date()
          );
          this.noAdults = rowData.noAdults;
          this.noChildren = rowData.noChildren;
          this.roomCode = rowData.roomCode;
          this.rateTypeId = rowData.rateTypeId;
          this.nightRate = rowData.nightRate;
          this.firstName = rowData.firstName;
          this.resCode = rowData.resCode;
          this.popupRackRate = true;
          this.currencyId = data[0].currencyId ? data[0].currencyId : this.roomPriceData.currencyId;

          this.cdr.markForCheck(); // Update UI
        }
      });
  }
  closeRackRateDialog() {
    this.popupRackRate = false;
    this.khoiTao();
  }
  closePopup() {
    this.isOpenChangePrice = false;
    this.isOpenChangePriceChange.emit(this.isOpenChangePrice);
  }
  updateRoomPrice() {
    if (this.newNightRate > 0 && this.selectedRooms.length > 0) {
      this.reservationsService
        .roomChargeRequest(
          this.roomPriceData.id,
          this.startDay,
          this.nightsOfApi,
          this.newNightRate,
          this.selectedRooms,
          this.roomPriceData.currency
        )
        .subscribe(
          async (response) => {
            this.noti = response.message;
            this.selectedRowKeys = [];
            this.selectedRooms = [];
            this.khoiTao();
            this.getAllRoomOfGroup();
            this.filterByRoomType();
          },
          (error) => {
            // console.error('Error updating room charge:', error);
          }
        );
    }
  }
}
