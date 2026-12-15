import Link from "next/link";
import { site } from "@/config/site";

const squares = ["bg-repeated", "bg-repeated", "bg-fresh", "bg-output"];

export function Logo() {
  return (
    <Link
      href="/"
      className="inline-flex min-h-11 items-center gap-2.5 text-xl font-bold tracking-tight"
    >
      <span className="grid grid-cols-2 gap-0.5" aria-hidden="true">
        {squares.map((color, index) => (
          <span key={index} className={`size-2.5 rounded-square ${color}`} />
        ))}
      </span>
      {site.name}
    </Link>
  );
}
