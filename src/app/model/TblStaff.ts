export interface TblStaff {
  id?: number;
  staffCode?: string;
  firstName?: string;
  lastName?: string;
  positionId?: number;
  departmentId?: number;
  gender?: number;
  birthday?: Date | string;
  email?: string;
  phone?: string;
  description?: string;
  active?: number;
}