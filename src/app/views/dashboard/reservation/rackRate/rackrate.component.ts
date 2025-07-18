import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ReservationsService } from '../../../../_services/reservations.service';
import { TblRateType } from 'src/app/model/TblRateType';

@Component({
  selector: 'app-rackrate',
  templateUrl: './rackrate.component.html',
  styleUrls: ['./rackrate.component.scss']
})
export class RackRateComponent implements OnInit {
  @Input() popupVisible = false;
  @Input() arrivalDate!: Date;
  @Input() rateTypeId!: number;
  @Input() isUpdate: boolean = false;
  @Input() departureDate!: Date;
  @Input() rackRateData: any[] = []
  @Input() roomId!: any;
  @Input() cost!: number;
  @Input() code!: string;
  @Input() extraBedQty!: number;
  @Input() customerName!: string;
  @Input() adults!: number;
  @Input() children!: number;
  dataRateType: { id: number | undefined; name: string | undefined }[] = [];
  @Input() noAdults!: number;
  @Output() close = new EventEmitter<void>();
  @Output() costChange = new EventEmitter<number>(); // Sự kiện khi cost thay đổi
  @Output() dataUpdated = new EventEmitter<any[]>();
  originalCost!: number; // Lưu giá gốc
  originalRackRateDetails: any[] = []; // Lưu dữ liệu gốc
  rackRateForm: FormGroup;
  rackRateDetails: any[] = [];
  selectedRows: any[] = []; // Dòng đang được chọn trong DataGrid
  @Input() isGroup = false;
  constructor(private fb: FormBuilder, private reservationsService: ReservationsService) {
    this.rackRateForm = this.fb.group({
      id: [''],
      rateTypeId: [''],
      arrivalDate: [''],
      departureDate: [''],
      nightRate: [0],
      roomNo: [''],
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

  ngOnInit(): void {
    console.log('rate:', this.rackRateData);
    this.loadRateType();
    this.originalCost = this.cost;

    this.rackRateForm.patchValue({
      arrivalDate: this.arrivalDate,
      rateTypeId: this.rateTypeId,
      departureDate: this.departureDate,
      roomNo: this.roomId,
      averagePrice: this.cost,
      currencyType: this.code,
      nightRate: [0],
      customerName: this.customerName,
      adults: this.adults || 0,
      children: this.children || 0,

    });
    console.log('🚀 rackRateData:', this.rackRateForm);
    if (this.isUpdate && this.rackRateData?.length) {
      // Định dạng lại date
      this.rackRateData = this.rackRateData.map(item => ({
        ...item,
        nightDate: this.isDateFormatted(item.nightDate)
          ? item.nightDate
          : this.formatDateToSlash(new Date(item.nightDate))
      }));

      this.rackRateDetails = [...this.rackRateData];
      this.originalRackRateDetails = JSON.parse(JSON.stringify(this.rackRateData));
      this.rackRateForm.patchValue({
        numberOfNights: this.calculateNights(this.arrivalDate, this.departureDate)
      });
      this.dataUpdated.emit(this.rackRateDetails);
    } else if (this.rackRateData?.length) {
      // 🔁 Không phải update nhưng vẫn có dữ liệu từ ngoài (ví dụ được truyền vào)
      this.rackRateData = this.rackRateData.map(item => ({
        ...item,
        roomNo: this.roomId,
        numberOfNights: this.calculateNights(this.arrivalDate, this.departureDate),
        nightDate: this.isDateFormatted(item.nightDate)
          ? item.nightDate
          : this.formatDateToSlash(new Date(item.nightDate)),
            extraBedQty: item.extraBedQty ?? this.extraBedQty ?? 0
      }));

      this.rackRateDetails = [...this.rackRateData];
      this.originalRackRateDetails = JSON.parse(JSON.stringify(this.rackRateData));
      this.rackRateForm.patchValue({
        numberOfNights: this.rackRateData.length
      });
      this.dataUpdated.emit(this.rackRateDetails);
    } else {
      // ✅ Không có dữ liệu nào thì mới tính toán
      this.updateRackRateDetails();
    }


    // Lắng nghe thay đổi ngày để cập nhật datagrid
    this.rackRateForm.get('arrivalDate')?.valueChanges.subscribe(() => this.updateRackRateDetails());
    this.rackRateForm.get('departureDate')?.valueChanges.subscribe(() => this.updateRackRateDetails());
  }

  // Hàm kiểm tra xem ngày đã ở định dạng dd/MM/yyyy hay chưa
  private isDateFormatted(date: string): boolean {
    const regex = /^\d{2}\/\d{2}\/\d{4}$/; // Kiểm tra định dạng dd/MM/yyyy
    return regex.test(date);
  }

  formatDateToSlash(date: Date): string {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  updateRackRateDetails() {
    const arrivalDate = this.rackRateForm.get('arrivalDate')?.value;
    const departureDate = this.rackRateForm.get('departureDate')?.value;

    if (arrivalDate && departureDate) {
      const startDate = new Date(arrivalDate);
      const endDate = new Date(departureDate);
      endDate.setDate(endDate.getDate() - 1); // Trừ 1 ngày vì ngày checkout không tính

      let currentDate = new Date(startDate);
      // Nếu rackRateDetails đã có dữ liệu từ dataUpdated, giữ lại thay vì ghi đè bằng cost
      const existingData = this.rackRateDetails.length > 0 ? [...this.rackRateDetails] : [...this.rackRateData];
      this.rackRateDetails = [];
      console.log("existingData", existingData);
      while (currentDate <= endDate) {
        const dateString = this.formatDateToSlash(currentDate);
        console.log("dateString", dateString);

        const existingRow = existingData.find(row => {

          return row.nightDate === dateString;
        });

        console.log("existingRow", existingRow);
        console.log("extraBedQty", this.extraBedQty);
        this.rackRateDetails.push(existingRow ?? {
          nightDate: dateString,
          roomId: this.roomId,
          roomNo: this.roomId,
          nightRate: existingRow ? existingRow.nightRate : this.cost,
          extraBed: existingRow ? existingRow.extraBed : 0,
          extraBedQty: this.extraBedQty ?? 0,
          extraPerson: existingRow ? existingRow.extraPerson : 0,
          paid: existingRow ? existingRow.paid : 0,
          remaining: existingRow ? existingRow.remaining : 0,
          notes: existingRow ? existingRow.notes : '',
          vat: existingRow ? existingRow.vat : 0,
          service: existingRow ? existingRow.service : 0,
        });

        currentDate.setDate(currentDate.getDate() + 1);
      }

      this.rackRateForm.patchValue({
        numberOfNights: this.calculateNights(arrivalDate, departureDate),
      });

      console.log("Dữ liệu trước khi emit:", this.rackRateDetails); // Kiểm tra dữ liệu
      if(this.isGroup) {
        this.reservationsService.updateRackRates(this.rackRateDetails).subscribe(() => {
          

        })
      } else {
        this.dataUpdated.emit(this.rackRateDetails);
      }
    }
  }

  onVatChanged(checked: boolean) {
    const vatValue = checked ? 1 : 0;
    this.rackRateForm.get('vat')?.setValue(vatValue);

    // Cập nhật tất cả các dòng trong rackRateDetails
    this.rackRateDetails = this.rackRateDetails.map(row => ({
      ...row,
      vat: vatValue
    }));

    // Kiểm tra kết quả cập nhật
    console.log('✅ rackRateDetails sau khi cập nhật VAT:', this.rackRateDetails);

    this.dataUpdated.emit(this.rackRateDetails);
  }
  onServiceChanged(checked: boolean) {
    const serviceValue = checked ? 1 : 0;
    // Cập nhật toàn bộ bảng
    this.rackRateDetails = this.rackRateDetails.map(row => ({
      ...row,
      service: serviceValue
    }));
    // Nếu muốn cập nhật lại form hoặc emit event thì thêm ở đây
    this.rackRateForm.get('service')?.setValue(serviceValue);
    this.dataUpdated.emit(this.rackRateDetails);
  }

  onRowSelected(event: any) {
    this.selectedRows = event.selectedRowsData || [];
    console.log('🔎 Các dòng được chọn:', this.selectedRows);

    // Nếu có chọn ít nhất 1 dòng, patch form với giá trị của dòng đầu tiên (hoặc để trống tuỳ ý)
    if (this.selectedRows.length > 0) {
      const firstRow = this.selectedRows[0];
      this.rackRateForm.patchValue({
        roomNo: firstRow.roomNo,
        customerName: firstRow.customerName || '',
        adults: firstRow.adults || 0,
        children: firstRow.children || 0,
        nightRate: firstRow.nightRate ?? 0,
      });
    }
  }
  // 3. Sửa hàm onPricePerNightChanged để cập nhật nhiều dòng
  onPricePerNightChanged(event: any) {
    const updatedPrice = event.value;
    if (!this.selectedRows || this.selectedRows.length === 0) {
      console.warn('⚠️ Chưa chọn dòng nào!');
      return;
    }
    if (!updatedPrice || isNaN(updatedPrice)) {
      console.warn('⚠️ Giá nhập không hợp lệ!');
      return;
    }

    console.log('📝 Giá mới:', updatedPrice, 'Các dòng đang chọn:', this.selectedRows);

    // Cập nhật nightRate của tất cả các dòng được chọn
    const selectedDates = this.selectedRows.map(row => row.nightDate);
    this.rackRateDetails = this.rackRateDetails.map(row =>
      selectedDates.includes(row.nightDate)
        ? { ...row, nightRate: updatedPrice }
        : row
    );
    this.rackRateDetails = [...this.rackRateDetails];

    // Cập nhật lại nightRate trong form
    this.rackRateForm.patchValue({
      nightRate: updatedPrice
    });

    // Tính lại giá trung bình
    this.updateAveragePrice();

    // Emit dữ liệu mới nếu cần
    this.dataUpdated.emit(this.rackRateDetails);

    console.log('✅ rackRateDetails sau cập nhật:', this.rackRateDetails);
  }
  // Hàm tính lại giá trung bình
  updateAveragePrice() {
    const totalPrice = this.rackRateDetails.reduce((sum, row) => sum + row.nightRate, 0);
    const numOfNights = this.rackRateDetails.length;

    const newAveragePrice = numOfNights > 0 ? totalPrice / numOfNights : 0;

    this.rackRateForm.patchValue({
      averagePrice: newAveragePrice
    });

    console.log('✅ Giá trung bình mới:', newAveragePrice);
  }

  // Khi nhấn "Cập nhật giá"
  onUpdatePrice() {
    const updatedPrice = this.rackRateForm.get('nightRate')?.value;

    if (!this.selectedRows || this.selectedRows.length === 0) {
      console.warn('⚠️ Chưa chọn dòng nào!');
      return;
    }

    if (!updatedPrice || isNaN(updatedPrice)) {
      console.warn('⚠️ Chưa nhập giá hợp lệ!');
      return;
    }

    // Cập nhật nightRate cho các ngày được chọn
    const selectedDates = this.selectedRows.map(row => row.nightDate);
    this.rackRateDetails = this.rackRateDetails.map(row =>
      selectedDates.includes(row.nightDate)
        ? { ...row, nightRate: updatedPrice }
        : row
    );
    this.rackRateDetails = [...this.rackRateDetails];

    // Tính tổng nightRate và số ngày
    const totalPrice = this.rackRateDetails.reduce((sum, row) => sum + row.nightRate, 0);
    const numOfNights = this.rackRateDetails.length;

    // Tính lại giá trung bình
    const newAveragePrice = numOfNights > 0 ? totalPrice / numOfNights : 0;

    // Cập nhật vào FormControl
    this.rackRateForm.patchValue({
      averagePrice: newAveragePrice
    });

    localStorage.setItem('rackRateDetails', JSON.stringify(this.rackRateDetails));
    console.log(' Cập nhật xong:', this.rackRateDetails);
    console.log(' Giá trung bình mới:', newAveragePrice);
  }
  loadRateType(): void {
    this.reservationsService.getRateType().subscribe(
      (data: TblRateType[]) => {
        this.dataRateType = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
      },
      (error) => {
        console.error('Lỗi khi lấy mệnh giá:', error);
      }
    );
  }




  // Hàm tính số đêm giữa 2 ngày
  calculateNights(arrival: any, departure: any): number {
    const arrivalDate = new Date(arrival);
    const departureDate = new Date(departure);
    const diffTime = departureDate.getTime() - arrivalDate.getTime();
    let diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 0 ? 1 : diffDays;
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

      this.rackRateDetails = JSON.parse(JSON.stringify(this.originalRackRateDetails));
    }
    this.cost = this.calculateAverageCost(this.rackRateDetails);
    this.costChange.emit(this.cost);
    this.dataUpdated.emit(this.rackRateDetails);
    // Đóng modal
    this.close.emit();
  }


  calculateAverageCost(details: any[]): number {
    if (!details.length) return this.originalCost;

    const totalCost = details.reduce((sum, item) => sum + (item.nightRate || 0), 0);
    return Math.round(totalCost / details.length);
  }



  closeDialog() {
    this.close.emit();
  }

  onUpdate() {
    console.log('🚀 Cập nhật dữ liệu RackRate:', this.rackRateDetails);

    // Tính tổng giá và số đêm
    const totalPrice = this.rackRateDetails.reduce((sum, row) => sum + row.nightRate, 0);
    const numOfNights = this.rackRateDetails.length;
    const newAveragePrice = numOfNights > 0 ? totalPrice / numOfNights : 0;

    // Cập nhật giá trung bình
    this.cost = newAveragePrice;

    // Không cần gọi API, chỉ emit dữ liệu lên cha
    this.dataUpdated.emit(this.rackRateDetails);
    this.costChange.emit(this.cost);
    console.log('✅ Đã cập nhật dữ liệu lên component cha.', this.rackRateDetails);
    this.close.emit();
  }


}
