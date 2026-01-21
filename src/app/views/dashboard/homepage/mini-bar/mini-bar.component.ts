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
import Swal from 'sweetalert2';

import { SimpleChanges, OnChanges } from '@angular/core';
import { forkJoin, of } from 'rxjs';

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
  @Input() existingInvoice: any = null; // Input for Edit Mode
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
  totalAmount: number = 0; // Display: Current Tab Total
  totalAllTabs: number = 0; // Logic: Global Sum of all tabs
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

    // Check for Existing Invoice (Edit Mode)
    if (changes['existingInvoice'] && this.existingInvoice) {
      this.currentInvoiceId = this.existingInvoice.id;
      this.invoiceNumber = this.existingInvoice.invoiceNumber;
      this.creationDate = new Date(this.existingInvoice.dateCreate);
      this.note = this.existingInvoice.note;
      this.selectedCurrency = this.existingInvoice.currency || 'VND';
      this.voucherCode = this.existingInvoice.voucher;

      if (this.existingInvoice.timeCreate) {
        this.creationTime = new Date(this.existingInvoice.timeCreate).toLocaleTimeString('en-GB');
      }

      // Map totals
      this.totalAllTabs = this.existingInvoice.amount || 0;
      this.finalAmount = this.existingInvoice.total || 0;
      this.discountAmount = this.existingInvoice.discount || 0;

      // Map discount
      this.discountId = this.existingInvoice.discountId;
      this.discount = this.existingInvoice.discountPercent || 0;

      // Fetch ALL details for Global Total Calculation
      if (this.currentInvoiceId) {
        this.resItemService.getPayoutDetailsByInvoice(this.currentInvoiceId).subscribe(details => {
          this.initialDetails = details || [];
          console.log('Initial Details for Calculation:', this.initialDetails);
        });
      }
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
  initialDetails: any[] = [];

  selectedKindId: number = -1;
  searchText: string = '';

  ngOnInit(): void {
    const now = new Date();
    if (!this.creationDate) {
      this.creationDate = now;
    }
    if (!this.creationTime) {
      this.creationTime = now.toLocaleTimeString('en-GB');
    }

    // Initial load if input is already available
    if (this.roomNameInput) this.roomName = this.roomNameInput;
    if (this.guestNameInput) this.guestName = this.guestNameInput;

    if (this.selectedReservation && !this.roomName && !this.guestName) {
      this.roomName = this.selectedReservation.roomName || this.selectedReservation.room || this.selectedReservation.roomNo || '';
      this.guestName = this.selectedReservation.guestName || this.selectedReservation.customerName || this.selectedReservation.guestFirstName || this.selectedReservation.name || '';
    }

    // Load type kind
    this.resItemService.getResItemTypeKind().subscribe((data) => {
      this.resItemTypeKind = [{ id: -1, name: 'Tất cả' }, ...data];
      this.selectedKindId = -1;

      // Initial load of Types (All types) and Item (All items)
      this.loadAllTypes();
    });

    // Load initial invoice number ONLY once and IF creating new
    if (!this.invoiceNumber && !this.existingInvoice) {
      this.resItemService.getNewInvoiceNumber().subscribe(num => {
        this.invoiceNumber = num;
      });
    }

    // Load currencies
    this.reservationsService.getCurrency().subscribe((data: any) => {
      this.currencies = data;
      if (data && data.length > 0 && !this.selectedCurrency) this.selectedCurrency = data[0].code || 'VND';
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

  loadAllTypes() {
    this.resItemService.getResitemType().subscribe(data => {
      this.resItemType = [{ id: -1, name: 'Tất cả' }, ...data];
      this.selectedTypeId = -1;
      this.loadResourceItems(-1, -1, this.currentInvoiceId);
    });
  }

  onCategoryChanged(e: any) {
    // Clear search text when category changes
    this.searchText = '';

    const kindId = e.value;
    this.selectedKindId = kindId;

    if (kindId === -1) {
      this.loadAllTypes();
    } else {
      this.resItemService.getResItemTypeByKind(kindId).subscribe(data => {
        this.resItemType = [{ id: -1, name: 'Tất cả' }, ...data];
        this.selectedTypeId = -1;
        this.loadResourceItems(-1, kindId, this.currentInvoiceId);
      });
    }
  }

  onServiceTypeChanged(e: any) {
    // Clear search text when type changes
    this.searchText = '';

    // 1. Cache the current data before switching
    if (this.selectedTypeId && this.productData) {
      this.cachedItems.set(this.selectedTypeId, [...this.productData]);
    }

    // 2. Get new Type ID
    const typeId = (e.selectedRowsData && e.selectedRowsData.length > 0) ? e.selectedRowsData[0].id : null;
    this.selectedTypeId = typeId;

    if (!typeId) {
      return;
    }

    // 3. Check Cache first
    if (this.cachedItems.has(typeId)) {
      this.productData = this.cachedItems.get(typeId) || [];
      this.calculateTotal();
    } else {
      // 4. Load from API
      this.loadResourceItems(typeId, this.selectedKindId, this.currentInvoiceId);
    }
  }

  onQuickSearch(e: any) {
    this.searchText = e.component.option('value');
    // When searching, we reset filters to show all matches?
    // User said "fill các resource item tìm được".
    // I will reset Kind and Type to All to avoid confusion why item is not showing.
    this.selectedKindId = -1;
    this.selectedTypeId = -1;
    // We need to reload types to ensure "Tất cả" is selected in UI if it was filtered?
    // Actually, if we just set selectedTypeId = -1, it might not reflect in grid if grid list is filtered.
    // Ideally we should reload all types too, but let's just search first.
    this.loadResourceItems(-1, -1, this.currentInvoiceId, this.searchText);
  }

  resetForm(typeId: number) {
    this.productData = [];
    this.cachedItems.clear();
    this.initialDetails = [];
    // If resetting for a type, what logic?
    // Probably usage in parent?
    if (typeId) {
      // reload?
      this.loadResourceItems(typeId, this.selectedKindId, undefined);
    }
  }

  loadResourceItems(typeId: number | null, kindId: number | null, invoiceId: any, searchText?: string) {
    // Logic:
    // If typeId > 0: Filter by Type (Kind ignored)
    // If typeId == -1 (All) && kindId > 0: Filter by Kind
    // If typeId == -1 (All) && kindId == -1: Filter All (No filter)

    let tId = (typeId && typeId > 0) ? typeId : undefined;
    let kId = (kindId && kindId > 0) ? kindId : undefined;

    this.resItemService.getResourceItems(tId, kId, invoiceId, searchText).subscribe((data) => {
      this.productData = data;
      // Only cache if NOT searching? Or cache with special key?
      // If searching, we probably shouldn't cache to the Type ID bucket unless we want to.
      if (typeId && !searchText) this.cachedItems.set(typeId, data);
      this.calculateTotal();
    });
  }

  calculateTotal() {
    // 1. Calculate Current Tab Total (Local) -> Display in "Tổng cộng"
    let localTotal = 0;
    if (this.productData) {
      localTotal = this.productData.reduce((acc: number, item: any) => acc + ((item.qty || 0) * (item.price || 0)), 0);
    }
    this.totalAmount = localTotal;

    // 2. Calculate Global Total (All Tabs) -> Used for "Tổng tiền thanh toán"

    // FIX: If viewing "All Types" (id = -1), the Local Total IS the Global Total (cache contains everything)
    if (this.selectedTypeId === -1) {
      this.totalAllTabs = localTotal;
      this.calculatePriceDiscount(); // Update discount based on new total
      this.updateFinalAmount();
      return;
    }

    // Ensure cache is updated with current view first
    if (this.selectedTypeId) {
      this.cachedItems.set(this.selectedTypeId, this.productData);
    }

    let globalTotal = 0;
    const visitedTypes = new Set<number>();

    // Sum from Cache (Visited Tabs)
    this.cachedItems.forEach((items, typeId) => {
      visitedTypes.add(typeId);
      if (items) {
        const typeTotal = items.reduce((acc: number, item: any) => acc + ((item.qty || 0) * (item.price || 0)), 0);
        globalTotal += typeTotal;
      }
    });

    // Sum from Initial Details (Unvisited Tabs)
    // Only include details whose resItemTypeId has NOT been visited yet
    if (this.initialDetails && this.initialDetails.length > 0) {
      this.initialDetails.forEach((detail: any) => {
        // detail must have resItemTypeId or equivalent.
        // Assuming backend returns resItemId which we can map? Or query returns resItemTypeId?
        // Let's assume detail has 'resItemTypeId' or we check if its 'resItemId' is in ANY visited list?
        // Simpler: If we group by Type, we check if Type is in visitedTypes.
        // If query getDetailsByInvoice returns typeId, use it.
        // If not, we might be in trouble.
        // Let's assume we fetch Resource Item info joined.
        // If missing typeId, we can't exclude easily.
        // Fallback: If detail.resItemTypeId is present.
        if (detail.resItemTypeId && !visitedTypes.has(detail.resItemTypeId)) {
          globalTotal += (detail.qty || 0) * (detail.price || 0); // detail.total might be stored
        }
      });
    }

    this.totalAllTabs = globalTotal;


    // 3. Calculate Final Amount (Global Total - Discount)
    // Note: discountAmount needs to be re-calculated based on Global Total if it's a percentage
    if (!this.isManualDiscount) {
      this.discountAmount = (globalTotal * this.discount) / 100;
    }

    this.finalAmount = globalTotal - this.discountAmount;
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
    this.discountAmount = (this.totalAllTabs * this.discount) / 100;
  }

  updateFinalAmount() {
    this.finalAmount = this.totalAllTabs - this.discountAmount;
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
      ...(this.existingInvoice || {}), // Preserve existing fields
      objectId: this.selectedReservation?.resCode || this.existingInvoice?.resCode || this.existingInvoice?.objectId, // objectId Stores ResCode
      dateCreate: this.creationDate ? new Date(this.creationDate).getTime() : new Date().getTime(),
      timeCreate: (this.currentInvoiceId && this.existingInvoice?.timeCreate) ? this.existingInvoice.timeCreate : new Date().getTime(),
      amount: this.totalAllTabs, // Tổng tiền Global (Sum of all items)
      total: this.finalAmount, // Thanh toán (Amount - Discount)
      amountPaid: 0, // Đã trả (Initially 0)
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
      // 3. Prepare Details Data - Aggregate from ALL tabs (Cached Items)
      const detailsMap = new Map<number, any>();

      // Use a Map to deduplicate items (e.g. edited in 'All' and then in 'Specific Type')
      this.cachedItems.forEach((items) => {
        items.forEach((item: any) => {
          // Key by resItemId (item.id) to ensure uniqueness
          const key = item.id;
          // Only process if Qty > 0 or it exists in DB (to delete)
          if (item.qty > 0 || item.payoutDetailId) {
            detailsMap.set(key, item);
          }
        });
      });

      const detailsToSave: any[] = [];
      detailsMap.forEach((item: any) => {
        const detail = {
          id: item.payoutDetailId, // Update if exists
          payoutInvoiceId: savedInvoiceId, // Link to Header
          resItemId: item.id,
          qty: item.qty, // If 0, Backend will delete
          price: item.price,
          total: item.total || (item.qty * item.price),
          currencyId: this.currencies.find(c => c.code === this.selectedCurrency)?.id,
          resItemUnitRateId: item.unitId,

          resId: this.selectedReservation?.id || this.existingInvoice?.resId, // Fallback
          adaptId: this.selectedReservation?.id || this.existingInvoice?.adaptId, // Fallback

          dateCreate: this.creationDate ? new Date(this.creationDate).getTime() : new Date().getTime(),
          description: `Minibar Item - ${item.name}`
        };
        detailsToSave.push(detail);
      });

      // 4. Update Details (Single Call)
      if (detailsToSave.length > 0) {
        this.resItemService.updateMinibarDetails(detailsToSave).subscribe((res: any[]) => {
          // Update local cached data with new IDs
          if (res && res.length > 0) {
            res.forEach(savedDetail => {
              // Find item in cache to update ID
              this.cachedItems.forEach(items => {
                // Match by Resource Item ID (resItemId)
                const localItem = items.find(p => p.id === savedDetail.resItemId);
                if (localItem) {
                  if (savedDetail.qty > 0) {
                    localItem.payoutDetailId = savedDetail.id;
                  } else {
                    // If Backend returned it (unlikely if deleted, but if it did)
                    localItem.payoutDetailId = null;
                  }
                }
              });
            });
          }

          // Cleanup local cache for items that were sent with Qty 0 (Deleted)
          this.cachedItems.forEach(items => {
            items.forEach(item => {
              if (item.qty === 0 && item.payoutDetailId) {
                item.payoutDetailId = null; // Cleared from DB
              }
            });
          });

          // REFRESH DATA FROM BACKEND FOR CONSISTENCY
          this.cachedItems.clear(); // Clear all Dirty Cache

          // 1. Reload ID mapping (Initial Details)
          if (savedInvoiceId) {
            this.resItemService.getPayoutDetailsByInvoice(savedInvoiceId).subscribe(details => {
              this.initialDetails = details || [];
              this.calculateTotal(); // Recalculate Global
            });

            // 2. Reload Current Tab
            if (this.selectedTypeId || this.selectedTypeId === -1) {
              this.loadResourceItems(this.selectedTypeId, this.selectedKindId, savedInvoiceId, this.searchText);
            }
          }

          Notify.success('Lưu thành công!');
        }, err => {
          Notify.failure('Lỗi khi lưu chi tiết: ' + err.message);
        });
      } else {
        Notify.success('Lưu hóa đơn thành công (không có chi tiết thay đổi)!');
      }
    }, (err: any) => {
      if (err.status === 409) {
        Swal.fire({
          title: 'Hóa đơn đã tồn tại!',
          text: 'Số hóa đơn ' + this.invoiceNumber + ' đã tồn tại. Hệ thống sẽ tự động lấy số mới.',
          icon: 'warning',
          confirmButtonText: 'Đồng ý'
        }).then(() => {
          this.resItemService.getNewInvoiceNumber().subscribe(num => {
            this.invoiceNumber = num;
            // Optional: You could auto-save again here if desired, but user asked to "update again" (implies manual)
            Notify.info('Đã cập nhật số hóa đơn mới: ' + num);
          });
        });
      } else {
        Notify.failure('Lỗi khi lưu hóa đơn: ' + (err.error || err.message));
      }
    });
  }

  onSave() {
    this.onUpdate();
  }

  onCancelInvoice() {
    if (!this.currentInvoiceId) {
      Notify.warning('Không có hóa đơn để hủy (chưa lưu?).');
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
        this.resItemService.cancelInvoice(this.currentInvoiceId!).subscribe(() => {
          Notify.success('Hóa đơn đã được hủy thành công.');
          this.close(); // Close form after action
        }, err => {
          Notify.failure('Lỗi khi hủy hóa đơn: ' + err.message);
        });
      }
    });
  }

  onDeleteInvoice() {
    if (!this.currentInvoiceId) {
      Notify.warning('Không có hóa đơn để xóa (chưa lưu?).');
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
        this.resItemService.deleteInvoice(this.currentInvoiceId!).subscribe(() => {
          Notify.success('Hóa đơn đã được xóa thành công.');
          this.close(); // Close form after action
        }, err => {
          Notify.failure('Lỗi khi xóa hóa đơn: ' + err.message);
        });
      }
    });
  }

  onAddNew() {
    this.currentInvoiceId = null;
    this.existingInvoice = null;
    this.voucherCode = '';
    this.note = '';
    this.discountId = null;
    this.discount = 0;
    this.discountAmount = 0;
    this.isManualDiscount = false;
    this.invoiceNumber = '';
    this.productData = [];
    this.cachedItems.clear();
    this.initialDetails = [];
    this.totalAllTabs = 0;
    this.totalAmount = 0;
    this.finalAmount = 0;

    // Reset date/time to now
    this.updateTime();

    // Fetch new invoice number
    this.resItemService.getNewInvoiceNumber().subscribe(num => {
      this.invoiceNumber = num;
    });

    // Reload resources (reset quantities)
    // Use -1 for type and kind to reload default view if needed, or keep current filter
    this.loadResourceItems(this.selectedTypeId, this.selectedKindId, undefined, this.searchText);

    Notify.success('Đã làm mới form nhập liệu.');
  }

  close() {
    this.isMiniBarPopupVisible = false;
    this.isMiniBarPopupVisibleChange.emit(this.isMiniBarPopupVisible);
  }
}
