import { Component, ElementRef, ViewChild, OnInit, HostListener } from '@angular/core';
import { LaundryListService } from 'src/app/_services/laundryList.service';
import { LaundryList } from 'src/app/model/LaundryList';

@Component({
  selector: 'app-laundry-bill-history',
  templateUrl: './laundry-bill-history.component.html',
  styleUrls: ['./laundry-bill-history.component.scss'],
})
export class LaundryBillComponent implements OnInit {

  onServiceSelect(arg0: any, arg1: string) {}

  @ViewChild('alertBox') alertBox!: ElementRef<HTMLDivElement>;

  searchData: string = '';
  packageId: '';

  constructor(private laundryListService: LaundryListService) {}
  ngOnInit(): void {
    this.laundryListService.getlaundryList().subscribe((data: any[]) => {
      this.dataLaundryList = data.map((item) => ({
        id: item.id,
        code: item.code,
        name: item.name,
        nameEnglish: item.nameEnglish,
        laundry: item.laundry,
        dryCleaning: item.dryCleaning,
        iron: item.iron,
        currencyId: item.Currency,
        type: item.type,
        pos: item.pos,
        isDefault: item.isDefault,
        active: item.active,

        selectedLaundry: true,
        selectedDryCleaning: false,
        selectedIron: false,
        total: 0,
      }));

      // phân loại 2 bảng đồ nam và nữ
      this.maleList = this.dataLaundryList.filter((x) => x.type === 0);
      this.femaleList = this.dataLaundryList.filter((x) => x.type === 1);
    });

  }

 
  // thêm hàng đã được chọn
  addSelectedItems() {
    if (!this.selectedRow) {
      alert('vui lòng chọn hàng');
      return;
    }
    console.log('Đã thêm hàng:', this.selectedRow);
  }

  dataLaundryList: any[] = [];
  selectedRow: any = null;
  maleList: any[] = [];
  femaleList: any[] = [];

  filter = {
    soPhieu: '',
    Date: '',
    Time: '',
    PackageId: '',
    Total: '',
    TotalFinal: '',
    Active: '',
    nguoiTaoPhieu: '',
  };
  soPhieuText: string = '';
  soPhieu: string = '';
  Date: '';
  Time: string = '';
  // lựa chọn đơn vị tiền tệ
  Currency: string = '';
  Currencies = [];

  // phần chọn trả trong ngày, trả sau và tính chiết khấu
  Tratrongngay: boolean = false;
  Trasau: boolean = false;
  PhanTram: number = 0;
  KetQua: number = 0;

  // trả trong ngày hay trả sau
  traOptions = [
    { text: 'Trả trong ngày', value: 'ngay' },
    { text: 'Trả sau', value: 'sau' },
  ];

  traOption: string = 'sau'; // giá trị được chọn

  onRadioChange(e: any) {
    this.traOption = e.value;

    this.Tratrongngay = e.value === 'ngay';
    this.Trasau = e.value === 'sau';

    if (this.Trasau) {
      this.PhanTram = 0;
      this.KetQua = 0;
    }
  }

  // lựa chọn số phòng
  soPhong: string = '';
  Zoom = [];

  // lựa chọn dịch vụ
  Service = [];
  manager = [];

  // Khi submit hoặc xử lý form
  save() {
    console.log('Form data:', this.filter);
  }

  onSearch(): void {
    console.log('Search filter =', this.filter);
  }

  
 
  // hiện thị thông báo cập nhật
  showAlert(message: string): void {
    if (this.alertBox) {
      this.alertBox.nativeElement.innerHTML =
        '✅ Cập nhật thành công: ' + message;
    }
  }

  // When focus changes to another cell, remember it for keyboard toggling
  onFocusedCellChanged(e: any) {
    this.focusedCell = e;
    // console.log('[FOCUS] row', e?.rowIndex, 'col', e?.column?.dataField);
  }

  // Allow toggling checkbox cells with Space anywhere
  @HostListener('window:keydown', ['$event'])
  onWindowKeyDown(event: KeyboardEvent) {
    if (!this.isGridActive) return; // only when grid is focused
    if (event.key === ' ' || event.code === 'Space' || event.key === 'Enter') {
      const e = this.focusedCell;
      if (!e || !e.column || !e.component) return;
      const col = e.column.dataField as string;
      const targetField = this.getTargetServiceField(col);
      if (!targetField) return;
      const rowIndex = e.rowIndex;
      const data = e.data || (e.component?.getVisibleRows?.()[rowIndex]?.data);
      this.applyServiceSelection(e.component, rowIndex, data, targetField);
      event.preventDefault();
    }
  }

