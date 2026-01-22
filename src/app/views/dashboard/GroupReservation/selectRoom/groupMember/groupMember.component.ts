import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnInit,
  SimpleChanges,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { ExcelImportService } from '../../../../../_services/excel.service';
@Component({
  selector: 'app-group-member',
  templateUrl: './groupMember.component.html',
  styleUrls: ['./groupMember.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GroupMemberComponent implements OnInit {
  @Input() isGroupFormVisible = false;
  @Input() rateTypeId!: number;
  @Input() arrivalDate!: Date | null;
  @Input() departureDate!: Date | null;
  @Input() selectedRooms: any[] = [];
  @Input() totalSelectedRooms: number; // Thêm biến để xác định chế độ chỉnh sửa
  @Input() formControl: any;
  @Output() close = new EventEmitter<void>();
  @Output() closeAll = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<any[]>();
  totalAdults!: number;
  totalChildren!: number;
  rooms: any[] = [];
  dataSource: any[] = [];
  newPrice: number = 0;
  personTypes: any[] = [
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
  @Input() dataNationality: {
    id: number | undefined;
    name: string | undefined;
  }[] = [];
  constructor(
    private excelImportService: ExcelImportService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void { }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes['selectedRooms'] &&
      this.selectedRooms &&
      this.selectedRooms.length > 0
    ) {
      this.dataSource = this.selectedRooms.map((r, index) => ({
        manager: r.manager,
        personType: r.personType ?? 'Người lớn',
        roomCode: r.roomCode,
        arrivalDate: r.arrivalDate,
        departureDate: r.departureDate,
        roomTypeCode: r.roomTypeCode,
        roomTypeId: r.roomTypeId,
        firstName: r.firstName ?? '',
        nationalityId: r.nationalityId,
        noAdults: r.noAdults ?? 1,
        noChildren: r.noChildren ?? 0,
        isBreakfast: r.isBreakfast ?? 1,
        noBreakfast: r.onSelectionChanged ?? 0,
        price: r.price ?? 0,
        currency: r.currency ?? 'VND',
        note: r.note ?? '',
        id: r.id,
        nights: r.nights,
        roomId: r.roomId,
        nightRate: r.nightRate,
        totalRate: r.totalRate,
        credit: r.credit,
        blankDue: r.blankDue,
        birthday: r.birthday,
      }));
    }
  }

  dateEditorOptions = {
    displayFormat: 'dd/MM/yyyy',
    useMaskBehavior: false, // Cho phép mask định dạng
    openOnFieldClick: true,
    showClearButton: true,
    invalidDateMessage: 'Vui lòng nhập đúng định dạng dd/MM/yyyy',
    showDropDownButton: false, // ẩn nút lịch nếu muốn gọn
  };
  getBoolValue = (rowData: any) => {
    return rowData.manager === 1;
  };
  selectedRowKeys: any[] = [];
  selectedRows: any[] = [];
  onRowClick(e: any) {
    const clickedKey = e.key;
    const index = this.selectedRowKeys.indexOf(clickedKey);

    if (index > -1) {
      this.selectedRowKeys.splice(index, 1);
    } else {
      this.selectedRowKeys.push(clickedKey);
    }

    this.selectedRowKeys = [...this.selectedRowKeys];

    // Cập nhật lại selectedRows
    this.selectedRows = this.dataSource.filter((row) =>
      this.selectedRowKeys.includes(row.id)
    );
  }

  setBoolValue = (rowData: any, value: boolean) => {
    rowData.manager = value ? 1 : 0;
  };
  onBirthdayChangedStr = (e: any) => {
    const val = String(e.value || '').trim();

    // Nếu trống hoặc chưa nhập xong (dưới 10 ký tự hoặc còn _), giữ nguyên
    if (!val || val.length < 10 || val.includes('_')) {
      return;
    }

    const [d, m, y] = val.split('/').map(Number);
    const date = new Date(y, m - 1, d);

    const isValid =
      date.getFullYear() === y &&
      date.getMonth() === m - 1 &&
      date.getDate() === d;

    if (!isValid) {
      e.component.option('value', '');
    }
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
      personType: rowData.personType,
      roomCode: rowData.roomCode,
      roomTypeCode: rowData.roomTypeCode,
      firstName: '',
      nationalityId: rowData.nationalityId,
      noAdults: null,
      noChildren: null,
      noBreakfast: rowData.noBreakfast,
      price: rowData.price,
      currency: rowData.currency,
      note: rowData.note,
      manager: 0,
      arrivalDate: rowData.arrivalDate,
      departureDate: rowData.departureDate,
      id: rowData.roomId + Date.now(),
      nights: rowData.nights,
      roomId: rowData.roomId,
      roomTypeId: rowData.roomTypeId,
      nightRate: rowData.nightRate,
      totalRate: rowData.totalRate,
      credit: rowData.credit,
      blankDue: rowData.blankDue,
      birthday: null,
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

    // Bước 2: Gán tổng vào từng dòng theo roomCode
    this.totalAdults = 0;
    this.totalChildren = 0;

    // Tính tổng số adults và children cho từng roomCode
    this.dataSource.forEach((row) => {
      const key = row.roomCode;
      if (!groupedRooms.has(key)) {
        groupedRooms.set(key, { adults: 0, children: 0 });
      }
      const current = groupedRooms.get(key)!;
      current.adults += row.personType == 'Người lớn' ? 1 : 0;
      current.children += row.personType == 'Trẻ em' ? 1 : 0;
      this.totalAdults += row.personType == 'Người lớn' ? 1 : 0;
      this.totalChildren += row.personType == 'Trẻ em' ? 1 : 0;
    });
    // this.formControl.patchValue({
    //   adults: this.totalAdults,
    //   children: this.totalChildren,
    //   rooms: this.totalSelectedRooms,
    // });
    // console.log('dataSource', this.dataSource);

    this.dataSource.forEach((row) => {
      const total = groupedRooms.get(row.roomCode);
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

    if (column.dataField === 'personType') {
      const newValue = cellValue === 'Người lớn' ? 'Trẻ em' : 'Người lớn';
      this.dataSource[rowIndex].personType = newValue;
      this.updatePeopleCount();
    }
  }

  deleteRow(row: any) {
    this.dataSource = this.dataSource.filter((item) => item !== row);
    if (row.manager) {
      for (let i = 0; i < this.dataSource.length; i++) {
        if (this.dataSource[i].roomCode === row.roomCode) {
          this.dataSource[i].manager = 1;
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
    // this.formControl.patchValue({
    //   adults: this.totalAdults,
    //   children: this.totalChildren,
    //   rooms: this.totalSelectedRooms,
    // });
    this.confirm.emit(this.dataSource);
    this.close.emit();
  }

  handleRowUpdated(e: any) {
    const updatedRow = e.data;
    const roomCode = updatedRow.roomCode;
    const sameRoomRows = this.dataSource.filter(
      (row) => row.roomCode == roomCode
    );
    //console.log("same room:", sameRoomRows);

    if (updatedRow.manager) {
      sameRoomRows.forEach((row) => {
        if (row != updatedRow) row.manager = 0;
      });
    } else {
      if (sameRoomRows.length == 1) {
        updatedRow.manager = 1;
      } else {
        const newRep = sameRoomRows.find(
          (row) => row != updatedRow && row.manager
        );
        if (!newRep) {
          const fallbackRow = sameRoomRows.find((row) => row != updatedRow);
          if (fallbackRow) fallbackRow.manager = 1;
        }
      }
    }

    this.dataSource = [...this.dataSource];
    this.updatePeopleCount();
    this.cdr.markForCheck();
  }
  cancleAll() {
    this.close.emit();
    this.closeAll.emit();
  }
  updateSelectedRoomsPrice() {
    if (this.newPrice > 0 && this.selectedRows.length > 0) {
      // B1: Lấy danh sách roomId từ các khách được chọn
      const selectedRoomIds = this.selectedRows.map((row) => row.roomId);

      // B2: Duyệt toàn bộ dataSource, nếu ai ở cùng roomId → cập nhật giá
      this.dataSource = this.dataSource.map((item) => {
        if (selectedRoomIds.includes(item.roomId)) {
          const updatedItem = {
            ...item,
            nightRate: this.newPrice,
            totalRate: this.newPrice * item.nights,
            blankDue: this.newPrice * item.nights,
          };
          return updatedItem;
        }
        return item;
      });
      this.cdr.markForCheck();
    }
  }
  onGuestSelected(guest: any) {
    if (this.selectedRowData && guest) {
      this.selectedRowData.firstName = guest.firstName;
      if (guest.birthday) this.selectedRowData.birthday = guest.birthday;
      if (guest.nationalityId)
        this.selectedRowData.nationalityId = guest.nationalityId;

      this.dataSource = [...this.dataSource];
      this.cdr.markForCheck();
    }
  }
}
