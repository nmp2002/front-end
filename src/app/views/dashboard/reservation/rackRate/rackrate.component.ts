import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnInit,
  OnChanges,
  SimpleChanges,
  ViewEncapsulation,
  ChangeDetectorRef,
} from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ReservationsService } from '../../../../_services/reservations.service';
import { TblRateType } from 'src/app/model/TblRateType';
import { TblCurrency } from 'src/app/model/TblCurrency';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-rackrate',
  templateUrl: './rackrate.component.html',
  styleUrls: ['./rackrate.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class RackRateComponent implements OnInit, OnChanges {
  @Input() popupVisible = false;
  @Input() flgView: number = 0;
  @Input() arrivalDate!: Date;
  @Input() rateTypeId!: number;
  @Input() isUpdate: boolean = false;
  @Input() departureDate!: Date;
  @Input() rackRateData: any[] = [];
  @Input() roomId!: any;
  @Input() currencyId!: number;
  @Input() cost!: number;
  @Input() code!: string;
  @Input() resCode!: number;
  @Input() extraBedQty!: number;
  @Input() customerName!: string;
  @Input() adults!: number;
  @Input() children!: number;
  @Input() noAdults!: number;
  @Input() getAllRoomOfGroup!: () => void;
  @Input() groupResId: number = -1;
  @Output() close = new EventEmitter<void>();
  @Output() costChange = new EventEmitter<number>(); // Sự kiện khi cost thay đổi
  @Output() dataUpdated = new EventEmitter<any[]>();
  dataRateType: { id: number | undefined; name: string | undefined }[] = [];
  originalCost!: number; // Lưu giá gốc
  newCost: number = 0; // Lưu giá mới
  originalRackRateDetails: any[] = []; // Lưu dữ liệu gốc
  rackRateForm: FormGroup;
  selectedRowKeys: any[] = [];
  rackRateDetails: any[] = [];
  dataCurrency: { id: number | undefined; code: string | undefined }[] = [];
  selectedRows: any[] = []; // Dòng đang được chọn trong DataGrid
  @Input() isGroup = false;
  @Output() totalPaidChange = new EventEmitter<number>();
  constructor(
    private fb: FormBuilder,
    private reservationsService: ReservationsService,
    private cdr: ChangeDetectorRef
  ) {
    this.rackRateForm = this.fb.group({
      id: [''],
      rateTypeId: [''],
      arrivalDate: [''],
      currencyId: [2],
      departureDate: [''],
      nightRate: [0],
      roomCode: [''],
      nightDate: [''],
      customerName: [''],
      numberOfNights: [''],
      averagePrice: [''],
      adults: [],
      currencyType: [''],
      children: [],
      vat: [0],
      service: [0],
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['popupVisible'] && changes['popupVisible'].currentValue === true) {
      if (!this.dataRateType || this.dataRateType.length === 0) {
        this.loadRateType();
      }
      if (!this.dataCurrency || this.dataCurrency.length === 0) {
        this.loadCurrency();
      }
    }

    if (changes['rateTypeId'] && changes['rateTypeId'].currentValue) {
      this.rackRateForm.patchValue({
        rateTypeId: Number(this.rateTypeId)
      });
    }
    if (changes['currencyId'] && changes['currencyId'].currentValue) {
      this.rackRateForm.patchValue({
        currencyId: Number(this.currencyId)
      });
    }
    if (changes['arrivalDate'] && changes['arrivalDate'].currentValue) {
      this.rackRateForm.patchValue({
        arrivalDate: this.arrivalDate
      });
    }
    if (changes['departureDate'] && changes['departureDate'].currentValue) {
      this.rackRateForm.patchValue({
        departureDate: this.departureDate
      });
    }
  }

  ngOnInit(): void {
    // console.log('rate:', this.roomId);
    this.loadRateType();
    this.loadCurrency();
    this.originalCost = this.cost;

    this.rackRateForm.patchValue({
      arrivalDate: this.arrivalDate,
      rateTypeId: this.rateTypeId ? Number(this.rateTypeId) : null,
      departureDate: this.departureDate,
      roomCode: this.roomId,
      averagePrice: this.cost,
      currencyId: this.currencyId ? Number(this.currencyId) : 2,
      nightRate: [0],
      customerName: this.customerName,
      adults: this.adults || 0,
      children: this.children || 0,
    });
    console.log('🚀 rackRateData:', this.rackRateForm);
    if (this.isUpdate && this.rackRateData?.length) {
      // Định dạng lại date
      this.rackRateData = this.rackRateData.map((item) => ({
        ...item,
        nightDate: this.isDateFormatted(item.nightDate)
          ? item.nightDate
          : this.formatDateToSlash(new Date(item.nightDate)),
      }));

      this.rackRateDetails = [...this.rackRateData];
      this.originalRackRateDetails = JSON.parse(
        JSON.stringify(this.rackRateData)
      );
      this.rackRateForm.patchValue({
        numberOfNights: this.calculateNights(
          this.arrivalDate,
          this.departureDate
        ),
      });
      this.dataUpdated.emit(this.rackRateDetails);
    } else if (this.rackRateData?.length) {
      // 🔁 Không phải update nhưng vẫn có dữ liệu từ ngoài (ví dụ được truyền vào)
      this.rackRateData = this.rackRateData.map((item) => ({
        ...item,
        roomCode: this.roomId,
        numberOfNights: this.calculateNights(
          this.arrivalDate,
          this.departureDate
        ),
        nightDate: this.isDateFormatted(item.nightDate)
          ? item.nightDate
          : this.formatDateToSlash(new Date(item.nightDate)),
        extraBedQty: item.extraBedQty ?? this.extraBedQty ?? 0,
      }));

      this.rackRateDetails = [...this.rackRateData];
      this.originalRackRateDetails = JSON.parse(
        JSON.stringify(this.rackRateData)
      );
      this.rackRateForm.patchValue({
        numberOfNights: this.rackRateData.length,
      });
      this.dataUpdated.emit(this.rackRateDetails);
    } else {
      // ✅ Không có dữ liệu nào thì mới tính toán
      this.updateRackRateDetails();
    }
    this.updateTotalPaid();
    this.selectedRowKeys = this.rackRateDetails
      .filter((item) => item.balance === 0)
      .map((item) => item.id);
    // Lắng nghe thay đổi ngày để cập nhật datagrid
    this.rackRateForm
      .get('arrivalDate')
      ?.valueChanges.subscribe(() => this.updateRackRateDetails());
    this.rackRateForm
      .get('departureDate')
      ?.valueChanges.subscribe(() => this.updateRackRateDetails());
  }

  // Hàm kiểm tra xem ngày đã ở định dạng dd/MM/yyyy hay chưa
  private isDateFormatted(date: string): boolean {
    const regex = /^\d{2}\/\d{2}\/\d{4}$/; // Kiểm tra định dạng dd/MM/yyyy
    return regex.test(date);
  }

  loadRateType(): void {
    this.reservationsService.getRateType().subscribe(
      (data: TblRateType[]) => {
        this.dataRateType = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name ?? undefined,
        }));
        // Cập nhật lại giá trị form nếu có
        if (this.rateTypeId) {
          this.rackRateForm.patchValue({ rateTypeId: Number(this.rateTypeId) });
        }
        this.cdr.detectChanges();
      },
      (error: any) => {
        console.error('Lỗi khi lấy danh sách loại giá:', error);
      }
    );
  }

  loadCurrency(): void {
    this.reservationsService.getCurrency().subscribe(
      (data: TblCurrency[]) => {
        // 1. Map dữ liệu để hiển thị
        this.dataCurrency = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          code: source.code ?? undefined,
        }));

        // Cập nhật lại giá trị form nếu có
        if (this.currencyId) {
          this.rackRateForm.patchValue({ currencyId: Number(this.currencyId) });
        }
        this.cdr.detectChanges();
      },
      (error: any) => {
        console.error('Lỗi khi lấy danh sách tiền tệ:', error);
      }
    );
  }
  formatDateToSlash(date: Date): string {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }
  onEditingStart(e: any) {
    const balance = this.calculateBlankDue(e.data);
    // Không cho edit khi còn lại = 0 và nightRate > 0
    if (balance === 0 && (e.data.nightRate || 0) > 0) {
      e.cancel = true;
    }
  }

  calculateBlankDue = (rowData: any) => {
    return (rowData.nightRate || 0) - (rowData.paid || 0);
  };
  updateRackRateDetails() {
    const arrivalDate = this.rackRateForm.get('arrivalDate')?.value;
    const departureDate = this.rackRateForm.get('departureDate')?.value;

    if (arrivalDate && departureDate) {
      const startDate = new Date(arrivalDate);
      const endDate = new Date(departureDate);
      endDate.setDate(endDate.getDate() - 1); // Trừ 1 ngày vì ngày checkout không tính

      let currentDate = new Date(startDate);
      // Nếu rackRateDetails đã có dữ liệu từ dataUpdated, giữ lại thay vì ghi đè bằng cost
      const existingData =
        this.rackRateDetails.length > 0
          ? [...this.rackRateDetails]
          : [...this.rackRateData];
      this.rackRateDetails = [];
      console.log('existingData', existingData);
      while (currentDate <= endDate) {
        const dateString = this.formatDateToSlash(currentDate);
        console.log('dateString', dateString);

        const existingRow = existingData.find((row) => {
          return row.nightDate === dateString;
        });

        console.log('existingRow', existingRow);
        console.log('extraBedQty', this.extraBedQty);
        this.rackRateDetails.push(
          existingRow ?? {
            nightDate: dateString,
            roomId: this.roomId,
            roomCode: this.roomId,
            nightRate: existingRow ? existingRow.nightRate : this.cost,
            extraBed: existingRow ? existingRow.extraBed : 0,
            extraBedQty: this.extraBedQty ?? 0,
            extraPerson: existingRow ? existingRow.extraPerson : 0,
            paid: existingRow ? existingRow.paid : 0,
            remaining: existingRow ? existingRow.remaining : 0,
            notes: existingRow ? existingRow.notes : '',
            vat: existingRow ? existingRow.vat : 0,
            service: existingRow ? existingRow.service : 0,
          }
        );

        currentDate.setDate(currentDate.getDate() + 1);
      }

      this.rackRateForm.patchValue({
        numberOfNights: this.calculateNights(arrivalDate, departureDate),
      });

      // console.log('Dữ liệu trước khi emit:', this.rackRateDetails); // Kiểm tra dữ liệu
      if (this.isGroup) {
        this.reservationsService
          .updateRackRates(this.rackRateDetails)
          .subscribe(() => { });
      } else {
        this.dataUpdated.emit(this.rackRateDetails);
      }
    }
  }
  onCellPrepared(e: any) {
    if (e.rowType === 'data') {
      const balance = (e.data.nightRate || 0) - (e.data.paid || 0);
      // Chỉ tô đỏ và disable khi còn lại = 0 và nightRate > 0
      if (balance === 0 && (e.data.nightRate || 0) > 0) {
        e.cellElement.style.color = 'red';
        e.cellElement.style.pointerEvents = 'none'; // Khoá tương tác
        e.cellElement.style.opacity = '0.6'; // Làm mờ dòng
      }
    }
  }

  onVatChanged(checked: boolean) {
    if (this.flgView === 1) return;
    const vatValue = checked ? 1 : 0;
    this.rackRateForm.get('vat')?.setValue(vatValue);

    // Cập nhật tất cả các dòng trong rackRateDetails
    this.rackRateDetails = this.rackRateDetails.map((row) => ({
      ...row,
      vat: vatValue,
    }));

    // Kiểm tra kết quả cập nhật
    console.log(
      '✅ rackRateDetails sau khi cập nhật VAT:',
      this.rackRateDetails
    );

    this.dataUpdated.emit(this.rackRateDetails);
  }
  onServiceChanged(checked: boolean) {
    if (this.flgView === 1) return;
    const serviceValue = checked ? 1 : 0;
    // Cập nhật toàn bộ bảng
    this.rackRateDetails = this.rackRateDetails.map((row) => ({
      ...row,
      service: serviceValue,
    }));
    // Nếu muốn cập nhật lại form hoặc emit event thì thêm ở đây
    this.rackRateForm.get('service')?.setValue(serviceValue);
    this.dataUpdated.emit(this.rackRateDetails);
  }

  onRowSelected(event: any) {
    this.selectedRows = event.selectedRowsData || [];
    // console.log('🔎 Các dòng được chọn:', this.selectedRows);

    // Tìm các dòng không hợp lệ (balance = 0)
    const invalidRows = this.selectedRows.filter(
      (row) => this.calculateBlankDue(row) === 0
    );

    if (invalidRows.length > 0) {
      // Giữ lại các dòng hợp lệ
      const validRowKeys = this.selectedRows
        .filter((row) => this.calculateBlankDue(row) !== 0)
        .map((row) => row.id); // Hoặc map(row => row.[primaryKey])

      // Bỏ chọn toàn bộ, sau đó chỉ chọn lại các dòng hợp lệ
      event.component.clearSelection();
      if (validRowKeys.length > 0) {
        event.component.selectRows(validRowKeys, false);
      }

      // Cập nhật lại selectedRows theo dữ liệu hợp lệ
      this.selectedRows = event.component.getSelectedRowsData();
    }
  }

  // Hàm tính lại giá trung bình
  updateAveragePrice() {
    const totalPrice = this.rackRateDetails.reduce(
      (sum, row) => sum + row.nightRate,
      0
    );
    const numOfNights = this.rackRateDetails.length;

    const newAveragePrice = numOfNights > 0 ? totalPrice / numOfNights : 0;

    this.rackRateForm.patchValue({
      averagePrice: newAveragePrice,
    });

    console.log('✅ Giá trung bình mới:', newAveragePrice);
  }

  // Khi nhấn "Cập nhật giá"
  onUpdatePrice() {
    if (this.flgView === 1) return;
    const updatedPrice = this.newCost; // Lấy giá mới từ input
    if (!this.selectedRows || this.selectedRows.length === 0) {
      console.warn('⚠️ Chưa chọn dòng nào!');
      return;
    }
    if (!updatedPrice || isNaN(updatedPrice)) {
      console.warn('⚠️ Giá nhập không hợp lệ!');
      return;
    }

    console.log(
      '📝 Giá mới:',
      updatedPrice,
      'Các dòng đang chọn:',
      this.selectedRows
    );

    // Cập nhật nightRate của tất cả các dòng được chọn
    const selectedDates = this.selectedRows.map((row) => row.nightDate);
    this.rackRateDetails = this.rackRateDetails.map((row) =>
      selectedDates.includes(row.nightDate)
        ? { ...row, nightRate: updatedPrice }
        : row
    );
    this.rackRateDetails = [...this.rackRateDetails];

    // Cập nhật lại nightRate trong form
    this.rackRateForm.patchValue({
      nightRate: updatedPrice,
    });

    // Tính lại giá trung bình
    this.updateAveragePrice();

    // Emit dữ liệu mới nếu cần
    this.dataUpdated.emit(this.rackRateDetails);

    console.log('✅ rackRateDetails sau cập nhật:', this.rackRateDetails);
  }
  updateRowAfterPriceChange(row: any, updatedPrice: number) {
    row.nightRate = updatedPrice;

    // Tính lại balance hoặc các field liên quan (nếu có)
    row.balance = this.calculateBlankDue(row);

    // (Tùy chọn) Nếu bạn có các field khác tính theo nightRate thì tính ở đây
  }
  onCellValueChanged(event: any) {
    if (this.flgView === 1) return;
    const { data, column, value } = event;

    if (column.dataField === 'nightRate') {
      console.log('✏️ Cell changed:', column.dataField, 'New value:', value);

      // 1. Cập nhật nightRate và các giá trị liên quan của dòng hiện tại
      this.updateRowAfterPriceChange(data, value);

      // 2. Update lại giá trung bình
      this.updateAveragePrice();

      // 3. (Quan trọng) Update lại selectedRowKeys theo balance mới
      this.selectedRowKeys = this.rackRateDetails
        .filter((item) => this.calculateBlankDue(item) === 0)
        .map((item) => item.id);

      // 4. Emit dữ liệu mới lên cha
      this.dataUpdated.emit(this.rackRateDetails);
    }
  }



  // Hàm tính số đêm giữa 2 ngày
  calculateNights(arrival: any, departure: any): number {
    const arrivalDate = new Date(arrival);
    const departureDate = new Date(departure);
    const diffTime = departureDate.getTime() - arrivalDate.getTime();
    let diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 0 ? 1 : diffDays;
  }
  updateTotalPaid() {
    const total =
      this.rackRateDetails?.reduce((sum, row) => sum + (row.paid || 0), 0) || 0;
    this.totalPaidChange.emit(total);
  }

  onAveragePriceChanged(newPrice: number) {
    this.cost = newPrice;
    this.costChange.emit(this.cost);
  }
  onClose() {
    console.log('🔄 Đóng dialog, khôi phục dữ liệu ban đầu.');

    if (this.rackRateData.length) {
      this.rackRateDetails = JSON.parse(JSON.stringify(this.rackRateData));
    } else {
      this.rackRateDetails = JSON.parse(
        JSON.stringify(this.originalRackRateDetails)
      );
    }
    this.cost = this.calculateAverageCost(this.rackRateDetails);
    this.costChange.emit(this.cost);
    this.dataUpdated.emit(this.rackRateDetails);
    // Đóng modal
    this.close.emit();
  }

  calculateAverageCost(details: any[]): number {
    if (!details.length) return this.originalCost;

    const totalCost = details.reduce(
      (sum, item) => sum + (item.nightRate || 0),
      0
    );
    return Math.round(totalCost / details.length);
  }

  closeDialog() {
    this.close.emit();
  }

  onContentReady(e: any) {
    const pagerElement = e.element.querySelector('.dx-pager');
    const customFooter = document.querySelector('.pagination-container');
    if (pagerElement && customFooter) {
      customFooter.appendChild(pagerElement);
    }
  }

  onUpdate() {
    if (this.flgView === 1) {
      Swal.fire({
        icon: 'warning',
        title: 'Chế độ chỉ xem',
        text: 'Tab này đang bị khóa để tránh sửa đồng thời. Không thể cập nhật giá phòng.',
        confirmButtonText: 'OK',
      });
      return;
    }
    // console.log('🚀 Cập nhật dữ liệu RackRate:', this.rackRateDetails);

    // Tính tổng giá và số đêm
    const totalPrice = this.rackRateDetails.reduce(
      (sum, row) => sum + row.nightRate,
      0
    );
    const numOfNights = this.rackRateDetails.length;
    const newAveragePrice = numOfNights > 0 ? totalPrice / numOfNights : 0;

    // Cập nhật giá trung bình
    this.cost = newAveragePrice;
    if (this.isGroup) {
      this.reservationsService
        .updateRackRatesPrice(this.groupResId, this.rackRateDetails, this.resCode, this.cost)
        .subscribe(
          (res) => {
            const message = res?.message;
            Swal.fire({
              icon: 'success',
              title: 'Quản lý khách đoàn!',
              text: message,
              timer: 2000,
              showConfirmButton: false,
            });
            this.getAllRoomOfGroup();
          },
          (err) => {
            if (err.status === 400 && err.error?.message) {
              Swal.fire({
                icon: 'warning',
                title: 'Quản lý khách đoàn!',
                text: err.error?.message,
                timer: 2000,
                showConfirmButton: false,
              });
            }
          }
        );
    } else {
      this.dataUpdated.emit(this.rackRateDetails);
      this.costChange.emit(this.cost);
      this.close.emit();
    }
  }
}
