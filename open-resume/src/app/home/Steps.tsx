const STEPS = [
  {
    title: "Nhập hồ sơ hoặc dùng AI",
    text: "tự động tạo bản nháp CV chuẩn ATS",
  },
  {
    title: "Xem trước & Tinh chỉnh",
    text: "căn lề tự động, xuất PDF khổ A4",
  },
  {
    title: "So khớp JD & Ứng tuyển",
    text: "nộp hồ sơ trực tuyến và theo dõi tiến độ",
  },
];

export const Steps = () => {
  return (
    <section className="mx-auto mt-8 rounded-2xl bg-sky-50 bg-dot px-8 pb-12 pt-10 lg:mt-2">
      <h2 className="text-center text-3xl font-bold">
        Quy trình 3 bước đơn giản
      </h2>
      <div className="mt-8 flex justify-center">
        <dl className="flex flex-col gap-y-10 lg:flex-row lg:justify-center lg:gap-x-16">
          {STEPS.map(({ title, text }, idx) => (
            <div className="relative self-start pl-14" key={idx}>
              <dt className="text-lg font-bold">
                <div className="bg-primary absolute left-0 top-1 flex h-10 w-10 select-none items-center justify-center rounded-full p-[3.5px] opacity-80">
                  <div className="flex h-full w-full items-center justify-center rounded-full bg-white">
                    <div className="text-primary -mt-0.5 text-2xl">
                      {idx + 1}
                    </div>
                  </div>
                </div>
                {title}
              </dt>
              <dd className="text-sm text-gray-600">{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};
