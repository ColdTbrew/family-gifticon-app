import { Spinner } from "@/components/ui/spinner";

export default function PageLoading() {
  return (
    <div className="flex min-h-60 items-center justify-center gap-2 text-sm text-muted-foreground" role="status" aria-busy="true">
      <Spinner />
      <span>불러오는 중...</span>
    </div>
  );
}
