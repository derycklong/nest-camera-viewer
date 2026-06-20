import { redirect } from "next/navigation";
import { getLatestDate } from "@/lib/latest";

export const dynamic = "force-dynamic";

export default async function Page() {
  const latest = await getLatestDate();
  if (latest) {
    redirect(`/day/${latest}`);
  }
  return (
    <div className="page">
      <div className="empty">
        <div>
          <p>No footage found.</p>
          <p style={{ fontSize: 13, marginTop: 8 }}>
            Drop MP4 files into <code>video/YYYY/MM/DD/</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
