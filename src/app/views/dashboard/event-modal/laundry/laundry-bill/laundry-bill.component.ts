import { Component, ElementRef, ViewChild, OnInit, HostListener } from '@angular/core';
import { DxDataGridComponent } from 'devextreme-angular';
import { LaundryInvoiceSaveRequest, LaundryListService } from 'src/app/_services/laundryList.service';
import { TblCurrency } from 'src/app/model/TblCurrency';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { TblPackages } from 'src/app/model/tblPackages';
import { PackagesService } from 'src/app/_services/packages.service';
import { TblRooms } from 'src/app/model/tblRooms';
import { ReservationInfoDTO } from 'src/app/model/ReservationInfoDTO';
import { TblGuestPackage } from 'src/app/model/TblGuestPackage';
import { TblLaundryInvoice } from 'src/app/model/TblLaundryInvoice';
import { TblLaundryInvoiceDetail } from 'src/app/model/TblLaundryInvoiceDetail';
import Swal from 'sweetalert2';



@Component({
  selector: 'app-laundry-bill',
  templateUrl: './laundry-bill.component.html',
  styleUrls: ['./laundry-bill.component.scss'],
})



export class LaundryBillComponent implements OnInit {
  
 dataLaundryList: any[] = []
  selectedRow: any = null
  maleList: any[] = []
  femaleList: any[] = []
  orderList: any[] = []
  isUpdate = false;
  focusedMale: any = null
  focusedFemale: any = null
  selectedRoomNo: number | null = null;
  reservations: ReservationInfoDTO[] = [];
  invoiceRequest: any;
  invoiceId: number | undefined;
  resId: number | null = null; 
  filter = {
    soPhieu: '',
    PackageId: '',
    Active: '',
    ServiceCharge: true,
    isVAT: true, 
    PhanTram: 10,
    KetQua: 0,
    Tratrongngay: false,
    Trasau: true

   };
  selectedUserId: number | null = null;
  selectedUsername: string = '';
  soPhieuText: string = '';
  soPhieu: string = '';
  Date: string | number | Date = new Date();
  Time: string | number | Date = new Date();
  Amount: number; 
  Total: number;  
  totalWithTraNgay: number;
  // lựa chọn đơn vị tiền tệ
  dataCurrency: { id: number | undefined; code: string | undefined }[] = [];
  dataPackages: { id: number | undefined; name: string | undefined }[] = [];
  currencyId: number | null = null;
  serviceId: number | null = null;
  PhanTram: number = 10;
  KetQua: number = 0;
  isPercentEnabled: boolean = false;   // biến xử lí khi thay đổi giá trị phần trăm chiết khấu
  hoverRowIndex: number | null = null;
  focusedRowIndex: number | null = null;
  // lựa chọn số phòng
  soPhong: string = '';
  Rooms:TblRooms[] = [];
  // người tạo phiếu
  managerList: { id: number; userFullName: string}[] = [];
  selectedGuestName: string = '';
  rooms: TblRooms[] = [];
  folioData: TblGuestPackage[] = [];
  roomGuestList: { resId: number, roomNo: number, firstName: string}[] = [];
  selectedResCode: string | null = null;
  selectedRoomKey: string | null = null;
  invoiceNumber: string = '';
  regularService: number = 1; 
  serviceCharge: any;
  vat: any;
  note: string = '';
  serviceChargeRate: number = 0.05;
  vatRate: number = 0.10;
  serviceChargePercent: number = 5;
  vatPercent: number = 10;
  // phần chọn trả trong ngày, trả sau 
   traOptions = [
      { text: 'Trả trong ngày', value: 'ngay' },
      { text: 'Trả sau', value: 'sau' }
    ];
    traOption = this.filter.Trasau ? 'sau' : 'ngay'; 
 
  




  @ViewChild('alertBox') alertBox!: ElementRef<HTMLDivElement>;
  @ViewChild(DxDataGridComponent) grid!: DxDataGridComponent;
  route: any;
  resCode: any;
  roomId: any;
  guestName: any;
  
  
 

  

