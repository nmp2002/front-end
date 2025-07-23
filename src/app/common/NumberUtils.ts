import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class NumberUtils {

    static convertStringToNumberByCurrency(dataval: string): string {
        let commasRemoved = dataval.replace(/,/g, '');
        let toInt: number;
        let toLocale: string;
        let datainput: string;
        if (commasRemoved.split('.').length > 1) {
            var vale1 = commasRemoved.split('.')[1];
            if (vale1 != '' && vale1.length > 2)
                vale1 = vale1.substring(0, 2);
            let decimal = isNaN(parseInt(vale1)) ? '' : parseInt(vale1);
            toInt = parseInt(commasRemoved);
            toLocale = toInt.toLocaleString('en-US') + '.' + decimal;
        } else {
            toInt = parseInt(commasRemoved);
            toLocale = toInt.toLocaleString('en-US');
        }
        if (toLocale === 'NaN') {
            datainput = '';
        } else {
            datainput = toLocale;
        }
        return datainput;
    }

    static convertNumberToStringByCurrency(dataval: number): string {
        return dataval.toString().replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1,');
    }

    static numberToVietnameseWords(amount: number): string {
        if (isNaN(amount) || amount === null) return '';
        if (amount === 0) return 'Không đồng';
        const KHONG = 'không', MOT = 'một', HAI = 'hai', BA = 'ba', BON = 'bốn', NAM = 'năm', SAU = 'sáu', BAY = 'bảy', TAM = 'tám', CHIN = 'chín';
        const LAM = 'lăm', LE = 'lẻ', MUOI = 'mươi', MUOIF = 'mười', MOTS = 'mốt', TRAM = 'trăm', NGHIN = 'nghìn', TRIEU = 'triệu', TY = 'tỷ';
        const number = [KHONG, MOT, HAI, BA, BON, NAM, SAU, BAY, TAM, CHIN];
        function splitStringEvery(s: string, interval: number): string[] {
            let arrList: string[] = [];
            let du = s.length % interval;
            if (du !== 0) s = '0'.repeat(interval - du) + s;
            for (let i = 0; i < s.length; i += interval) {
                arrList.push(s.substring(i, i + interval));
            }
            return arrList;
        }
        function read3Num(a: string, isFirstGroup: boolean): string[] {
            let kq: string[] = [];
            let hang_tram = parseInt(a[0]);
            let hang_chuc = parseInt(a[1]);
            let hang_dv = parseInt(a[2]);
            // Nhóm đầu tiên: không đọc 'không trăm', 'lẻ'
            if (isFirstGroup) {
                if (hang_tram !== 0) {
                    kq.push(number[hang_tram]);
                    kq.push(TRAM);
                }
                if (hang_chuc > 1) {
                    kq.push(number[hang_chuc]);
                    kq.push(MUOI);
                } else if (hang_chuc === 1) {
                    kq.push(MUOIF);
                }
                // Đơn vị
                if (hang_chuc === 0 && hang_tram !== 0 && hang_dv !== 0) {
                    kq.push(LE);
                }
                if (hang_dv === 1) {
                    if (hang_chuc !== 0 && hang_chuc !== 1) kq.push(MOTS);
                    else kq.push(number[hang_dv]);
                } else if (hang_dv === 5) {
                    if (hang_chuc !== 0) kq.push(LAM);
                    else kq.push(number[hang_dv]);
                } else if (hang_dv !== 0) {
                    kq.push(number[hang_dv]);
                }
            } else {
                // Các nhóm sau: đọc đủ quy tắc
                if (hang_tram !== 0) {
                    kq.push(number[hang_tram]);
                    kq.push(TRAM);
                } else if (hang_chuc !== 0 || hang_dv !== 0) {
                    kq.push(KHONG);
                    kq.push(TRAM);
                }
                if (hang_chuc > 1) {
                    kq.push(number[hang_chuc]);
                    kq.push(MUOI);
                } else if (hang_chuc === 1) {
                    kq.push(MUOIF);
                } else if (hang_dv !== 0) {
                    kq.push(LE);
                }
                if (hang_dv === 1) {
                    if (hang_chuc !== 0 && hang_chuc !== 1) kq.push(MOTS);
                    else kq.push(number[hang_dv]);
                } else if (hang_dv === 5) {
                    if (hang_chuc !== 0) kq.push(LAM);
                    else kq.push(number[hang_dv]);
                } else if (hang_dv !== 0) {
                    kq.push(number[hang_dv]);
                }
            }
            return kq;
        }
        let s = '';
        let numStr = Math.floor(Math.abs(amount)).toString();
        let List_Num = splitStringEvery(numStr, 3);
        let kq: string[] = [];
        for (let i = 0; i < List_Num.length; i++) {
            let isFirstGroup = (i === 0);
            let groupRead = read3Num(List_Num[i], isFirstGroup);
            let groupIdx = List_Num.length - i - 1;
            if (groupRead.length > 0) {
                kq.push(...groupRead);
                if (groupIdx === 1) kq.push(NGHIN);
                else if (groupIdx === 2) kq.push(TRIEU);
                else if (groupIdx === 3) kq.push(TY);
            } else {
                // Nếu là nhóm tỷ, triệu, nghìn ở giữa mà = 0, vẫn phải đọc đơn vị nếu có nhóm sau khác 0
                if (groupIdx > 0 && i < List_Num.length - 1) {
                    let hasNonZero = false;
                    for (let j = i + 1; j < List_Num.length; j++) {
                        if (parseInt(List_Num[j]) !== 0) {
                            hasNonZero = true;
                            break;
                        }
                    }
                    if (hasNonZero) {
                        if (groupIdx === 1) kq.push(NGHIN);
                        else if (groupIdx === 2) kq.push(TRIEU);
                        else if (groupIdx === 3) kq.push(TY);
                    }
                }
            }
        }
        s = kq.join(' ').replace(/  +/g, ' ').trim();
        s = s.charAt(0).toUpperCase() + s.slice(1) + ' đồng';
        if (amount < 0) s = 'Âm ' + s;
        return s;
    }
}
