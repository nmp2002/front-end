import { Component, Input, Output, EventEmitter, OnInit, ViewChild } from '@angular/core';
import { ResItemService } from 'src/app/_services/resItem.service';
import { ReservationsService } from 'src/app/_services/reservations.service';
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

    // Payment Filter Variables
    showPaymentFilter: boolean = false;
    paymentFromDate: any = null;
    paymentToDate: any = null;
    filterCurrency: any = null;
    filterTotal: any = null;
    filterPayable: any = null;
    filterPaid: any = false;
    currencies: any[] = [];

    constructor(
        private resItemService: ResItemService,
        private reservationsService: ReservationsService
    ) {
        const date = new Date();
        this.fromDate = new Date(date.getFullYear(), date.getMonth(), 1);
        this.toDate = new Date();
    }

    ngOnInit() {
        this.loadCurrencies();
        // Initial search if visible
        this.loadRoomCode();
    }

    ngOnChanges(changes: any) {
        // Log changes for debugging
        if (changes.isVisible || changes.selectedReservation) {
            console.log('MiniBarListComponent ngOnChanges', {
                isVisible: this.isVisible,
                selectedReservation: this.selectedReservation,
                changes
            });
        }

        const isVisibleChanged = changes.isVisible && changes.isVisible.currentValue === true;
        const reservationChanged = changes.selectedReservation && changes.selectedReservation.currentValue;
        const isVisible = this.isVisible;

        // Trigger search OR reload room code if necessary
        // Condition: Component IS visible (or just became visible) AND (became visible OR reservation changed)
        if (isVisible && (isVisibleChanged || reservationChanged)) {
            this.loadRoomCode();
            if (this.selectedReservation) {
                // Defer search to prevent ExpressionChangedAfterItHasBeenCheckedError
                setTimeout(() => {
                    this.search();
                }, 0);
            } else {
                // Clear list if reservation is null
                this.onClear();
            }
        }
    }

    loadCurrencies() {
        this.reservationsService.getCurrency().subscribe(data => {
            this.currencies = data;
        }, err => {
            console.error('Error loading currencies', err);
        });
    }

    loadRoomCode() {
        // Auto-fill Room No from Selected Reservation
        if (this.selectedReservation) {
            console.log('Selected Reservation in List:', this.selectedReservation);
            this.roomNo = this.selectedReservation.roomCode || this.selectedReservation.roomNo || this.selectedReservation.roomId || this.selectedReservation.roomName || '';
        }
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
            roomNo: this.roomNo,
            paymentFromDate: this.formatDate(this.paymentFromDate),
            paymentToDate: this.formatDate(this.paymentToDate),
            currency: this.filterCurrency,
            amount: this.filterTotal,
            total: this.filterPayable,
            paid: this.filterPaid,
            objectId: this.selectedReservation ? (this.selectedReservation.resCode || this.selectedReservation.id) : null
        };

        console.log('Search Minibar List, criteria:', criteria);

        if (!criteria.objectId) {
            console.warn('Skipping search: No objectId (resCode) found in selectedReservation', this.selectedReservation);
            return;
        }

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
        // Reset Search Filters
        this.roomNo = '';
        const date = new Date();
        this.fromDate = new Date(date.getFullYear(), date.getMonth(), 1);
        this.toDate = new Date();

        // Reset Payment Filters
        this.paymentFromDate = null;
        this.paymentToDate = null;
        this.filterCurrency = null;
        this.filterTotal = null;
        this.filterPayable = null;
        this.filterPaid = false;

        // Clear Results
        this.invoiceList = [];
        this.selectedInvoiceDetails = [];
        this.selectedInvoice = null;
        this.selectedRowKeys = [];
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
                    Notify.success('Hóa đơn đã được hủy thành công.');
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
                    Notify.success('Hóa đơn đã được xóa thành công.');
                    this.search();
                }, err => {
                    console.error(err);
                    Notify.failure('Lỗi khi xóa hóa đơn');
                });
            }
        });
    }

    togglePaymentFilter() {
        this.showPaymentFilter = !this.showPaymentFilter;
    }

    onCellPrepared(e: any) {
        if (e.rowType === 'data' && (e.value !== null && e.value !== undefined)) {
            e.cellElement.title = e.value;
        }
    }

    quit() {
        this.closePopup();
    }
}
