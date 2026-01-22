import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class DamageBillService {
    private mockData: any[] = [
        {
            id: 1,
            billNo: '1',
            date: new Date('2025-10-13T11:52:08'),
            creator: 'Quan Tri',
            roomNo: '208',
            customerName: '',
            total: 350000,
            paid: 0,
            remaining: 350000,
            currency: 'VND',
            paymentLoc: 'Lễ tân',
            coBill: '',
            note: '',
            deleted: false,
            details: [
                {
                    code: 'CC01',
                    name: 'Đèn ngủ',
                    damageTotal: 350000,
                    damageFixable: 0,
                    qty: 1,
                    total: 350000,
                    currency: 'VND',
                    note: ''
                }
            ]
        },
        {
            id: 2,
            billNo: '2',
            date: new Date('2025-10-14T10:26:52'),
            creator: 'Quan Tri',
            roomNo: '208',
            customerName: '',
            total: 350000,
            paid: 0,
            remaining: 350000,
            currency: 'VND',
            paymentLoc: 'Lễ tân',
            coBill: '',
            note: '',
            deleted: false,
            details: [
                {
                    code: 'HD01',
                    name: 'Máy sấy tóc',
                    damageTotal: 150000,
                    damageFixable: 0,
                    qty: 1,
                    total: 150000,
                    currency: 'VND',
                    note: ''
                }
            ]
        },
        {
            id: 3,
            billNo: 'HD/0011',
            date: new Date('2025-12-03T23:46:55'),
            creator: 'Quan Tri',
            roomNo: '105',
            customerName: 'NGUYEN VAN ANH',
            total: 450000,
            paid: 0,
            remaining: 450000,
            currency: 'VND',
            paymentLoc: 'Lễ tân',
            coBill: '',
            note: '',
            deleted: false,
            details: [
                {
                    code: 'D01',
                    name: 'Dép trong phòng',
                    damageTotal: 50000,
                    damageFixable: 0,
                    qty: 1,
                    total: 50000,
                    currency: 'VND',
                    note: ''
                }
            ]
        }
    ];

    constructor() {
        const savedData = localStorage.getItem('damageBills');
        if (savedData) {
            this.mockData = JSON.parse(savedData);
            // Convert date strings back to Date objects
            this.mockData.forEach(item => {
                if (item.date) item.date = new Date(item.date);
            });
        } else {
            this.saveToLocalStorage();
        }
    }

    saveToLocalStorage() {
        localStorage.setItem('damageBills', JSON.stringify(this.mockData));
    }

    getBills(filter: 'bill' | 'cancel' | 'all' = 'all'): Observable<any[]> {
        let filtered = [...this.mockData];
        if (filter === 'bill') {
            filtered = filtered.filter(bill => !bill.deleted);
        } else if (filter === 'cancel') {
            filtered = filtered.filter(bill => bill.deleted);
        }
        return of(filtered);
    }

    addBill(bill: any) {
        // Find the maximum ID to avoid duplicates
        const maxId = this.mockData.length > 0
            ? Math.max(...this.mockData.map(b => b.id))
            : 0;

        const newBill = {
            id: maxId + 1,
            billNo: bill.invoiceNumber,
            date: bill.creationDate,
            creator: bill.creator,
            roomNo: bill.roomName,
            customerName: bill.guestName,
            total: bill.totalAmount,
            paid: 0,
            remaining: bill.finalAmount,
            currency: 'VND',
            paymentLoc: 'Lễ tân',
            coBill: '',
            note: bill.note,
            deleted: false,
            details: bill.details || []
        };
        console.log('Adding Bill to Service:', newBill); // Debugging
        this.mockData.unshift(newBill);
        this.saveToLocalStorage();
        return of(true);
    }

    updateBill(id: number, billData: any) {
        const bill = this.mockData.find(b => b.id === id);
        if (bill) {
            bill.billNo = billData.invoiceNumber;
            bill.date = billData.creationDate;
            bill.creator = billData.creator;
            bill.roomNo = billData.roomName;
            bill.customerName = billData.guestName;
            bill.total = billData.totalAmount;
            bill.remaining = billData.finalAmount;
            bill.note = billData.note;
            bill.details = billData.details || [];

            this.saveToLocalStorage();
            console.log('Updated Bill:', bill);
            return of(true);
        }
        return of(false);
    }

    deleteBill(id: number) {
        const bill = this.mockData.find(b => b.id === id);
        if (bill) {
            bill.deleted = true;
            this.saveToLocalStorage();
            return of(true);
        }
        return of(false);
    }

    permanentlyDeleteBill(id: number) {
        const index = this.mockData.findIndex(b => b.id === id);
        if (index > -1) {
            this.mockData.splice(index, 1);
            this.saveToLocalStorage();
            return of(true);
        }
        return of(false);
    }

    restoreBill(id: number) {
        const bill = this.mockData.find(b => b.id === id);
        if (bill) {
            bill.deleted = false;
            this.saveToLocalStorage();
            return of(true);
        }
        return of(false);
    }

    getBillById(id: number): Observable<any> {
        const bill = this.mockData.find(b => b.id === id);
        return of(bill || null);
    }
}
