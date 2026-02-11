import {
  Component,
  AfterViewInit,
  ViewEncapsulation,
  Renderer2,
  ElementRef,
  HostListener,
  ViewChild,
  NgZone,
  OnDestroy
} from '@angular/core';
import { DayPilot } from '@daypilot/daypilot-lite-angular';
import { ReservationsService } from '../../../_services/reservations.service';
import { GroupReservationsService } from '../../../_services/groupReservations.service';
import { RoomsService } from '../../../_services/rooms.service';
import { ReservationInfoDTO } from 'src/app/model/ReservationInfoDTO';
import { TblCompanies } from 'src/app/model/TblCompanies';
import Swal from 'sweetalert2';
import { TblRoomArea } from 'src/app/model/TblRoomArea';
import { TblRoomTypes } from 'src/app/model/TblRoomTypes';
import { group } from 'console';

import { CheckoutService } from 'src/app/_services/checkout.service';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { RouterService } from 'src/app/_services/router.service';
import { ReservationStateService } from 'src/app/_services/reservationState.service';
import { MiniBarListComponent } from './mini-bar/mini-bar-list/mini-bar-list.component';
import { DamageBillListComponent } from './damage-bill/damage-bill-list/damage-bill-list.component';
interface Floor {
  id: number | string;
  name: string;
}
@Component({
  selector: 'app-homepage',
  templateUrl: './homepage.component.html',
  styleUrls: ['./homepage.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class HomepageComponent implements AfterViewInit, OnDestroy {
  isDetailPopupVisible = false;
  isMiniBarPopupVisible = false;
  isDamageBillPopupVisible = false;
  isDamageBillListPopupVisible = false;
  isMoveRoomPopupVisible = false;
  activeContextMenu: any = null;
  miniBarRoomName: string = '';
  miniBarGuestName: string = '';
  detailReservation: any = {};
  dp: DayPilot.Scheduler;
  selectedDate: string | number | Date = new Date();
  isServicePopupVisible = false;
  selectedEventId: string | null = null;
  pendingScrollState: any = null;
  selectedRoomId: string | null = null;
  allEvents: any[] = [];
  roomsList: any[] = [];
  floorList: Floor[] = [];
  miniBarInvoiceData: any = null; // Data for Minibar Edit Mode
  @ViewChild(MiniBarListComponent) miniBarListComponent!: MiniBarListComponent;

  private lastClickedEventId: string | null = null; // dùng để mô phỏng double click
  private lastClickTime = 0; // thời điểm click trước
  private clickTimer: any = null; // nếu muốn chuyển sang mô hình timeout
  private readonly DOUBLE_CLICK_DELAY = 300; // ms
  private lastLoadTime = 0; // Throttle for infinite scroll
  skipRoomSelect = false;
  suppressRoomSelect = false;
  suppressFloorSelect = false; // Thêm biến cờ để ngăn onFloorChanged
  viewMode: 'day' | 'hour' = 'day';
  selectedReservation: any = {};
  selectedEventData: any; // Khai báo biến dùng để truyền vào app-service
  dataRoomArea: { id: number | undefined; name: string | undefined }[] = [];
  dataRoomTypes: { id: string | undefined; name: string | undefined }[] = [];
  dataCompanies: { id: number | undefined; name: string | undefined }[] = [];
  statusList = [
    { label: 'Exp Arr', color: 'rgb(116, 145, 189)', count: 4 },
    { label: 'No Show', color: 'rgb(85,150,126)', count: 2 },
    { label: 'Res', color: 'rgb(230,203,136)', count: 6 },
    { label: 'Confirmed', color: 'rgb(250,126,2)', count: 10 },
    { label: 'Deposit', color: 'rgb(189,190,1)', count: 8 },
    { label: 'Day Use', color: 'rgb(247,254,122)', count: 3 },
    { label: 'F.O.C', color: 'rgb(248,21,255)', count: 1 },
    { label: 'In House', color: 'rgb(149,99,194)', count: 15 },
    { label: 'Exp Dept', color: 'rgb(148,240,7)', count: 0 },
    { label: 'Vacant Dirty', color: 'rgb(5,249,249)', count: 5 },
    { label: '000', color: 'red', count: 7 },
    { label: 'Vacant Ready', color: '#ffffff', count: 9 },
  ];
  injector: any;

  // Consistent widths for row header columns
  // Base widths (Room column reduced from 60px to 40px per request)
  private readonly ROOM_COL_W = 40; // px (was 60)
  private readonly ROOMTYPE_COL_W = 50; // px
  // Status column already shrunk earlier (56px → 38px)
  private readonly STATUS_COL_W = 38; // px (was 56)
  // Update aggregate header width accordingly (40 + 56 + 38 = 134)
  private readonly ROW_HEADER_W = this.ROOM_COL_W + this.ROOMTYPE_COL_W + this.STATUS_COL_W; // 134

  constructor(
    private reservationsService: ReservationsService,
    private groupResService: GroupReservationsService,
    private roomsService: RoomsService,
    private router: Router,
    private routerService: RouterService,
    private reservationStateService: ReservationStateService,
    private checkoutService: CheckoutService,
    private renderer: Renderer2,
    private el: ElementRef,
    private zone: NgZone
  ) { }

  // Tên nhóm hiển thị ở ô "Nhóm"
  get groupDisplayName(): string {
    try {
      const sr: any = this.selectedReservation || {};
      const g1 = sr.groupsInfo || {};
      const g2 = sr.groupData || {};
      // Ưu tiên trường name/groupName
      const name = g1.name || g1.groupName || g2.name || g2.groupName || '';
      // Một số nơi có thể lưu code, ghép name - code nếu có cả hai
      const code = g1.code || g1.groupCode || g2.code || g2.groupCode || '';
      if (name && code) return `${name} (${code})`;
      return name || code || '';
    } catch {
      return '';
    }
  }

  // Base64URL encode helper (no padding, URL-safe)
  private encodeHintsToBase64Url(hints: any): string {
    try {
      const json = JSON.stringify(hints);
      const base64 = btoa(unescape(encodeURIComponent(json)));
      return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    } catch (e) {
      console.warn('encodeHintsToBase64Url failed, fallback to empty', e);
      return '';
    }
  }

  // Base64URL encode for simple strings (e.g., resCode)
  private encodeToBase64Url(input: string): string {
    try {
      const base64 = btoa(unescape(encodeURIComponent(input)));
      return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    } catch (e) {
      console.warn('encodeToBase64Url failed, return original', e);
      return input;
    }
  }

  ngOnDestroy(): void {
    if (this.dp) {
      const scrollable = this.el.nativeElement.querySelector(
        '.scheduler_default_scrollable'
      );
      const state = {
        startDate: this.dp.startDate,
        scrollTop: scrollable ? scrollable.scrollTop : 0,
        scrollLeft: scrollable ? scrollable.scrollLeft : 0,
      };
      this.reservationStateService.setState(state);
    }
  }

  ngAfterViewInit(): void {
    this.loadArea();
    this.loadRoomType();
    this.loadCompanies();
    this.initializeScheduler();
    const corner = this.el.nativeElement.querySelector(
      '.scheduler_default_corner_inner'
    );
    const div = this.renderer.createElement('a');
    this.renderer.setProperty(
      div,
      'innerHTML',
      `<div style="margin-top: 44px" class="d-flex align-items-center text-nowrap">
        <div style="box-sizing:border-box; width: ${this.ROOM_COL_W}px; height: 30px" class="d-flex align-items-center px-2 border-end fw-semibold text-truncate" title="R#">R#</div>
        <div style="box-sizing:border-box; width: ${this.ROOMTYPE_COL_W}px; height: 30px" class="d-flex align-items-center px-2 border-end fw-semibold text-truncate" title="RT">RT</div>
        <div style="box-sizing:border-box; width: ${this.STATUS_COL_W}px; height: 30px" class="d-flex align-items-center px-2 border-end fw-semibold text-truncate text-capitalize" title="Sts">Sts</div>
      </div>`
    );
    this.renderer.appendChild(corner, div);

    // Infinite Scroll Logic
    setTimeout(() => {
      const schedulerContainer = this.el.nativeElement.querySelector('.scheduler_default_scrollable');
      if (schedulerContainer) {
        this.renderer.listen(schedulerContainer, 'scroll', () => {
          if (this.dp && (this.dp.days as number) < 365) {
            const scrollLeft = schedulerContainer.scrollLeft;
            const scrollWidth = schedulerContainer.scrollWidth;
            const clientWidth = schedulerContainer.clientWidth;

            if (scrollWidth - scrollLeft - clientWidth < 200) {
              // Simple debounce/throttle could be good, but for now:
              // Extend by 30 days
              // Verify we are not already at max or recently updated?
              // Since dp.days increments, we check current val.
              // We need to avoid rapid firing.
              // Let's use a simple timestamp check
              const now = Date.now();
              if (now - (this as any).lastLoadTime < 1000) return;
              (this as any).lastLoadTime = now;

              this.dp.days = (this.dp.days as number) + 31;
              this.dp.update();
              this.loadSchedulerData();
            }
          }
        });
      }
    }, 1000); // Delay wait for render
  }
  loadCompanies(): void {
    this.reservationsService.getCompanies().subscribe(
      (data: TblCompanies[]) => {
        this.dataCompanies = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
      },
      (error) => {
        console.error('Lỗi khi lấy danh sách công ty:', error);
      }
    );
  }
  loadArea(): void {
    this.reservationsService.getRoomArea().subscribe(
      (data: TblRoomArea[]) => {
        this.dataRoomArea = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu guest type:', error);
      }
    );
  }
  loadRoomType(): void {
    this.reservationsService.getRoomType().subscribe(
      (data: TblRoomTypes[]) => {
        const sortedData = data
          .slice()
          .sort((a, b) => (Number(a.pos) ?? 0) - (Number(b.pos) ?? 0));
        this.dataRoomTypes = sortedData.map((source) => ({
          id: source.id ? source.id.toString() : undefined,
          name: source.name,
        }));
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu guest type:', error);
      }
    );
  }
  initializeScheduler(): void {
    const savedState = this.reservationStateService.getState();
    const today = DayPilot.Date.today();
    const yesterday = today.addDays(-1);

    // Use saved startDate if available, otherwise default to yesterday
    const startDate = savedState?.startDate ? savedState.startDate : yesterday;

    let lastResizeOldStart: Date | null = null;
    let lastResizeOldEnd: Date | null = null;
    this.dp = new DayPilot.Scheduler('dp', {
      startDate: startDate,
      days: 31, // Reduce initial days for performance
      scale: 'CellDuration',
      timeHeaders: [
        { groupBy: 'Month', format: 'MMMM yyyy' },
        { groupBy: 'Day', format: 'd' },
        { groupBy: 'Cell', format: ' ' },
      ],
      cellDuration: 720,
      height: 500,
      scrollDelayCells: 100,
      onEventRightClick: (args) => this.onTimeRangeRightClick(args),
      onTimeRangeClick: (args) => this.createNewReservation(args),

      onEventResize: (args) => {
        const yesterday = DayPilot.Date.today().addDays(-1);
        lastResizeOldStart = args.e.data.start.toDate();
        lastResizeOldEnd = args.e.data.end.toDate();

        if (
          args.newStart.getDatePart().toString() === yesterday.toString() ||
          args.newEnd.getDatePart().toString() === yesterday.toString()
        ) {
          // args.allowed = false;
        }
      },
      onTimeRangeSelected: (args) => {
        const yesterday = DayPilot.Date.today().addDays(-1);

        if (args.start.getDatePart().toString() === yesterday.toString()) {
          this.dp.clearSelection();
          return;
        }
        const eventsInRange = this.dp.events
          .forRange(args.start, args.end)
          .filter((ev) => {
            const resource =
              typeof ev.resource === 'function' ? ev.resource() : ev.resource;
            return resource === args.resource;
          });
        if (eventsInRange.length > 0) {
          this.dp.clearSelection();
          return;
        }
        const previouslySelectedId = this.selectedEventId;
        this.selectedEventId = null;
        this.selectedReservation = {};
        if (previouslySelectedId) {
          const previousEvent = this.dp.events.list.find(
            (e) => e.id === previouslySelectedId
          );
          if (previousEvent) {
            this.dp.events.update(previousEvent);
          }
        }
      },

      onEventResized: async (args) => {
        const eventId = args.e.id();
        const newStart = args.newStart.toDate();
        const newEnd = args.newEnd.toDate();
        const oldStart = lastResizeOldStart ?? newStart;
        const oldEnd = lastResizeOldEnd ?? newEnd;
        if (newEnd > oldEnd) {
          const result = await Swal.fire({
            icon: 'question',
            title: 'Gia hạn phòng',
            text: 'Bạn có muốn gia hạn thêm phòng này không?',
            showCancelButton: true,
            confirmButtonText: 'Đồng ý',
            cancelButtonText: 'Hủy',
          });

          if (result.isConfirmed) {
            this.reservationsService
              .updateReservationDates(Number(eventId), newStart, newEnd)
              .subscribe(
                () => {
                  this.loadSchedulerData();
                },
                () => {
                  this.loadSchedulerData();
                }
              );
          } else {
            this.loadSchedulerData();
          }
        } else if (newStart < oldStart) {
          const result = await Swal.fire({
            icon: 'question',
            title: 'Thay đổi ngày đến',
            text: 'Bạn có muốn thay đổi ngày đến cho phòng này không?',
            showCancelButton: true,
            confirmButtonText: 'Đồng ý',
            cancelButtonText: 'Hủy',
          });

          if (result.isConfirmed) {
            this.reservationsService
              .updateReservationDates(Number(eventId), newStart, newEnd)
              .subscribe(
                () => {
                  this.loadSchedulerData();
                },
                () => {
                  this.loadSchedulerData();
                }
              );
          } else {
            this.loadSchedulerData();
          }
        } else {
          this.loadSchedulerData();
        }
      },

      rowHeaderWidth: this.ROW_HEADER_W,
      onBeforeTimeHeaderRender: (args) => this.onBeforeTimeHeaderRender(args),
      onBeforeRowHeaderRender: (args) => {
        const r = args.row.data as any;

        args.row.html = `
  <div class="d-flex align-items-center text-nowrap">
    <div style="box-sizing:border-box; width: ${this.ROOM_COL_W}px" class="d-flex align-items-center px-2 border-end text-truncate" title="${r.name
          }">${r.name}</div>
    <div style="box-sizing:border-box; width: ${this.ROOMTYPE_COL_W}px" class="d-flex align-items-center px-2 border-end text-truncate" title="${r.type ?? ''
          }">${r.type ?? ''}</div>
    <div style="box-sizing:border-box; width: ${this.STATUS_COL_W}px" class="d-flex align-items-center px-2 border-end text-truncate text-capitalize" title="${r.status ?? ''}">${r.status ?? ''
          }</div>
  </div>
`;
      },

      onEventClick: (args) => this.onReservationClick(args),
      onBeforeCellRender: (args) => {
        const cell = args.cell;
        const cellDateStr = cell.start.toString('yyyy-MM-dd');
        const yesterdayStr = DayPilot.Date.today()
          .addDays(-1)
          .toString('yyyy-MM-dd');

        if (
          cell.start.getDayOfWeek() === 6 ||
          cell.start.getDayOfWeek() === 0
        ) {
          (cell as any).backColor = 'white';
        }

        if (cellDateStr === yesterdayStr) {
          (cell as any).backColor = '#d3d3d3';
        }
      },
      onBeforeEventRender: (args) => {
        const status = (args.data as any)['reservationData']?.status;
        const isConfirmed = (args.data as any)['reservationData']?.isConfirmed;
        const depositPaid = (args.data as any)['reservationData']?.depositPaid;
        const arrivalDate = new Date(
          (args.data as any)['reservationData']?.arrivalDate
        );
        const departureDate = new Date(
          (args.data as any)['reservationData']?.departureDate
        );
        const lateCheckOut = (args.data as any)['reservationData']
          ?.lateCheckOut;
        const earlyCheckIn = (args.data as any)['reservationData']
          ?.earlyCheckIn;
        const today = new Date();
        const isPastArrival = arrivalDate < today && status === 1;
        const endDate = new Date(args.data.end as string | number | Date);
        const yesterdayDate = new Date();
        yesterdayDate.setDate(yesterdayDate.getDate() - 1);
        if (departureDate.toDateString() === yesterdayDate.toDateString()) {
          // args.data.hidden = true;
          return;
        }
        const isToday = arrivalDate.toDateString() === today.toDateString();
        const isTodayDeparture =
          departureDate.toDateString() === today.toDateString();
        switch (status) {
          case 1:
            if (isToday) {
              args.data.backColor = 'rgb(116, 145, 189)';
              args.data.fontColor = '#000000';
            } else if (isPastArrival) {
              args.data.backColor = 'rgb(85,150,126)';
              args.data.fontColor = '#ffffff';
            } else if (lateCheckOut === '1') {
              args.data.backColor = 'rgb(148,240,7)';
              args.data.fontColor = '#000000';
            } else if (depositPaid > 0) {
              args.data.backColor = 'rgb(189,190,1)';
              args.data.fontColor = '#000000';
            } else if (isConfirmed === '1') {
              args.data.backColor = 'rgb(250,126,2)';
              args.data.fontColor = '#000000';
            } else {
              args.data.backColor = 'rgb(230,203,136)';
              args.data.fontColor = '#666';
            }
            break;
          case 2:
            args.data.backColor = 'rgb(189,190,1)';
            break;
          case 3:
            if (isTodayDeparture) {
              args.data.backColor = 'rgb(148,240,7)';
              args.data.fontColor = '#000000';
            } else {
              args.data.backColor = 'rgb(149,99,194)';
            }
            break;
          default:
            args.data.backColor = '#e0e0e0';
            break;
        }
        args.data.barHidden = true;
        if (args.data.id === this.selectedEventId) {
          args.data.cssClass =
            (args.data.cssClass || '') + ' selected-event-border';
        }
      },
    });
    this.dp.init();

    if (savedState) {
      this.pendingScrollState = savedState;
    } else {
      this.dp.scrollTo(yesterday);
    }
    this.loadSchedulerData();
  }
  createNewReservation(args: any): void {
    if (this.activeContextMenu) {
      this.activeContextMenu.hide();
      this.activeContextMenu = null;
    }
    const menu = new DayPilot.Menu({
      items: [
        {
          text: 'Tạo đặt phòng khách lẻ',
          onClick: () => this.openNewEvent(args),
        },
        {
          text: 'Tạo đặt phòng khách đoàn',
          onClick: () => this.openNewGroupReservation(args),
        },
      ],
    });

    menu.show(args);
  }
  onViewModeChange(e: any) {
    const selectedId = e.itemData.id;
    this.viewMode = selectedId === 1 ? 'hour' : 'day';
  }
  onBeforeTimeHeaderRender(args: any): void {
    const headerDate = args.header.start.toDate();
    const dayOfWeek = headerDate.getDay(); // 0: Chủ Nhật, 6: Thứ Bảy

    if (args.header.level === 1) {
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        args.header.html = `<span style="color: red;">${headerDate.getDate()}</span>`;
      } else {
        args.header.html = `${headerDate.getDate()}`;
      }
    }
    if (args.header.level === 2) {
      const cellStart = new Date(args.header.start.value);

      const dayStart = new Date(cellStart);
      dayStart.setHours(0, 0, 0, 0);

      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const totalRooms = this.roomsList.length;
      const occupiedRooms = new Set<string>();
      for (const event of this.allEvents) {
        const start = new Date(event.start);
        const end = new Date(event.end);

        if (start < dayEnd && end > dayStart) {
          occupiedRooms.add(event.resource);
        }
      }

      const count = totalRooms - occupiedRooms.size;
      const totalOccupiedRooms = occupiedRooms.size;
      const percent =
        totalRooms > 0
          ? Math.round((totalOccupiedRooms / totalRooms) * 100)
          : 0;

      const cellHour = cellStart.getHours();
      if (cellHour === 0) {
        args.header.html = `<div style="text-align:center; font-weight:bold;">${count}</div>`;
      } else {
        args.header.html = `<div style="text-align:center; color:#0a84ff;">${percent}%</div>`;
      }
    }
  }



  loadSchedulerData(): void {
    if (!this.dp) return;
    const startDate = new DayPilot.Date(this.dp.startDate).toDate();
    const days = this.dp.days as number;
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + days);

    this.roomsService.getRooms().subscribe((rooms: any[]) => {
      if (!rooms || rooms.length === 0) return;
      this.roomsList = rooms;
      this.floorList = Array.from(new Set(rooms.map((room) => room.floor))).map(
        (floor) => ({ id: floor, name: floor.toString() })
      );
      const resources = rooms.map((room) => ({
        id: room.id.toString(),
        name: room.roomNo,
        type: room.roomTypeCode,
        status: room.status,
      }));

      this.reservationsService
        .getReservationByDateRange(startDate, endDate)
        .subscribe((dtos: ReservationInfoDTO[]) => {
          // ...existing code...
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          // Tạo map companyId -> companyName để hiển thị nhanh
          const companyMap: Map<number, string> = new Map(
            (this.dataCompanies || [])
              .filter((c) => c.id != null && c.name != null)
              .map((c) => [Number(c.id), String(c.name)])
          );

          const allEvents = dtos
            .map((dto) => {
              const reservation = dto.reservation;
              const guests = dto.guests;
              const linkGuests = dto.linkGuests;
              const rooms = dto.room;
              const group = dto.groupReservation;
              const groupsInfo = dto.group;
              let arrival = new Date(reservation.arrivalDate);
              let departure = new Date(reservation.departureDate);

              // Nếu là day use (ngày đến = ngày đi)
              if (
                arrival.toDateString() === departure.toDateString() &&
                reservation.arrivalTime &&
                reservation.departureTime
              ) {
                function secondsToTimeString(seconds: number | string): string {
                  if (typeof seconds === 'string') return seconds;
                  const h = Math.floor(Number(seconds) / 3600);
                  const m = Math.floor((Number(seconds) % 3600) / 60);
                  const s = Number(seconds) % 60;
                  return `${h.toString().padStart(2, '0')}:${m
                    .toString()
                    .padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
                }
                // Chuyển đổi sang chuỗi "HH:mm:ss" nếu là số
                const arrivalTimeStr = secondsToTimeString(
                  reservation.arrivalTime
                );
                const departureTimeStr = secondsToTimeString(
                  reservation.departureTime
                );

                const [aHour, aMin, aSec] = arrivalTimeStr
                  .split(':')
                  .map(Number);
                const [dHour, dMin, dSec] = departureTimeStr
                  .split(':')
                  .map(Number);

                const events = [];
                const dayUseDate = new Date(reservation.arrivalDate); // luôn là ngày day use

                if (aHour < 12 && dHour > 12) {
                  // Cả ngày
                  const start = new Date(dayUseDate);
                  start.setHours(7, 0, 0, 0);
                  const end = new Date(dayUseDate);
                  end.setHours(23, 59, 0, 0);

                  events.push({
                    id: reservation.id?.toString(),
                    text:
                      getGuestName(
                        guests,
                        reservation.guestId,
                        reservation.resCode,
                        group,
                        groupsInfo
                      ) || reservation.resCode,
                    roomId: reservation.roomId,
                    start: new DayPilot.Date(start.toISOString()),
                    end: new DayPilot.Date(end.toISOString()),
                    resource: reservation.roomId?.toString(),
                    reservationData: reservation,
                    guestData: guests,
                    linkGuestData: linkGuests,
                    roomData: rooms,
                    groupData: group,
                    groupsInfo: groupsInfo,
                  });
                } else if (aHour < 12 && dHour <= 12) {
                  // Chỉ block sáng
                  const start = new Date(dayUseDate);
                  start.setHours(7, 0, 0, 0);
                  const end = new Date(dayUseDate);
                  end.setHours(12, 0, 0, 0);

                  events.push({
                    id: reservation.id?.toString(),
                    text:
                      getGuestName(
                        guests,
                        reservation.guestId,
                        reservation.resCode,
                        group,
                        groupsInfo
                      ) || reservation.resCode,
                    roomId: reservation.roomId,
                    start: new DayPilot.Date(start.toISOString()),
                    end: new DayPilot.Date(end.toISOString()),
                    resource: reservation.roomId?.toString(),
                    reservationData: reservation,
                    guestData: guests,
                    linkGuestData: linkGuests,
                    roomData: rooms,
                    groupData: group,
                    groupsInfo: groupsInfo,
                  });
                } else if (aHour >= 12 && dHour > 12) {
                  // Chỉ block chiều
                  const start = new Date(dayUseDate);
                  start.setHours(19, 0, 0, 0);
                  const end = new Date(dayUseDate);
                  end.setHours(23, 59, 0, 0);

                  events.push({
                    id: reservation.id?.toString(),
                    text:
                      getGuestName(
                        guests,
                        reservation.guestId,
                        reservation.resCode,
                        group,
                        groupsInfo
                      ) || reservation.resCode,
                    roomId: reservation.roomId,
                    start: new DayPilot.Date(start.toISOString()),
                    end: new DayPilot.Date(end.toISOString()),
                    resource: reservation.roomId?.toString(),
                    reservationData: reservation,
                    guestData: guests,
                    linkGuestData: linkGuests,
                    roomData: rooms,
                    groupData: group,
                    groupsInfo: groupsInfo,
                  });
                }
                return events;
              } else {
                // Bình thường (qua đêm)
                arrival.setHours(20, 0, 0, 0);
                departure.setHours(12, 0, 0, 0);

                return [
                  {
                    id: reservation.id?.toString(),
                    text:
                      getGuestName(
                        guests,
                        reservation.guestId,
                        reservation.resCode,
                        group,
                        groupsInfo
                      ) || reservation.resCode,
                    roomId: reservation.roomId,
                    start: new DayPilot.Date(arrival.toISOString()),
                    end: new DayPilot.Date(departure.toISOString()),
                    resource: reservation.roomId?.toString(),
                    reservationData: reservation,
                    guestData: guests,
                    linkGuestData: linkGuests,
                    roomData: rooms,
                    groupData: group,
                    groupsInfo: groupsInfo,
                  },
                ];
              }
            })
            .flat();

          // Đếm số lượng reservation theo status trong ngày hôm nay
          const todayStr = today.toISOString().slice(0, 10);
          const statusCount: { [key: number]: number } = {};
          dtos.forEach((dto) => {
            const reservation = dto.reservation;
            const arrival = new Date(reservation.arrivalDate);
            const departure = new Date(reservation.departureDate);
            // So sánh bằng số mốc thời gian (timestamp)
            const todayStart = today.getTime();
            const arrivalStart = new Date(arrival).setHours(0, 0, 0, 0);
            const departureEnd = new Date(departure).setHours(23, 59, 59, 999);
            if (todayStart >= arrivalStart && todayStart <= departureEnd) {
              const status = reservation.status;
              statusCount[status] = (statusCount[status] || 0) + 1;
            }
          });
          // Cập nhật lại count cho statusList
          this.statusList = this.statusList.map((item) => {
            // Map label sang status code nếu cần
            // Ví dụ: 'Res' = 1, 'Deposit' = 2, 'In House' = 3, ...
            let statusCode = 1;
            switch (item.label) {
              case 'Res':
                statusCode = 1;
                break;
              case 'Deposit':
                statusCode = 2;
                break;
              case 'In House':
                statusCode = 3;
                break;
              case 'Confirmed':
                statusCode = 4;
                break;
              case 'No Show':
                statusCode = 5;
                break;
              case 'Exp Arr':
                statusCode = 6;
                break;
              case 'Exp Dept':
                statusCode = 7;
                break;
              // Thêm các case khác nếu có
              default:
                statusCode = -1;
            }
            return {
              ...item,
              count: statusCount[statusCode] || 0,
            };
          });

          function getGuestName(
            guests: any[],
            guestId: any,
            resCode: any,
            group?: any,
            groupsInfo?: any
          ) {
            // Nếu thuộc đoàn: hiển thị "Tên công ty - Tên đoàn"
            const hasGroup = !!(
              (group && (group.id || group.groupResId)) ||
              (groupsInfo && (groupsInfo.id || groupsInfo.groupResId))
            );
            if (hasGroup) {
              const companyId =
                group?.companyId ?? groupsInfo?.companyId ?? null;
              const companyName =
                companyId != null
                  ? companyMap.get(Number(companyId)) || ''
                  : group?.company ??
                  group?.companyName ??
                  groupsInfo?.company ??
                  groupsInfo?.companyName ??
                  '';
              const groupName =
                group?.groupName ??
                group?.name ??
                groupsInfo?.groupName ??
                groupsInfo?.name ??
                '';
              const title = [companyName, groupName]
                .filter(Boolean)
                .join(' - ');
              if (title) return title;
            }

            // Mặc định: tên khách hoặc resCode
            if (Array.isArray(guests)) {
              const guestObj = guests.find((g) => g.id === guestId);
              return guestObj
                ? guestObj.firstName
                : resCode
                  ? resCode.toString()
                  : 'No resCode';
            }
            return resCode ? resCode.toString() : 'No resCode';
          }
          // ...existing code...

          this.allEvents = allEvents;
          this.dp.update({ resources, events: allEvents });

          if (this.pendingScrollState) {
            setTimeout(() => {
              const scrollable = this.el.nativeElement.querySelector('.scheduler_default_scrollable');
              if (scrollable) {
                scrollable.scrollTop = this.pendingScrollState.scrollTop;
                scrollable.scrollLeft = this.pendingScrollState.scrollLeft;
              }
              this.pendingScrollState = null;
            }, 0);
          }
          // console.log('All events:', allEvents);
        });
    });
  }

  onRoomSelected(e: any): void {
    if (this.suppressRoomSelect) {
      this.suppressRoomSelect = false;
      return;
    }

    const selectedRoomId = e.value?.toString();
    if (selectedRoomId) {
      const selectedRoom = this.roomsList.find(
        (room) => room.id.toString() === selectedRoomId
      );
      if (selectedRoom) {
        this.roomsList = [
          selectedRoom,
          ...this.roomsList.filter(
            (room) => room.id.toString() !== selectedRoomId
          ),
        ];
        this.selectedReservation.floor = selectedRoom.floor;
      }
      this.selectedRoomId = selectedRoomId;
      this.selectedEventId = null; // <-- Reset highlight event
      this.selectedEventData = null;
      if (this.dp) {
        this.dp.scrollToResource(selectedRoomId);
        this.dp.update();
      }
      this.floorList = Array.from(
        new Set(this.roomsList.map((room) => room.floor))
      ).map((floor) => ({ id: floor, name: floor.toString() }));
    }
  }
  onDateChanged(e: any): void {
    const date = new Date(e.value);
    if (date && this.dp) {
      this.dp.scrollTo(new DayPilot.Date(date));
    }
  }

  onFloorChanged(e: any): void {
    if (this.suppressFloorSelect) {
      this.suppressFloorSelect = false;
      return;
    }
    const selectedFloor = e.value;
    this.selectedReservation.floor = selectedFloor;
    const firstRoom = this.roomsList.find(
      (room) => room.floor === selectedFloor
    );
    if (firstRoom) {
      this.selectedReservation = {
        roomId: firstRoom.id,
        roomTypeName: firstRoom.roomTypeName,
        floor: selectedFloor,
      };
      this.selectedRoomId = firstRoom.id.toString();
      this.selectedEventId = null; // <-- Reset highlight event
      this.selectedEventData = null;
      if (this.dp) {
        this.dp.scrollToResource(firstRoom.id.toString());
        this.dp.update();
      }
    }
  }
  onReservationClick(args: any): void {
    if (this.activeContextMenu) {
      this.activeContextMenu.hide();
      this.activeContextMenu = null;
    }
    const eventId = args.e.id();
    this.selectedEventId = eventId;
    const event = args.e.data;

    if (event && event.reservationData) {
      this.selectedReservation = { ...event.reservationData };
      this.selectedEventData = event;
      // Gắn thêm dữ liệu group vào selectedReservation để dùng cho các hành động 1-click
      this.selectedReservation.groupData = event.groupData || null;
      this.selectedReservation.groupsInfo = event.groupsInfo || null;
      // Chuẩn hóa groupResId nếu chưa có trong reservationData
      if (!this.selectedReservation.groupResId) {
        const g1 = event.groupsInfo?.id ?? event.groupsInfo?.groupResId;
        const g2 = event.groupData?.id ?? event.groupData?.groupResId;
        const gid =
          g1 && Number(g1) > 0
            ? Number(g1)
            : g2 && Number(g2) > 0
              ? Number(g2)
              : null;
        if (gid) this.selectedReservation.groupResId = gid;
      }
      this.selectedReservation.arrivalDate = new Date(
        this.selectedReservation.arrivalDate
      );
      this.selectedReservation.departureDate = new Date(
        this.selectedReservation.departureDate
      );

      // Lấy tên khách từ guestData
      let guestFirstName = '';
      let address = '';
      let gender = 1;
      if (Array.isArray(event.guestData)) {
        const guestObj = event.guestData.find(
          (g: { id: any }) => g.id === this.selectedReservation.guestId
        );
        guestFirstName = guestObj ? guestObj.firstName : '';
        address = guestObj ? guestObj.address : '';
        gender = guestObj ? guestObj.gender : 1; // Mặc định là 1 nếu không tìm thấy
      }
      this.selectedReservation.guestFirstName = guestFirstName;
      this.selectedReservation.roomTypeName = event.roomData.roomTypeName;
      this.selectedReservation.floor = event.roomData.floor;
      this.selectedReservation.address = address;
      this.selectedReservation.gender = gender;
      // Ngăn onRoomSelected và onFloorChanged chạy
      this.suppressRoomSelect = true;
      this.suppressFloorSelect = true;
      this.selectedRoomId = event.roomId?.toString();

      // Cập nhật lại giao diện để row được highlight
      if (this.dp) {
        this.dp.update();
      }
    }

    // console.log('Selected full reservation:', this.selectedReservation);

    // Mô phỏng double click (giữ nguyên tuỳ chọn): click 2 lần nhanh
    const now = Date.now();
    if (this.lastClickedEventId === eventId && now - this.lastClickTime < this.DOUBLE_CLICK_DELAY) {
      this.onReservationDoubleClick(args);
      this.lastClickedEventId = null;
    } else {
      this.lastClickedEventId = eventId;
      this.lastClickTime = now;
    }
  }

  // Bắt phím Enter toàn cục: nếu đã chọn một event thì mở popup chi tiết

  // Xử lý double click event để mở popup chi tiết
  onReservationDoubleClick(args: any): void {
    const event = args.e.data;
    // console.log('Double click event:', event); // Thêm dòng này để kiểm tra
    if (event && event.reservationData) {
      this.detailReservation = {
        ...event.reservationData,
        guests: event.guestData || [],
        linkGuests: event.linkGuestData || [],
        roomData: event.roomData || {},
        groupData: event.groupData || null,
        groupsInfo: event.groupsInfo || null,
      };
      this.isDetailPopupVisible = true;
    }
  }

  // Đóng popup chi tiết
  closeDetailPopup() {
    this.isDetailPopupVisible = false;
  }
  onStatusClick(status: any) {
    // console.log('Đã chọn trạng thái:', status.label);
    // Gọi API lọc, hoặc cập nhật dữ liệu trong DayPilot tương ứng
  }

  openNewEvent(args: DayPilot.SchedulerTimeRangeSelectedArgs): void {
    this.reservationsService.getMaxResCode().subscribe((maxResCode) => {
      const nextResCode = maxResCode ? maxResCode + 1 : 1;
      debugger
      let arrivalDate = args.start.toDate();
      let departureDate = args.end.toDate();
      const selectedRoomId = args.resource;

      // Nghiệp vụ khách sạn: vùng chọn từ 00:00 hoặc 12:00 ngày A đến 00:00 ngày B
      if (
        (args.start.getHours() === 0 && args.end.getHours() === 0) ||
        (args.start.getHours() === 12 && args.end.getHours() === 0)
      ) {
        // Ngày đến = ngày A, ngày đi = ngày B - 1, giờ đi 12:00
        departureDate.setDate(departureDate.getDate() - 1);
        departureDate.setHours(12, 0, 0, 0); // Check-out 12:00
      } else {
        // Các trường hợp khác: chuẩn hóa giờ check-in/check-out
        departureDate.setHours(12, 0, 0, 0); // Check-out 12:00
      }
      arrivalDate.setHours(12, 0, 0, 0); // Check-in 12:00

      // Build single-token payload containing all info
      const arrivalStr = `${arrivalDate.getFullYear()}-${(
        arrivalDate.getMonth() + 1
      )
        .toString()
        .padStart(2, '0')}-${arrivalDate
          .getDate()
          .toString()
          .padStart(2, '0')}T12:00:00`;
      const departureStr = `${departureDate.getFullYear()}-${(
        departureDate.getMonth() + 1
      )
        .toString()
        .padStart(2, '0')}-${departureDate
          .getDate()
          .toString()
          .padStart(2, '0')}T12:00:00`;
      const payload: any = {
        resCode: nextResCode,
        arrival: arrivalStr,
        departure: departureStr,
      };
      if (selectedRoomId) payload.roomId = String(selectedRoomId);
      const token = this.encodeHintsToBase64Url(payload);
      this.router.navigate(['/dashboard/reservation', token]);

      // Lắng nghe sự kiện trả về
      this.reservationsService.newEventCreated$.subscribe((newEvent) => {
        if (newEvent) {
          this.dp.events.add({
            start: new DayPilot.Date(newEvent.arrivalDate),
            end: new DayPilot.Date(newEvent.departureDate),
            id: newEvent.resCode,
            text: newEvent.resCode,
            resource: newEvent.roomId,
          });
          // this.dp.message('Created Booking Success');
        }
        this.dp.update();
      });
    });
  }
  formatDateToISO(date: Date): string {
    return date.toISOString().split('T')[0] + 'T12:00:00';
  }

  openNewGroupReservation(args: DayPilot.SchedulerTimeRangeSelectedArgs): void {
    const arrivalDate = args.start.toDate();
    const departureDate = args.end.toDate();

    if (
      (args.start.getHours() === 0 && args.end.getHours() === 0) ||
      (args.start.getHours() === 12 && args.end.getHours() === 0)
    ) {
      // Ngày đến = ngày A, ngày đi = ngày B - 1, giờ đi 12:00
      departureDate.setDate(departureDate.getDate() - 1);
    }
    this.routerService.push('/dashboard');

    // Encrypt payload for Group Reservation
    const payload: any = {
      arrival: this.formatDateToISO(arrivalDate),
      departure: this.formatDateToISO(departureDate)
    };
    const token = this.encodeHintsToBase64Url(payload);

    this.routerService.navigate('/dashboard/groupReservation', {
      payload: token
    });
  }

  openEditEventDialog(event: DayPilot.Event): void {
    const startDate = new Date(event.data.start);
    const endDate = new Date(event.data.end);
    const resCode = event.data.id;
    const resId = event.data.reservationData?.id || event.data.id; // Use ID if available
    const groupData = event.data.groupData;
    // Single-token payload route
    const payload: any = {
      // resCode, // Remove legacy resCode
      id: resId, // Only ID is needed for edit; dates are loaded from DB
    };
    if (event.data.roomId) payload.roomId = String(event.data.roomId);
    // Truyền thêm thông tin nhóm nếu có
    if (groupData) {
      // Ưu tiên id và code nếu có
      payload.group = {
        id: groupData.id ?? groupData.groupResId ?? null,
        code: groupData.groupCode ?? groupData.code ?? null,
        name: groupData.groupName ?? groupData.name ?? null,
      };
    }
    const token = this.encodeHintsToBase64Url(payload);
    this.router.navigate(['/dashboard/reservation', token]);
  }
  goHome() {
    this.routerService.go('/homepage');
  }

  editGroupReservation(event: DayPilot.Event): void {
    const data = event.data;
    const groupResId = data.reservationData?.groupResId;

    if (groupResId) {
      // Encrypt payload for Group Reservation Edit
      const payload: any = {
        id: groupResId
      };
      const token = this.encodeHintsToBase64Url(payload);

      this.routerService.go('/dashboard/groupReservation', {
        payload: token
      });
    }
  }

  // Checkout từ menu chuột phải trên lịch
  async onCheckoutFromHomepage(event: DayPilot.Event) {
    try {
      const data = event?.data || {};
      const res = data.reservationData || this.selectedReservation;
      const resId = Number(res?.resCode || res?.id);
      if (!resId) {
        await Swal.fire({ icon: 'info', title: 'Thiếu thông tin', text: 'Không có resId để checkout.' });
        return;
      }

      const confirm = await Swal.fire({
        icon: 'question',
        title: 'Xác nhận trả phòng',
        text: `Bạn có chắc muốn trả phòng (resCode = ${resId}) không?`,
        showCancelButton: true,
        confirmButtonText: 'Trả phòng',
        cancelButtonText: 'Huỷ'
      });
      if (!confirm.isConfirmed) return;

      this.checkoutService.checkoutReservation(resId).subscribe({
        next: async (resp: any) => {
          await Swal.fire({ icon: 'success', title: 'Thành công', text: resp?.message || 'Checkout thành công.' });
          this.loadSchedulerData();
        },
        error: async (err: any) => {
          const message = err?.error?.message || err?.message || 'Checkout thất bại.';
          if (err?.status === 409) {
            await Swal.fire({ icon: 'warning', title: 'Không thể trả phòng', text: message });
          } else {
            await Swal.fire({ icon: 'error', title: 'Lỗi', text: message });
          }
        }
      });
    } catch (e) {
      console.error('Checkout error:', e);
      await Swal.fire({ icon: 'error', title: 'Lỗi', text: 'Có lỗi khi checkout.' });
    }
  }

  // Checkout toàn bộ group (đoàn)
  async onGroupCheckoutFromHomepage(event: DayPilot.Event) {
    try {
      const data = event?.data || {};
      const res = data.reservationData || this.selectedReservation;
      // Tìm groupResId từ nhiều nguồn
      let groupResId: number | null = null;
      const direct = res?.groupResId;
      const g1 = data?.groupsInfo?.id ?? data?.groupsInfo?.groupResId ?? res?.groupsInfo?.id ?? res?.groupsInfo?.groupResId;
      const g2 = data?.groupData?.id ?? data?.groupData?.groupResId ?? res?.groupData?.id ?? res?.groupData?.groupResId;
      if (typeof direct === 'number' && direct > 0) groupResId = Number(direct);
      else if (g1 && Number(g1) > 0) groupResId = Number(g1);
      else if (g2 && Number(g2) > 0) groupResId = Number(g2);

      if (!groupResId) {
        await Swal.fire({ icon: 'info', title: 'Thiếu thông tin', text: 'Không xác định được groupId để checkout.' });
        return;
      }

      const confirm = await Swal.fire({
        icon: 'question',
        title: 'Xác nhận trả phòng đoàn',
        text: `Bạn có chắc muốn checkout toàn bộ group (ID = ${groupResId}) không?`,
        showCancelButton: true,
        confirmButtonText: 'Checkout đoàn',
        cancelButtonText: 'Huỷ'
      });
      if (!confirm.isConfirmed) return;

      this.checkoutService.checkoutGroup(groupResId).subscribe({
        next: async (resp: any) => {
          await Swal.fire({ icon: 'success', title: 'Thành công', text: resp?.message || 'Checkout group thành công.' });
          this.loadSchedulerData();
        },
        error: async (err: any) => {
          const message = err?.error?.message || err?.message || 'Checkout group thất bại.';
          if (err?.status === 409) {
            await Swal.fire({ icon: 'warning', title: 'Không thể checkout đoàn', text: message });
          } else {
            await Swal.fire({ icon: 'error', title: 'Lỗi', text: message });
          }
        }
      });
    } catch (e) {
      console.error('Group checkout error:', e);
      await Swal.fire({ icon: 'error', title: 'Lỗi', text: 'Có lỗi khi checkout nhóm.' });
    }
  }

  private isHomepageCheckInAllowed(reservation: any): boolean {
    try {
      const resCode = Number(reservation?.resCode || reservation?.id);
      if (!resCode) return false;

      const status = Number(reservation?.status);
      // Đã In-house thì không cần check-in nữa
      if (status === 3) return false;

      const arrivalDateRaw = reservation?.arrivalDate;
      if (!arrivalDateRaw) return false;

      const arrival = new Date(arrivalDateRaw);
      if (isNaN(arrival.getTime())) return false;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      arrival.setHours(0, 0, 0, 0);

      // Logic giống Reservation: không cho check-in khi ngày đến > hôm nay
      return arrival.getTime() <= today.getTime();
    } catch {
      return false;
    }
  }

  private isHomepagePaymentAllowed(reservation: any): boolean {
    try {
      const resCode = Number(reservation?.resCode || reservation?.id);
      if (!resCode) return false;
      // Chỉ cho thanh toán khi đã check-in (In House)
      return Number(reservation?.status) === 3;
    } catch {
      return false;
    }
  }

  private isHomepageRestoreCheckInAllowed(reservation: any): boolean {
    try {
      const resCode = Number(reservation?.resCode || reservation?.id);
      if (!resCode) return false;

      const status = Number(reservation?.status);
      // Phải đang ở trạng thái In House (status = 3)
      if (status !== 3) return false;

      const arrivalDateRaw = reservation?.arrivalDate;
      if (!arrivalDateRaw) return false;

      const arrival = new Date(arrivalDateRaw);
      if (isNaN(arrival.getTime())) return false;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      arrival.setHours(0, 0, 0, 0);

      // Chỉ cho khôi phục khi chưa qua ngày đến (tức là hôm nay <= ngày đến)
      return today.getTime() <= arrival.getTime();
    } catch {
      return false;
    }
  }

  // Check-in từ menu chuột phải (làm tương tự Reservation: tick check-in + Cập nhật)
  async onCheckInFromHomepage(event: DayPilot.Event) {
    try {
      const data: any = event?.data || {};
      const res: any = data.reservationData || this.selectedReservation;
      const resCode = Number(res?.resCode || res?.id || data?.id);

      if (!resCode) {
        await Swal.fire({
          icon: 'info',
          title: 'Thiếu thông tin',
          text: 'Không có resCode để check-in.',
        });
        return;
      }

      if (!this.isHomepageCheckInAllowed(res)) {
        await Swal.fire({
          icon: 'info',
          title: 'Không thể check-in',
          text: 'Chỉ check-in khi ngày đến không lớn hơn hôm nay và reservation chưa ở trạng thái In House (status = 3).',
        });
        return;
      }

      const confirm = await Swal.fire({
        icon: 'question',
        title: 'Xác nhận check-in',
        text: `Bạn có chắc muốn check-in (resCode = ${resCode}) không?`,
        showCancelButton: true,
        confirmButtonText: 'Check-in',
        cancelButtonText: 'Huỷ',
      });
      if (!confirm.isConfirmed) return;

      // Điều hướng sang màn Reservation và auto thực hiện check-in bằng đúng flow (tick + Cập nhật)
      const payload: any = {
        id: res.id || resCode, // Prefer ID
        // resCode,
        action: 'checkin',
      };
      if (res?.arrivalDate) payload.arrival = new Date(res.arrivalDate).toISOString();
      if (res?.departureDate) payload.departure = new Date(res.departureDate).toISOString();
      if (res?.roomId) payload.roomId = String(res.roomId);
      const token = this.encodeHintsToBase64Url(payload);
      this.router.navigate(['/dashboard/reservation', token]);
    } catch (e) {
      console.error('Check-in error:', e);
      await Swal.fire({ icon: 'error', title: 'Lỗi', text: 'Có lỗi khi check-in.' });
    }
  }

  // Khôi phục check-in (chỉ áp dụng khi status = 3 và chưa qua ngày đến)
  async onRestoreCheckInFromHomepage(event: DayPilot.Event) {
    try {
      const data: any = event?.data || {};
      const res: any = data.reservationData || this.selectedReservation;
      const resCode = Number(res?.resCode || res?.id || data?.id);

      if (!resCode) {
        await Swal.fire({
          icon: 'info',
          title: 'Thiếu thông tin',
          text: 'Không có resCode để khôi phục check-in.',
        });
        return;
      }

      if (!this.isHomepageRestoreCheckInAllowed(res)) {
        await Swal.fire({
          icon: 'info',
          title: 'Không thể khôi phục',
          text: 'Chỉ khôi phục check-in khi reservation đang ở trạng thái In House (status = 3) và chưa qua ngày đến.',
        });
        return;
      }

      const confirm = await Swal.fire({
        icon: 'question',
        title: 'Xác nhận khôi phục check-in',
        text: `Bạn có chắc muốn khôi phục check-in (resCode = ${resCode}) không?`,
        showCancelButton: true,
        confirmButtonText: 'Khôi phục',
        cancelButtonText: 'Huỷ',
      });
      if (!confirm.isConfirmed) return;

      this.reservationsService.restoreCheckIn(resCode).subscribe({
        next: async (resp: any) => {
          await Swal.fire({
            icon: 'success',
            title: 'Thành công',
            text: resp?.message || 'Khôi phục check-in thành công.',
          });
          this.loadSchedulerData();
        },
        error: async (err: any) => {
          const message = err?.error?.message || err?.message || 'Khôi phục check-in thất bại.';
          if (err?.status === 404) {
            await Swal.fire({ icon: 'warning', title: 'Không tìm thấy', text: message });
          } else {
            await Swal.fire({ icon: 'error', title: 'Lỗi', text: message });
          }
        },
      });
    } catch (e) {
      console.error('Restore check-in error:', e);
      await Swal.fire({ icon: 'error', title: 'Lỗi', text: 'Có lỗi khi khôi phục check-in.' });
    }
  }

  onTimeRangeRightClick(args: any): void {
    let suaNhom: number | null = null;
    try {
      suaNhom = args.e.data.reservationData.groupResId; // có thể throw nếu bất kỳ đoạn nào là undefined
    } catch (err) {
      suaNhom = null;
    }
    let resCode: string | null = null;
    try {
      resCode = args.e.data.id;
    } catch (err) {
      resCode = null;
    }

    if (this.activeContextMenu) {
      this.activeContextMenu.hide();
      this.activeContextMenu = null;
    }
    const menu = new DayPilot.Menu({
      items: [
        {
          text: 'Thay đổi',
          items: [
            {
              text: 'Sửa đặt phòng',
              onClick: () => this.openEditEventDialog(args.e),
            },
            {
              text: 'Huỷ đặt phòng',
              onClick: () => this.openNewGroupReservation(args),
            },
            {
              text: 'Xoá',
              onClick: () => this.deleteReservation(args.e),
            },
            { text: '-' },
            {
              text: 'Sửa nhóm',
              onClick: () => this.editGroupReservation(args.e),
              disabled: !suaNhom,
            },
            {
              text: 'Hủy đặt phòng khách đoàn',
              onClick: () => this.deleteGroupReservation(args.e),
              disabled: !suaNhom,
            },
            {
              text: 'Xóa đặt phòng khách đoàn',
              onClick: () => this.deleteGroupReservation(args.e),
              disabled: !suaNhom,
            },
            { text: '-' },
            {
              text: 'Chuyển phòng',
              onClick: () => this.openMoveRoomPopup(args.e),
            },
          ],
          disabled: !resCode,
        },
        { text: '-' },
        {
          text: 'In phiếu khách lẻ',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'In phiếu khách đoàn',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Dùng dịch vụ',
          onClick: () => this.openServicePopup(args.e),
        },
        { text: '-' },
        {
          text: 'Minibar',
          onClick: () => this.openMiniBarPopup(args.e),
        },
        {
          text: 'Danh sách phiếu Minibar',
          onClick: () => this.openMiniBarListPopup(args.e),
        },
        { text: '-' },
        {
          text: 'Tạo phiếu giặt là',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Danh sách phiếu giặt là',
          onClick: () => this.loadSchedulerData(),
        },
        { text: '-' },
        {
          text: 'Tạo phiếu hỏng đồ',
          onClick: () => this.openCreateDamageBillPopup(args.e),
        },
        {
          text: 'Danh sách phiếu hỏng đồ',
          onClick: () => this.openDamageBillListPopup(args.e),
        },
        { text: '-' },
        {
          text: 'Chuyển thanh toán',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Thanh toán',
          onClick: () => this.navigateToPaymentPage(args.e),
          disabled: !this.isHomepagePaymentAllowed(args?.e?.data?.reservationData),
        },
        {
          text: 'Thanh toán đoàn',
          onClick: () => this.navigateToGroupPayment(args.e),
          disabled:
            !suaNhom ||
            !this.isHomepagePaymentAllowed(args?.e?.data?.reservationData),
        },
        {
          text: 'Check In',
          onClick: () => this.onCheckInFromHomepage(args.e),
          disabled: !this.isHomepageCheckInAllowed(args?.e?.data?.reservationData),
        },
        {
          text: 'Check Out',
          onClick: () => this.onCheckoutFromHomepage(args.e),
        },
        {
          text: 'Check Out Group',
          onClick: () => this.onGroupCheckoutFromHomepage(args.e),
          disabled: !suaNhom,
        },
        {
          text: 'Khôi phục check in',
          onClick: () => this.onRestoreCheckInFromHomepage(args.e),
          disabled: !this.isHomepageRestoreCheckInAllowed(args?.e?.data?.reservationData),
        },
        {
          text: 'Thống kê trong ngày',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Thống kê theo ngày',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Minibar',
          onClick: () => this.openMiniBarPopup(args.e),
        }
      ],
    });

    this.activeContextMenu = menu;
    menu.show(args);
  }

  openMoveRoomPopup(event: DayPilot.Event): void {
    if (this.zone) {
      this.zone.run(() => {
        this._selectReservationFromEvent(event.data);
        this.isMoveRoomPopupVisible = true;
      });
      return;
    }

    this._selectReservationFromEvent(event.data);
    this.isMoveRoomPopupVisible = true;
  }

  onMoveRoomConfirm(e: {
    toRoomId: number;
    note: string;
    arrivalDate: Date;
    departureDate: Date;
    rateTypeId: number | null;
  }): void {
    const res = this.selectedReservation || {};
    const moveFromId = Number(res?.id ?? res?.resId ?? 0);
    if (!moveFromId) {
      Swal.fire({
        icon: 'warning',
        title: 'Thiếu thông tin',
        text: 'Không tìm thấy ID đặt phòng (reservation id).',
      });
      return;
    }

    const toRoomId = Number(e?.toRoomId ?? 0);
    if (!toRoomId) {
      Swal.fire({
        icon: 'warning',
        title: 'Thiếu thông tin',
        text: 'Chưa chọn phòng chuyển đến.',
      });
      return;
    }

    const request: any = {
      reservationRequest: {
        moveFromId,
        roomId: toRoomId,
      },
    };
    if (e?.rateTypeId != null) request.reservationRequest.rateTypeId = Number(e.rateTypeId);
    if (e?.note) request.reservationRequest.note = e.note;
    // Backend expects Date format: "dd-MMM-yy HH:mm:ss" (NOT ISO)
    if (e?.arrivalDate) request.reservationRequest.arrivalDate = this.formatBackendDateTime(e.arrivalDate);
    if (e?.departureDate) request.reservationRequest.departureDate = this.formatBackendDateTime(e.departureDate);

    this.reservationsService.transferRoom(request).subscribe({
      next: async () => {
        await Swal.fire({
          icon: 'success',
          title: 'Thành công',
          text: 'Đã chuyển phòng.',
          timer: 1200,
          showConfirmButton: false,
        });
        this.loadSchedulerData();
      },
      error: async (err) => {
        console.error('transferRoom error:', err);
        await Swal.fire({
          icon: 'error',
          title: 'Lỗi',
          text: 'Chuyển phòng thất bại. Vui lòng thử lại.',
        });
      },
    });
  }

  private formatBackendDateTime(input: Date): string {
    const date = input instanceof Date ? input : new Date(input);

    const datePart = date
      .toLocaleDateString('en-GB', {
        year: '2-digit',
        month: 'short',
        day: '2-digit',
      })
      .replace(/ /g, '-')
      .toUpperCase();

    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${datePart} ${hh}:${mm}:${ss}`;
  }

  openMiniBarPopup(event: DayPilot.Event): void {
    if (this.zone) {
      this.zone.run(() => {
        this._selectReservationFromEvent(event.data);
        this._openMiniBarPopupLogic();
      });
    } else {
      this._selectReservationFromEvent(event.data);
      this._openMiniBarPopupLogic();
    }
  }

  private _selectReservationFromEvent(event: any): void {
    if (event && event.reservationData) {
      this.selectedReservation = { ...event.reservationData };
      this.selectedEventData = event;
      // Gắn thêm dữ liệu group vào selectedReservation để dùng cho các hành động 1-click
      this.selectedReservation.groupData = event.groupData || null;
      this.selectedReservation.groupsInfo = event.groupsInfo || null;
      // Chuẩn hóa groupResId nếu chưa có trong reservationData
      if (!this.selectedReservation.groupResId) {
        const g1 = event.groupsInfo?.id ?? event.groupsInfo?.groupResId;
        const g2 = event.groupData?.id ?? event.groupData?.groupResId;
        const gid =
          g1 && Number(g1) > 0
            ? Number(g1)
            : g2 && Number(g2) > 0
              ? Number(g2)
              : null;
        if (gid) this.selectedReservation.groupResId = gid;
      }
      this.selectedReservation.arrivalDate = new Date(this.selectedReservation.arrivalDate);
      this.selectedReservation.departureDate = new Date(this.selectedReservation.departureDate);

      // Lấy tên khách từ guestData
      let guestFirstName = '';
      let address = '';
      let gender = 1;
      if (Array.isArray(event.guestData)) {
        const guestObj = event.guestData.find(
          (g: { id: any }) => g.id === this.selectedReservation.guestId
        );
        guestFirstName = guestObj ? guestObj.firstName : '';
        address = guestObj ? guestObj.address : '';
        gender = guestObj ? guestObj.gender : 1; // Mặc định là 1 nếu không tìm thấy
      }
      this.selectedReservation.guestFirstName = guestFirstName;
      this.selectedReservation.roomTypeName = event.roomData.roomTypeName;
      this.selectedReservation.floor = event.roomData.floor;
      this.selectedReservation.address = address;
      this.selectedReservation.gender = gender;
      // Ngăn onRoomSelected và onFloorChanged chạy
      this.suppressRoomSelect = true;
      this.suppressFloorSelect = true;
      this.selectedRoomId = event.roomId?.toString();
    }
  }

  private _openMiniBarPopupLogic() {
    // Calculate Names to pass to MiniBar
    const res = this.selectedReservation;
    if (res) {
      // Room Name
      const roomObj = this.roomsList.find(r => r.id === res.roomId);
      this.miniBarRoomName = roomObj ? roomObj.roomNo.toString() : (res.roomName || res.roomNo || ''); // Fallback

      // Guest Name
      // Try to construct full name if we have flattened fields, otherwise use what's available
      if (res.guestFirstName) {
        this.miniBarGuestName = res.guestFirstName + (res.guestLastName ? ' ' + res.guestLastName : '');
      } else if (res.guestName) {
        this.miniBarGuestName = res.guestName;
      } else if (res.name) {
        this.miniBarGuestName = res.name;
      } else if (res.customerName) {
        this.miniBarGuestName = res.customerName;
      } else {
        this.miniBarGuestName = '';
      }
    } else {
      this.miniBarRoomName = '';
      this.miniBarGuestName = '';
    }

    this.isMiniBarPopupVisible = true;
  }

  isMiniBarListPopupVisible: boolean = false;
  openMiniBarListPopup(event?: DayPilot.Event) {
    if (event) {
      if (this.zone) {
        this.zone.run(() => {
          this._selectReservationFromEvent(event.data);
          this.isMiniBarListPopupVisible = true;
        });
      } else {
        this._selectReservationFromEvent(event.data);
        this.isMiniBarListPopupVisible = true;
      }
    }
  }

  openDamageBillListPopup(event?: DayPilot.Event) {
    if (event) {
      this.selectedReservation = event.data.reservationData;
      this.isDamageBillListPopupVisible = true;
    }
  }

  @ViewChild(DamageBillListComponent) damageBillListComponent!: DamageBillListComponent;

  openCreateDamageBillPopup(event?: DayPilot.Event) {
    if (event) {
      this.selectedReservation = event.data.reservationData;
      this.isDamageBillPopupVisible = true;
    }
  }

  onDamageBillSaved(billData: any) {
    this.isDamageBillPopupVisible = false;
    this.isDamageBillListPopupVisible = true;

    // Slight delay to ensure list component is initialized/visible if it wasn't before
    setTimeout(() => {
      if (this.damageBillListComponent) {
        this.damageBillListComponent.search();
      }
    }, 100);
  }

  editBillData: any = null;

  onEditDamageBill(billData: any) {
    this.editBillData = billData;
    this.isDamageBillPopupVisible = true;
  }

  navigateToPaymentPage(event?: DayPilot.Event): void {
    // Ưu tiên dùng dữ liệu trực tiếp từ event nếu có (trường hợp click chuột phải mà chưa click chọn trước)
    const eventData = event?.data;
    const res = eventData?.reservationData || this.selectedReservation;
    // Dùng reservation.id (ID DB) để điều hướng sang trang thanh toán
    const reservationId = Number(
      res?.id ??
      eventData?.reservationData?.id ??
      this.selectedReservation?.id ??
      null
    );
    if (!res || !reservationId) {
      console.warn('Không có dữ liệu đặt phòng (id) để thanh toán.');
      return;
    }

    if (!this.isHomepagePaymentAllowed(res)) {
      Swal.fire({
        icon: 'info',
        title: 'Chưa check-in',
        text: 'Chỉ được thanh toán khi reservation đã check-in (status = 3).',
        confirmButtonText: 'OK',
      });
      return;
    }

    // Xác định groupResId nếu là đoàn
    let groupResId: number | null = null;
    if (typeof res.groupResId === 'number' && res.groupResId > 0) {
      groupResId = Number(res.groupResId);
    } else {
      const g1 =
        eventData?.groupsInfo?.id ??
        eventData?.groupsInfo?.groupResId ??
        this.selectedReservation?.groupsInfo?.id ??
        this.selectedReservation?.groupsInfo?.groupResId;
      const g2 =
        eventData?.groupData?.id ??
        eventData?.groupData?.groupResId ??
        this.selectedReservation?.groupData?.id ??
        this.selectedReservation?.groupData?.groupResId;
      groupResId =
        g1 && Number(g1) > 0
          ? Number(g1)
          : g2 && Number(g2) > 0
            ? Number(g2)
            : null;
    }

    // Mã hóa reservationId bằng Base64 để khớp route hiện tại
    const encodedResCode = btoa(String(reservationId));

    // Lưu phòng đã chọn vào localStorage nếu cần cho trang thanh toán
    localStorage.setItem('reservationData', JSON.stringify(res));

    // Truyền state: luôn là chế độ khách lẻ cho nút "Thanh toán" (even if it belongs to a group)
    // Không đặt mode='group' ở đây, để tránh mở nhầm chế độ đoàn
    const state: any = { selectedReservation: res };
    if (groupResId) {
      state.mode = 'group';
      state.groupResId = groupResId;
    }
    console.log('Đi đến trang thanh toán', {
      id: reservationId,
      groupResId,
    });
    this.router.navigate(['/dashboard/account-payment', encodedResCode], {
      state,
    });
  }

  // Điều hướng thanh toán đoàn từ menu chuột phải
  navigateToGroupPayment(event: DayPilot.Event): void {
    const data = event?.data;
    const res = data?.reservationData || this.selectedReservation;
    if (!res) return;

    const reservationId = Number(res?.id ?? data?.reservationData?.id ?? this.selectedReservation?.id ?? null);
    if (!reservationId) {
      console.warn('Không có reservation id để thanh toán đoàn');
      return;
    }

    if (!this.isHomepagePaymentAllowed(res)) {
      Swal.fire({
        icon: 'info',
        title: 'Chưa check-in',
        text: 'Chỉ được thanh toán đoàn khi reservation đã check-in (status = 3).',
        confirmButtonText: 'OK',
      });
      return;
    }
    let groupResId: number | null = null;
    if (typeof res.groupResId === 'number' && res.groupResId > 0) {
      groupResId = Number(res.groupResId);
    } else {
      const g1 =
        data?.groupsInfo?.id ??
        data?.groupsInfo?.groupResId ??
        this.selectedReservation?.groupsInfo?.id ??
        this.selectedReservation?.groupsInfo?.groupResId;
      const g2 =
        data?.groupData?.id ??
        data?.groupData?.groupResId ??
        this.selectedReservation?.groupData?.id ??
        this.selectedReservation?.groupData?.groupResId;
      groupResId =
        g1 && Number(g1) > 0
          ? Number(g1)
          : g2 && Number(g2) > 0
            ? Number(g2)
            : null;
    }
    if (!groupResId) {
      console.warn('Không xác định được groupResId để thanh toán đoàn');
      return;
    }
    const encodedResCode = btoa(String(reservationId));
    const state: any = { selectedReservation: res, mode: 'group', groupResId };
    if (data?.groupData) state.groupData = data.groupData;
    if (data?.groupsInfo) state.groupsInfo = data.groupsInfo;
    sessionStorage.setItem(
      'groupPaymentContext',
      JSON.stringify({
        groupResId,
        groupData: state.groupData || null,
        groupsInfo: state.groupsInfo || null,
        resCode: res.resCode,
        savedAt: Date.now(),
      })
    );
    this.router.navigate(['/dashboard/account-payment', encodedResCode], {
      state,
    });
  }

  // Nút thanh toán đoàn trực tiếp (khi đã chọn 1 phòng thuộc đoàn)
  onGroupPaymentClick(): void {
    if (!this.selectedReservation) return;

    const reservationId = Number(this.selectedReservation?.id ?? null);
    if (!reservationId) {
      console.warn('Không có reservation id để thanh toán đoàn');
      return;
    }

    if (!this.isHomepagePaymentAllowed(this.selectedReservation)) {
      Swal.fire({
        icon: 'info',
        title: 'Chưa check-in',
        text: 'Chỉ được thanh toán đoàn khi reservation đã check-in (status = 3).',
        confirmButtonText: 'OK',
      });
      return;
    }
    // Cố gắng xác định groupResId từ các nguồn đã gắn lên selectedReservation
    let groupResId: number | null = null;
    const sr = this.selectedReservation;
    if (typeof sr.groupResId === 'number' && sr.groupResId > 0) {
      groupResId = Number(sr.groupResId);
    } else {
      const g1 = sr.groupsInfo?.id ?? sr.groupsInfo?.groupResId;
      const g2 = sr.groupData?.id ?? sr.groupData?.groupResId;
      groupResId =
        g1 && Number(g1) > 0
          ? Number(g1)
          : g2 && Number(g2) > 0
            ? Number(g2)
            : null;
    }
    if (!groupResId) {
      console.warn('Không xác định được groupResId để thanh toán đoàn');
      return;
    }
    // Điều hướng giống navigateToPaymentPage nhưng ép sang chế độ group
    const encodedResCode = btoa(String(reservationId));
    const state: any = { selectedReservation: sr, mode: 'group', groupResId };
    if (sr.groupData) state.groupData = sr.groupData;
    if (sr.groupsInfo) state.groupsInfo = sr.groupsInfo;
    // Lưu ngữ cảnh để reload không mất
    sessionStorage.setItem(
      'groupPaymentContext',
      JSON.stringify({
        groupResId,
        groupData: state.groupData || null,
        groupsInfo: state.groupsInfo || null,
        resCode: sr.resCode,
        savedAt: Date.now(),
      })
    );
    this.router.navigate(['/dashboard/account-payment', encodedResCode], {
      state,
    });
  }

  openServicePopup(event?: DayPilot.Event): void {
    if (event) {
      this._selectReservationFromEvent(event.data);
    }
    if (this.isServicePopupVisible) {
      this.isServicePopupVisible = false;
      setTimeout(() => {
        this.isServicePopupVisible = true;
        // console.log('Đã reset và mở lại popup');
      }, 10);
    } else {
      this.isServicePopupVisible = true;
      // console.log('Đã mở popup');
    }
  }
  // Hàm đóng modal
  closeServicePopup(): void {
    this.isServicePopupVisible = false; // Đóng modal
  }

  openMiniBarPopupFromList(invoiceData: any = null) {
    this.miniBarInvoiceData = invoiceData;
    this.isMiniBarPopupVisible = true;
  }

  onMiniBarPopupClose(isVisible: boolean) {
    this.isMiniBarPopupVisible = isVisible;
    if (!isVisible) {
      this.miniBarInvoiceData = null; // Reset data on close to prevent stale state
      // Popup closed, refresh list if it's visible
      if (this.miniBarListComponent) {
        this.miniBarListComponent.search();
      }
    }
  }
  deleteReservation(e: any): void {
    const resId = e?.data?.id;
    if (!resId) return;

    Swal.fire({
      title: 'Bạn có chắc chắn muốn xóa?',
      text: 'Hành động này không thể hoàn tác!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Xóa',
      cancelButtonText: 'Hủy'
    }).then((result) => {
      if (result.isConfirmed) {
        this.reservationsService.deleteReservation(Number(resId)).subscribe(
          (res) => {
            Swal.fire('Thành công!', 'Đã xóa đặt phòng.', 'success');
            this.loadSchedulerData();
          },
          (err) => {
            Swal.fire('Lỗi!', 'Không thể xóa đặt phòng.' + (err.error?.message || ''), 'error');
          }
        );
      }
    });
  }

  deleteGroupReservation(e: any): void {
    let groupResId: number | null = null;
    try {
      groupResId = e.data.reservationData.groupResId;
    } catch (err) {
      groupResId = null;
    }

    if (!groupResId) {
      Swal.fire('Lỗi', 'Không tìm thấy ID nhóm.', 'error');
      return;
    }

    Swal.fire({
      title: 'Bạn có chắc chắn muốn xóa toàn bộ đoàn?',
      text: 'Tất cả các phòng trong đoàn sẽ bị xóa! Hành động này không thể hoàn tác!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Xóa đoàn',
      cancelButtonText: 'Hủy'
    }).then((result) => {
      if (result.isConfirmed) {
        this.groupResService.deleteGroupReservation(Number(groupResId)).subscribe(
          (res) => {
            Swal.fire('Thành công!', 'Đã xóa đoàn khách.', 'success');
            this.loadSchedulerData();
          },
          (err) => {
            Swal.fire('Lỗi!', 'Không thể xóa đoàn khách.' + (err.error?.message || ''), 'error');
          }
        );
      }
    });
  }
}