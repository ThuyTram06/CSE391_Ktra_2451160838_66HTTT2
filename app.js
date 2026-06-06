// ==========================================
// HỆ THỐNG QUẢN LÝ PHIẾU MƯỢN SÁCH (LIBRARY BORROW MANAGEMENT)
// Tác giả: Antigravity AI
// File: app.js - Logic xử lý CRUD, Validation & Local Storage
// ==========================================

// 1. DỮ LIỆU BAN ĐẦU (SAMPLE DATA)
// Khởi tạo danh sách phiếu mượn mẫu nếu Local Storage chưa có dữ liệu
const INITIAL_BORROWS = [
    {
        borrowId: "PM-1024",
        borrowerName: "Nguyen Van An",
        bookId: "BK10234",
        bookCategory: "CNTT",
        borrowDate: "2026-06-01",
        dueDate: "2026-06-15",
        phoneNumber: "0912345678",
        email: "an.nv@library.vn",
        status: "Đang mượn",
        notes: "Mượn sách lập trình Java nâng cao."
    },
    {
        borrowId: "PM-2048",
        borrowerName: "Tran Thi Binh",
        bookId: "BK20345",
        bookCategory: "Kinh tế",
        borrowDate: "2026-06-02",
        dueDate: "2026-06-25",
        phoneNumber: "0345678901",
        email: "binh.tt@library.vn",
        status: "Đã trả",
        notes: "Sách tài chính doanh nghiệp."
    },
    {
        borrowId: "PM-3096",
        borrowerName: "Le Hoang Nam",
        bookId: "BK30567",
        bookCategory: "Ngoại ngữ",
        borrowDate: "2026-06-03",
        dueDate: "2026-06-10",
        phoneNumber: "0898765432",
        email: "nam.lh@library.vn",
        status: "Đang mượn",
        notes: ""
    }
];

// Khởi tạo mảng borrows bằng cách đọc từ Local Storage
// Nếu không tìm thấy, gán mảng rỗng và thiết lập dữ liệu mẫu
let borrows = JSON.parse(localStorage.getItem("borrows"));
if (!borrows) {
    borrows = INITIAL_BORROWS;
    localStorage.setItem("borrows", JSON.stringify(borrows));
}

// 2. KHAI BÁO CÁC PHẦN TỬ DOM CẦN DÙNG
const modal = document.getElementById("borrowModal");
const btnOpenModal = document.getElementById("btnOpenModal");
const btnCloseModal = document.getElementById("btnCloseModal");
const btnCancelModal = document.getElementById("btnCancelModal");
const borrowForm = document.getElementById("borrowForm");
const borrowTableBody = document.getElementById("borrowTableBody");
const modalTitle = document.getElementById("modalTitle");

// Các ô input trong form
const txtEditIndex = document.getElementById("editIndex");
const txtBorrowId = document.getElementById("borrowId");
const txtBorrowerName = document.getElementById("borrowerName");
const txtBookId = document.getElementById("bookId");
const selBookCategory = document.getElementById("bookCategory");
const txtBorrowDate = document.getElementById("borrowDate");
const txtDueDate = document.getElementById("dueDate");
const txtPhoneNumber = document.getElementById("phoneNumber");
const txtEmail = document.getElementById("email");
const selStatus = document.getElementById("status");
const txtNotes = document.getElementById("notes");

// Các phần tử hiển thị thống kê
const statTotal = document.getElementById("statTotal");
const statPending = document.getElementById("statPending");
const statCompleted = document.getElementById("statCompleted");

// 3. SỰ KIỆN KHỞI TẠO KHI TẢI TRANG
document.addEventListener("DOMContentLoaded", () => {
    renderTable();
    updateStats();
    
    // Gán các sự kiện mở/đóng modal
    btnOpenModal.addEventListener("click", () => openModalForAdd());
    btnCloseModal.addEventListener("click", () => hideModal());
    btnCancelModal.addEventListener("click", () => hideModal());
    
    // Gán sự kiện submit form
    borrowForm.addEventListener("submit", (e) => handleFormSubmit(e));
});

// 4. CÁC HÀM QUẢN LÝ DỮ LIỆU & GIAO DIỆN

// Lưu dữ liệu vào Local Storage và cập nhật giao diện
function saveAndRefresh() {
    localStorage.setItem("borrows", JSON.stringify(borrows));
    renderTable();
    updateStats();
}

