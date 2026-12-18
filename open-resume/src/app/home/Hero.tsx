import Link from "next/link";
import { FlexboxSpacer } from "components/FlexboxSpacer";
import { AutoTypingResume } from "home/AutoTypingResume";

export const Hero = () => {
  return (
    <section className="lg:flex lg:h-[825px] lg:justify-center">
      <FlexboxSpacer maxWidth={75} minWidth={0} className="hidden lg:block" />
      <div className="mx-auto max-w-xl pt-8 text-center lg:mx-0 lg:grow lg:pt-28 lg:text-left">
        <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
          Nền tảng Tuyển dụng Thông minh tích hợp AI
        </span>
        <h1 className="text-primary mt-4 pb-2 text-4xl font-bold leading-tight lg:text-5xl">
          Tạo CV chuyên nghiệp
          <br />
          dễ dàng cùng AI
        </h1>
        <p className="mt-3 text-lg text-gray-600 lg:mt-5 lg:text-xl">
          Xây dựng hồ sơ chuẩn ATS, phân tích mức độ phù hợp với công việc và
          ứng tuyển trực tuyến chỉ trong vài phút với <b>HireFlow AI</b>.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 lg:mt-10 lg:justify-start">
          <Link href="/resume-builder" className="btn-primary">
            Tạo CV ngay <span aria-hidden="true">→</span>
          </Link>
          <Link
            href="/jobs"
            className="rounded-full border border-gray-300 bg-white px-6 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50"
          >
            Tìm việc làm ngay
          </Link>
        </div>
        <p className="mt-4 text-sm text-gray-500">
          Miễn phí sử dụng • Xuất file PDF khổ A4 chuẩn ATS
        </p>
        <p className="mt-6 text-sm text-gray-600 lg:mt-28">
          Bạn là Nhà tuyển dụng?{" "}
          <Link
            href="/recruiter"
            className="font-semibold text-blue-600 underline underline-offset-2"
          >
            Đăng tin và quản lý hồ sơ ứng viên tại đây
          </Link>
        </p>
      </div>
      <FlexboxSpacer maxWidth={100} minWidth={50} className="hidden lg:block" />
      <div className="mt-6 flex justify-center lg:mt-4 lg:block lg:grow">
        <AutoTypingResume />
      </div>
    </section>
  );
};
