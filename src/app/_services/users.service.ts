
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_PATH } from "../_services/hvnhconst";
const httpOptions = {
  headers: new HttpHeaders({ 'Content-Type': 'application/json' })
};
const API_URL = API_PATH + '/users/';

// Dùng chung kiểu dữ liệu cho đăng ký/cập nhật
export interface SignupRequest {
  username: string;
  password?: string;
  roleId?: number;
  firstName?: string;
  lastName?: string;
  birthday?: string | Date;
  email?: string;
  tel?: string;   // FE tên 'tel'
  phone?: string; // BE tên 'phone'
  note?: string;
  moduleId?: number;
}

@Injectable({
  providedIn: 'root'
})
export class UsersService {
  constructor(private http: HttpClient) { }

    private normalizeSignupPayload(req: SignupRequest): any {
      const payload: any = { ...req };
      if (!payload.phone && payload.tel) {
        payload.phone = payload.tel;
        delete payload.tel;
      }
      return payload;
    }


    createUser(signupRequest: SignupRequest): Observable<any> {
      // Tạo mới user
      const payload = this.normalizeSignupPayload(signupRequest);
      return this.http.put<any>(API_URL + 'register', payload, httpOptions);
    }

    // Cập nhật user + staff + (tuỳ chọn) role qua endpoint /update
    updateUserInfo(updateRequest: SignupRequest): Observable<any> {
      const payload = this.normalizeSignupPayload(updateRequest);
      return this.http.put<any>(API_URL + 'update', payload, httpOptions);
    }

    getAllUsersWithRoles(): Observable<any[]> {
    return this.http.get<any[]>(API_URL + 'all-with-role', httpOptions);
  }
}
