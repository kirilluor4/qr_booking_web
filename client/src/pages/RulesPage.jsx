// Страница правил использования сайта и ограничения ответственности.
import React from 'react';
import { Scale, ShieldAlert } from 'lucide-react';

export default function RulesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-fuchsia-50 text-fuchsia-600">
            <Scale className="h-6 w-6" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Правила пользования сайтом
          </h1>
        </div>

        <div className="mt-6 space-y-6 text-sm leading-relaxed text-slate-600">
          <section>
            <h2 className="mb-2 text-base font-semibold text-slate-900">1. Общие правила</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Указывайте достоверные данные при регистрации и бронировании.</li>
              <li>Бронируйте время только в том объеме, в котором нуждаетесь на самом деле.</li>
              <li>Отменяйте бронь заранее, если планы изменились, — это освободит время для других.</li>
              <li>Запрещается размещать незаконный, оскорбительный или недостоверный контент.</li>
              <li>Администратор вправе заблокировать аккаунт за нарушение правил сервиса.</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-base font-semibold text-slate-900">2. Правила для владельцев мест</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Описывайте место честно: реальная вместимость, оборудование, условия.</li>
              <li>Своевременно подтверняйте и отменяйте заявки на бронирование.</li>
              <li>Фотографии должны отражать действительный вид места.</li>
            </ul>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <ShieldAlert className="h-4 w-4 text-amber-500" />
              3. За что сайт не несет ответственности
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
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
            <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-amber-800">
              Сайт является лишь платформой для поиска и бронирования: все отношения между гостями
              и владельцами мест возникают напрямую между ними.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}