  constructor(private laundryListService: LaundryListService, private reservationsService: ReservationsService, private packagesService: PackagesService) {}
  ngOnInit(): void { // hàm khởi tạo khi component được tạo ra, 
    
  //    const token = this.route.snapshot.paramMap.get('token');

  // if (token) {
  //   const decoded = JSON.parse(atob(token.replace(/-/g, '+').replace(/_/g, '/')));

  //   console.log('Dữ liệu từ homepage:', decoded);

  //   this.resCode = decoded.resCode;
  //   this.roomId = decoded.roomId;
  //   this.guestName = decoded.guestName;
  // }



    this.loadCurrency();
    this.loadPackages();
    this.loadNextInvoice();
    this.loadLuandryList();
    this.loadRoomsAndGuests();
    this.onUpdate();
    this.loadManager();
  }

  
  
  loadLuandryList(): void {
    this.laundryListService.getlaundryList().subscribe((data: any[]) => {
      this.dataLaundryList = data.map((item) => ({
        id: item.id,
        code: item.code,
        name: item.name,
        nameEnglish: item.nameEnglish,
        currencyId: item.Currency,
        type: item.type,
        note: null,
        pos: item.pos,
        isDefault: item.isDefault,
        active: item.active,
        laundryPrice: item.laundry,
        dryCleaningPrice: item.dryCleaning,
        ironPrice: item.iron,
        selectedLaundry: true,
        selectedDryCleaning: false,
        selectedIron: false,
        laundry: item.laundry,
        dryCleaning: 0,
        iron: 0,
        total: 0,
       
       
      }))

      // phân loại 2 bảng đồ nam và nữ
      this.maleList = this.dataLaundryList.filter((x) => x.type === 0);
      this.femaleList = this.dataLaundryList.filter((x) => x.type === 1);
      
    })
  }
  // hàm lấy số phiếu mới
  loadNextInvoice() {
  this.laundryListService.getMaxInvoice().subscribe({
    next: (res) => {
      console.log("Số phiếu lớn nhất BE trả về:", res);

      // Nếu BE trả về string dạng: "000123"
      const maxNumber = parseInt(res || "0", 10);

      // Tăng lên 1 rồi format thành 6 số
      const nextNumber = (maxNumber + 1).toString().padStart(6, '0');

      this.invoiceNumber = nextNumber;

      console.log("Số phiếu mới:", this.invoiceNumber);
    },
    error: (err) => {
      console.error("Lỗi lấy số phiếu:", err);
    }
  });
}

  // hàm lấy ra danh sách phòng + khách đã checkin (hàm bind dữ liệu cho dropdown chọn số phòng)
  loadRoomsAndGuests() {
      this.laundryListService.getResIdInvoice().subscribe((data: any[]) => {
        this.roomGuestList = data.map((item) => ({
          resId: item.resId,
          roomNo: item.roomNo,
          firstName: item.firstName,
          selectedGuestName: item.firstName
      })
    )
  });
  
  }
onRoomChanged(e: any) {

  const selectedRoomNo = e.value;   // user chọn phòng

  const roomFound = this.roomGuestList.find(
    r => r.roomNo === selectedRoomNo
  );                                // tìm phòng tương ứng

  this.selectedGuestName = roomFound?.firstName ?? '';
                                  // gán tên khách
  this.resId = roomFound?.resId ?? null;

  console.log("ResId sau khi chọn phòng:", this.resId);
  console.log("Tên khách:", this.selectedGuestName);
  console.log("roomno:", selectedRoomNo);

}

// hàm lấy ra danh sách user đang đăng nhập (để hiển thị người tạo phiếu)
  loadManager() {
      this.laundryListService.getUserIdInvoice().subscribe((data: any[]) => {
        console.log("DATA FROM BE:", data);
        this.managerList = data.map((item) => ({
          id: item.id,
          userFullName: item.userFullName
      }))
      console.log("managerList:", this.managerList);
  });
     
  }

  onUserChanged(e: any) {
      const selectedUserId = e.value;   
      const userFound = this.managerList.find(
        u => u.id === selectedUserId      // tìm user tương ứng
      );  
      if (userFound && userFound.id !== undefined) {
        this.selectedUserId = userFound.id;          // dùng để lưu DB
        this.selectedUsername = userFound.userFullName ?? '';  // nếu cần hiển thị lại
    }  
    console.log("Selected User ID:", this.selectedUserId);                            
  }

// Hàm xử lí tích chọn trả trong ngày, trả sau
  onRadioChanged(e: any) {
    this.traOption = e.value;

    // cập nhật filter tương ứng
    this.filter.Tratrongngay = e.value === 'ngay';
    this.filter.Trasau = e.value === 'sau';

    this.regularService = e.value === 'sau' ? 1 : 0;


    if (e.value === 'ngay') {
      this.isPercentEnabled = true;

    if (!this.PhanTram || this.PhanTram <= 0 || this.PhanTram == null || this.PhanTram === undefined || isNaN(this.PhanTram)) {
     this.PhanTram = 10;
    
    } 
    
  }

    if(e.value === 'sau') {
      this.isPercentEnabled = false;
      this.PhanTram = 0;   
      this.KetQua = 0; 
      this.totalWithTraNgay = this.Total;   
    }
    this.updateOrderListTotal();
  }
  
