import { Component, Output, EventEmitter } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';

@Component({
  selector: 'app-dialog',
  templateUrl: './dialog.component.html',
  styleUrls: ['./dialog.component.scss']
})
export class DialogComponent {
  @Output() close = new EventEmitter<void>();
  @Output() saveCompanyData = new EventEmitter<any>();

  companyForm: FormGroup;
  customers: any[] = [];
  companyTypes = [{ id: 1, name: 'Company A' }, { id: 2, name: 'Company B' }];
  companies = [{ id: 1, name: 'Company X' }, { id: 2, name: 'Company Y' }];
  countries = [{ id: 1, name: 'Vietnam' }, { id: 2, name: 'USA' }];
  roomTypes = [{ id: 1, name: 'Standard' }, { id: 2, name: 'Deluxe' }];

  constructor(private fb: FormBuilder) {
    this.companyForm = this.fb.group({
      newCustomerName: [''],
      companyType: [''],
      gioiTinh: [''],
      congTy: [''],
      quocTich: [''],
      diaChi: [''],
      ngayDen: [''],
      ngayDi: [''],
      hangPhong: [''],
      phongSo: [''],
      khachDen: [false],
      khachDi: [false],
      inHouse: [false],
      khachDoi: [false],
      tatCa: [false]
    });
  }

  onClose(): void {
    this.close.emit();
  }

  save() {
    this.saveCompanyData.emit(this.companyForm.value);
    this.onClose();
  }

  resetSearch() {
    this.companyForm.reset();
  }

  searchCustomer() {
    // Search logic here
  }

  openUpdateModal() {
    // Open update modal logic here
  }
}
