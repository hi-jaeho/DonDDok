import { LayoutIcon } from "./LayoutIcon";

type LoadingStep = {
  label: string;
  done: boolean;
};

type LoadingStateProps = {
  title?: string;
  description?: string;
  steps?: LoadingStep[];
};

export function LoadingState({
  title = "데이터를 불러오고 있습니다",
  description = "화면에 필요한 정보를 준비하고 있습니다.",
  steps = [],
}: LoadingStateProps) {
  const completed = steps.filter((step) => step.done).length;

  return (
    <div className="grid min-h-[max(20rem,calc(100svh-12rem))] place-items-center">
      <section className="flex w-full max-w-md flex-col items-center gap-6 rounded-[14px] border border-border bg-surface p-5 text-center sm:p-8">
        <div aria-hidden="true" className="grid h-14 w-14 place-items-center rounded-full bg-primary-tint">
          <span className="h-7 w-7 rounded-full border-[3px] border-primary/20 border-t-primary motion-safe:animate-spin" />
        </div>

        <div role="status" className="space-y-2">
          <p className="text-xl font-bold tracking-tight">{title}</p>
          <p className="text-sm leading-5 text-ink-secondary">{description}</p>
        </div>

        {steps.length > 0 && (
          <div className="w-full space-y-4">
            <div className="space-y-2">
              <progress
                aria-label="데이터 조회 진행률"
                className="loading-progress"
                value={completed}
                max={steps.length}
              />
              <div className="flex justify-between text-xs text-ink-secondary">
                <span>조회 진행 중</span>
                <span className="font-semibold tabular-nums text-primary">
                  {Math.round((completed / steps.length) * 100)}%
                </span>
              </div>
            </div>
            <ul className="space-y-3 rounded-lg border border-border bg-surface-subtle p-4 text-left text-[13px]">
              {steps.map(({ label, done }) => (
                <li key={label} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2">
                    {done ? (
                      <span className="inline-flex text-success"><LayoutIcon name="check_circle" /></span>
                    ) : (
                      <span aria-hidden="true" className="h-4 w-4 shrink-0 rounded-full border-2 border-primary/20 border-t-primary motion-safe:animate-spin" />
                    )}
                    {label}
                  </span>
                  <span className={done ? "shrink-0 text-ink-secondary" : "shrink-0 text-primary"}>
                    {done ? "조회 종료" : "진행 중"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
