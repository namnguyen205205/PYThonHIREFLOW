const QAS = [
  {
    question:
      "Câu 1. HireFlow AI khác gì so với việc tự soạn CV trên Word hay Google Docs?",
    answer: (
      <>
        <p>
          Khi tự soạn CV bằng Word/Docs, ứng viên thường mất nhiều thời gian căn
          chỉnh lề, font chữ, dấu gạch đầu dòng và dễ gặp lỗi hiển thị khi xuất
          PDF.
        </p>
        <p>
          Với <b>HireFlow AI</b>, bạn chỉ cần nhập dữ liệu có cấu trúc — hệ
          thống tự động định dạng theo chuẩn ATS, hỗ trợ AI tối ưu câu chữ, lưu
          trữ nhiều phiên bản CV trên cơ sở dữ liệu và xuất file PDF khổ A4 sắc
          nét chỉ với một cú nhấp chuột.
        </p>
      </>
    ),
  },
  {
    question:
      "Câu 2. AI tạo CV có tự ý bịa thêm kinh nghiệm hoặc bằng cấp không?",
    answer: (
      <p>
        <b>Không.</b> HireFlow AI áp dụng quy tắc ràng buộc nghiêm ngặt: AI chỉ
        chuẩn hóa cách diễn đạt và sắp xếp lại từ thông tin thật mà ứng viên
        cung cấp. Mọi bản nháp AI sinh ra đều hiển thị để bạn kiểm tra và chỉnh
        sửa trước khi xác nhận lưu làm CV chính thức.
      </p>
    ),
  },
  {
    question:
      "Câu 3. Nếu tôi sửa CV sau khi đã nộp đơn thì Nhà tuyển dụng có bị thấy dữ liệu sai lệch không?",
    answer: (
      <p>
        Hệ thống áp dụng cơ chế <b>CV Snapshot bất biến</b>: ngay thời điểm bạn
        bấm ứng tuyển, toàn bộ nội dung CV sẽ được sao lưu cố định vào đơn ứng
        tuyển. Do đó, bạn hoàn toàn yên tâm chỉnh sửa CV cho các công việc tiếp
        theo mà không ảnh hưởng đến hồ sơ đã gửi trước đó.
      </p>
    ),
  },
  {
    question:
      "Câu 4. Điểm AI Job Matching có tự động loại hồ sơ của ứng viên không?",
    answer: (
      <p>
        <b>Tuyệt đối không.</b> Điểm phù hợp (Match Score) và danh sách kỹ năng
        khớp/còn thiếu chỉ đóng vai trò thông tin tham khảo giúp ứng viên hoàn
        thiện hồ sơ và hỗ trợ Nhà tuyển dụng xem xét nhanh hơn. Mọi quyết định
        tuyển chọn đều do con người thực hiện.
      </p>
    ),
  },
];

export const QuestionsAndAnswers = () => {
  return (
    <section className="mx-auto max-w-3xl divide-y divide-gray-300 lg:mt-4 lg:px-2">
      <h2 className="text-center text-3xl font-bold">Câu hỏi thường gặp</h2>
      <div className="mt-6 divide-y divide-gray-300">
        {QAS.map(({ question, answer }) => (
          <div key={question} className="py-6">
            <h3 className="font-semibold leading-7 text-gray-900">
              {question}
            </h3>
            <div className="mt-3 grid gap-2 text-sm leading-7 text-gray-600">
              {answer}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
