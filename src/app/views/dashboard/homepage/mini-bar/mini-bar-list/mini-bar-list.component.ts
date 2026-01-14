import { Component, Input, Output, EventEmitter, OnInit, ViewChild } from '@angular/core';
import { ResItemService } from 'src/app/_services/resItem.service';
import { Notify } from 'notiflix';
import { DxDataGridComponent } from 'devextreme-angular';

@Component({
    selector: 'app-mini-bar-list',
    templateUrl: './mini-bar-list.component.html',
    styleUrls: ['./mini-bar-list.component.scss']
})
export class MiniBarListComponent implements OnInit {
    @Input() isVisible: boolean = false;
    @Input() selectedReservation: any; // Input from Homepage
    @Output() isVisibleChange = new EventEmitter<boolean>();
    @Output() onClose = new EventEmitter<void>();
    @Output() onCreateNew = new EventEmitter<void>();
    @Output() onEditInvoice = new EventEmitter<any>();

    @ViewChild('invoiceGrid', { static: false }) invoiceGrid: DxDataGridComponent;

    fromDate: any = new Date();
    toDate: any = new Date();
    roomNo: string = '';
    invoiceList: any[] = [];
    selectedInvoiceDetails: any[] = [];
    selectedInvoice: any = null;
    selectedRowKeys: any[] = [];

    constructor(private resItemService: ResItemService) {
        const date = new Date();
        this.fromDate = new Date(date.getFullYear(), date.getMonth(), 1);
        this.toDate = new Date();
    }

    ngOnInit() {
        // Initial search if visible
        this.loadRoomCode()
        if (this.isVisible) this.search();
    }

    loadRoomCode() {
        // Auto-fill Room No from Selected Reservation
        if (this.selectedReservation) {
            console.log('Selected Reservation in List:', this.selectedReservation);
            this.roomNo = this.selectedReservation.roomCode || this.selectedReservation.roomNo || this.selectedReservation.roomId || this.selectedReservation.roomName || '';
        }
        this.search();
    }

    closePopup() {
        this.isVisible = false;
        this.isVisibleChange.emit(false);
        this.onClose.emit();
    }

    search() {
        const criteria = {
            fromDate: this.formatDate(this.fromDate),
            toDate: this.formatDate(this.toDate),
            roomNo: this.roomNo
        };

        this.resItemService.searchPayoutInvoices(criteria).subscribe(
            (data) => {
                if (data && data.length > 0) {
                    const total = data.length;
                    this.invoiceList = data.map((item: any, i: number) => ({
                        ...item,
                        displayIndex: total - i
                    }));
                } else {
                    this.invoiceList = [];
                }
                this.selectedInvoiceDetails = [];
                this.selectedInvoice = null;
                this.selectedRowKeys = []; // Reset selection
                // Removed imperative clearSelection as binding handles it
            },
            (err) => {
                console.error(err);
                Notify.failure('Lỗi tìm kiếm hóa đơn');
            }
        );
    }

    formatDate(date: Date): string {
        if (!date) return '';
        const day = (`0${date.getDate()}`).slice(-2);
        const month = (`0${date.getMonth() + 1}`).slice(-2);
        const year = date.getFullYear();
        return `${year}-${month}-${day}`;
    }

    onInvoiceSelect(e: any) {
        const selectedRows = e.selectedRowsData;
        if (selectedRows && selectedRows.length > 0) {
            this.selectedInvoice = selectedRows[0];
            this.loadInvoiceDetails(this.selectedInvoice.id);
        }
    }

    loadInvoiceDetails(invoiceId: number) {
        this.resItemService.getPayoutDetailsByInvoice(invoiceId).subscribe(data => {
            this.selectedInvoiceDetails = data;
        }, err => {
            console.error(err);
            Notify.failure('Lỗi tải chi tiết hóa đơn');
        });
    }

    onClear() {
        this.roomNo = '';
        const date = new Date();
        this.fromDate = new Date(date.getFullYear(), date.getMonth(), 1);
        this.toDate = new Date();
        this.invoiceList = [];
        this.selectedInvoiceDetails = [];
    }

    calculateDetailTotal(rowData: any) {
        return (rowData.price || 0) * (rowData.qty || 0);
    }

    printInvoice() {
        if (!this.selectedInvoice) {
            Notify.warning('Vui lòng chọn hóa đơn để in.');
            return;
        }
        Notify.info('Chức năng in hóa đơn đang phát triển.');
    }

    createNew() {
        this.onCreateNew.emit();
        // this.closePopup(); // Keep list open
    }

    printList() {
        Notify.info('Chức năng in danh sách đang phát triển.');
    }

    cancelInvoice() {
        if (!this.selectedInvoice) {
            Notify.warning('Vui lòng chọn hóa đơn để hủy.');
            return;
        }
        if (confirm('Bạn có chắc chắn muốn hủy hóa đơn này?')) {
            this.resItemService.cancelInvoice(this.selectedInvoice.id).subscribe(() => {
                Notify.success('Đã hủy hóa đơn thành công');
                this.search();
            }, err => {
                console.error(err);
                Notify.failure('Lỗi khi hủy hóa đơn');
            });
        }
    }

    exportExcel() {
        Notify.info('Chức năng xuất Excel đang phát triển.');
    }

    editInvoice() {
        if (!this.selectedInvoice) {
            Notify.warning('Vui lòng chọn hóa đơn để sửa.');
            return;
        }
        this.onEditInvoice.emit(this.selectedInvoice);
    }

    deleteInvoice() {
        if (!this.selectedInvoice) {
            Notify.warning('Vui lòng chọn hóa đơn để xóa.');
            return;
        }
        if (confirm('Bạn có chắc chắn muốn xóa hóa đơn này?')) {
            this.resItemService.deleteInvoice(this.selectedInvoice.id).subscribe(() => {
                Notify.success('Đã xóa hóa đơn thành công');
                this.search();
            }, err => {
                console.error(err);
                Notify.failure('Lỗi khi xóa hóa đơn');
            });
        }
    }

    quit() {
        this.closePopup();
    }
}
