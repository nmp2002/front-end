import { Component, Input, Output, EventEmitter, OnInit, ViewChild } from '@angular/core';
import { ResItemService } from 'src/app/_services/resItem.service';
import { Notify } from 'notiflix';
import { DxDataGridComponent } from 'devextreme-angular';
import Swal from 'sweetalert2';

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

    printList() {
        Notify.info('Chức năng in danh sách đang phát triển.');
    }

    cancelInvoice() {
        if (!this.selectedInvoice) {
            Notify.warning('Vui lòng chọn hóa đơn để hủy.');
            return;
        }

        Swal.fire({
            title: 'Bạn có chắc chắn muốn hủy?',
            text: "Hóa đơn này sẽ được đánh dấu là đã hủy!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Đồng ý',
            cancelButtonText: 'Hủy'
        }).then((result) => {
            if (result.isConfirmed) {
                this.resItemService.cancelInvoice(this.selectedInvoice.id).subscribe(() => {
                    Swal.fire(
                        'Đã hủy!',
                        'Hóa đơn đã được hủy thành công.',
                        'success'
                    );
                    this.search();
                }, err => {
                    console.error(err);
                    Notify.failure('Lỗi khi hủy hóa đơn');
                });
            }
        });
    }

    deleteInvoice() {
        if (!this.selectedInvoice) {
            Notify.warning('Vui lòng chọn hóa đơn để xóa.');
            return;
        }

        Swal.fire({
            title: 'Bạn có chắc chắn muốn xóa?',
            text: "Hóa đơn và toàn bộ chi tiết sẽ bị xóa vĩnh viễn! Hành động này không thể hoàn tác.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33', // Red for delete
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Xóa ngay',
            cancelButtonText: 'Hủy'
        }).then((result) => {
            if (result.isConfirmed) {
                this.resItemService.deleteInvoice(this.selectedInvoice.id).subscribe(() => {
                    Swal.fire(
                        'Đã xóa!',
                        'Hóa đơn đã được xóa thành công.',
                        'success'
                    );
                    this.search();
                }, err => {
                    console.error(err);
                    Notify.failure('Lỗi khi xóa hóa đơn');
                });
            }
        });
    }

    quit() {
        this.closePopup();
    }
}
