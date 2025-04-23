import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ReservationsService } from '../../../../_services/reservations.service';

@Component({
  selector: 'app-rackrate',
  templateUrl: './rackrate.component.html',
  styleUrls: ['./rackrate.component.scss']
})
export class RackRateComponent implements OnInit {
  @Input() arrivalDate!: Date;
  @Input() isUpdate: boolean = false;
  @Input() departureDate!: Date;
  @Input() rackRateData: any[] = []
  @Input() roomId!: number;
  @Input() cost!: number;
  @Input() code!: string;
  @Input() customerName!: string;
  @Input() noAdults!: number;
  @Output() close = new EventEmitter<void>();
  @Output() costChange = new EventEmitter<number>(); // Sự kiện khi cost thay đổi
  @Output() dataUpdated = new EventEmitter<any[]>();
  originalCost!: number; // Lưu giá gốc
  originalRackRateDetails: any[] = []; // Lưu dữ liệu gốc
  rackRateForm: FormGroup;
  rackRateDetails: any[] = [];
  selectedRow: any | null = null; // Dòng đang được chọn trong DataGrid

  constructor(private fb: FormBuilder, private reservationsService: ReservationsService) {
    this.rackRateForm = this.fb.group({
      rateType: [''],
      arrivalDate: [''],
      departureDate: [''],
      roomNo: [''],
      nightDate: [''],
      numberOfNights: [''],
      customerName: [''],
      averagePrice: [''],
      adults: [''],
      currencyType: [''],
      children: [''],
      vat: [false],
      service: [false],
    });
  }

