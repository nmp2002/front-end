import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { Notify } from 'notiflix';
import Swal from 'sweetalert2';
import { DamageBillService } from 'src/app/_services/damage-bill.service';

@Component({
    selector: 'app-damage-bill',
    templateUrl: './damage-bill.component.html',
    styleUrls: ['./damage-bill.component.scss']
})
export class DamageBillComponent implements OnInit, OnChanges {
    @Input() isVisible: boolean = false;
    @Input() selectedReservation: any;
    @Input() roomsList: any[] = [];
    @Input() editBillData: any = null;
    @Output() isVisibleChange = new EventEmitter<boolean>();
    @Output() onSaved = new EventEmitter<any>();

    // Form Fields
    invoiceNumber: string = '';
    creationDate: any = new Date();
    creationTime: any = new Date();
    warehouse: string = 'Buồng phòng';
    service: string = 'Room Facility Damage';
    roomName: string = '';
    guestName: string = '';
    creator: string = 'Quan Tri';
    note: string = '';

    totalAmount: number = 0;
    discount: number = 0;
    finalAmount: number = 0;

    isEditMode: boolean = false;
    currentBillId: number | null = null;

    productData: any[] = [
        {
            id: 1,
            name: 'Đèn ngủ',
            unit: 'Cái',
            price: 350000,
            totalDamagePrice: 350000,
            isTotalDamage: true,
            fixableDamagePrice: 200000,
            isFixableDamage: false,
            qty: 1,
            total: 350000,
            note: ''
        },
        {
            id: 2,
            name: 'Dép trong phòng',
            unit: 'Đôi',
            price: 50000,
            totalDamagePrice: 50000,
            isTotalDamage: true,
            fixableDamagePrice: 30000,
            isFixableDamage: false,
            qty: 0,
            total: 100000,
            note: ''
        },
        {
            id: 3,
            name: 'Máy sấy tóc',
            unit: 'Cái',
            price: 150000,
            totalDamagePrice: 150000,
            isTotalDamage: true,
            fixableDamagePrice: 100000,
            isFixableDamage: false,
            qty: 0,
            total: 150000,
            note: ''
        }
    ];


    constructor(private damageBillService: DamageBillService) { }

    ngOnInit() {
        this.generateInvoiceNumber();
    }

    generateInvoiceNumber() {
        const randomNum = Math.floor(Math.random() * 900000) + 100000;
        this.invoiceNumber = 'DB-' + randomNum;
    }

    ngOnChanges(changes: SimpleChanges) {
        if (changes['selectedReservation'] && this.selectedReservation) {
            this.roomName = this.selectedReservation.roomNo || this.selectedReservation.roomName || '';
            this.guestName = this.selectedReservation.guestName || this.selectedReservation.customerName || '';
        }

        if (changes['editBillData'] && this.editBillData) {
            this.loadBillForEdit(this.editBillData);
        }
    }

    loadBillForEdit(bill: any) {
        this.invoiceNumber = bill.billNo;
        this.creationDate = new Date(bill.date);
        this.creationTime = new Date(bill.date);
        this.creator = bill.creator;
        this.roomName = bill.roomNo;
        this.guestName = bill.customerName;
        this.note = bill.note;
        this.totalAmount = bill.total;
        this.finalAmount = bill.remaining;

        // Reset product data first
        this.productData.forEach(item => {
            item.qty = 0;
            item.total = 0;
            item.isTotalDamage = false;
            item.isFixableDamage = false;
        });

        // Populate product data from bill details
        if (bill.details && bill.details.length > 0) {
            bill.details.forEach((detail: any) => {
                const product = this.productData.find(p => p.name === detail.name);
                if (product) {
                    product.qty = detail.qty;
                    product.total = detail.total;
                    product.isTotalDamage = detail.damageTotal > 0;
                    product.isFixableDamage = detail.damageFixable > 0;
                }
            });
        }

        this.calculateTotal();
        this.isEditMode = true;
        this.currentBillId = bill.id;
    }

    close() {
        this.isVisible = false;
        this.isVisibleChange.emit(false);
    }

    calculateTotal() {
        this.totalAmount = this.productData.reduce((acc, item) => acc + (item.total || 0), 0);
        this.finalAmount = this.totalAmount - (this.totalAmount * this.discount / 100);
    }

