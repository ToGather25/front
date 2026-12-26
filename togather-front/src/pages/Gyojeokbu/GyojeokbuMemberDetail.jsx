import { Avatar, RoleChip } from "./shared";
import EmptyState from "@/components/common/EmptyState";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import { formatPhone } from "@/utils/phone";

function Card({ title, children }) {
  return (
    <div className="bg-white border border-bluegrey-3 rounded-2xl p-4 md:p-7">
      <h4 className="text-body-4 md:text-body-2 font-bold text-grey-10 mb-3 md:mb-5">{title}</h4>
      {children}
    </div>
  );
}

function InfoItem({ label, value, note, className = "" }) {
  return (
    <div className={className}>
      <div className="text-caption-smaller md:text-caption text-grey-5 mb-1">{label}</div>
      <div className="text-body-4 md:text-body-3 text-grey-11 break-words">{value || "-"}</div>
      {note && (
        <div className="text-caption-smaller md:text-caption text-grey-4 mt-1">{note}</div>
      )}
    </div>
  );
}

function PhoneLink({ phone }) {
  if (!phone) return null;
  return (
    <a href={`tel:${phone.replace(/[^0-9+]/g, "")}`} className="text-blue-7 hover:underline">
      {formatPhone(phone)}
    </a>
  );
}

/** 주소는 상세 주소 없이 동/읍/면 수준까지만 보여준다 — 백엔드가 이미 그렇게 잘라
 * 보내는 `addressSummary`를 우선 쓰고, 혹시 `address`(상세 주소)만 내려오는 경우에
 * 대비해 프론트에서 한 번 더 앞 3토큰만 방어적으로 자른다(docs/backend-requests.md
 * §1-1 — 서버가 이미 잘라 보내는 게 원칙이고 이건 보조 수단일 뿐이다). */
function truncateAddress(address, maxParts = 3) {
  if (!address) return "";
  return address.trim().split(/\s+/).slice(0, maxParts).join(" ");
}

function displayAddress(m) {
  if (m.addressSummary) return m.addressSummary;
  if (m.address) return truncateAddress(m.address);
  return "";
}

/**
 * 교인 한 명의 상세 화면 — 라우트 페이지(GyojeokbuDetail)가 재사용한다.
 *
 * 교적부 명부 API(/church/members)가 전화번호·연락용 이메일·요약 주소를 내려준다
 * (백엔드 PR bfa8dd2, 2026-12-05). 가족은 관리자 API에도 아직 없는 필드라
 * (docs/backend-requests.md §1 Q1) 데이터가 없어도 영역 자체는 미리 보여주고
 * InfoItem/빈 상태로 "-"·안내 문구를 채운다.
 */
export default function GyojeokbuMemberDetail({ member: m, index, total, onBack, onPrev, onNext }) {
  // family는 본인을 포함한 가족 구성원 전체 목록으로 온다 — 본인 항목은 빼고 보여준다.
  const family = (m.family || []).filter((f) => f.memberId !== m.id);
  return (
    <div>
      {/* 진입 페이지라 모바일은 뒤로가기+제목 헤더를 쓴다(이전/다음 이동은 데스크톱
          전용 Top bar에만 남긴다) */}
      <MobilePageHeader title={m.name} onBack={onBack} className="md:hidden" />
      <div className="max-w-[var(--size-1200)] mx-auto px-4 py-5 md:px-8 md:py-12 lg:px-10 xl:px-14">
        {/* Top bar */}
        <div className="hidden md:flex items-center gap-2 mb-8">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-body-4 font-semibold text-grey-8 hover:bg-bluegrey-1 transition-colors"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            목록으로
          </button>

          <div className="flex-1" />

          <div className="flex items-center gap-1">
            <button
              onClick={onPrev}
              disabled={!onPrev}
              aria-label="이전 교인"
              className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-bluegrey-1 disabled:opacity-30 transition-colors"
            >
              <svg
                className="w-4 h-4 rotate-90"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            <button
              onClick={onNext}
              disabled={!onNext}
              aria-label="다음 교인"
              className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-bluegrey-1 disabled:opacity-30 transition-colors"
            >
              <svg
                className="w-4 h-4 -rotate-90"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          </div>
          <span className="text-body-4 text-grey-5 font-mono mr-2">
            <b className="text-grey-10">{index + 1}</b> / {total}
          </span>
        </div>

        <div className="grid md:grid-cols-[var(--grid-sidebar-320)] gap-5 md:gap-8">
          {/* 왼쪽: 프로필 카드 */}
          <div className="bg-white border border-bluegrey-3 rounded-2xl p-5 md:p-8 flex flex-col items-center text-center h-fit">
            <Avatar name={m.name} photoUrl={m.photoUrl} size="xl" />
            <div className="mt-4 text-[length:var(--size-18)] md:text-[length:var(--size-22)] font-bold text-grey-12 tracking-[var(--size-neg-0-5)]">
              {m.name}
            </div>
            <div className="mt-3">
              <RoleChip role={m.role} />
            </div>
          </div>

          {/* 오른쪽: 상세 정보 */}
          <div className="flex flex-col gap-4 md:gap-6" key={m.id}>
            <Card title="소속 정보">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <InfoItem label="직분" value={m.role} />
                <InfoItem label="구역" value={m.region} />
                <InfoItem label="부서" value={m.department} />
                <InfoItem label="봉사" value={(m.services || []).join(", ")} />
              </div>
            </Card>

            <Card title="연락처 정보">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <InfoItem label="전화번호" value={<PhoneLink phone={m.phone} />} />
                <InfoItem label="이메일" value={m.email} />
                <InfoItem
                  label="주소"
                  value={displayAddress(m)}
                  note={
                    displayAddress(m)
                      ? "개인정보 보호를 위해 동/읍/면까지만 표시됩니다."
                      : undefined
                  }
                  className="md:col-span-2"
                />
              </div>
            </Card>

            <Card title="가족 관계">
              {family.length > 0 ? (
                <ul className="space-y-2">
                  {family.map((f) => (
                    <li
                      key={f.memberId}
                      className="flex items-center gap-2 text-body-4 md:text-body-3 text-grey-11"
                    >
                      <span className="text-grey-5">{f.relationship}</span>
                      <span>{f.name}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  message="등록된 가족 정보가 없습니다."
                  className="border-none min-h-0 py-0"
                />
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
