import { Component, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';

@Component({
  selector: 'app-folio-history',
  templateUrl: './folio-history.component.html',
  styleUrls: ['./folio-history.component.scss']
})
export class FolioHistoryComponent implements OnInit {
  form: FormGroup;
  @ViewChild('customRowTemplate', { static: true }) customRowTemplate: any;
   rowTemplateName = 'dataRowTemplate';
  selectedRoom: number;
  selectedGuest: number;
  selectedDate: Date = new Date();
  selectedCurrency: string = 'VND';
  totalAmount: number = 0;
  totalPaid = 0;
  totalRemain = 0;
  roomList = [{ id: 203, name: '203 - DLX - HARRY CANETE' }];
  guestList = [{ id: 64, name: 'HARRY CANETE' }];
  currencyList = ['VND', 'USD'];

 serviceCategories = [
  {
    id: 100,
    name: 'Packages',
    expanded: true, // tự mở rộng node
    items: [ // children
      { id: 1, name: 'BREAKFAST' },
      { id: 2, name: 'EARLY CHECK IN' },
      { id: 3, name: 'EXTRA BED' },
      { id: 4, name: 'LATE CHECK OUT' },
      { id: 5, name: 'MOTORBIKE RENTAL' },
      { id: 6, name: 'OTHER SERVICES' },
      { id: 7, name: 'OTHER TOUR' },
      { id: 8, name: 'PACKAGE' },
      { id: 9, name: 'PICK UP CAR' },
      { id: 10, name: 'ROOM CHARGE' },
      { id: 11, name: 'SEE OFF CAR' },
      { id: 12, name: 'SPA' },
      { id: 13, name: 'VAT' }
    ]
  }
];


 folioData = [
  {
    id: 1,
    date: new Date('2025-06-03'),
    service: 'OTHER SERVICES',
    amount: 200,
    paid: 0,
    remain: 5200000,
    currency: 'VND',
    totalAmount: 5200000,
    note: 'URGENT VISA APPLICATION FEE 2 PAX ON 2/6'
  },
  {
    id: 2,
    date: new Date('2025-06-04'),
    service: 'OTHER SERVICES',
    amount: 200,
    paid: 0,
    remain: 5200000,
    currency: 'VND',
    totalAmount: 5200000,
    note: 'URGENT VISA APPLICATION FEE 2 PAX ON 2/6'
  },
  // ...
];



  constructor(private fb: FormBuilder) { }

  ngOnInit(): void {
    this.form = this.fb.group({
      selectedRoom: [this.selectedRoom],
      selectedGuest: [this.selectedGuest],
      selectedDate: [this.selectedDate],
      selectedCurrency: [this.selectedCurrency]
    });
    this.totalAmount = this.folioData.reduce((sum, item) => sum + (item.amount || 0), 0);
    this.totalPaid = this.folioData.reduce((sum, item) => sum + (item.paid || 0), 0);
    this.totalRemain = this.folioData.reduce((sum, item) => sum + (item.remain || 0), 0);
  }

  getTotal(field: 'amount' | 'paid' | 'remain'): number {
  return this.folioData?.reduce((acc, item) => acc + (item[field] || 0), 0) || 0;
}

  searchFolio(): void {
    // TODO: Thêm logic gọi API hoặc lọc theo selectedRoom, selectedGuest...
    console.log('Tìm kiếm với:', this.form.value);
  }

  onCategorySelect(e: any): void {
    const selectedCategory = e.itemData.name;
    // TODO: Lọc folioData theo dịch vụ nếu cần
    console.log('Chọn nhóm dịch vụ:', selectedCategory);
  }
  onEdit() {
  // TODO: Thực hiện sửa dịch vụ được chọn
}

onDelete() {
  // TODO: Thực hiện xóa dịch vụ
}

onPrint() {
  // TODO: In hóa đơn / danh sách
}

}
