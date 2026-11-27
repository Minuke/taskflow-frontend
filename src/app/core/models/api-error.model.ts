export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiError {
  detail: string;
  errors?: ApiFieldError[] | null;
}
