import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import { TblNationality } from '../../../../../model/TblNationality';
import { ReservationsService } from '../../../../../_services/reservations.service';
import { HttpClient } from '@angular/common/http';
import { ExcelImportService } from '../../../../../_services/excel.service';
@Component({
  selector: 'app-group-member',
  templateUrl: './groupMember.component.html',
  styleUrls: ['./groupMember.component.scss'],
})
export class GroupMemberComponent implements OnInit {
  @Input() isGroupFormVisible = false;
  @Input() rateTypeId!: number;
  @Input() arrivalDate!: Date | null;
  @Input() departureDate!: Date | null;
  @Input() selectedRooms: any[] = [];
  @Output() close = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<any[]>();
  rooms: any[] = [];
  dataSource: any[] = [];
  guestTypes: any[] = [
    { name: 'Người lớn', id: 'Người lớn' },
    { name: 'Trẻ em', id: 'Trẻ em' },
  ];
  currencies: any[] = [
    { id: 'VND', name: 'VND' },
    { id: 'USD', name: 'USD' },
    { id: 'EUR', name: 'EUR' },
  ];
  isFindCustomerModalVisible: boolean = false;
  selectedRowData: any = null; // Lưu lại dòng nào vừa bấm
  isFindCustomerModalOpen: boolean = false;
  dataNationality: { id: number | undefined; name: string | undefined }[] = [];
  constructor(
    private reservationsService: ReservationsService,
    private http: HttpClient,
    private excelImportService: ExcelImportService
  ) {}

