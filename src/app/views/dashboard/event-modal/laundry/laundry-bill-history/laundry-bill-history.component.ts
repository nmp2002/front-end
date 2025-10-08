
import { Component, ElementRef, ViewChild, OnInit, NgModule } from "@angular/core";
import { DxDataGridModule, DxCheckBoxModule } from 'devextreme-angular';
import { BrowserModule } from '@angular/platform-browser'; 
import { FormsModule } from '@angular/forms';

@NgModule({
  imports: [
    BrowserModule,
    FormsModule,
    DxDataGridModule,
    DxCheckBoxModule   
  ],

})
export class AppModule {}

interface GuestFilter {
  soPhieu: number;
  ngayGiat: string | number | Date;
 
}

@Component({
  selector: 'app-laundry-bill-history',
  templateUrl: './laundry-bill-history.component.html',
  styleUrls: ['./laundry-bill-history.component.scss']
})
export class LaundryBillComponent implements OnInit {
  
  @ViewChild('alertBox') alertBox!: ElementRef<HTMLDivElement>;

  allPackages: any[] = [];
  dataCurrency: any[] = [];
  dataPackages: { id: number | undefined; name: string | undefined }[] = [];
  selectedRowKeys: any[] = [];
  selectedRow: any = null;
  isEditPopupVisible = false;
  editRowData: any = null;
  dataSource: any[] = []; 
  searchData: string = '';
  packageId: '' 
  constructor() {}
  filter = {
    soPhieu: '',  
    date: '',     
    time: '' , 
    packageId: '',
    total: 0,              // Tổng tiền
    discountPercent: 0,    // %
    discountValue: 0,      // Giá trị chiết khấu
    totalFinal: 0,
    currency: 'VND',
  };

  // Khi submit hoặc xử lý form
  save() {
    console.log('Form data:', this.filter);
  }
  // dữ liệu bảng 2
  ngOnInit(): void {
    this.dataSource = [
      { name: 'Cà vạt / Tie', giatUi: true, giatUiPrice: 10000, giatKho: false, ui: false, uiPrice: 10000, qty: 1, note: '' },
      { name: 'Áo vest / Jacket', giatUi: true, giatUiPrice: 80000, giatKho: true, ui: true, uiPrice: 25000, qty: 2, note: '' },
      { name: 'Sơ mi / Shirt', giatUi: false, giatUiPrice: 25000, giatKho: false, ui: true, uiPrice: 15000, qty:1, note: '' },
      { name: 'Quần jean / Jeans', giatUi: false, giatUiPrice: 30000, giatKho: true, ui: true, uiPrice: 15000, qty: 2, note: '' },
    ];
  }
  // tính thành tiền
  onServiceChange(row: any, service: string) {
    row.total = 0;
    if (row.giatUi) row.total += row.giatUiPrice;
    if (row.giatKho) row.total += row.giatKhoPrice;
    if (row.ui) row.total += row.uiPrice;

    }
    // hiện thị thông báo cập nhật
    showAlert(message: string): void {
    if (this.alertBox) {
      this.alertBox.nativeElement.innerHTML = "✅ Cập nhật thành công: " + message;
    }
}
}


