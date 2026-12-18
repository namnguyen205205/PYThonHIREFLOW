"use client";
import heartSrc from "public/assets/heart.svg";
import testimonialSpiegelSrc from "public/assets/testimonial-spiegel.jpg";
import testimonialSantiSrc from "public/assets/testimonial-santi.jpg";
import testimonialVivianSrc from "public/assets/testimonial-vivian.jpg";
import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTailwindBreakpoints } from "lib/hooks/useTailwindBreakpoints";

const TESTIMONIALS = [
  {
    src: testimonialSpiegelSrc,
    quote:
      "Sinh viên mới ra trường thường gặp lỗi căn lề hoặc thiếu từ khóa chuyên ngành trong CV. Tính năng tự động định dạng và gợi ý của HireFlow AI giúp hồ sơ chuyên nghiệp hơn hẳn.",
    name: "Cô Trần Thu Hương",
    title: "Cố vấn Hướng nghiệp",
  },
  {
    src: testimonialSantiSrc,
    quote:
      "Tôi dùng HireFlow AI để so khớp CV với yêu cầu vị trí Python Backend, bổ sung đúng các kỹ năng còn thiếu và nhanh chóng nhận được lịch phỏng vấn chỉ sau 1 tuần.",
    name: "Nguyễn Đức Minh",
    title: "Kỹ sư Phần mềm",
  },
  {
    src: testimonialVivianSrc,
    quote:
      "Quy trình tạo CV trực tuyến, lưu nhiều phiên bản và nộp thẳng cho Nhà tuyển dụng ngay trên cùng một nền tảng giúp tôi tiết kiệm rất nhiều thời gian tìm việc thực tập.",
    name: "Lê Thảo Vy",
    title: "Sinh viên năm 4 CNTT",
  },
];

const LG_TESTIMONIALS_CLASSNAMES = [
  "z-10",
  "translate-x-44 translate-y-24 opacity-40",
  "translate-x-32 -translate-y-28 opacity-40",
];
const SM_TESTIMONIALS_CLASSNAMES = ["z-10", "opacity-0", "opacity-0"];
const ROTATION_INTERVAL_MS = 8 * 1000;

export const Testimonials = ({ children }: { children?: React.ReactNode }) => {
  const [testimonialsClassNames, setTestimonialsClassNames] = useState(
    LG_TESTIMONIALS_CLASSNAMES
  );
  const isHoveredOnTestimonial = useRef(false);
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (!isHoveredOnTestimonial.current) {
        setTestimonialsClassNames((preClassNames) => {
          return [preClassNames[1], preClassNames[2], preClassNames[0]];
        });
      }
    }, ROTATION_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, []);

  const { isLg } = useTailwindBreakpoints();
  useEffect(() => {
    setTestimonialsClassNames(
      isLg ? LG_TESTIMONIALS_CLASSNAMES : SM_TESTIMONIALS_CLASSNAMES
    );
  }, [isLg]);

  return (
    <section className="mx-auto -mt-2 px-8 pb-24">
      <h2 className="mb-8 text-center text-3xl font-bold">
        Người dùng{" "}
        <Image src={heartSrc} alt="yêu thích" className="-mt-1 inline-block w-7" />{" "}
        HireFlow AI
      </h2>
      <div className="mx-auto mt-10 h-[250px] max-w-lg lg:h-[400px] lg:pt-28">
        <div className="relative lg:ml-[-50px]">
          {TESTIMONIALS.map(({ src, quote, name, title }, idx) => {
            const className = testimonialsClassNames[idx];
            return (
              <div
                key={idx}
                className={`bg-primary absolute max-w-lg rounded-[1.7rem] bg-opacity-30 shadow-md transition-all duration-1000 ease-linear ${className}`}
                onMouseEnter={() => {
                  if (className === "z-10") {
                    isHoveredOnTestimonial.current = true;
                  }
                }}
                onMouseLeave={() => {
                  if (className === "z-10") {
                    isHoveredOnTestimonial.current = false;
                  }
                }}
              >
                <figure className="m-1 flex gap-5 rounded-3xl bg-white p-5 text-gray-900 lg:p-7">
                  <Image
                    className="hidden h-24 w-24 select-none rounded-full object-cover lg:block"
                    src={src}
                    alt={name}
                  />
                  <div>
                    <blockquote>
                      <p className="text-sm leading-relaxed before:content-['“'] after:content-['”']">
                        {quote}
                      </p>
                    </blockquote>
                    <figcaption className="mt-3">
                      <div className="hidden gap-2 text-sm lg:flex">
                        <div className="font-semibold">{name}</div>
                        <div
                          className="select-none text-gray-700"
                          aria-hidden="true"
                        >
                          •
                        </div>
                        <div className="text-gray-600">{title}</div>
                      </div>
                      <div className="flex gap-4 lg:hidden">
                        <Image
                          className="block h-12 w-12 select-none rounded-full object-cover"
                          src={src}
                          alt={name}
                        />
                        <div>
                          <div className="font-semibold">{name}</div>
                          <div className="text-xs text-gray-600">{title}</div>
                        </div>
                      </div>
                    </figcaption>
                  </div>
                </figure>
              </div>
            );
          })}
        </div>
      </div>
      {children}
    </section>
  );
};
