import { Component, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { PackagesService } from 'src/app/_services/packages.service';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { RoomsService } from 'src/app/_services/rooms.service';
import { ReservationInfoDTO } from 'src/app/model/ReservationInfoDTO';
import { TblCurrency } from 'src/app/model/TblCurrency';
import { TblGuestPackage } from 'src/app/model/TblGuestPackage';
import { TblPackages } from 'src/app/model/tblPackages';
import { TblRooms } from 'src/app/model/tblRooms';
import { TblSourceCategory } from 'src/app/model/TblSourceCategory';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-folio-history',
  templateUrl: './folio-history.component.html',
  styleUrls: ['./folio-history.component.scss']
})
export class FolioHistoryComponent implements OnInit {

  form: FormGroup;
  isServicePopupVisible = false;
  selectedPackageData: any;
  selectedRowKeys: any[] = [];
  selectedRow: any = null;
  showFooterSummary = false;
  selectedRoomNo: number | null = null;
  selectedGuestName: string = '';
  reservations: ReservationInfoDTO[] = [];
  @ViewChild('customRowTemplate', { static: true }) customRowTemplate: any;
  rowTemplateName = 'dataRowTemplate';
  selectedRoom: number;
  selectedGuest: number;
  selectedDate: Date = new Date();
  totalAmount: number = 0;
  totalPaid = 0;
  totalRemain = 0;
  dataSourceCategory: { id: number | undefined; name: string | undefined }[] = [];
  dataCurrency: { id: number | undefined; code: string | undefined }[] = [];
  serviceCategories: any[] = [];
  rooms: TblRooms[] = [];
  folioData: TblGuestPackage[] = [];
  roomGuestList: { roomNo: number, guestName: string, status: string, id: number, resCode: string, key: string }[] = [];
  allPackages: TblPackages[] = [];
  selectedResCode: string | null = null;
  selectedRoomKey: string | null = null;

  constructor(private fb: FormBuilder, private route: ActivatedRoute, private packageService: PackagesService, private roomsService: RoomsService, private reservationsService: ReservationsService) { }

  ngOnInit(): void {
    // Lấy roomNo từ query params nếu có
    this.route.queryParams.subscribe(params => {
      if (params['roomNo']) {
        this.selectedRoomNo = Number(params['roomNo']);
      }
      this.loadSource();
      this.loadCurrency();
      this.loadReservations();
    });
  }
  get tongTien() {
    return this.folioData?.reduce((sum, x) => sum + (x.amount || 0), 0);
  }

  get daTra() {
    return this.folioData?.reduce((sum, x) => sum + (x.amount || 0), 0);
  }

  get conLai() {
    return this.tongTien - this.daTra;
  }

  loadCurrency(): void {
    this.reservationsService.getCurrency().subscribe(
      (data: TblCurrency[]) => {
        // 1. Map dữ liệu để hiển thị
        this.dataCurrency = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          code: source.code ?? undefined,
        }));

