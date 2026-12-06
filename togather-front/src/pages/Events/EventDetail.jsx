import { useState } from "react";
import { useParams, Link } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { getEventById } from "@/services/eventsService";
import { getDepartmentStyle } from "@/config/events.config";
import { formatKoreanDate, formatTimeRange } from "@/utils/date";
import RegistrationButton from "@/components/events/RegistrationButton";
import ArrowLeft from "@/assets/web-icon/arrow-narrow-left.svg";
import BubbleLoader from "@/components/common/BubbleLoader";
import MobileEventDetail from "./MobileEventDetail";

export default function EventDetail() {
  const { id } = useParams();
  const { church } = useChurch();
  const { data: event, loading, refetch } = useFetch(
    () => getEventById(church.id, id),
    [church.id, id],
    null,
  );

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 md:px-8 flex justify-center">
        <BubbleLoader size="sm" />
      </div>
    );
  }

  const ds = event ? getDepartmentStyle(event.department) : null;

  return (
    <>
      <div className="md:hidden">
        <MobileEventDetail event={event} onRegistered={refetch} />
      </div>
      <div className="hidden md:block">
        {!event ? (
          <div className="max-w-2xl mx-auto px-4 py-16 md:px-8 text-center">
            <p className="text-body-2 text-grey-7 mb-4">행사를 찾을 수 없습니다.</p>
            <Link to="/교회행사" className="text-body-4 text-blue-7 hover:text-blue-8 transition-colors">
              ← 행사 캘린더로 돌아가기
            </Link>
          </div>
        ) : (
          <EventDetailDesktop event={event} ds={ds} refetch={refetch} />
        )}
      </div>
    </>
  );
}

function EventDetailDesktop({ event, ds, refetch }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="max-w-2xl mx-auto px-4 pt-6 pb-10 md:px-8 md:pt-10">
      <Link
        to="/교회행사"
        className="flex items-center gap-3 w-fit text-bluegrey-8 hover:text-primary transition-colors text-body-4 mb-4 group"
      >
        <img src={ArrowLeft} alt="" className="w-5 h-5 opacity-80 group-hover:opacity-100 transition-opacity" />
        목록으로
      </Link>
      <hr className="border-bluegrey-3 mb-6" />

      <div className="grid grid-cols-[1fr_auto] items-center gap-x-6">
        <span
          className={`inline-flex w-fit px-2 py-0.5 rounded-full text-body-5 font-semibold ${ds.chip}`}
        >
          {event.department}
        </span>
        <span className="text-body-3 font-bold text-primary text-right">
          {event.canRegister && typeof event.capacity === "number" &&
            `신청 인원 : ${event.registeredCount ?? 0} / ${event.capacity}명`}
        </span>

        <p className="text-sub-tit-4 font-bold text-grey-11 mt-2">{event.title}</p>
        <span className="text-body-4 text-grey-7 text-right mt-2">날짜 : {formatKoreanDate(event.date)}</span>

        <p className="text-body-3 text-grey-7 mt-1">{event.location}</p>
        <span className="text-body-4 text-grey-7 text-right mt-1">
          {event.startTime && `시간 : ${formatTimeRange(event.startTime, event.endTime)}`}
        </span>
      </div>
      <hr className="border-bluegrey-3 mt-6 mb-6" />

      {/* Event Image — 이미지가 없거나 로드에 실패하면 배경색만 보여준다 */}
      {event.imageUrl && !imgError ? (
        <img
          src={event.imageUrl}
          onError={() => setImgError(true)}
          alt={event.title}
          className="w-full h-56 md:h-80 object-cover rounded-2xl bg-grey-3 mb-8"
        />
      ) : (
        <div className="w-full h-56 md:h-80 rounded-2xl bg-grey-3 mb-8" />
      )}

      {/* Description */}
      <p className="text-body-2 text-grey-8 whitespace-pre-line mb-10">{event.description}</p>

      <div className="flex flex-col items-center gap-2">
        <RegistrationButton event={event} size="lg" onRegistered={refetch} />
      </div>
    </div>
  );
}
