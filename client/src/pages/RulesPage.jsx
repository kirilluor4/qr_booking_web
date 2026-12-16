// Страница правил использования сайта и ограничения ответственности.
import React from 'react';
import { Scale, ShieldAlert } from 'lucide-react';

export default function RulesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-widest text-violet-600">
          Документы
        </span>
        <div className="mt-3 flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-lg shadow-slate-900/20">
            <Scale className="h-7 w-7" />
          </span>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            Правила пользования сайтом
          </h1>
        </div>
      </div>

      <div className="rounded-[2rem] border border-slate-200/70 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-10">
        <div className="space-y-9 text-sm leading-relaxed text-slate-600">
          <section>
            <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-xs font-bold text-violet-700">
                1
              </span>
              Общие правила
            </h2>
            <ul className="list-disc space-y-2 pl-5 marker:text-violet-400">
              <li>Указывайте достоверные данные при регистрации и бронировании.</li>
              <li>Бронируйте время только в том объеме, в котором нуждаетесь на самом деле.</li>
              <li>Отменяйте бронь заранее, если планы изменились, — это освободит время для других.</li>
              <li>Запрещается размещать незаконный, оскорбительный или недостоверный контент.</li>
              <li>Администратор вправе заблокировать аккаунт за нарушение правил сервиса.</li>
            </ul>
          </section>

          <section className="border-t border-slate-100 pt-8">
            <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-xs font-bold text-violet-700">
                2
              </span>
              Правила для владельцев мест
            </h2>
            <ul className="list-disc space-y-2 pl-5 marker:text-violet-400">
              <li>Описывайте место честно: реальная вместимость, оборудование, условия.</li>
              <li>Своевременно подтверняйте и отменяйте заявки на бронирование.</li>
              <li>Фотографии должны отражать действительный вид места.</li>
            </ul>
          </section>

          <section className="border-t border-slate-100 pt-8">
            <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-xs font-bold text-amber-700">
                3
              </span>
              <ShieldAlert className="h-4 w-4 text-amber-500" />
              За что сайт не несет ответственности
            </h2>
            <ul className="list-disc space-y-2 pl-5 marker:text-amber-400">
              <li>
                За действия и бездействие владельцев мест: качество услуг, состояние оборудования,
                нарушение договоренностей с гостями.
              </li>
              <li>
                За опоздания, неявки гостей и отмены бронирований со стороны владельцев.
              </li>
              <li>
                За точность описаний, фотографий и цен, размещенных пользователями самостоятельно.
              </li>
              <li>
                За технические сбои, вызванные проблемами на стороне провайдеров хостинга,
                интернета или оборудования пользователей.
              </li>
              <li>
                За любые убытки, упущенную выгоду или ущерб, возникшие в результате использования
                сервиса или общения его пользователей между собой.
              </li>
            </ul>
            <p className="mt-5 rounded-2xl border border-amber-200/70 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-800">
              Сайт является лишь платформой для поиска и бронирования: все отношения между гостями
              и владельцами мест возникают напрямую между ними.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}