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

    @ViewChild('invoiceGrid', { static: false }) invoiceGrid: DxDataGridComponent;

    fromDate: any = new Date();
    toDate: any = new Date();
    roomNo: string = '';
    invoiceList: any[] = [];
    selectedInvoiceDetails: any[] = [];
    selectedInvoice: any = null;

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
                this.invoiceList = data;
                this.selectedInvoiceDetails = [];
                this.selectedInvoice = null;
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
        // Assuming TypeId 20 for Minibar. backend getResourceItems joins detail on invoiceId.
        this.resItemService.getResourceItems(20, invoiceId).subscribe(data => {
            // Show only items with quantity > 0 (actual sales)
            this.selectedInvoiceDetails = data.filter((item: any) => item.qty > 0);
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
        this.closePopup();
        // Logic to open create screen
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
            Notify.info('Chức năng hủy hóa đơn đang phát triển.');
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
        Notify.info('Chức năng sửa hóa đơn đang phát triển.');
    }

    deleteInvoice() {
        if (!this.selectedInvoice) {
            Notify.warning('Vui lòng chọn hóa đơn để xóa.');
            return;
        }
        if (confirm('Bạn có chắc chắn muốn xóa hóa đơn này?')) {
            Notify.info('Chức năng xóa hóa đơn đang phát triển.');
        }
    }

    quit() {
        this.closePopup();
    }
}
