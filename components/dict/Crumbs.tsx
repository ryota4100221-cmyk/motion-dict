import { BASE } from "@/lib/site";
/** いまいる場所 */
export default function Crumbs({ here }: { here: string }) {
  return <nav className="crumb" aria-label="いまいる場所"><a href={`${BASE}/`}>すべての動き</a><span aria-hidden="true">/</span><span aria-current="page">{here}</span></nav>;
}