// Hàm hiển thị danh sách phiếu mượn lên bảng HTML
function renderTable() {
    borrowTableBody.innerHTML = ""; // Xóa các hàng cũ

    if (borrows.length === 0) {
        // Nếu không có dữ liệu, hiển thị hàng trống thông báo
        borrowTableBody.innerHTML = `
            <tr>
                <td colspan="10" class="empty-state">
                    <div class="empty-state-icon">📭</div>
                    <div>Chưa có phiếu mượn sách nào được lưu trữ.</div>
                </td>
            </tr>
        `;
        return;
    }

    // Duyệt qua mảng borrows để vẽ các hàng
    borrows.forEach((borrow, index) => {
        const tr = document.createElement("tr");

        // Xác định class CSS cho badge trạng thái
        const badgeClass = borrow.status === "Đã trả" ? "badge-completed" : "badge-pending";

        tr.innerHTML = `
            <td style="font-weight: 600; color: var(--primary-color);">${escapeHTML(borrow.borrowId)}</td>
            <td><strong>${escapeHTML(borrow.borrowerName)}</strong></td>
            <td>${escapeHTML(borrow.bookId)}</td>
            <td>${escapeHTML(borrow.bookCategory)}</td>
            <td>${formatDate(borrow.borrowDate)}</td>
            <td>${formatDate(borrow.dueDate)}</td>
            <td>${escapeHTML(borrow.phoneNumber)}</td>
            <td>${escapeHTML(borrow.email)}</td>
            <td><span class="badge ${badgeClass}">${borrow.status}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-success btn-sm" onclick="openModalForEdit(${index})">Sửa</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteBorrow(${index})">Xóa</button>
                </div>
            </td>
        `;

        borrowTableBody.appendChild(tr);
    });
}

// Cập nhật các thông tin thống kê nhanh
function updateStats() {
    const total = borrows.length;
    const pending = borrows.filter(b => b.status === "Đang mượn").length;
    const completed = borrows.filter(b => b.status === "Đã trả").length;

    statTotal.textContent = total;
    statPending.textContent = pending;
    statCompleted.textContent = completed;
}

// 5. CÁC HÀM XỬ LÝ MODAL (ẨN/HIỆN FORM)

// Mở modal ở chế độ "Thêm mới"
function openModalForAdd() {
    modalTitle.textContent = "Thêm phiếu mượn mới";
    txtEditIndex.value = ""; // Đặt rỗng để biểu thị chế độ thêm mới
    borrowForm.reset();
    txtBorrowId.disabled = false; // Cho phép sửa mã phiếu khi thêm mới
    
    // Đặt ngày mượn mặc định là ngày hiện tại (định dạng YYYY-MM-DD theo giờ địa phương)
    const today = new Date().toISOString().split('T')[0];
    txtBorrowDate.value = today;

    clearAllErrors();
    modal.classList.add("active");
}

// Mở modal ở chế độ "Chỉnh sửa"
function openModalForEdit(index) {
    const borrow = borrows[index];
    if (!borrow) return;

    modalTitle.textContent = "Chỉnh sửa thông tin phiếu mượn";
    txtEditIndex.value = index; // Lưu vị trí index cần chỉnh sửa

    // Đổ ngược dữ liệu vào form
    txtBorrowId.value = borrow.borrowId;
    txtBorrowId.disabled = true; // KHÔNG được chỉnh sửa Mã phiếu mượn khi sửa

    txtBorrowerName.value = borrow.borrowerName;
    txtBookId.value = borrow.bookId;
    selBookCategory.value = borrow.bookCategory;
    txtBorrowDate.value = borrow.borrowDate;
    txtDueDate.value = borrow.dueDate;
    txtPhoneNumber.value = borrow.phoneNumber;
    txtEmail.value = borrow.email;
    selStatus.value = borrow.status;
    txtNotes.value = borrow.notes;

    clearAllErrors();
    modal.classList.add("active");
}

// Ẩn modal và reset
function hideModal() {
    modal.classList.remove("active");
}

// 6. XỬ LÝ VALIDATION PHÍA CLIENT (FORM VALIDATION)

// Hiển thị thông báo lỗi dưới ô input tương ứng
function showError(inputElement, message) {
    const group = inputElement.closest(".form-group");
    const errorMsg = group.querySelector(".error-message");
    
    inputElement.classList.add("is-invalid");
    errorMsg.textContent = message;
    group.classList.add("has-error");
}

// Xóa thông báo lỗi của ô input tương ứng
function clearError(inputElement) {
    const group = inputElement.closest(".form-group");
    const errorMsg = group.querySelector(".error-message");

    inputElement.classList.remove("is-invalid");
    group.classList.remove("has-error");
}

// Xóa toàn bộ thông báo lỗi trên form
function clearAllErrors() {
    const inputs = borrowForm.querySelectorAll(".form-control");
    inputs.forEach(input => clearError(input));
}

