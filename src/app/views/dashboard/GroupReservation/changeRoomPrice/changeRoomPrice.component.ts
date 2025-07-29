import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnInit,
  ViewEncapsulation,
} from '@angular/core';
import { ReservationsService } from 'src/app/_services/reservations.service';
@Component({
  selector: 'change-room-price',
  templateUrl: './changeRoomPrice.component.html',
  styleUrls: ['./changeRoomPrice.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class ChangeRoomPriceComponent implements OnInit {
  @Input() isOpenChangePrice: boolean = false;
  @Input() dataSource: any[] = [];
  @Input() roomPriceData: any;
  @Input() dataRoomArea: any[] = [];
  @Output() isOpenChangePriceChange = new EventEmitter<boolean>();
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
  constructor(private reservationsService: ReservationsService) {}

  ngOnInit(): void {}
  ngOnChanges() {
    this.startDay = this.roomPriceData.arrivalDate;
    this.nightsOfApi = this.roomPriceData.nights;
  }

  selectedRowKeys: string[] = []; // chứa các roomCode đã chọn
  selectedRooms: any[] = []; // chứa object đầy đủ đã chọn

  onRowClick(e: any): void {
    const clickedColumn = e.column;
    if (clickedColumn && clickedColumn.dataField === 'view') {
      e.handled = true;
      // this.handleActionColumnClick(e.data);
      return;
    }
    const rowKey = e.key;
    const rowData = e.data;
    const index = this.selectedRowKeys.indexOf(rowKey);
    if (index === -1) {
      this.selectedRowKeys.push(rowKey);
      this.selectedRooms.push(rowData);
    } else {
      this.selectedRowKeys.splice(index, 1);
      this.selectedRooms = this.selectedRooms.filter(
        (room) => room.roomCode !== rowKey
      );
    }
    this.selectedRowKeys = [...this.selectedRowKeys];
    this.selectedRooms = [...this.selectedRooms];
  }

  // Hàm xử lý khi click vào cột action
  handleActionColumnClick(rowData: any) {
    // console.log('Action column clicked for row:', rowData);
    this.openDetailDialog(rowData.data);
  }

  // Hàm mở dialog chi tiết (ví dụ)
  openDetailDialog(rowData: any) {
    this.reservationsService
      .getRackRateOfReservation(rowData.resCode)
      .subscribe((data) => {
        if (data && data.length > 0) {
          this.rackRateData = data;
          this.arrivalDate = new Date(rowData.arrivalDate);
          this.departureDate = new Date(rowData.departureDate);
          this.noAdults = rowData.noAdults;
          this.noChildren = rowData.noChildren;
          this.roomCode = rowData.roomCode;
          this.rateTypeId = rowData.rateTypeId;
          this.nightRate = rowData.nightRate;
          this.firstName = rowData.firstName;
          this.resCode = rowData.resCode;
          // console.log(rowData.arrivalDate, rowData.arrivalDate);
          this.popupRackRate = true;
        }
      });
  }
  closeRackRateDialog() {
    this.popupRackRate = false;
  }
  closePopup() {
    this.isOpenChangePrice = false;
    this.isOpenChangePriceChange.emit(this.isOpenChangePrice);
  }
  updateRoomPrice() {
    if (this.newNightRate > 0 && this.selectedRooms.length > 0) {
      this.reservationsService
        .roomChargeRequest(
          this.startDay,
          this.nightsOfApi,
          this.newNightRate,
          this.selectedRooms
        )
        .subscribe(
          (response) => {
            this.noti = response.message;
          },
          (error) => {
            // console.error('Error updating room charge:', error);
          }
        );
    }
  }
}
