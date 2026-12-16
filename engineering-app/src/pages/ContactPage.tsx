import { MapPin, Phone } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { ConsultationForm } from '@/components/ConsultationForm';
import { PublicMessageForm } from '@/components/PublicMessageForm';

const COMPANY_ADDRESS = 'تهران، شهرک اکباتان، میدان هگمتانه، خیابان هگمتانه، بلوک A2';
const MAP_URL = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(COMPANY_ADDRESS);

export function ContactPage() {
  const { lang } = useLanguage();
  const isFa = lang === 'fa';

  return (
    <div className="overflow-hidden bg-[#f4f3ef] text-[#122330]">
      <section className="bg-[#071b29] px-4 py-10 text-white sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-5">
          <h1 className="text-3xl font-black">{isFa ? 'تماس و مشاوره' : 'Contact'}</h1>
          <div className="flex flex-wrap gap-3" dir="ltr">
            {['09126030734', '09193080834'].map((tel) => (
              <a key={tel} href={`tel:${tel}`} className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 font-bold"><Phone className="h-4 w-4 text-[#d7b16d]" />{tel}</a>
            ))}
          </div>
          <div className="max-w-3xl rounded-2xl border border-white/15 bg-white/5 p-5">
            <div className="flex items-start gap-3">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#d7b16d]" />
              <div>
                <h2 className="font-bold">{isFa ? 'نشانی دفتر شرکت' : 'Company office address'}</h2>
                <p className="mt-2 leading-8 text-slate-200">{isFa ? COMPANY_ADDRESS : 'Block A2, Hegmataneh Street, Hegmataneh Square, Ekbatan Town, Tehran, Iran'}</p>
                <a href={MAP_URL} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex rounded-lg bg-[#d7b16d] px-4 py-2 text-sm font-bold text-[#102432]">{isFa ? 'مشاهده روی نقشه' : 'View on map'}</a>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section id="commercial" className="scroll-mt-24 bg-[#f4f3ef] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-9 max-w-3xl">
            <p className="text-xs font-bold tracking-[.2em] text-[#a17a43]">{isFa ? 'خدمات تجاری ایلیانا لیفت' : 'ILIANA LIFT COMMERCIAL SERVICES'}</p>
            <h2 className="mt-3 text-3xl font-black text-[#122b3a] sm:text-4xl">{isFa ? 'از استعلام قیمت تا پشتیبانی پروژه' : 'From quotation to project support'}</h2>
            <p className="mt-4 leading-8 text-slate-600">{isFa ? 'برای دریافت پیشنهاد فنی و مالی، سفارش خدمات یا پیگیری پروژه، مسیر مناسب را انتخاب کنید. درخواست مشاوره بدون ساخت حساب قابل ثبت است.' : 'Request a technical and commercial quotation, arrange a service, or follow up on a project. Consultation requests do not require an account.'}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {title: isFa ? 'استعلام قیمت و پیش‌فاکتور' : 'Price inquiry & quotation', body: isFa ? 'مشخصات پروژه را ارسال کنید تا برای بررسی و تهیه پیشنهاد با شما تماس بگیریم.' : 'Send your project requirements for review and a tailored quotation.', action: isFa ? 'ثبت درخواست مشاوره' : 'Request consultation'},
              {title: isFa ? 'سفارش نصب و اجرا' : 'Installation & commissioning', body: isFa ? 'برای تأمین تجهیزات، نصب، مونتاژ و راه‌اندازی آسانسور یا پله‌برقی درخواست ثبت کنید.' : 'Enquire about equipment supply, installation, assembly and commissioning.', action: isFa ? 'دریافت مشاوره' : 'Get advice'},
              {title: isFa ? 'سرویس و خدمات پس از فروش' : 'Maintenance & after-sales', body: isFa ? 'برای سرویس دوره‌ای، تعمیرات و پشتیبانی تجهیزات با واحد خدمات در ارتباط باشید.' : 'Contact our team for periodic maintenance, repairs and equipment support.', action: isFa ? 'ثبت درخواست خدمات' : 'Request service'},
            ].map((item) => <article key={item.title} className="flex h-full flex-col rounded-2xl border border-[#e3ded3] bg-white p-6 shadow-[0_8px_24px_rgba(18,43,58,.04)]">
              <h3 className="text-lg font-bold text-[#142b39]">{item.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-7 text-slate-600">{item.body}</p>
              <a href="#consultation" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#122b3a] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1b4054]">{item.action}</a>
            </article>)}
          </div>
        </div>
      </section>
      <PublicMessageForm />
      <ConsultationForm />
    </div>
  );
}