  ngOnInit(): void {
    console.log('arrivalDate:', this.arrivalDate);
    console.log('departureDate:', this.departureDate);
    console.log('roomId:', this.roomId);
    console.log("rackrateData", this.rackRateData);
    console.log('update', this.isUpdate);
    this.originalCost = this.cost;

    this.rackRateForm.patchValue({
      arrivalDate: this.arrivalDate,
      departureDate: this.departureDate,
      roomNo: this.roomId,
      averagePrice: this.cost,
      currencyType: this.code,
      PriceperNights: [0],
      customerName: this.customerName,
    });
    if (this.isUpdate) {
    // Chỉ định dạng lại `nightDate` nếu chưa ở dạng dd/MM/yyyy
    this.rackRateData = this.rackRateData.map(item => ({
      ...item,
      nightDate: this.isDateFormatted(item.nightDate)
        ? item.nightDate // Nếu đã đúng định dạng, giữ nguyên
        : this.formatDateToSlash(new Date(item.nightDate)) // Nếu chưa, định dạng lại
    }));
  }
    console.log("rackRateData", this.rackRateData); // Kiểm tra dữ liệu đã được định dạng lại chưa
    // ✅ Nếu đang ở chế độ cập nhật, sử dụng dữ liệu đã có
    if (this.isUpdate && this.rackRateData?.length) {
      this.rackRateDetails = [...this.rackRateData];
      this.originalRackRateDetails = JSON.parse(JSON.stringify(this.rackRateData));
      this.rackRateForm.patchValue({
        numberOfNights: this.rackRateData.length
      });
      this.dataUpdated.emit(this.rackRateDetails); // emit ban đầu nếu cần
    } else {
      // Nếu không phải update thì tính toán lại dữ liệu mới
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
        const dateString = this.formatDate(currentDate);
        console.log("dateString", dateString);

        const existingRow = existingData.find(row => {

          return row.nightDate === dateString;
        });

        console.log("existingRow", existingRow);

        this.rackRateDetails.push(existingRow ?? {
          nightDate: dateString,
          roomNo: this.roomId,
          nightRate: existingRow ? existingRow.nightRate : this.cost,
          extraBed: existingRow ? existingRow.extraBed : 0,
          extraPerson: existingRow ? existingRow.extraPerson : 0,
          paid: existingRow ? existingRow.paid : 0,
          remaining: existingRow ? existingRow.remaining : 0,
          notes: existingRow ? existingRow.notes : ''
        });

        currentDate.setDate(currentDate.getDate() + 1);
      }

      this.rackRateForm.patchValue({
        numberOfNights: this.calculateNights(arrivalDate, departureDate),
      });

      console.log("Dữ liệu trước khi emit:", this.rackRateDetails); // Kiểm tra dữ liệu
      this.dataUpdated.emit(this.rackRateDetails);
    }
  }


  formatDate(nightDate: Date): string {
    const day = nightDate.getDate().toString().padStart(2, '0');
    const month = (nightDate.getMonth() + 1).toString().padStart(2, '0');
    const year = nightDate.getFullYear();
    return `${day}-${month}-${year}`; // Định dạng dd-MM-yyyy
  }

  onRowSelected(event: any) {
    this.selectedRow = event.selectedRowsData[0] || null;

    if (this.selectedRow) {
      console.log('✅ Dòng được chọn:', this.selectedRow);

      const nightRate = this.selectedRow.nightRate ?? 0; // Kiểm tra nightRate

      this.rackRateForm.patchValue({
        roomNo: this.selectedRow.roomNo,
        customerName: this.selectedRow.customerName || '',
        adults: this.selectedRow.adults || 0,
        children: this.selectedRow.children || 0,
        PriceperNights: nightRate, // Gán giá trị
      });

      this.rackRateForm.controls['PriceperNights'].setValue(nightRate);
      this.rackRateForm.controls['PriceperNights'].updateValueAndValidity();

      console.log(' Giá phòng:', nightRate); // Kiểm tra giá có đúng không
    }
  }

  onPricePerNightChanged(event: any) {
    const updatedPrice = event.value;
    console.log("giá trị", updatedPrice)
    if (!this.selectedRow) {
      console.warn('⚠️ Chưa chọn dòng nào!');
      return;
    }

    if (!updatedPrice || isNaN(updatedPrice)) {
      console.warn('⚠️ Giá nhập không hợp lệ!');
      return;
    }

    // Cập nhật nightRate của dòng được chọn
    this.rackRateDetails = this.rackRateDetails.map(row =>
      row.nightDate === this.selectedRow.nightDate ? { ...row, nightRate: updatedPrice } : row
    );

    // Cập nhật lại `PriceperNights`
    this.rackRateForm.patchValue({
      PriceperNights: updatedPrice
    });

    // Tính lại giá trung bình
    this.updateAveragePrice();

    console.log('✅ Đã cập nhật giá:', this.rackRateDetails);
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
    const updatedPrice = this.rackRateForm.get('PriceperNights')?.value;

    if (!this.selectedRow) {
      console.warn('⚠️ Chưa chọn dòng nào!');
      return;
    }

    if (!updatedPrice || isNaN(updatedPrice)) {
      console.warn('⚠️ Chưa nhập giá hợp lệ!');
      return;
    }

    // Cập nhật nightRate cho các ngày được chọn
    this.rackRateDetails = this.rackRateDetails.map(row =>
      row.nightDate === this.selectedRow.nightDate ? { ...row, nightRate: updatedPrice } : row
    );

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



  // Hàm tính số đêm giữa 2 ngày
  calculateNights(startDate: Date, endDate: Date): number {
    if (!startDate || !endDate) return 0;
    const diffTime = new Date(endDate).getTime() - new Date(startDate).getTime();
    return Math.ceil(diffTime / (1000 * 3600 * 24));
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

    // Nếu isUpdate là true, gọi API để lưu thông tin
    if (this.isUpdate) {
      const requestList = this.rackRateDetails.map(row => ({
        id: row.id || null,
        resid: row.resid || null,
        roomId: row.roomId || null,
        roomNo: row.roomNo || null,
        status: row.status || 1,
        nightDate: new Date(this.formatDateToISO(row.nightDate)), // Chuyển đổi sang kiểu Date
        nightRate: row.nightRate,
        arrivalTime: row.arrivalTime || null,
        extraPersonQty: row.extraPersonQty || null,
        extraPersonPrice: row.extraPersonPrice || null,
        extrasPerson: row.extrasPerson || null,
        extraBedQty: row.extraBedQty || null,
        extraBedPrice: row.extraBedPrice || null,
        extras: row.extras || null,
        currencyId: row.currencyId || null,
        paid: row.paid || null,
        discount: row.discount || null,
        blankDue: row.blankDue || null,
        description: row.description || null,
        vat: row.vat || null,
        service: row.service || null,
        tranToId: row.tranToId || null,
        invoiceId: row.invoiceId || null,
        rateTypeId: row.rateTypeId || null,
      }));

      this.reservationsService.updateRackRates(requestList).subscribe(
        (response) => {
          console.log('✅ Dữ liệu RackRate đã được lưu thành công:', response);

          // Emit dữ liệu đã cập nhật lên component cha
          this.dataUpdated.emit(this.rackRateDetails);
          this.costChange.emit(this.cost);

          console.log('✅ Đã cập nhật dữ liệu lên component cha.');
          this.close.emit(); // Đóng modal
        },
        (error) => {
          console.error('❌ Lỗi khi lưu dữ liệu RackRate:', error);
        }
      );
    }else {
      // Nếu không phải chế độ cập nhật, chỉ emit dữ liệu
      this.dataUpdated.emit(this.rackRateDetails);
      this.costChange.emit(this.cost);
      console.log('✅ Đã cập nhật dữ liệu lên component cha.');
      this.close.emit(); // Đóng modal
    }
  }

  // Hàm chuyển đổi định dạng ngày sang yyyy-MM-dd
  formatDateToISO(date: string): string {
    const [day, month, year] = date.split('/');
    return `${year}-${month}-${day}`;
  }

}
