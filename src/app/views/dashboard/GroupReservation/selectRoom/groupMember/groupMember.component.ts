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
  guestTypes: string[] = ['Người lớn', 'Trẻ em'];
  currencies: string[] = ['VND', 'USD', 'EUR'];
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
    console.log('selectedRooms:', this.selectedRooms);
  }
  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes['selectedRooms'] &&
      this.selectedRooms &&
      this.selectedRooms.length > 0
    ) {
      this.dataSource = this.selectedRooms.map((r) => ({
        representative: true,
        guestType: r.guestType ?? 'Người lớn',
        roomCode: r.roomCode,
        arrivalDate: r.arrivalDate,
        departureDate: r.departureDate,
        roomTypeCode: r.roomTypeCode,
        guestName: r.guestName ?? '',
        dob: r.dob ?? null,
        nationality: r.nationality ?? null,
        adults: r.adults ?? 1,
        children: r.children ?? 0,
        breakfast: r.breakfast ?? 1,
        price: r.price ?? 0,
        currency: r.currency ?? 'VND',
        note: r.note ?? '',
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
    useMaskBehavior: true, // Cho phép mask định dạng
    openOnFieldClick: true,
    showClearButton: true,
    invalidDateMessage: 'Vui lòng nhập đúng định dạng dd/MM/yyyy',
  };

  cancel() {
    this.close.emit();
    this.isGroupFormVisible = false;
  }
  addRow(rowData: any) {
    const clickedIndex = this.dataSource.indexOf(rowData);
    if (clickedIndex === -1) return;

    const newRow = {
      guestType: rowData.guestType,
      roomCode: rowData.roomCode,
      roomTypeCode: rowData.roomTypeCode,
      guestName: '',
      dob: null,
      nationality: null,
      adults: null,
      children: null,
      breakfast: null,
      price: null,
      currency: null,
      note: '',
      representative: false,
    };

    const newData = [...this.dataSource];
    newData.splice(clickedIndex + 1, 0, newRow);
    this.dataSource = newData;
  }

  deleteRow(row: any) {
    this.dataSource = this.dataSource.filter((item) => item !== row);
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
    const roomCode = updatedRow.roomCode;

    // Lấy tất cả dòng cùng phòng
    const sameRoomRows = this.dataSource.filter(
      (row) => row.roomCode == roomCode
    );
    const updatedIndex = sameRoomRows.findIndex((r) => r == updatedRow);
    

    if (updatedRow.representative == true) {
      // Nếu bật đại diện, thì tắt tất cả dòng khác
      sameRoomRows.forEach((row) => {
        if (row != updatedRow) row.representative = false;
      });
    } else {
      // Nếu bỏ tick đại diện
      console.log('updatedRow', e.data);
      // Kiểm tra có bao nhiêu đại diện hiện tại trong phòng
      const currentRepresentatives = sameRoomRows.filter(
        (row) => row.roomCode == roomCode
      );

      if (currentRepresentatives.length == 1) {
        // Chỉ còn 1 đại diện và chính là dòng hiện tại → KHÔNG cho bỏ
        updatedRow.representative = true;
      } else {
        // Gán dòng đại diện mới là dòng đầu tiên khác (không phải dòng hiện tại)
        const newRep = sameRoomRows.find(
          (row) => row != updatedRow && row.representative
        );
        if (!newRep) {
          const fallbackRow = sameRoomRows.find((row) => row != updatedRow);
          if (fallbackRow) fallbackRow.representative = true;
        }
      }
    }

    // Bắt buộc phải tạo mảng mới để cập nhật lại Grid
    this.dataSource = [...this.dataSource];
  }
}
