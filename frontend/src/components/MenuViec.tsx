import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ngayNgan } from "../lib/ky";
import type { Me } from "../lib/quyen";
import { soViec, useViec, type NhanhViec } from "../lib/viec";

/** Cot 2 cua muc "Việc chờ": vai tro -> nhanh viec, so dang cho; do = qua han, cam = con han, ✓ = het viec */
export function MenuViec({ me, qs }: { me: Me; qs: string }) {
  const { data } = useViec(), loc = useLocation(), dang = loc.pathname.split("/")[2] ?? "";
  const [mo, setMo] = useState<string | null | undefined>(undefined);
  const vaiDang = data?.vai.find((v) => v.nhanh.some((n) => n.k === dang))?.k, cuaToi = data?.vai.find((v) => v.vai_tro === me.vai_tro && v.k !== "quan_tri")?.k;
  useEffect(() => { if (vaiDang) setMo(vaiDang); }, [vaiDang]);
  const xo = mo === undefined ? cuaToi ?? data?.vai.find((v) => v.so)?.k : mo;
  const So = ({ n, qua }: { n: number; qua: boolean }) => (n ? <span className={`n ${qua ? "red" : "cam"}`}>{soViec(n)}</span> : <span className="n xong" aria-label="hết việc">✓</span>);
  const tip = (n: NhanhViec) => `${n.l}: ${soViec(n.so)} đang chờ · ${n.moc_ten} · hạn ${ngayNgan(n.han)}${n.qua_han ? " (quá hạn)" : ""}${n.so ? `\n${n.hau_qua}` : ""}`;
  return (
    <div className="mviec">
      <Link to={`/viec${qs}`} className={`it${loc.pathname === "/viec" ? " on" : ""}`}><span className="l"><b>Tất cả việc chờ</b></span><So n={data?.tong ?? 0} qua={!!data?.vai.some((v) => v.qua_han)} /></Link>
      {data?.vai.map((v) => (
        <div key={v.k} className={`vai${xo === v.k ? " mo" : ""}`}>
          <button className="it" aria-expanded={xo === v.k} onClick={() => setMo(xo === v.k ? null : v.k)}><span className="mt">{xo === v.k ? "▾" : "▸"}</span><span className="l"><b>{v.l}</b>{cuaToi === v.k && <small> · bạn</small>}</span><So n={v.so} qua={v.qua_han} /></button>
          {xo === v.k && v.nhanh.map((n) => (
            <Link key={n.k} to={`/viec/${n.k}${qs}`} title={tip(n)} className={`it con${dang === n.k ? " on" : ""}${n.so ? "" : " het"}`}><span className="l">{n.l}</span><So n={n.so} qua={n.qua_han} /></Link>))}
        </div>))}
    </div>
  );
}
