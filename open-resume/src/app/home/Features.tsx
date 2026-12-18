import Image from "next/image";
import featureFreeSrc from "public/assets/feature-free.svg";
import featureUSSrc from "public/assets/feature-us.svg";
import featurePrivacySrc from "public/assets/feature-privacy.svg";
import featureOpenSourceSrc from "public/assets/feature-open-source.svg";

const FEATURES = [
  {
    src: featureFreeSrc,
    title: "Trợ lý AI tạo & tối ưu CV",
    text: "Hỗ trợ sinh bản nháp CV chuẩn cấu trúc từ thông tin thật của ứng viên, tuyệt đối không bịa đặt bằng cấp hay kinh nghiệm.",
  },
  {
    src: featureUSSrc,
    title: "Chuẩn định dạng ATS & A4",
    text: "Bố cục CV một cột hiện đại, căn chỉnh tự động, giúp hệ thống sàng lọc hồ sơ (ATS) và nhà tuyển dụng đọc thông tin nhanh chóng.",
  },
  {
    src: featurePrivacySrc,
    title: "Bảo mật & Đóng băng hồ sơ",
    text: "Mỗi đơn ứng tuyển tự động lưu bản Snapshot CV bất biến, phân quyền chặt chẽ theo vai trò Ứng viên và Nhà tuyển dụng.",
  },
  {
    src: featureOpenSourceSrc,
    title: "So khớp JD & Quản lý tuyển dụng",
    text: "Phân tích tỷ lệ phù hợp giữa kỹ năng CV với yêu cầu tuyển dụng kèm giải thích chi tiết, giúp cả ứng viên lẫn HR tiết kiệm thời gian.",
  },
];

export const Features = () => {
  return (
    <section className="py-16 lg:py-28">
      <div className="mx-auto lg:max-w-4xl">
        <h2 className="mb-12 text-center text-3xl font-bold text-gray-900">
          Tính năng nổi bật của HireFlow AI
        </h2>
        <dl className="grid grid-cols-1 justify-items-center gap-y-8 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-14">
          {FEATURES.map(({ src, title, text }) => (
            <div className="px-2" key={title}>
              <div className="relative max-w-sm self-center pl-16 sm:w-96">
                <dt className="text-xl font-bold text-gray-900">
                  <Image
                    src={src}
                    className="absolute left-0 top-1 h-12 w-12"
                    alt={title}
                  />
                  {title}
                </dt>
                <dd className="mt-2 text-sm leading-relaxed text-gray-600">
                  {text}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};
