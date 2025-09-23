import {
  Component,
  HostListener,
  Inject,
  OnInit,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';


@Component({
  selector: 'system-setup',
  templateUrl: './setup.component.html',
  styleUrls: ['./setup.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class SystemSetupComponent implements OnInit {
  ngOnInit(): void {
    // Initialization logic here
  }
  donViTinh: string[] = ['Kg', 'Âu', 'Đôi', 'Đồng', 'Điếu', 'Bó', 'Đĩa', 'Ổ', 'Bánh', 'Bát', 'Bình', 'Bàn', 'Bao', 'Bộ', 'Bom'];
  tienTe: string[] = ['VND', 'USD'];

  loaiMatHang: any[] = [
    { ma: 'NL001', item: 'Trái cây - Củ quả' },
    { ma: 'NL009', item: 'Hàng khác' },
  ];

  loaiNguyenLieu: any[] = [
    {item: 'rau củ'},
    {item: 'gia vị'},
    {item: 'thịt các loại'},
  ];

  // Dữ liệu mặt hàng
  matHang: any[] = [
    { ma: 'MH001', ten: 'Xoài', tenTA: 'Mango', donViNhap: 'Kg', giaNhap: 0, tienTe: 'VND', loai: 'NL001', ghiChu: '' }
  ];

  // Dữ liệu đơn vị xuất
  donViXuat: any[] = [
    { donVi: 'Kg', tiLe: 1, phaChe: false, cheBien: false, hangBan: false, ghiChu: '' }
  ];

  // Thao tác thêm/sửa
  addMatHang() {
    this.matHang.push({ ma: '', ten: '', tenTA: '', donViNhap: '', giaNhap: 0, tienTe: 'VND', loai: '', ghiChu: '' });
  }

  addDonViXuat() {
    this.donViXuat.push({ donVi: '', tiLe: 1, phaChe: false, cheBien: false, hangBan: false, ghiChu: '' });
  }

  // trackBy để tăng hiệu suất *ngFor
  trackByLoai(index: number, item: any) {
    return item.ma;
  }

  trackByMatHang(index: number, item: any) {
    return item.ma + index;
  }

  trackByDonViXuat(index: number, item: any) {
    return item.donVi + index;
  }

  // Popup logic
  isPopupVisible = false;
  popupLeft = 100;
  popupTop = 100;
  private isDragging = false;
  private offsetX = 0;
  private offsetY = 0;

  togglePopup() {
    this.isPopupVisible = !this.isPopupVisible;
  }

  onPopupMouseDown(event: MouseEvent) {
    this.isDragging = true;
    this.offsetX = event.clientX - this.popupLeft;
    this.offsetY = event.clientY - this.popupTop;
  }

  @HostListener('document:mouseup')
  onPopupMouseUp() {
    this.isDragging = false;
  }

  @HostListener('document:mousemove', ['$event'])
  onPopupMouseMove(event: MouseEvent) {
    if (this.isDragging) {
      this.popupLeft = event.clientX - this.offsetX;
      this.popupTop = event.clientY - this.offsetY;
    }
  }
}