  onPercentChanged(e: any) {
    this.PhanTram = e.value;
  
    this.updateOrderListTotal();
  }
 

  
 
  // hiện thị thông báo cập nhật
  showAlert(message: string): void {
    if (this.alertBox) {
      this.alertBox.nativeElement.innerHTML =
        '✅ Cập nhật thành công: ' + message;
    }
  }

 
  private focusedCell: any = null // biến này lưu trữ thông tin về ô hiện tại đang được focus trong DataGrid
  isGridActive = false; // biến này biểu thị trạng thái hoạt động của DataGrid, true nếu đang hoạt động (focus), false nếu không
  
onGridKeyDown(e: any) {
  const ev: KeyboardEvent = e?.event;
  const fc = this.focusedCell;
  if (!fc || !fc.column || !fc.component) return;

  const field = fc.column.dataField;
  const grid = fc.component;
  const rowIndex = fc.rowIndex;

  const realRow = grid.getVisibleRows()[rowIndex]?.data;
  if (!realRow) return;

  if (['selectedLaundry', 'selectedDryCleaning', 'selectedIron'].includes(field)) {
    
    e.event?.preventDefault?.();
    e.event?.stopImmediatePropagation?.();

    // SPACE chọn dịch vụ
    if (ev.key === ' ') {
      ev.preventDefault();
      ev.stopImmediatePropagation();

      const targetField = this.getTargetServiceField(field);
      if (!targetField) return;

      const currentValue = grid.cellValue(rowIndex, targetField);
      const newValue = !currentValue;

      if (newValue) {
        this.applyServiceSelection(grid, rowIndex, realRow, targetField);
      }

      this.computeTotal(grid, rowIndex, realRow);
      this.updateOrderListTotal();

      grid.refresh(true);
      return;
    }

    // ENTER chỉ focus, không toggle
    if (ev.key === 'Enter') {
      ev.preventDefault();
      return;
    }
  }

  // Xử lý ô pos (nhập số lượng)
  else if (field === 'pos' && ev.key === 'Enter') {
    const cellElement = grid.getCellElement(rowIndex, 'pos');
    const input = cellElement?.querySelector('input');

    if (input) {
      const newValue = parseFloat(input.value);
      if (!isNaN(newValue)) {
        grid.cellValue(rowIndex, 'pos', newValue);
      }
    }

    grid.cancelEditData();
    return;
  }
}

onCheckChanged(e: any) {
  
if (!e || !e.column) return;

  const field = e.column.dataField;
  if (!['selectedLaundry', 'selectedDryCleaning', 'selectedIron'].includes(field)) return;

  const grid = e.component;
  const rowIndex = e.rowIndex;
  const data = e.data;

  const targetField = this.getTargetServiceField(field);
  if (!targetField) return;

  this.applyServiceSelection(grid, rowIndex, data, targetField);
  this.computeTotal(grid, rowIndex, data);
  this.updateOrderListTotal();
  grid.cancelEditData();
}

 
  onRowUpdated(e: any) { // hàm này sẽ được gọi mỗi khi một hàng trong DataGrid được cập nhật
  const grid = e.component; 
  const row = e.data; 
  const rowIndex = grid.getRowIndexByKey(e.key); 
    

  if (parseFloat(row.pos) > 0) { 
    this.computeTotal(grid, rowIndex, row); 
  }
  else { 
    row.pos = null; 
    row.total = 0;
   
  } 

    grid.cellValue(rowIndex, 'pos', row.pos);
    grid.cellValue(rowIndex, 'total', row.total);
    this.updateOrderListTotal();
        
    grid.cancelEditData();  // gọi hàm grid.cancelEditData() để kết thúc trạng thái chỉnh sửa dữ liệu trong DataGrid
    
}


private getTargetServiceField( // hàm này dùng để xác định trường dữ liệu mục tiêu dựa trên colField được truyền vào
    colField: string // đây là tham số đầu vào có kiểu dữ liệu string, colField đại diện cho tên của cột trong DataGrid
  ): 'selectedLaundry' | 'selectedDryCleaning' | 'selectedIron' | null {
    if (colField === 'selectedLaundry' || colField === 'laundry') return 'selectedLaundry';
    if (colField === 'selectedDryCleaning' || colField === 'dryCleaning') return 'selectedDryCleaning'; 
    if (colField === 'selectedIron' || colField === 'iron') return 'selectedIron'; 
    return null; // nếu không trùng khớp gì cả trả về null
  }



applyServiceSelection(grid: any, rowIndex: number, data: any, targetField: string) {

  
  data.selectedLaundry = false;
  data.selectedDryCleaning = false;
  data.selectedIron = false;

  data[targetField] = true;

  // Gán giá đúng theo service
  data.laundry = targetField === 'selectedLaundry' ? data.laundryPrice : 0;
  data.dryCleaning = targetField === 'selectedDryCleaning' ? data.dryCleaningPrice : 0;
  data.iron = targetField === 'selectedIron' ? data.ironPrice : 0;

  grid.cellValue(rowIndex, 'selectedLaundry', data.selectedLaundry);
  grid.cellValue(rowIndex, 'selectedDryCleaning', data.selectedDryCleaning);
  grid.cellValue(rowIndex, 'selectedIron', data.selectedIron);

  grid.cellValue(rowIndex, 'laundry', data.laundry);
  grid.cellValue(rowIndex, 'dryCleaning', data.dryCleaning);
  grid.cellValue(rowIndex, 'iron', data.iron);

 
  this.computeTotal(grid, rowIndex, data);
}

// hàm để tính toán tổng tiền dựa trên dịch vụ đã chọn và số lượng (pos) trong một hàng cụ thể của DataGrid
computeTotal(grid: any, rowIndex: number, row: any) {

  const hasPos =
    row.pos !== null &&
    row.pos !== '' &&
    !isNaN(row.pos);

  if (!hasPos) {
    row.total = 0;
    grid.cellValue(rowIndex, 'total', 0);
    return;
  }

  let selectedPrice = 0;

  if (row.selectedLaundry) selectedPrice = row.laundry;
  else if (row.selectedDryCleaning) selectedPrice = row.dryCleaning;
  else if (row.selectedIron) selectedPrice = row.iron;

  // 🔥 LUÔN nhân, kể cả khi selectedPrice = 0
  row.total = Number(selectedPrice) * Number(row.pos);

  grid.cellValue(rowIndex, 'total', row.total);
}







// gọi hàm này ra để xử lí sự kiện chọn hàng đang được thanh hover trỏ vào
  onFocusedRowChanged(e: any, type: 'male'| 'female') {
  if(!e || !e.row || !e.row.data) return; 
  if(type === 'male') this.focusedMale = e.row.data //nếu kiểu dữ liệu là male là người dùng đang chọn sản phẩm ở đồ nam, lưu dữ liệu hàng được focus vào biến this.focusedMale 
  else this.focusedFemale = e.row.data // ngược lại sẽ this.focusedFemale
  }

// thêm hàng đã được chọn
  addSelectedItems() {
  const itemsToAdd: any[] = [];

  const selectedMale = this.maleList.filter(x => (x.pos ?? 0) > 0);
  itemsToAdd.push(...selectedMale.map(x => this.mapToOrderRow(x)));

  const selectedFemale = this.femaleList.filter(x => (x.pos ?? 0) > 0);
  itemsToAdd.push(...selectedFemale.map(x => this.mapToOrderRow(x)));

  if (itemsToAdd.length) {
    this.orderList = [...this.orderList, ...itemsToAdd];
  }

// reset bảng sản phẩm (KHÔNG ảnh hưởng bảng phiếu)
  selectedMale.forEach(x => { x.pos = null; x.total = 0; x.note = null });
  selectedFemale.forEach(x => { x.pos = null; x.total = 0; x.note = null });

  this.updateOrderListTotal();
}

mapToOrderRow(item: any) {
  return {
    orderRowId: crypto.randomUUID(),
    id: item.id,                 
    code: item.code,
    name: item.name,
    note: item.note,
    // giá niêm yết
    laundryPrice: item.laundryPrice,
    dryCleaningPrice: item.dryCleaningPrice,
    ironPrice: item.ironPrice,

    // giá dịch vụ đang chọn (để lưu DB)
    laundry: item.laundry,
    dryCleaning: item.dryCleaning,
    iron: item.iron,

    selectedLaundry: item.selectedLaundry,
    selectedDryCleaning: item.selectedDryCleaning,
    selectedIron: item.selectedIron,

    pos: item.pos,
    total: item.total,

    CurrencyId: item.CurrencyId   
  };
}

// bắt sự kiện backspace để xóa dòng đang focus
@HostListener('window:keydown.delete', ['$event'])
onKeyDown(event: any) {
  if(event.key === 'Delete' || event.keyCode === 46) {
 
    this.deleteFocusedOrderRow();
  }  
}
// hàm xóa dòng đang được focus trong bảng orderList
deleteFocusedOrderRow() {
  if (!this.grid) return;

  const grid = this.grid.instance; 
  const focusedKey = grid.option('focusedRowKey'); 
    if (!focusedKey) return; 
  
    this.orderList = this.orderList.filter(x => x.orderRowId !== focusedKey);

  this.updateOrderListTotal();
  grid.refresh(); 
}

onServiceChange() {
  this.serviceChargeRate = this.filter.ServiceCharge ? 0.05 : 0;
}

onVatChange() {
  this.vatRate = this.filter.isVAT ? 0.1 : 0;
}





// hàm xử lí phần tính toán phí dịch vụ, thuế VAT và tổng tiền cuối cùng (sau khi tích trả trong ngày hoặc trả sau)
updateOrderListTotal() {
  const totalMoney = this.orderList.reduce((sum, item) => sum + (item.total || 0), 0);

  let serviceCharge = 0;
  let vat = 0;

  // tích vào checkbox phí dịch vụ
  if (this.filter.ServiceCharge) {
    serviceCharge = totalMoney * (this.serviceChargeRate || 0);
  }
  
  // tích vào checkbox thuế VAT
  if (this.filter.isVAT) {
    vat = (totalMoney + serviceCharge) * (this.vatRate || 0);
  }
  
  // cập nhật lại tổng tiền sau khi tính phí dịch vụ và thuế VAT
  const totalFinal = totalMoney + serviceCharge + vat;

this.Amount = totalMoney;
this.Total = totalFinal;

if (this.isPercentEnabled === true && this.PhanTram > 0) {
  this.KetQua = (this.PhanTram * totalFinal) / 100;
}
else {
  this.KetQua = 0;
}
this.totalWithTraNgay = totalFinal + this.KetQua;
}

// tải danh sách tiền tệ
  loadCurrency(): void {
      this.reservationsService.getCurrency().subscribe(
        (data: TblCurrency[]) => {
          // 1. Map dữ liệu để hiển thị
          this.dataCurrency = data.map((source) => ({
            id: source.id ? Number(source.id) : undefined,
            code: source.code ?? undefined,
          }));
          const vnd = this.dataCurrency.find(x => x.code?.toUpperCase() === 'VND');
          if (vnd && vnd.id) {
            this.currencyId = vnd.id;   // 👈 Chọn ngay VND
          }
        },
        (error) => {
          // console.error('Lỗi khi lấy danh sách tiền tệ:', error);
        }
      );
    }

