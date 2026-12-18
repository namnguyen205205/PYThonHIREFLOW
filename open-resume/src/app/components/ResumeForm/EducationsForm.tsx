import { Form, FormSection } from "components/ResumeForm/Form";
import {
  BulletListTextarea,
  Input,
} from "components/ResumeForm/Form/InputGroup";
import { BulletListIconButton } from "components/ResumeForm/Form/IconButton";
import type { CreateHandleChangeArgsWithDescriptions } from "components/ResumeForm/types";
import { useAppDispatch, useAppSelector } from "lib/redux/hooks";
import { changeEducations, selectEducations } from "lib/redux/resumeSlice";
import type { ResumeEducation } from "lib/redux/types";
import {
  changeShowBulletPoints,
  selectShowBulletPoints,
} from "lib/redux/settingsSlice";

export const EducationsForm = () => {
  const educations = useAppSelector(selectEducations);
  const dispatch = useAppDispatch();
  const showDelete = educations.length > 1;
  const form = "educations";
  const showBulletPoints = useAppSelector(selectShowBulletPoints(form));

  return (
    <Form form={form} addButtonText="+ Thêm trường học">
      {educations.map(({ school, degree, gpa, date, descriptions }, idx) => {
        const handleEducationChange = (
          ...[
            field,
            value,
          ]: CreateHandleChangeArgsWithDescriptions<ResumeEducation>
        ) => {
          dispatch(changeEducations({ idx, field, value } as any));
        };

        const handleShowBulletPoints = (value: boolean) => {
          dispatch(changeShowBulletPoints({ field: form, value }));
        };

        const showMoveUp = idx !== 0;
        const showMoveDown = idx !== educations.length - 1;

        return (
          <FormSection
            key={idx}
            form="educations"
            idx={idx}
            showMoveUp={showMoveUp}
            showMoveDown={showMoveDown}
            showDelete={showDelete}
            deleteButtonTooltipText="Xóa trường này"
          >
            <Input
              label="Trường Đại học / Học viện"
              labelClassName="col-span-4"
              name="school"
              placeholder="Đại học Bách Khoa, ĐHQG Hà Nội..."
              value={school}
              onChange={handleEducationChange}
            />
            <Input
              label="Thời gian tốt nghiệp"
              labelClassName="col-span-2"
              name="date"
              placeholder="2020 - 2024"
              value={date}
              onChange={handleEducationChange}
            />
            <Input
              label="Ngành học / Bằng cấp"
              labelClassName="col-span-4"
              name="degree"
              placeholder="Cử nhân Công nghệ Thông tin / Kỹ thuật Phần mềm"
              value={degree}
              onChange={handleEducationChange}
            />
            <Input
              label="Điểm GPA"
              labelClassName="col-span-2"
              name="gpa"
              placeholder="3.6 / 4.0"
              value={gpa}
              onChange={handleEducationChange}
            />
            <div className="relative col-span-full">
              <BulletListTextarea
                label="Thông tin bổ sung / Học bổng / Hoạt động nổi bật"
                labelClassName="col-span-full"
                name="descriptions"
                placeholder="Học bổng khuyến khích học tập, nghiên cứu khoa học, đồ án tốt nghiệp xuất sắc..."
                value={descriptions}
                onChange={handleEducationChange}
                showBulletPoints={showBulletPoints}
              />
              <div className="absolute left-[20rem] top-[0.07rem]">
                <BulletListIconButton
                  showBulletPoints={showBulletPoints}
                  onClick={handleShowBulletPoints}
                />
              </div>
            </div>
          </FormSection>
        );
      })}
    </Form>
  );
};
