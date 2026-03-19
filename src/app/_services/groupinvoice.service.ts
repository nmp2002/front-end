import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_PATH } from './hvnhconst';
import { TblPaymentDetail } from '../model/tblPaymentDetail';

const httpOptions = {
	headers: new HttpHeaders({
		'Content-Type': 'application/json',
		'X-Requested-With': 'XMLHttpRequest',
		'Access-Control-Allow-Origin': '*',
	}),
};

export interface GroupInvoiceSaveRequest {
	groupInvoiceRequest: any;
	groupInvoiceDetailRequest: any[];
	paymentDetailRequest: TblPaymentDetail[];
}

export interface GroupInvoiceDetailSearchRequest {
	itemIds: number[];
	tableNames: string[];
}

export interface UpdateDepositInvoiceRequest {
	depositIds: number[];
	linkInvoiceId: number;
}

@Injectable({
	providedIn: 'root',
})
export class GroupInvoiceService {
	private baseURL = API_PATH + '/group-invoice/';

	constructor(private http: HttpClient) {}

	saveGroupInvoice(data: GroupInvoiceSaveRequest): Observable<any> {
		return this.http.post<any>(this.baseURL + 'save', data, httpOptions);
	}

	findByItemIdsAndTableNames(
		itemIds: number[],
		tableNames: string[]
	): Observable<any[]> {
		const body: GroupInvoiceDetailSearchRequest = {
			itemIds,
			tableNames,
		};

		return this.http.post<any[]>(
			this.baseURL + 'find-by-item-and-table',
			body,
			httpOptions
		);
	}

	getInvoicesByGroupResId(groupResId: number): Observable<any[]> {
		return this.http.get<any[]>(
			this.baseURL + `invoices?groupResId=${groupResId}`
		);
	}

	getItemIdsByGroupResId(groupResId: number): Observable<number[]> {
		return this.http.get<number[]>(this.baseURL + 'item-ids', {
			params: { groupResId: groupResId.toString() },
			...httpOptions,
		});
	}

	getItemIdsByInvoiceNumber(invoiceNumber: string): Observable<number[]> {
		return this.http.get<number[]>(this.baseURL + 'item-ids', {
			params: { invoiceNumber },
			...httpOptions,
		});
	}

	getItemIdsByGroupResIdAndInvoiceNumber(
		groupResId: number,
		invoiceNumber: string
	): Observable<number[]> {
		return this.http.get<number[]>(this.baseURL + 'item-ids', {
			params: { groupResId: groupResId.toString(), invoiceNumber },
			...httpOptions,
		});
	}

	getMaxInvoice(): Observable<string> {
		return this.http.get(this.baseURL + 'max-invoice', {
			responseType: 'text',
		});
	}

	updateDepositLinkvoiceId(
		depositIds: number[],
		linkInvoiceId: number
	): Observable<any> {
		const body: UpdateDepositInvoiceRequest = { depositIds, linkInvoiceId };
		return this.http.post<any>(
			this.baseURL + 'deposit-payment/update-linkvoiceid',
			body,
			httpOptions
		);
	}

	deleteInvoice(invoiceId: number): Observable<any> {
		return this.http.post<any>(
			this.baseURL + 'delete-invoice',
			null,
			{
				params: { invoiceId: String(invoiceId) },
				...httpOptions,
			} as any
		);
	}
}