  // tải danh sách gói dịch vụ
  loadPackages() {
    this.packagesService.getPackages().subscribe(
      (data: TblPackages[]) => {
        this.dataPackages = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        const defaultPackage = this.dataPackages.find( x => x.name?.toUpperCase() === 'LAUNDRY SERVICE');
          if (defaultPackage) {
            this.serviceId = defaultPackage.id ?? null;
          }


      
       
      
        console.log("Phương thức thanh toán:", this.dataPackages);
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu phương thức thanh toán:', error);
      }
    );
  }
  

  
  // hàm xử lí chọn ngày tạo phiếu
  onWashDateValueChanged(e: any): void {
  // Trường hợp DevExtreme trả về Date object (chọn từ calendar)
  if (e && e.value instanceof Date) {
    const dt = e.value as Date;
    if (!isNaN(dt.getTime())) {
      this.Date = dt;
      return;
    }
  }

  // Chuyển value về string an toàn
  const raw = e && e.value != null ? String(e.value).trim() : "";

  // Nếu nhập đủ 8 số (ddMMyyyy) -> thêm '/'
  let value = raw;
  if (/^\d{8}$/.test(value)) {
    value = `${value.slice(0, 2)}/${value.slice(2, 4)}/${value.slice(4)}`;
  }

  // Nếu khớp format dd/MM/yyyy -> kiểm tra hợp lệ
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [dd, mm, yyyy] = value.split("/").map(Number);
    const dateObj = new Date(yyyy, mm - 1, dd);

    const isValid =
      dateObj.getFullYear() === yyyy &&
      dateObj.getMonth() === mm - 1 &&
      dateObj.getDate() === dd;
      
    if (isValid) {
      this.Date = dateObj;
      return;
    }
  }
  this.Date = new Date();
}
// hàm chuyển đổi thời gian từ định dạng "HH:MM" sang milliseconds
convertTimeToMillis(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h * 60 + m) * 60 * 1000;
} 