  ngOnInit(): void {
    this.loadNationality();
    // console.log('selectedRooms:', this.selectedRooms);
    //nếu chỉ có 1 người cho 1 phòng thì tự tích representative
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes['selectedRooms'] &&
      this.selectedRooms &&
      this.selectedRooms.length > 0
    ) {
      this.dataSource = this.selectedRooms.map((r) => ({
        manager: r.manager,
        guestType: r.guestType ?? 'Người lớn',
        roomNo: r.roomNo,
        arrivalDate: r.arrivalDate,
        departureDate: r.departureDate,
        roomTypeCode: r.roomTypeCode,
        guestName: r.guestName ?? '',
        dob: r.dob ?? null,
        nationality: r.nationality ?? null,
        noAdults: r.noAdults ?? 1,
        noChildren: r.noChildren ?? 0,
        isBreakfast: r.isBreakfast ?? 1,
        noBreakfast: r.noBreakfast ?? 0,
        price: r.price ?? 0,
        currency: r.currency ?? 'VND',
        note: r.note ?? '',
        id: r.id,
        nights: r.nights,
      }));
    }
  }

  loadNationality(): void {
    this.reservationsService.getNationality().subscribe(
      (data: TblNationality[]) => {
        this.dataNationality = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu guest type:', error);
      }
    );
  }
  dateEditorOptions = {
    displayFormat: 'dd/MM/yyyy',
    useMaskBehavior: false, // Cho phép mask định dạng
    openOnFieldClick: true,
    showClearButton: true,
    invalidDateMessage: 'Vui lòng nhập đúng định dạng dd/MM/yyyy',
    showDropDownButton: false, // ẩn nút lịch nếu muốn gọn
  };

  cancel() {
    this.close.emit();
    this.isGroupFormVisible = false;
  }
  addRow(rowData: any) {
    const clickedIndex = this.dataSource.indexOf(rowData);
    if (clickedIndex === -1) return;
    // console.log('rowData', rowData);

    const newRow = {
      guestType: rowData.guestType,
      roomNo: rowData.roomNo,
      roomTypeCode: rowData.roomTypeCode,
      guestName: '',
      dob: null,
      nationality: rowData.nationality,
      noAdults: null,
      noChildren: null,
      noBreakfast: rowData.noBreakfast,
      price: rowData.price,
      currency: rowData.currency,
      note: '',
      manager: false,
      arrivalDate: rowData.arrivalDate,
      departureDate: rowData.departureDate,
      id: rowData.roomNo + Date.now(),
      nights: rowData.nights,
    };

    const newData = [...this.dataSource];
    newData.splice(clickedIndex + 1, 0, newRow);
    this.dataSource = newData;
    this.updatePeopleCount();
  }

  updatePeopleCount() {
    const groupedRooms = new Map<
      string,
      { adults: number; children: number }
    >();

    // Tính tổng số adults và children cho từng roomCode
    this.dataSource.forEach((row) => {
      const key = row.roomNo;
      if (!groupedRooms.has(key)) {
        groupedRooms.set(key, { adults: 0, children: 0 });
      }
      const current = groupedRooms.get(key)!;
      current.adults += row.guestType == 'Người lớn' ? 1 : 0;
      current.children += row.guestType == 'Trẻ em' ? 1 : 0;
    });
    // console.log('dataSource', this.dataSource);

    // Bước 2: Gán tổng vào từng dòng theo roomCode
    this.dataSource.forEach((row) => {
      const total = groupedRooms.get(row.roomNo);
      if (total) {
        row.noAdults = total.adults;
        row.noChildren = total.children;
        row.noBreakfast = total.adults + total.children;
      }
    });

    // Cập nhật lại để Grid hiển thị đúng
    this.dataSource = [...this.dataSource];
  }
  handleCellClick(e: any) {
    const column = e.column; // Thông tin cột được click
    const cellValue = e.value; // Giá trị của ô
    const rowIndex = e.rowIndex; // Chỉ số dòng

    if (column.dataField === 'guestType') {
      const newValue = cellValue === 'Người lớn' ? 'Trẻ em' : 'Người lớn';
      this.dataSource[rowIndex].guestType = newValue;
      this.updatePeopleCount();
    }
  }

  deleteRow(row: any) {
    this.dataSource = this.dataSource.filter((item) => item !== row);
    if (row.manager) {
      for (let i = 0; i < this.dataSource.length; i++) {
        if (this.dataSource[i].roomNo === row.roomNo) {
          this.dataSource[i].manager = true;
          break;
        }
      }
    }
    this.updatePeopleCount();
  }

  openFindCustomerModal(rowData: any) {
    this.selectedRowData = rowData; // Lưu row đang chọn
    this.isFindCustomerModalOpen = true;
  }
  // Đóng modal tìm khách
  closeFindCustomerModal() {
    this.isFindCustomerModalOpen = false;
  }
  handleGridKeyDown(e: any) {
    const event = e.event;

    if (event.key === 'F2') {
      e.handled = true;
      const rowIndex = e.component.getFocusedRowIndex();
      e.component.editCell(rowIndex, 'tenCot');
    }

    if (event.key === 'F1') {
      e.handled = true;
      alert('Hướng dẫn sử dụng hệ thống...');
    }
  }
  onFileSelected(event: any) {
    const file: File = event.target.files[0];

    if (file) {
      this.excelImportService.uploadExcel(file).subscribe({
        next: (data) => {
          this.dataSource = data;
          console.log('Import thành công:', data);
        },
        error: (err) => {
          console.error('Lỗi khi import file Excel:', err);
        },
      });
    }
  }
  handleConfirm() {
    this.confirm.emit(this.dataSource);
    this.close.emit();
  }

  handleRowUpdated(e: any) {
    const updatedRow = e.data;
    const roomNo = updatedRow.roomNo;
    const sameRoomRows = this.dataSource.filter((row) => row.roomNo == roomNo);
    //console.log("same room:", sameRoomRows);

    if (updatedRow.manager) {
      sameRoomRows.forEach((row) => {
        if (row != updatedRow) row.manager = false;
      });
    } else {
      if (sameRoomRows.length == 1) {
        updatedRow.manager = true;
      } else {
        const newRep = sameRoomRows.find(
          (row) => row != updatedRow && row.manager
        );
        if (!newRep) {
          const fallbackRow = sameRoomRows.find((row) => row != updatedRow);
          if (fallbackRow) fallbackRow.manager = true;
        }
      }
    }

    this.dataSource = [...this.dataSource];
    this.updatePeopleCount();
  }
}