// Hàm Validate toàn bộ form
function validateForm() {
    let isValid = true;
    const isEditMode = txtEditIndex.value !== "";

    // Lấy giá trị của từng ô input
    const borrowId = txtBorrowId.value.trim();
    const borrowerName = txtBorrowerName.value.trim();
    const bookId = txtBookId.value.trim();
    const bookCategory = selBookCategory.value;
    const borrowDateVal = txtBorrowDate.value;
    const dueDateVal = txtDueDate.value;
    const phoneNumber = txtPhoneNumber.value.trim();
    const email = txtEmail.value.trim();
    const status = selStatus.value;
    const notes = txtNotes.value.trim();

    // 1. Validate Mã phiếu mượn (Borrow ID)
    if (!borrowId) {
        showError(txtBorrowId, "Mã phiếu mượn không được để trống.");
        isValid = false;
    } else {
        // Kiểm tra định dạng PM-XXXX
        const borrowIdRegex = /^PM-\d{4}$/;
        if (!borrowIdRegex.test(borrowId)) {
            showError(txtBorrowId, "Mã phiếu phải theo định dạng PM-XXXX (ví dụ: PM-2048).");
            isValid = false;
        } else if (!isEditMode) {
            // Chỉ kiểm tra trùng lặp nếu đang ở chế độ THÊM MỚI
            const isDuplicate = borrows.some(b => b.borrowId.toLowerCase() === borrowId.toLowerCase());
            if (isDuplicate) {
                showError(txtBorrowId, "Mã phiếu mượn này đã tồn tại trong hệ thống.");
                isValid = false;
            } else {
                clearError(txtBorrowId);
            }
        } else {
            clearError(txtBorrowId);
        }
    }

    // 2. Validate Họ tên người mượn
    if (!borrowerName) {
        showError(txtBorrowerName, "Họ tên người mượn không được để trống.");
        isValid = false;
    } else if (borrowerName.length < 2 || borrowerName.length > 40) {
        showError(txtBorrowerName, "Họ tên phải có độ dài từ 2 đến 40 ký tự.");
        isValid = false;
    } else {
        // Chỉ chứa chữ cái (bao gồm chữ có dấu Tiếng Việt) và khoảng trắng
        const nameRegex = /^[a-zA-Z\sàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ]+$/i;
        if (!nameRegex.test(borrowerName)) {
            showError(txtBorrowerName, "Họ tên chỉ được chứa chữ cái và khoảng trắng.");
            isValid = false;
        } else {
            clearError(txtBorrowerName);
        }
    }

    // 3. Validate Mã sách (Book ID)
    if (!bookId) {
        showError(txtBookId, "Mã sách không được để trống.");
        isValid = false;
    } else {
        // Phải bắt đầu bằng BK và theo sau là đúng 5 chữ số
        const bookIdRegex = /^BK\d{5}$/;
        if (!bookIdRegex.test(bookId)) {
            showError(txtBookId, "Mã sách phải bắt đầu bằng BK và theo sau bởi đúng 5 chữ số (ví dụ: BK10234).");
            isValid = false;
        } else {
            clearError(txtBookId);
        }
    }

    // 4. Validate Thể loại sách
    if (!bookCategory) {
        showError(selBookCategory, "Vui lòng chọn một thể loại sách.");
        isValid = false;
    } else {
        clearError(selBookCategory);
    }

    // Lấy ngày hiện tại ở mức 0 giờ để so sánh ngày mượn chính xác
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let borrowDateObj = null;
    let dueDateObj = null;

    // 5. Validate Ngày mượn
    if (!borrowDateVal) {
        showError(txtBorrowDate, "Ngày mượn không được để trống.");
        isValid = false;
    } else {
        borrowDateObj = new Date(borrowDateVal);
        borrowDateObj.setHours(0, 0, 0, 0);

        if (borrowDateObj > today) {
            showError(txtBorrowDate, "Ngày mượn không được lớn hơn ngày hiện tại.");
            isValid = false;
        } else {
            clearError(txtBorrowDate);
        }
    }

    // 6. Validate Hạn trả
    if (!dueDateVal) {
        showError(txtDueDate, "Hạn trả không được để trống.");
        isValid = false;
    } else if (borrowDateObj) {
        dueDateObj = new Date(dueDateVal);
        dueDateObj.setHours(0, 0, 0, 0);

        if (dueDateObj < borrowDateObj) {
            showError(txtDueDate, "Hạn trả phải lớn hơn hoặc bằng ngày mượn.");
            isValid = false;
        } else {
            // Kiểm tra không quá 30 ngày kể từ ngày mượn
            const diffTime = Math.abs(dueDateObj - borrowDateObj);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays > 30) {
                showError(txtDueDate, "Hạn trả không được vượt quá 30 ngày kể từ ngày mượn.");
                isValid = false;
            } else {
                clearError(txtDueDate);
            }
        }
    } else {
        clearError(txtDueDate);
    }

    // 7. Validate Số điện thoại liên hệ
    if (!phoneNumber) {
        showError(txtPhoneNumber, "Số điện thoại không được để trống.");
        isValid = false;
    } else {
        // Phải gồm đúng 10 chữ số, bắt đầu bằng 03, 05, 07, 08 hoặc 09
        const phoneRegex = /^(03|05|07|08|09)\d{8}$/;
        if (!phoneRegex.test(phoneNumber)) {
            showError(txtPhoneNumber, "Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng 03, 05, 07, 08, hoặc 09.");
            isValid = false;
        } else {
            clearError(txtPhoneNumber);
        }
    }

    // 8. Validate Email liên hệ
    if (!email) {
        showError(txtEmail, "Email không được để trống.");
        isValid = false;
    } else {
        // Phải đúng định dạng email và kết thúc bằng @library.vn
        const emailRegex = /^[a-zA-Z0-9._%+-]+@library\.vn$/;
        if (!emailRegex.test(email)) {
            showError(txtEmail, "Email phải đúng định dạng và kết thúc bằng @library.vn.");
            isValid = false;
        } else {
            clearError(txtEmail);
        }
    }

    // 9. Validate Trạng thái mượn
    if (!status) {
        showError(selStatus, "Vui lòng chọn trạng thái mượn.");
        isValid = false;
    } else {
        clearError(selStatus);
    }

    // 10. Validate Ghi chú (Không bắt buộc, tối đa 120 ký tự, không chứa <script>, <iframe>, <img>)
    if (notes) {
        if (notes.length > 120) {
            showError(txtNotes, "Ghi chú không được vượt quá 120 ký tự.");
            isValid = false;
        } else {
            // Check HTML tags
            const htmlTagRegex = /<(script|iframe|img)/i;
            if (htmlTagRegex.test(notes)) {
                showError(txtNotes, "Ghi chú không được chứa các thẻ HTML (như <script>, <iframe>, <img>).");
                isValid = false;
            } else {
                clearError(txtNotes);
            }
        }
    } else {
        clearError(txtNotes);
    }

    return isValid;
}

