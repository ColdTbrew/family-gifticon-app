import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Tabs } from "@base-ui/react/tabs";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { SearchIcon, XIcon } from "lucide-react";
import { GifticonGrid } from "@/components/gifticon-grid";
import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { filterGifticons, type GifticonSort } from "@/lib/gifticon-presentation";
import type { Gifticon } from "@/lib/types";

export function GifticonHome({ gifticons, today, readOnly = false }: { gifticons: Gifticon[]; today: string; readOnly?: boolean }) {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.searchStr);
  const [status, setStatus] = useState("available");
  const ALL_MEMBERS = "__all__";
  const [member, setMember] = useState<string | null>(null);
  const [sort, setSort] = useState<GifticonSort>("expiry");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(searchParams.get("search") === "1");
  const searchRef = useRef<HTMLInputElement>(null);
  const activeItems = gifticons.filter((item) => item.status === status);
  const members = [...new Set(activeItems.flatMap((item) => item.registrantName ? [item.registrantName] : []))];
  const selectedMember = member && members.includes(member) ? member : null;
  const visibleItems = filterGifticons(activeItems, selectedMember, query, sort);

  const hasSearchFlag = searchParams.get("search") === "1";
  useEffect(() => {
    if (hasSearchFlag) setSearchOpen(true);
  }, [hasSearchFlag]);

  useEffect(() => {
    function toggleSearch() {
      setSearchOpen((open) => {
        if (open && query) {
          searchRef.current?.focus();
          return true;
        }
        return !open;
      });
    }
    window.addEventListener("gifticon:search", toggleSearch);
    return () => window.removeEventListener("gifticon:search", toggleSearch);
  }, [query]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  return (
    <section aria-label="가족 기프티콘">
      <h1 className="sr-only">우리 가족 기프티콘</h1>
      <Tabs.Root value={status} onValueChange={(value) => { setStatus(String(value)); setMember(null); }}>
        <Tabs.List className="-mx-4 flex gap-[22px] border-b px-5 md:mx-0 md:px-0" aria-label="사용 상태">
          {[{ value: "available", label: "사용 가능" }, { value: "used", label: "사용 완료" }].map((tab) => (
            <Tabs.Tab key={tab.value} value={tab.value}
              className="relative -mb-px border-b-2 border-transparent py-3 text-base font-semibold tracking-[-0.3px] text-inactive tabular-nums data-[active]:border-foreground data-[active]:text-foreground">
              {tab.label} <span>{gifticons.filter((item) => item.status === tab.value).length}</span>
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <div className="flex items-center gap-3 py-3 pl-1 md:pl-0">
          <ToggleGroup value={[selectedMember ?? ALL_MEMBERS]} onValueChange={(values) => { const next = String(values[0] ?? ALL_MEMBERS); setMember(next === ALL_MEMBERS ? null : next); }}
            className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="등록한 가족">
            {[ALL_MEMBERS, ...members].map((name) => (
              <Toggle key={name} value={name}
                className="h-[30px] shrink-0 whitespace-nowrap rounded-full border border-input bg-white px-[11px] text-[13px] font-medium text-secondary-foreground data-[pressed]:border-primary data-[pressed]:bg-primary data-[pressed]:font-semibold data-[pressed]:text-white">
                {name === ALL_MEMBERS ? "전체" : name}
              </Toggle>
            ))}
          </ToggleGroup>
          <NativeSelect aria-label="정렬 순서" value={sort} onChange={(event) => setSort(event.target.value as GifticonSort)}
            variant="plain" className="shrink-0">
            <NativeSelectOption value="expiry">만료임박순</NativeSelectOption>
            <NativeSelectOption value="newest">최신등록순</NativeSelectOption>
          </NativeSelect>
        </div>
        {(searchOpen || query) && (
          <div role="search" className="mb-4 flex items-center gap-2">
            <SearchIcon className="size-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
            <Input ref={searchRef} aria-label="브랜드 또는 상품명 검색" placeholder="브랜드 또는 상품명 검색"
              value={query} onChange={(event) => setQuery(event.target.value)} type="search" className="min-w-0" />
            <Button variant="ghost" size="icon-sm" aria-label={query ? "검색어 지우기" : "검색 닫기"}
              onClick={() => { if (query) { setQuery(""); searchRef.current?.focus(); } else { setSearchOpen(false); } }}>
              <XIcon />
            </Button>
          </div>
        )}
        {["available", "used"].map((value) => (
          <Tabs.Panel key={value} value={value} className="pt-0.5">
            {visibleItems.length ? (
              <GifticonGrid gifticons={visibleItems} today={today} readOnly={readOnly} />
            ) : (
              <Empty className="min-h-64">
                <EmptyHeader>
                  <EmptyTitle>{query || selectedMember ? "검색 결과가 없어요" : status === "used" ? "사용 완료한 기프티콘이 없어요" : "아직 등록된 기프티콘이 없어요"}</EmptyTitle>
                  <EmptyDescription>{query || selectedMember ? "다른 검색어나 가족을 선택해보세요." : status === "used" ? "사용한 기프티콘은 이곳에서 확인할 수 있어요." : "기프티콘을 등록하고 가족과 함께 사용해보세요."}</EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  {query || selectedMember ? <Button variant="outline" onClick={() => { setQuery(""); setMember(null); }}>전체 보기</Button>
                    : status === "available" && <Link to={readOnly ? "/dev/preview" : "/gifticons/new"} search={readOnly ? { view: "new" } : undefined} className={buttonVariants({ variant: "outline" })}>기프티콘 등록</Link>}
                </EmptyContent>
              </Empty>
            )}
          </Tabs.Panel>
        ))}
      </Tabs.Root>
    </section>
  );
}
