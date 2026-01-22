import { Component, Input, Output, EventEmitter, OnInit, ViewChild } from '@angular/core';
import { Notify } from 'notiflix';
import { DxDataGridComponent } from 'devextreme-angular';
import Swal from 'sweetalert2';
import { DamageBillService } from 'src/app/_services/damage-bill.service';

@Component({
    selector: 'app-damage-bill-list',
    templateUrl: './damage-bill-list.component.html',
    styleUrls: ['./damage-bill-list.component.scss']
})
export class DamageBillListComponent implements OnInit {
    @Input() isVisible: boolean = false;
    @Input() selectedReservation: any;
    @Output() isVisibleChange = new EventEmitter<boolean>();
    @Output() onCreateNew = new EventEmitter<void>();
    @Output() onEditBill = new EventEmitter<any>();

    @ViewChild('damageGrid', { static: false }) damageGrid: DxDataGridComponent;

    fromDate: any = new Date();
    toDate: any = new Date();
    creator: string = 'Quan Tri';
    roomNo: string = '';
    searchMode: string = 'bill';

    damageList: any[] = [];
    selectedDamageDetails: any[] = [];
    selectedDamage: any = null;
    selectedRowKeys: any[] = [];

    constructor(private damageBillService: DamageBillService) {
        const date = new Date();
        this.fromDate = new Date(date.getFullYear(), 0, 1);
        this.toDate = new Date();
    }

    ngOnInit() {
        this.search();
    }

    closePopup() {
        this.isVisible = false;
        this.isVisibleChange.emit(false);
    }

    totalListAmount: number = 0;

    calculateTotal() {
        this.totalListAmount = this.damageList.reduce((acc, item) => acc + (item.total || 0), 0);
    }

    search() {
        this.damageBillService.getBills(this.searchMode as 'bill' | 'cancel' | 'all').subscribe(data => {
            let filtered = data;

            // Filter by date range
            if (this.fromDate) {
                const fromDateTime = new Date(this.fromDate);
                fromDateTime.setHours(0, 0, 0, 0);
                filtered = filtered.filter(bill => {
                    const billDate = new Date(bill.date);
                    return billDate >= fromDateTime;
                });
            }

            if (this.toDate) {
                const toDateTime = new Date(this.toDate);
                toDateTime.setHours(23, 59, 59, 999);
                filtered = filtered.filter(bill => {
                    const billDate = new Date(bill.date);
                    return billDate <= toDateTime;
                });
            }

            // Filter by creator
            if (this.creator && this.creator.trim() !== '') {
                filtered = filtered.filter(bill =>
                    bill.creator && bill.creator.toLowerCase().includes(this.creator.toLowerCase())
                );
            }

            // Filter by room number
            if (this.roomNo && this.roomNo.trim() !== '') {
                filtered = filtered.filter(bill =>
                    bill.roomNo && String(bill.roomNo).toLowerCase().includes(this.roomNo.toLowerCase())
                );
            }

            this.damageList = filtered;
            this.selectedDamageDetails = [];
            this.selectedDamage = null;
            this.selectedRowKeys = [];
            this.calculateTotal();
        });
    }

    onClear() {
        const date = new Date();
        this.fromDate = new Date(date.getFullYear(), 0, 1);
        this.toDate = new Date();
        this.roomNo = '';
        this.creator = 'Quan Tri';
        this.searchMode = 'bill';
        this.selectedDamage = null;
        this.selectedDamageDetails = [];
        this.selectedRowKeys = [];
        this.search();
    }

    onDamageSelect(e: any) {
        const selectedRows = e.selectedRowsData;
        if (selectedRows && selectedRows.length > 0) {
            this.selectedDamage = selectedRows[0];
            this.loadDamageDetails(this.selectedDamage.id);
        }
    }

    loadDamageDetails(id: number) {
        if (this.selectedDamage && this.selectedDamage.details) {
            this.selectedDamageDetails = this.selectedDamage.details;
        } else {
            this.selectedDamageDetails = [];
        }
    }

    quit() {
        this.closePopup();
    }

    printReport() { Notify.info('Chức năng in báo cáo đang phát triển.'); }
    printBill() { Notify.info('Chức năng in phiếu đang phát triển.'); }

    cancel() {
        if (!this.selectedDamage) {
            Notify.warning('Vui lòng chọn phiếu cần hủy.');
            return;
        }

        if (this.selectedDamage.deleted) {
            Notify.warning('Phiếu này đã bị hủy rồi.');
            return;
        }

        Swal.fire({
            title: 'Hủy phiếu?',
            text: 'Bạn có chắc chắn muốn hủy phiếu này?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Hủy phiếu',
            cancelButtonText: 'Không'
        }).then(res => {
            if (res.isConfirmed) {
                this.damageBillService.deleteBill(this.selectedDamage.id).subscribe(() => {
                    Notify.success('Đã hủy phiếu thành công.');
                    this.search();
                    this.selectedDamage = null;
                    this.selectedDamageDetails = [];
                });
            }
        });
    }
    restore() {
        if (!this.selectedDamage) {
            Notify.warning('Vui lòng chọn phiếu cần khôi phục.');
            return;
        }

        if (!this.selectedDamage.deleted) {
            Notify.warning('Phiếu này chưa bị xóa.');
            return;
        }

        Swal.fire({
            title: 'Khôi phục phiếu?',
            text: 'Bạn có chắc chắn muốn khôi phục phiếu này?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Khôi phục',
            cancelButtonText: 'Hủy'
        }).then(res => {
            if (res.isConfirmed) {
                this.damageBillService.restoreBill(this.selectedDamage.id).subscribe(() => {
                    Notify.success('Đã khôi phục phiếu thành công.');
                    this.search();
                    this.selectedDamage = null;
                    this.selectedDamageDetails = [];
                });
            }
        });
    }

    detail() {
        if (!this.selectedDamage) {
            Notify.warning('Vui lòng chọn phiếu cần xem chi tiết.');
            return;
        }
        this.onEditBill.emit(this.selectedDamage);
    }
    delete() {
        if (!this.selectedDamage) {
            Notify.warning('Vui lòng chọn phiếu cần xóa.');
            return;
        }

        Swal.fire({
            title: 'Xóa phiếu?',
            text: 'Bạn có chắc chắn muốn xóa phiếu này?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Xóa',
            cancelButtonText: 'Hủy'
        }).then(res => {
            if (res.isConfirmed) {
                this.damageBillService.permanentlyDeleteBill(this.selectedDamage.id).subscribe(() => {
                    Notify.success('Đã xóa phiếu thành công.');
                    this.search(); // Refresh the list
                    this.selectedDamage = null;
                    this.selectedDamageDetails = [];
                });
            }
        });
    }

    createNew() {
        this.onCreateNew.emit();
    }
}
