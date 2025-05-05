import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_PATH } from './hvnhconst';

const httpOptions = {
  headers: new HttpHeaders({
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    "Access-Control-Allow-Origin": "*"

  })
};
@Injectable({
  providedIn: 'root'
})
export class ExcelImportService {
   private baseURL = API_PATH + '/excel/';

  constructor(private http: HttpClient) {}

  uploadExcel(file: File): Observable<any[]> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<any[]>(this.baseURL+'import', formData);
  }
}