  // Grid-level keydown (alternative to HostListener) — triggers only when grid has focus
  onGridKeyDown(e: any) {
  const ev: KeyboardEvent = e?.event;
  if (!ev) return;

  const fc = this.focusedCell;
  if (!fc || !fc.column || !fc.component) return;

  const col = fc.column.dataField as string;
  const grid = fc.component;
  const rowIndex = fc.rowIndex;
  
  const getVisibleRows = grid.getVisibleRows?.() || [];
  const data = getVisibleRows[rowIndex]?.data;
  if (!data) return;

  // 🧩 TRƯỜNG HỢP 1: đang ở cột dịch vụ (giặt ủi / giặt khô / ủi)
  if (['selectedLaundry', 'selectedDryCleaning', 'selectedIron'].includes(col)) {
    if (ev.key === ' ' || ev.code === 'Space' || ev.key === 'Enter') {
      const targetField = this.getTargetServiceField(col);
      if (!targetField) return;

      this.applyServiceSelection(grid, rowIndex, data, targetField);
      ev.preventDefault();
    }
  }

  // 🧩 TRƯỜNG HỢP 2: đang ở cột số lượng (pos)
  else if (col === 'pos' && ev.key === 'Enter') {
    // Gọi tính thành tiền
    const cellElement = grid.getCellElement(rowIndex, 'total');
    const inputElement = cellElement?.querySelector('input');
    if (inputElement) {
      const newValue = parseFloat((inputElement as HTMLInputElement).value);
      if (!isNaN(newValue)) {
        grid.cellValue(rowIndex, 'pos', newValue);

        // gọi hàm tính thành tiền
        this.computeTotal(grid, rowIndex, grid.getVisibleRows()[rowIndex].data);
        // Giữ lại focus ở hàng hiện tại
        grid.saveEditData();
        grid.focus(grid.getCellElement(rowIndex, col));

    ev.preventDefault();
    }
  }
} 
}  

onRowUpdated(e: any) {
  const grid = e.component;
  const row = e.data;
  const rowIndex = grid.getRowIndexByKey(e.key);  

  // Khi hàng có cột pos được nhập mới
  if (row.pos && rowIndex >= 0) {
    this.computeTotal(grid, rowIndex, row);
  }
  grid.saveEditData();
  grid.focus(grid.getCellElement(rowIndex, 'pos'));
}


  onGridFocusChange(active: boolean) {
    this.isGridActive = active;
    if (!active) {
      // optionally clear focused cell to avoid stale toggles
      // this.focusedCell = null;
    }
  }

  private getTargetServiceField(
    colField: string
  ): 'selectedLaundry' | 'selectedDryCleaning' | 'selectedIron' | null {
    if (colField === 'selectedLaundry' || colField === 'laundry') return 'selectedLaundry';
    if (colField === 'selectedDryCleaning' || colField === 'dryCleaning') return 'selectedDryCleaning';
    if (colField === 'selectedIron' || colField === 'iron') return 'selectedIron';
    return null;
  }

  private applyServiceSelection(
    grid: any,
    rowIndex: number,
    data: any,
    targetField: 'selectedLaundry' | 'selectedDryCleaning' | 'selectedIron'
  ) {
    if (!grid) return;
    // Resolve data if not provided
    const rowData = data || (grid.getVisibleRows?.()[rowIndex]?.data);
    if (!rowData) return;

    // Reset all, then set target true
    rowData.selectedLaundry = false;
    rowData.selectedDryCleaning = false;
    rowData.selectedIron = false;
    rowData[targetField] = true;

    // Push values to grid cells
    grid.cellValue(rowIndex, 'selectedLaundry', rowData.selectedLaundry);
    grid.cellValue(rowIndex, 'selectedDryCleaning', rowData.selectedDryCleaning);
    grid.cellValue(rowIndex, 'selectedIron', rowData.selectedIron);
    grid.repaintRows?.([rowIndex]);

     this.computeTotal(grid, rowIndex, rowData);
  }




 // Track the currently focused cell in any grid
  private focusedCell: any = null;
  // Track whether any laundry grid currently has focus
  isGridActive = false;
  onCheckChanged(e: any) {
    if (!e || !e.column) {
      return;
    }
    const field = e.column.dataField;
    if (
      !['selectedLaundry', 'selectedDryCleaning', 'selectedIron'].includes(
        field
      )
    ) {
      return;
    }
    const grid = e.component;
    const rowIndex = e.rowIndex;
    const data = e.data;

    console.log('Click cell', field, 'row', rowIndex, data);

    this.applyServiceSelection(grid, rowIndex, data, field);
  }

 



  	
// tính thành tiền khi thay đổi giá trị trong ô
  onRowSelected(e: any) {
  if (!e || !e.column) return;

  const field = e.column.dataField;
  const row = e.data;
  const grid = e.component;

              // Nếu không phải các cột cần tính toán thì bỏ qua
  if (!['selectedLaundry', 'selectedDryCleaning', 'selectedIron', 'pos'].includes(field)) {
    return;
  }
  this.computeTotal(grid, e.rowIndex, row);
}

  computeTotal(grid:any, rowIndex:number, row:any) {
  let selectedPrice = 0;
  
  if (row.selectedLaundry) {
    selectedPrice = row.laundry;
} else if (row.selectedDryCleaning) {
    selectedPrice = row.dryCleaning;
} else if (row.selectedIron) {
    selectedPrice = row.iron;
}
  if (selectedPrice && row.pos > 0) {
    row.total = selectedPrice * row.pos;
  } else {
    row.total=0;
  }
  grid.cellValue(rowIndex, 'total', row.total);
}

}