    onRowUpdated(e: any) {
        const id = e.key; // Since keyExpr="id", this is the ID now.
        const data = this.productData.find(x => x.id === id);

        if (!data) return;

        let unitPrice = 0;
        if (data.isTotalDamage) {
            unitPrice += data.totalDamagePrice || 0;
        }
        if (data.isFixableDamage) {
            unitPrice += data.fixableDamagePrice || 0;
        }

        // Auto-set qty to 1 if user checks a box but hasn't entered qty
        if ((data.isTotalDamage || data.isFixableDamage) && (data.qty === 0 || data.qty === undefined || data.qty === null)) {
            data.qty = 1;
        }

        // If user unchecks both, maybe reset qty? Optional.
        // if (!data.isTotalDamage && !data.isFixableDamage) { data.qty = 0; }

        data.total = (data.qty || 0) * unitPrice;

        this.calculateTotal();
    }
    onSave() {
        // Filter products with quantity > 0
        const details = this.productData
            .filter(item => item.qty > 0)
            .map(item => ({
                code: 'SP0' + item.id, // Generate a mock code
                name: item.name,
                damageTotal: item.isTotalDamage ? item.totalDamagePrice : 0,
                damageFixable: item.isFixableDamage ? item.fixableDamagePrice : 0,
                qty: item.qty,
                total: item.total,
                currency: 'VND',
                note: item.note || ''
            }));

        console.log('Detected Details:', details); // Debugging

        const billData = {
            invoiceNumber: this.invoiceNumber,
            creationDate: this.creationDate,
            creator: this.creator,
            roomName: this.roomName,
            guestName: this.guestName,
            totalAmount: this.totalAmount,
            finalAmount: this.finalAmount,
            note: this.note,
            details: details
        };

        if (this.isEditMode && this.currentBillId) {
            // Update existing bill
            this.damageBillService.updateBill(this.currentBillId, billData).subscribe(() => {
                Notify.success('Đã cập nhật phiếu hỏng đồ thành công!');
                this.onSaved.emit(billData);
                this.resetForm();
                this.close();
            });
        } else {
            // Create new bill
            this.damageBillService.addBill(billData).subscribe(() => {
                Notify.success('Đã lưu phiếu hỏng đồ thành công!');
                this.onSaved.emit(billData);
                this.resetForm();
                this.close();
            });
        }
    }

    resetForm() {
        this.isEditMode = false;
        this.currentBillId = null;
        this.generateInvoiceNumber();
        this.creationDate = new Date();
        this.creationTime = new Date();
        this.note = '';
        this.totalAmount = 0;
        this.finalAmount = 0;
        this.productData.forEach(item => {
            item.qty = 0;
            item.total = 0;
            item.isTotalDamage = false;
            item.isFixableDamage = false;
        });
    }

    onAddNew() {
        this.resetForm();
        Notify.info('Đã làm mới form để nhập phiếu mới.');
    }

    onClear() {
        this.resetForm();
        this.roomName = '';
        this.guestName = '';
        Notify.success('Đã xóa trắng toàn bộ thông tin.');
    }

    onPrint() { Notify.info('Chức năng in phiếu đang phát triển.'); }

    onCancel() {
        if (this.isEditMode && this.currentBillId) {
            Swal.fire({
                title: 'Hủy phiếu?',
                text: 'Bạn có chắc chắn muốn hủy phiếu này?',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Hủy phiếu',
                cancelButtonText: 'Không'
            }).then(res => {
                if (res.isConfirmed) {
                    this.damageBillService.deleteBill(this.currentBillId!).subscribe(() => {
                        Notify.success('Đã hủy phiếu thành công.');
                        this.resetForm();
                        this.close();
                    });
                }
            });
        } else {
            Notify.warning('Không có phiếu nào để hủy.');
        }
    }

    onDelete() {
        if (this.isEditMode && this.currentBillId) {
            Swal.fire({
                title: 'Xóa phiếu?',
                text: 'Bạn có chắc chắn muốn xóa vĩnh viễn phiếu này?',
                icon: 'error',
                showCancelButton: true,
                confirmButtonText: 'Xóa',
                cancelButtonText: 'Không'
            }).then(res => {
                if (res.isConfirmed) {
                    this.damageBillService.permanentlyDeleteBill(this.currentBillId!).subscribe(() => {
                        Notify.success('Đã xóa phiếu thành công.');
                        this.resetForm();
                        this.close();
                    });
                }
            });
        } else {
            Notify.warning('Không có phiếu nào để xóa.');
        }
    }
    onQuit() { Notify.info('Chức năng chi tiết đang phát triển.'); }
    onRestore() { Notify.info('Chức năng chi tiết đang phát triển.'); }
}
