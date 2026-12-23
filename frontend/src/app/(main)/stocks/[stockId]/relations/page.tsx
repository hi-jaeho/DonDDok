import { notFound } from "next/navigation";

import CompanyRelationPage from
  "@/features/stock/relation/components/CompanyRelationPage";

// 1. URL에서 전달받는 종목 ID
interface PageProps {
  params: Promise<{
    stockId: string;
  }>;
}

// 2. 기업 관계도 상세 페이지 연결
export default async function Page({
  params,
}: PageProps) {

  // 2-1. URL 종목 ID 추출
  const { stockId } = await params;

  // 2-2. 종목 ID 유효성 검사
  if (!/^[1-9]\d*$/.test(stockId)) {
    notFound();
  }

  const id = Number(stockId);

  if (!Number.isSafeInteger(id)) {
    notFound();
  }

  // 2-3. 기업 관계도 화면 출력
  return <CompanyRelationPage stockId={id} />;
}