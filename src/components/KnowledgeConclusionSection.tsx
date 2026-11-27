import React from 'react';
import { ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';

export const KnowledgeConclusionSection: React.FC = () => {
  return (
    <section id="kien-thuc" className="space-y-6">
      {/* Textbook Knowledge Comparison */}
      <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
        {/* Normal Case */}
        <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Trường hợp bình thường · Có kiểm soát</span>
            </div>
            <h3 className="mt-2 text-lg font-bold tracking-tight text-slate-900">
              Sự sinh sản của tế bào được điều khiển chính xác
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              Quá trình sinh sản của tế bào trong cơ thể được điều khiển chính xác, tạo ra vừa đủ số lượng tế bào để bù vào số tế bào cần thay thế.
            </p>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
              Các tế bào chỉ phân chia khi nhận tín hiệu cần thiết và vượt qua các bước kiểm tra an toàn. Tế bào tổn thương không sửa chữa được có thể bị loại bỏ để bảo vệ cơ thể.
            </p>
          </div>
          <div className="mt-5 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
            Kết quả: Mô và cơ quan duy trì cấu trúc ổn định, không xuất hiện khối tế bào bất thường.
          </div>
        </article>

        {/* Uncontrolled Case */}
        <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Trường hợp không kiểm soát · Tăng sinh liên tục</span>
            </div>
            <h3 className="mt-2 text-lg font-bold tracking-tight text-slate-900">
              Tăng sinh mất kiểm soát có thể hình thành khối u
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              Khi quá trình sinh sản của tế bào không được kiểm soát, tế bào tăng sinh liên tục qua nhiều thế hệ, tập trung thành cụm lớn và sắp xếp mất trật tự, có thể tạo thành các khối u.
            </p>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
              Các khối u chèn ép hoặc làm rối loạn cấu trúc bình thường của mô, từ đó ảnh hưởng đến chức năng bình thường của cơ thể.
            </p>
          </div>
          <div className="mt-5 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
            Kết quả: Số lượng tế bào tăng nhanh theo cấp số nhân, hình thành khối tế bào bất thường.
          </div>
        </article>
      </div>

      {/* Student Conclusion Block (Section 12) */}
      <div className="rounded-xl border border-slate-200 bg-slate-900 p-6 text-slate-100 sm:p-7">
        <div className="text-xs font-semibold text-teal-300">
          Tổng kết dành cho học sinh sau khi quan sát mô phỏng
        </div>
        <h2 className="mt-1.5 text-xl font-bold tracking-tight text-white">
          Kiến thức trọng tâm cần ghi nhớ
        </h2>

        <ul className="mt-4 grid grid-cols-1 gap-3 text-sm leading-relaxed text-slate-200 md:grid-cols-2">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
            <span>Không phải tất cả tế bào đều có khả năng sinh sản.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
            <span>Trong cơ thể, quá trình sinh sản của tế bào được kiểm soát chặt chẽ.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
            <span>Tế bào tổn thương không sửa chữa được có thể bị loại bỏ.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>
              Khi tế bào sinh sản không được kiểm soát, các tế bào có thể tăng sinh liên tục và hình thành khối u.
            </span>
          </li>
        </ul>

        <div className="mt-5 rounded-lg border border-teal-500/40 bg-slate-800/90 px-4 py-3.5 text-sm font-semibold leading-relaxed text-white">
          KẾT LUẬN: Sự kiểm soát quá trình sinh sản của tế bào có vai trò quan trọng trong việc duy trì hoạt động bình thường của cơ thể.
        </div>
      </div>
    </section>
  );
};
