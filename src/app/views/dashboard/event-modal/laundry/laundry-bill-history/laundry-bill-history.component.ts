
import { Component, ElementRef, ViewChild, OnInit  } from "@angular/core";
import { LaundryListService } from 'src/app/_services/laundryList.service';
import { LaundryList } from "src/app/model/LaundryList";




@Component({
  selector: 'app-laundry-bill-history',
  templateUrl: './laundry-bill-history.component.html',
  styleUrls: ['./laundry-bill-history.component.scss']
})
export class LaundryBillComponent implements OnInit {
 
  // chọn 1 trong 3 dịch vụ
onCheckChanged(e: any) {
  const field = e.column.dataField;
  const grid = e.component;
  const rowIndex = e.rowIndex;
  const data = e.data;

      console.log("2",data.selectedLaundry);
  // Luôn đảm bảo chỉ có 1 tick duy nhất
  if (field === 'selectedLaundry') {
    data.selectedLaundry = true;
    data.selectedDryCleaning = false;
    data.selectedIron = false;
    console.log("1",data.selectedLaundry);
  } else if (field === 'selectedDryCleaning') {
    data.selectedDryCleaning = true;
    data.selectedLaundry = false;
    data.selectedIron = false;
  } else if (field === 'selectedIron') {
    data.selectedIron = true;
    data.selectedLaundry = false;
    data.selectedDryCleaning = false;
  }

  // Cập nhật lại giá trị trong grid
  grid.cellValue(rowIndex, 'selectedLaundry', data.selectedLaundry);
  grid.cellValue(rowIndex, 'selectedDryCleaning', data.selectedDryCleaning);
  grid.cellValue(rowIndex, 'selectedIron', data.selectedIron);

  // Làm mới hàng đó để cập nhật giao diện
  grid.repaintRows([rowIndex]);
}











onServiceSelect(arg0: any,arg1: string) {

}

 
  
  

 
  
  
 
  @ViewChild('alertBox') alertBox!: ElementRef<HTMLDivElement>;

 
  

 

  searchData: string = '';
  packageId: '' 
  
  constructor(
    private laundryListService: LaundryListService
  ) {}
  ngOnInit(): void {
    this.laundryListService.getlaundryList().subscribe((data: any[]) => {
      this.dataLaundryList = data.map(item => ({
        id:item.id,
        code:item.code,
        name:item.name,
        nameEnglish:item.nameEnglish,
        laundry:item.laundry,
        dryCleaning:item.dryCleaning, 
        iron:item.iron,
        currencyId:item.Currency,
        type:item.type,
        pos:item.pos,
        isDefault:item.isDefault, 
        active:item.active,

       
        selectedLaundry: false,
        selectedDryCleaning: false,
        selectedIron: false,
        total: 0
    }));  
    
        // phân loại 2 bảng đồ nam và nữ
        this.maleList = this.dataLaundryList.filter(x => x.type === 0);
        this.femaleList = this.dataLaundryList.filter(x => x.type === 1);
    })

    this.maleList.forEach(item => {
    if (
      !item.selectedLaundry &&
      !item.selectedDryCleaning &&
      !item.selectedIron
    ) {
      // Nếu chưa chọn dịch vụ nào → mặc định chọn Giặt ủi
      item.selectedLaundry = true;
      item.selectedDryCleaning = false;
      item.selectedIron = false;
    }
  });
  };

    
  







    // Khi người dùng chọn 1 hàng trong grid
    onRowSelected(e: any) {
      this.selectedRow = e.selectedRowsData[0];
      console.log('Hàng được chọn:', this.selectedRow);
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
    Time: '' , 
    PackageId: '',
    Total: '',   
    TotalFinal: '',
    Active:'',
    nguoiTaoPhieu:''
    
  };
  soPhieuText: string = '';
  soPhieu: string = '';
  Date: '';   
  Time:  string = '' ; 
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
  { text: 'Trả sau', value: 'sau' }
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
  soPhong: string= '';
  Zoom = [];

  // lựa chọn dịch vụ
  Service = []  
  manager = []

 


  // Khi submit hoặc xử lý form
  save() {
    console.log('Form data:', this.filter);
  }

  onSearch(): void {
    console.log('Search filter =', this.filter);
    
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


