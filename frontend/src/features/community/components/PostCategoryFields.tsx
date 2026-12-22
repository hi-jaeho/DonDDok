import { useId } from "react";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";
import { postCategories, type PortfolioScope, type PostCategory } from "../types";

type Props = {
  category: PostCategory;
  scope: PortfolioScope;
  onCategoryChange: (value: PostCategory) => void;
  onScopeChange: (value: PortfolioScope) => void;
};

const scopes = {
  HOLDINGS: "보유 종목만",
  PERFORMANCE: "비중 + 수익률",
} as const;

const pill = "inline-flex cursor-pointer rounded-full border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2";

export default function PostCategoryFields({ category, scope, onCategoryChange, onScopeChange }: Props) {
  const id = useId();
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">카테고리</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(postCategories) as PostCategory[]).map((value) => (
            <label key={value}>
              <input type="radio" name={`${id}-category`} className="peer sr-only"
                checked={category === value} onChange={() => onCategoryChange(value)} />
              <span className={pill}>{postCategories[value]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {category === "PORTFOLIO_SHARE" && (
        <div className="space-y-3 rounded-xl border border-border bg-surface-subtle p-4">
          <div className="flex items-start gap-2">
            <span className="text-primary"><LayoutIcon name="pie_chart" /></span>
            <div>
              <p className="text-sm font-semibold">내 포트폴리오 스냅샷 첨부</p>
              <p className="mt-1 text-xs text-ink-secondary">게시글 본문 아래에 등록 시점의 포트폴리오가 표시됩니다.</p>
            </div>
          </div>
          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-ink-secondary">공개 범위</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(scopes) as PortfolioScope[]).map((value) => (
                <label key={value}>
                  <input type="radio" name={`${id}-scope`} className="peer sr-only"
                    checked={scope === value} onChange={() => onScopeChange(value)} />
                  <span className={pill}>{scopes[value]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className="text-xs text-ink-secondary">보유 수량, 평균 매수가, 투자 금액은 비공개입니다.</p>
        </div>
      )}
    </div>
  );
}
