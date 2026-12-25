/** The record a request refers to does not exist (any more). */
export class NotFoundError extends Error {
  constructor() {
    super("Mục này không còn tồn tại. Tải lại trang để xem dữ liệu mới nhất.");
  }
}
