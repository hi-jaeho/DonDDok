import { StockSearchBox } from "@/features/stock/components/StockSearchBox";
import { HeaderAuthButton } from "../Header";

export function TopBar() {
  return (
    <header className="top-bar justify-between gap-3">
      <StockSearchBox />
      <HeaderAuthButton />
    </header>
  );
}