// 7. XỬ LÝ SỰ KIỆN SUBMIT VÀ CRUD

// Xử lý khi nhấn nút Lưu lại trên Form
function handleFormSubmit(event) {
    event.preventDefault(); // Ngăn trình duyệt reload trang mặc định

    // Chạy bộ kiểm tra dữ liệu
    if (!validateForm()) {
        return; // Dừng xử lý nếu dữ liệu không hợp lệ
    }

    // Thu thập dữ liệu từ form
    const borrowData = {
        borrowId: txtBorrowId.value.trim(),
        borrowerName: txtBorrowerName.value.trim(),
        bookId: txtBookId.value.trim(),
        bookCategory: selBookCategory.value,
        borrowDate: txtBorrowDate.value,
        dueDate: txtDueDate.value,
        phoneNumber: txtPhoneNumber.value.trim(),
        email: txtEmail.value.trim(),
        status: selStatus.value,
        notes: txtNotes.value.trim()
    };

    const editIndex = txtEditIndex.value;

    if (editIndex === "") {
        // CHẾ ĐỘ THÊM MỚI
        borrows.push(borrowData);
    } else {
        // CHẾ ĐỘ CHỈNH SỬA
        const index = parseInt(editIndex);
        borrows[index] = borrowData;
    }

    // Lưu trữ và làm mới bảng, thống kê
    saveAndRefresh();

    // Đóng Modal và thông báo thành công
    hideModal();
    alert(editIndex === "" ? "Thêm phiếu mượn mới thành công!" : "Cập nhật phiếu mượn thành công!");
}

// Xử lý Xóa phiếu mượn
function deleteBorrow(index) {
    const borrow = borrows[index];
    if (!borrow) return;

    // Hiển thị hộp thoại xác nhận trước khi xóa
    const confirmDelete = confirm(`Bạn có chắc chắn muốn xóa phiếu mượn "${borrow.borrowId}" của người mượn "${borrow.borrowerName}" không?`);
    
    if (confirmDelete) {
        borrows.splice(index, 1); // Xóa phần tử khỏi mảng
        saveAndRefresh(); // Lưu lại và làm mới giao diện
    }
}

// 8. CÁC HÀM TRỢ GIÚP (HELPER FUNCTIONS)

// Hàm định dạng ngày từ YYYY-MM-DD sang DD/MM/YYYY để hiển thị đẹp mắt hơn
function formatDate(dateString) {
    if (!dateString) return "";
    const parts = dateString.split("-");
    if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateString;
}

// Hàm chống tấn công XSS đơn giản (Escape các ký tự HTML đặc biệt)
function escapeHTML(str) {
    if (!str) return "";
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
