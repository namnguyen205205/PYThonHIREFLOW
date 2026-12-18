import "globals.css";
import { TopNavBar } from "components/TopNavBar";

export const metadata = {
  title: "HireFlow AI - Nền tảng Tuyển dụng Thông minh tích hợp AI tạo CV",
  description:
    "HireFlow AI hỗ trợ ứng viên tạo CV chuẩn ATS bằng trí tuệ nhân tạo, phân tích mức độ phù hợp với JD, tìm kiếm và ứng tuyển việc làm; đồng thời giúp nhà tuyển dụng quản lý quy trình tuyển chọn hiệu quả.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>
        <TopNavBar />
        {children}
      </body>
    </html>
  );
}