onUpdate(): void {
   
  this.invoiceNumber = this.invoiceNumber || this.soPhieuText;
    if (!this.invoiceNumber ) {
      alert('Thiếu số phiếu !');
      return;
    }

   

const invoiceRequest: TblLaundryInvoice = {
    id: this.invoiceId,
    invoiceNumber: this.invoiceNumber,
    createdDate: this.Date,
    createdTime: this.Time instanceof Date? this.Time.getTime(): Number(this.Time),
    isService: this.filter.ServiceCharge ? 1 : 0,
    isVat: this.filter.isVAT? 1 : 0,
    amount: this.Amount,
    regularService: this.regularService,
    sameDayService: this.regularService === 0 ? this.PhanTram : 0,
    service: this.regularService === 0 ? this.KetQua : 0,
    total: this.totalWithTraNgay || 0,
    serviceCharge: this.filter.ServiceCharge ? this.serviceChargePercent : 0,
    vat: this.filter.isVAT ? this.vatPercent : 0,
    note: this.note,
    packageId: this.serviceId,
    currencyId: this.currencyId,
    resId: this.resId,
    voucher: this.soPhieuText,
    staffId: this.selectedUserId,
    selected: false
};

  const invoiceDetailRequest: TblLaundryInvoiceDetail[] = this.orderList.map(item => ({
    laundryId: item.id,
    amount: item.total,
    qty: item.pos,
    laundry: item.laundry,
    dryCleaning: item.dryCleaning,
    iron: item.iron,
    currencyId: this.currencyId,
    dateCreate: this.Date,
    service: this.regularService === 0 ? this.KetQua : 0,
    note: item.note
  }));

const request: LaundryInvoiceSaveRequest = {
    laundryInvoiceRequest: invoiceRequest,
    laundryInvoiceDetailRequest: invoiceDetailRequest
  };
console.log("REQUEST SEND >>>", request);
console.log("ID đặt phòng (resId) sẽ được gửi lên BE:", this.resId),



  // ===== 3. Gọi API =====
  this.laundryListService.createOrUpdateLaundryInvoice(request, this.isUpdate).subscribe({
    next: (res) => {
    if (!this.isUpdate) { 
    const invoiceId = res.id; // ← ID từ BE trả về
      console.log("Invoice ID vừa tạo:", invoiceId);
    
      this.isUpdate = true; // Chuyển sang trạng thái update sau lần lưu đầu tiên
   
    }
       Swal.fire({
              icon: 'success',
              title: 'Thành công',
              text: this.isUpdate
                ? 'Cập nhật phiếu thành công!'
                : 'Lưu phiếu thành công!',
              
             });

    },
    error: (err) => {
     
      Swal.fire({
               icon: 'error',
               title: 'Lỗi',
               text: 'Lưu phiếu thất bại!',
              
             });
    }         
  });
  }
 
  loadNewInvoice() {
        const now = new Date();
        this.Date = now;
        this.Time = now;
        this.isUpdate = false;
        this.loadNextInvoice(); // Tự động lấy số phiếu mới
        this.selectedRoomNo = null;
        this.selectedGuestName = '';
        this.resId = null;
        this.Amount = 0;
        this.Total = 0;
        this.KetQua = 0;
        this.PhanTram = 10;
        this.traOption = 'sau';
        this.filter.Tratrongngay = false;
        this.orderList = [];
        this.selectedUserId = null;
        this.note = '';
    console.log("Đã reset về phiếu mới");
  }

  onClearForm() {

  Swal.fire({
    icon: 'question',
    title: 'Xóa trắng phiếu?',
    text: 'Dữ liệu hiện tại sẽ bị xóa.',
    showCancelButton: true,
    confirmButtonText: 'Đồng ý'
  }).then((result) => {
    if (result.isConfirmed) {
      this.loadNewInvoice();
    }
  });

}


}
  