        // 2. Tìm dòng có id === isDefault (so sánh dưới dạng string để chắc ăn)
        const defaultItem = data.find(item => String(item.id) === String(item.isDefault));
        if (defaultItem) {
          this.form.get('currencyId')?.setValue(Number(defaultItem.id));
        }
      },
      (error) => {
        console.error('Lỗi khi lấy danh sách tiền tệ:', error);
      }
    );
  }

  loadSource(): void {
    // Gọi API lấy tất cả packages (không cần lấy source category)
    this.packageService.getPackages().subscribe(
      (packages: TblPackages[]) => {
        this.allPackages = packages.filter(pkg => pkg && pkg.id != null && pkg.name != null);

        // Gán luôn cho serviceCategories để hiển thị phẳng
        this.serviceCategories = this.allPackages.map(pkg => ({
          id: pkg.id!,
          name: pkg.name!
        }));
      },
      (error) => {
        console.error('Lỗi khi lấy packages:', error);
      }
    );
  }
  get Total() {
  return this.folioData?.reduce((sum, x) => sum + (x.amount || 0), 0);
}
get Paid() {
  return this.folioData?.reduce((sum, x) => sum + (x.totalDue || 0), 0);
}
get Balance() {
  return this.Total - this.Paid;
}
  getThanhToan = (row: any): number => {
    return (row.amount ?? 0) - (row.discount ?? 0);
  };

  getConLai = (row: any): number => {
    return this.getThanhToan(row) - (row.totalDue ?? 0);
  };
  get mainCurrencyId(): number {
  return this.folioData[0]?.currencyId ?? 0;
}
  getCurrencyCode = (currencyId: number): string => {
    const currency = this.dataCurrency.find(c => c.id === currencyId);
    return currency?.code || '';
  };
  onCellPrepared(e: any) {
  if (e.rowType === 'data') {
    const conLai = this.getConLai(e.data); // Gọi hàm của bạn
    if (conLai === 0) {
      e.cellElement.style.backgroundColor = '#ffffff'; // Nền trắng
      e.cellElement.style.color = 'red';               // Chữ đỏ
    }
  }
}

  loadReservations(): void {
    this.reservationsService.getAllReservationWithPackage().subscribe(
      (data: ReservationInfoDTO[]) => {
        // Sắp xếp theo số phòng tăng dần trước khi dùng
        const sorted = (data || []).slice().sort((a, b) => {
          const ra = Number(a?.room?.roomNo ?? 0);
          const rb = Number(b?.room?.roomNo ?? 0);
          return ra - rb;
        });
        this.reservations = sorted;
        console.log('Reservations loaded:', this.reservations);
        // Tạo mảng cho drop-down-box
        this.roomGuestList = sorted.map(r => {
          // Lấy khách chính nếu có, không thì lấy khách đầu tiên
          let guestName = '';
          const mainLink = r.linkGuests.find((lg: any) => lg.mainGuest);
          const mainGuest = mainLink
            ? r.guests.find(g => g.id === mainLink.guestId)
            : r.guests[0];
          guestName = mainGuest?.firstName || '';

          const roomNo = r.room.roomNo;
          const resCode = String(r.reservation?.resCode || '');
          return {
            roomNo: roomNo,
            guestName: guestName,
            status: 'Checked In',
            id: r.room.id,
            resCode: resCode,
            key: roomNo + '-' + resCode // Thêm key duy nhất
          };
        });
        // Sắp xếp danh sách hiển thị phòng theo roomNo tăng dần
        this.roomGuestList.sort((a, b) => Number(a.roomNo) - Number(b.roomNo));

        this.folioData = sorted.flatMap(r => {
          const mainLink = r.linkGuests.find((lg: any) => lg.mainGuest);
          const mainGuest = mainLink
            ? r.guests.find(g => g.id === mainLink.guestId)
            : undefined;
          return r.packages.map(pkg => ({
            id: pkg.id ?? 0,
            packageId: pkg.packageId ?? 0,
            personType: pkg.personType ?? '',
            reservationId: pkg.reservationId ?? 0,
            linkGuestId: pkg.linkGuestId ?? 0,

          }));
        });
        if (this.selectedRoomNo) {
          const selectedRoom = this.roomGuestList.find(r => r.roomNo === this.selectedRoomNo);
          if (selectedRoom) {
            this.onGridRoomSelected({ selectedRowsData: [selectedRoom] });
          }
        } else {
          // Nếu không có phòng nào được chọn, để data-grid trống
          this.folioData = [];
          this.selectedGuestName = '';
        }
      },
      (error: any) => {
        console.error('Lỗi khi lấy reservation:', error);
      }
    );
  }
  onGridRoomSelected(event: any) {
    if (event.selectedRowsData.length > 0) {
      const selectedRoom = event.selectedRowsData[0];
      this.selectedRoomKey = selectedRoom.key;
      const [roomNo, resCode] = selectedRoom.key.split('-');
      this.selectedRoomNo = Number(roomNo);
      this.selectedResCode = resCode;
      const found = this.roomGuestList.find(r => r.key === this.selectedRoomKey);
      this.selectedGuestName = found ? found.guestName : '';
      // Lọc reservation theo cả roomNo và resCode
      const reservation = this.reservations.find(r => r.room.roomNo === this.selectedRoomNo && String(r.reservation?.resCode) === this.selectedResCode);
      console.log('allPackages', this.allPackages);
      if (reservation) {
        console.log('reservation.packages:', reservation.packages);
        const mainLink = reservation.linkGuests.find((lg: any) => lg.mainGuest);
        const mainGuest = mainLink
          ? reservation.guests.find(g => g.id === mainLink.guestId)
          : undefined;
        this.folioData = reservation.packages.map(pkg => {
          console.log('pkg:', pkg);
          const serviceObj = pkg.packageId
            ? this.allPackages.find(p => p && p.id === pkg.packageId)
            : undefined;
          return {
            id: pkg.id ?? 0,
            packageId: pkg.packageId ?? 0,
            personType: pkg.personType ?? '',
            reservationId: pkg.reservationId ?? 0,
            linkGuestId: pkg.linkGuestId ?? 0,
            vDate: pkg.vDate ?? new Date(0),
            timeCreate: pkg.timeCreate ?? 0,
            fromTime: pkg.fromTime ?? 0,
            toTime: pkg.toTime ?? 0,
            amount: pkg.amount ?? 0,
            discount: pkg.discount ?? 0,
            totalDue: pkg.totalDue ?? 0,
            credit: pkg.credit ?? 0,
            debit: pkg.debit ?? 0,
            blankDue: pkg.blankDue ?? 0,
            discountId: pkg.discountId ?? 0,
            currencyId: pkg.currencyId ?? 0,
            groupResId: pkg.groupResId ?? 0,
            include: pkg.include ?? '',
            note: pkg.note ?? '',
            vat: pkg.vat ?? 0,
            service: pkg.service ?? 0,
            tranToId: pkg.tranToId ?? 0,
            refNumber: pkg.refNumber ?? '',
            posterId: pkg.posterId ?? 0,
            nightAuditUserId: pkg.nightAuditUserId ?? 0,
            reDate: pkg.reDate ?? new Date(0),
            reTime: pkg.reTime ?? 0,
            reNote: pkg.reNote ?? '',
            linkInvoiceId: pkg.linkInvoiceId ?? 0,
            suplierId: pkg.suplierId ?? 0,
            fromDate: pkg.fromDate ?? new Date(0),
            toDate: pkg.toDate ?? new Date(0),
            quantity: pkg.quantity ?? 0,
            price: pkg.price ?? 0,
            postType: pkg.postType ?? '',
            isCancel: pkg.isCancel ?? 0,
            cashPaymentId: pkg.cashPaymentId ?? 0,
            priceIn: pkg.priceIn ?? 0,
            discountPercent: pkg.discountPercent ?? 0,
            linkId: pkg.linkId ?? undefined,
            serviceName: serviceObj?.name || '' // Thêm dòng này
            ,
            invoiceNumber: pkg.invoiceNumber ?? '', // CO Bill
            datePayment: pkg.datePayment ?? pkg.datePayment ?? undefined // Ngày thanh toán
          };

        });
      } else {
        this.folioData = [];
      }
    }
  }

  searchFolio(): void {
    // TODO: Thêm logic gọi API hoặc lọc theo selectedRoom, selectedGuest...
    console.log('Tìm kiếm với:', this.form.value);
  }
  onSelectionChanged(e: any) {
    // Nếu dòng được chọn là dòng tổng (isSummary), bỏ chọn
    if (e.selectedRowsData[0]?.isSummary) {
      this.selectedRowKeys = [];
      this.selectedRow = null;
    } else {
      this.selectedRowKeys = e.selectedRowKeys;
      this.selectedRow = e.selectedRowsData[0] || null;
    }
  }
  onCategorySelect(e: any): void {
    const reservation = this.reservations.find(r => r.room.roomNo === this.selectedRoomNo);
    if (reservation) {
      this.selectedPackageData = {
        reservationData: reservation.reservation,
        guestData: reservation.guests,
        linkGuestData: reservation.linkGuests,
        roomData: reservation.room,
        packageId: e.itemData?.id // hoặc e.itemData.packageId nếu là package object
      };
      console.log('selectedPackageData:', this.selectedPackageData);
      this.isServicePopupVisible = true;
    }
  }
  onEdit() {
    if (!this.selectedRow) return;
    const reservation = this.reservations.find(r => r.room.roomNo === this.selectedRoomNo);
    if (reservation) {
      this.selectedPackageData = {
        reservationData: reservation.reservation,
        guestData: reservation.guests,
        linkGuestData: reservation.linkGuests,
        roomData: reservation.room,
        guestPackageId: this.selectedRow.id // id của guestPackage (dòng đang chọn)
      };
      this.isServicePopupVisible = true;
    }
  }
  onDelete(): void {
    if (!this.selectedRow || !this.selectedRow.id) return;

    console.log('Xoá guestPackage id:', this.selectedRow.id);

    Swal.fire({
      title: 'Bạn có chắc muốn xoá dịch vụ này?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Xoá',
      cancelButtonText: 'Huỷ'
    }).then((result) => {
      if (result.isConfirmed) {
        this.packageService.deleteGuestPackage(this.selectedRow.id).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Đã xoá thành công!',
              timer: 1500,
              showConfirmButton: false
            });
            this.loadReservations(); // Load lại danh sách sau khi xoá
          },
          error: (err) => {
            let message = 'Không thể xoá dịch vụ. Vui lòng thử lại!';
            if (err.status === 404) {
              message = 'Dịch vụ không tồn tại!';
            } else if (err.status === 500) {
              message = 'Lỗi hệ thống!';
            }

            Swal.fire({
              icon: 'error',
              title: 'Lỗi',
              text: message
            });

            console.error('Lỗi khi xoá:', err);
          }
        });
      }
    });
  }

  onPrint() {
    // TODO: In hóa đơn / danh sách
  }

}
