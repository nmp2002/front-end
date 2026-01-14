import {
  Component,
  Input,
  Output,
  EventEmitter,
  ViewEncapsulation,
  OnInit,
} from '@angular/core';

import { ResItemService } from 'src/app/_services/resItem.service';
import { PackagesService } from 'src/app/_services/packages.service';
import { GuestInvoiceService } from 'src/app/_services/guestinvoice.service';
import { TblPaymentOptions } from 'src/app/model/TblPaymentOptions';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { TblCurrency } from 'src/app/model/TblCurrency';
import { TblDiscounts } from 'src/app/model/tblDiscounts';
import { UsersService } from 'src/app/_services/users.service';
import { Notify } from 'notiflix';

import { SimpleChanges, OnChanges } from '@angular/core';

@Component({
  selector: 'app-mini-bar',
  templateUrl: './mini-bar.component.html',
  styleUrls: ['./mini-bar.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class MiniBarComponent implements OnInit, OnChanges {
  @Input() isMiniBarPopupVisible: boolean = false;
  @Input() selectedReservation: any; // Input from homepage
  @Input() roomNameInput: string = '';
  @Input() guestNameInput: string = '';
  @Output() isMiniBarPopupVisibleChange = new EventEmitter<boolean>();

  resItemTypeKind: any[] = [];
  resItemType: any[] = [];
  productData: any[] = [];

  // UI Bindings
  invoiceNumber: string = '';
  currentInvoiceId: number | null = null;
  selectedTypeId: number | null = null;
  voucherCode: string = '';
  creationDate: any = new Date();
  creationTime: string = '';
  totalAmount: number = 0;
  discountAmount: number = 0;
  discountPercent: number = 0;
  finalAmount: number = 0;
  selectedCurrency: string = 'VND';
  currencies: TblCurrency[] = [];

  // Form Fields
  guestName: string = '';
  roomName: string = '';
  note: string = '';
  staffId: number | null = null;
  dataStaff: any[] = [];

  // Discount
  dataDiscount: TblDiscounts[] = [];
  discountId: number | null = null;
  discount: number = 0; // Percent
  isManualDiscount: boolean = false;
  // discountAmount is already defined at line 45


  constructor(
    private resItemService: ResItemService,
    private packagesService: PackagesService,
    private guestInvoiceService: GuestInvoiceService,
    private reservationsService: ReservationsService,
    private usersService: UsersService
  ) { }

  units: any[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    // If inputs explicitly changed, update properties
    if (changes['roomNameInput'] && this.roomNameInput) {
      this.roomName = this.roomNameInput;
    }
    if (changes['guestNameInput'] && this.guestNameInput) {
      this.guestName = this.guestNameInput;
    }

    if (changes['selectedReservation'] && this.selectedReservation) {
      console.log('MiniBar Received Reservation:', this.selectedReservation);
      console.log('ResCode:', this.selectedReservation.resCode);
      console.log('Res ID:', this.selectedReservation.id);

      // If we already set them from Inputs, we might skip, but let's allow fallback if inputs are empty
      if (!this.roomName) {
        this.roomName = this.selectedReservation.roomName || this.selectedReservation.room || this.selectedReservation.roomNo || '';
      }
      if (!this.guestName) {
        this.guestName = this.selectedReservation.guestName || this.selectedReservation.customerName || this.selectedReservation.guestFirstName || this.selectedReservation.name || '';
      }

      // 2. If missing names but have resCode, fetch full info
      if ((!this.roomName || !this.guestName) && this.selectedReservation.resCode) {
        this.reservationsService.getReservationByResCode(this.selectedReservation.resCode).subscribe(resInfo => {
          if (resInfo) {
            if (resInfo.room && !this.roomName) { // Only overwrite if still empty
              this.roomName = resInfo.room.roomNo ? resInfo.room.roomNo.toString() : '';
            }
            if (resInfo.guests && resInfo.guests.length > 0 && !this.guestName) {
              this.guestName = (resInfo.guests[0].firstName || '') + ' ' + (resInfo.guests[0].lastName || '');
            }
            // Also ensure resID is set if missing
            if (!this.selectedReservation.id && resInfo.reservation) {
              this.selectedReservation.id = resInfo.reservation.id;
            }
          }
        }, err => {
          console.error('Failed to fetch full reservation info', err);
        });
      }
    }
  }

  // State for caching grid data per Type ID
  cachedItems: Map<number, any[]> = new Map();

  ngOnInit(): void {
    const now = new Date();
    this.creationDate = now;
    this.creationTime = now.toLocaleTimeString('en-GB');

    // Initial load if input is already available
    if (this.roomNameInput) this.roomName = this.roomNameInput;
    if (this.guestNameInput) this.guestName = this.guestNameInput;

    if (this.selectedReservation && !this.roomName && !this.guestName) {
      this.roomName = this.selectedReservation.roomName || this.selectedReservation.room || this.selectedReservation.roomNo || '';
      this.guestName = this.selectedReservation.guestName || this.selectedReservation.customerName || this.selectedReservation.guestFirstName || this.selectedReservation.name || '';
    }

    // Load type kind
    this.resItemService.getResItemTypeKind().subscribe((data) => {
      this.resItemTypeKind = data;
    });

    // Load initial invoice number ONLY once
    if (!this.invoiceNumber) {
      this.resItemService.getNewInvoiceNumber().subscribe(num => {
        this.invoiceNumber = num;
      });
    }

    // Load currencies
    this.reservationsService.getCurrency().subscribe((data: any) => {
      this.currencies = data;
      if (data && data.length > 0) this.selectedCurrency = data[0].code || 'VND';
    });

    // Load discounts
    this.resItemService.getDiscount().subscribe((data) => {
      this.dataDiscount = data;
    });

    // Load Staff (Users)
    this.usersService.getAllUsersWithRoles().subscribe((data) => {
      this.dataStaff = data;
    });
  }

  onCategoryChanged(e: any) {
    if (e.value) {
      this.resItemService.getResItemTypeByKind(e.value).subscribe(data => {
        this.resItemType = data;
      });
    }
  }

  onServiceTypeChanged(e: any) {
    // 1. Cache the current data before switching
    if (this.selectedTypeId && this.productData) {
      this.cachedItems.set(this.selectedTypeId, [...this.productData]);
    }

    // 2. Get new Type ID
    const typeId = (e.selectedRowsData && e.selectedRowsData.length > 0) ? e.selectedRowsData[0].id : null;
    this.selectedTypeId = typeId;

    if (!typeId) {
      this.productData = [];
      return;
    }

    // 3. Check Cache first
    if (this.cachedItems.has(typeId)) {
      this.productData = this.cachedItems.get(typeId) || [];
      this.calculateTotal(); // Re-calc total for this view (or global total if needed)
    } else {
      // 4. Load from API if not cached
      // Note: passing 'undefined' for invoiceId because we are CREATING a new flow. 
      // Even if an invoice exists in DB, user said "form aims to create new". 
      // If we need to edit existing, that logic is separate (e.g. via Edit Button). 
      // For now, assuming New Creation context implies we fetch fresh master data.
      this.loadResourceItems(typeId, undefined);
    }
  }

  resetForm(typeId: number) {
    // No longer automatically fetching new invoice number here to preserve the one generated at Init.
    // We clear data but keep the header info intact.
    this.productData = [];
    this.cachedItems.clear(); // Clear cache on hard reset
    if (typeId) {
      this.loadResourceItems(typeId, undefined);
    }
  }

  loadResourceItems(typeId: number, invoiceId: any) {
    if (!typeId) {
      this.productData = [];
      this.calculateTotal();
      return;
    }
    this.resItemService.getResourceItems(typeId, invoiceId).subscribe((data) => {
      this.productData = data;
      this.cachedItems.set(typeId, data); // Add to cache immediately
      this.calculateTotal();
    });
  }

  calculateTotal() {
    // Current requirement: Total likely reflects the WHOLE invoice? 
    // Or just the visible tab? 
    // Usually "Total Amount" on the form should be the sum of ALL items in ALL tabs.
    // Let's aggregate from Cache.

    // Ensure current productData is up to date in cache for calculation
    if (this.selectedTypeId) {
      this.cachedItems.set(this.selectedTypeId, this.productData);
    }

    let globalTotal = 0;
    this.cachedItems.forEach((items) => {
      if (items) {
        const typeTotal = items.reduce((acc: number, item: any) => acc + ((item.qty || 0) * (item.price || 0)), 0);
        globalTotal += typeTotal;
      }
    });

    this.totalAmount = globalTotal;

    if (!this.isManualDiscount) {
      this.calculatePriceDiscount();
    }
    this.updateFinalAmount();
  }

  onRowUpdated(e: any) {
    // When user edits Qty in grid
    e.key.total = e.key.qty * e.key.price;
    this.calculateTotal();
  }

  updateTime() {
    const now = new Date();
    this.creationDate = now;
    this.creationTime = now.toLocaleTimeString('en-GB');
  }

  onDiscountChanged(e: any) {
    const selectedId = e.value;
    this.discountId = selectedId;
    const selectedDiscount = this.dataDiscount.find(d => d.id === selectedId);

    this.isManualDiscount = selectedId === 6;

    if (this.isManualDiscount) {
      this.discount = 0;
      this.discountAmount = 0;
    } else {
      this.discount = selectedDiscount?.discount || 0;
      this.calculatePriceDiscount();
    }
    this.updateFinalAmount();
  }

  calculatePriceDiscount() {
    this.discountAmount = (this.totalAmount * this.discount) / 100;
  }

  updateFinalAmount() {
    this.finalAmount = this.totalAmount - this.discountAmount;
  }

  onManualDiscountAmountChanged(e: any) {
    this.discountAmount = e.value || 0;
    this.updateFinalAmount();
  }

  setCellValueQty(newData: any, value: any, currentRowData: any) {
    newData.qty = value;
    newData.total = value * (currentRowData.price || 0);
  }

  setCellValuePrice(newData: any, value: any, currentRowData: any) {
    newData.price = value;
    newData.total = value * (currentRowData.qty || 0);
  }

  onUpdate() {
    console.log('Updating Minibar with ResCode:', this.selectedReservation?.resCode);

    // Ensure current tab is cached
    if (this.selectedTypeId && this.productData) {
      this.cachedItems.set(this.selectedTypeId, this.productData);
    }

    // 1. Prepare Invoice Data
    const invoiceData: any = {
      objectId: this.selectedReservation?.resCode, // objectId Stores ResCode
      dateCreate: this.creationDate ? new Date(this.creationDate).getTime() : new Date().getTime(),
      timeCreate: new Date().getTime(),
      total: this.totalAmount,
      amountPaid: this.finalAmount,
      currencyId: this.currencies.find(c => c.code === this.selectedCurrency)?.id,
      voucher: this.voucherCode,
      note: this.note,
      invoiceNumber: this.invoiceNumber,
      discountId: this.discountId,
      discountPercent: this.discount,
      discount: this.discountAmount
    };

    if (this.currentInvoiceId) {
      invoiceData.id = this.currentInvoiceId;
    }

    // 2. Save Invoice First
    this.resItemService.savePayoutInvoice(invoiceData).subscribe((invoiceRes: any) => {
      const savedInvoiceId = invoiceRes.id;
      this.currentInvoiceId = savedInvoiceId;

      // 3. Prepare Details Data - Aggregate from ALL tabs (Cached Items)
      const detailsToSave: any[] = [];

      this.cachedItems.forEach((items) => {
        items.forEach((item: any) => {
          // Only save items with Quantity > 0
          if (item.qty > 0) {
            const detail = {
              id: item.payoutDetailId, // Update if exists
              payoutInvoiceId: savedInvoiceId, // Link to Header
              resItemId: item.id,
              qty: item.qty,
              price: item.price,
              total: item.total || (item.qty * item.price),
              currencyId: this.currencies.find(c => c.code === this.selectedCurrency)?.id,
              resItemUnitRateId: item.unitId,

              resId: this.selectedReservation?.id,
              adaptId: this.selectedReservation?.id,

              dateCreate: this.creationDate ? new Date(this.creationDate).getTime() : new Date().getTime(),
              description: `Minibar Item - ${item.name}`
            };
            detailsToSave.push(detail);
          }
        });
      });

      // 4. Save Details
      if (detailsToSave.length > 0) {
        this.resItemService.savePayoutDetailList(detailsToSave).subscribe((res: any[]) => {
          // Update local cached data with new IDs
          if (res && res.length > 0) {
            res.forEach(savedDetail => {
              // We need to find this item in our Cache -> Lists
              // Since we iterate maps, valid lookup is redundant but safe
              this.cachedItems.forEach(items => {
                const localItem = items.find(p => p.id === savedDetail.resItemId);
                if (localItem) {
                  localItem.payoutDetailId = savedDetail.id;
                }
              });
            });
          }
          Notify.success('Lưu thành công!');
        }, err => {
          Notify.failure('Lỗi khi lưu chi tiết: ' + err.message);
        });
      } else {
        Notify.success('Lưu hóa đơn thành công (không có chi tiết)!');
      }
    }, err => {
      Notify.failure('Lỗi khi lưu hóa đơn: ' + err.message);
    });
  }

  onClose() {
    this.isMiniBarPopupVisible = false;
    this.isMiniBarPopupVisibleChange.emit(this.isMiniBarPopupVisible);
  }
}
