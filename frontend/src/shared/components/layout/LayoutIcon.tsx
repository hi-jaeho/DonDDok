export function LayoutIcon({ name }: { name: string }) {
  return (
    <span
      className="material-symbols-outlined layout-icon select-none"
      aria-hidden="true"
    >
      {name}
    </span>
  );
}