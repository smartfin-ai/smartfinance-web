import { Link } from "@/i18n/routing";

export function Brand() {
  return (
    <Link className="sf-brand" href="/">
      <span className="sf-brand-mark" aria-hidden="true"><i /><i /><i /></span>
      <bdi>SmartFinance</bdi>
    </Link>
  );
}
