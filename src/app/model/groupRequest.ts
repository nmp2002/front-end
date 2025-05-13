export interface GroupRequest {
  id?: number;
  groupCode?: string;
  groupName?: string;
  guestTypeId?: number;
  languageId?: number;
  contactFirstName?: string;
  contactLastName?: string;
  postal?: string;
  address?: string;
  nationalityId?: number;
  countryId?: number;
  regionId?: number;
  state?: string;
  postCode?: string;
  phone?: string;
  fax?: string;
  email?: string;
  companyId?: number;
}
