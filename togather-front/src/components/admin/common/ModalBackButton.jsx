import ChevronLeft from "@/assets/mob-icon/chevron-left.svg";

/** 모바일에서 전체화면으로 바뀌는 관리자 팝업의 뒤로가기 버튼 — 제목과 같은 flex 행에
 * 첫 자식으로 넣고 제목에 `flex-1 text-center md:text-left`를 주면, 모바일에서는
 * 제목이 가운데로 오고 데스크톱에서는(버튼이 숨겨져 폭 0이라) 기존과 같은 왼쪽 정렬
 * 그대로 보인다. 제목 엘리먼트를 새로 만들지 않아(children으로 감싸지 않아) 테스트의
 * getByText가 중복 매치로 깨지지 않는다. */
export default function ModalBackButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="뒤로가기"
      className="md:hidden shrink-0 -ml-2 w-9 h-9 flex items-center justify-center text-grey-8"
    >
      <img src={ChevronLeft} alt="" className="w-5 h-5" />
    </button>
  );
}
