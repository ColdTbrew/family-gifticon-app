import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { addAllowedFamilyEmailFn, type FamilyActionState } from "@/server/families";
import { FormStatusAlert } from "@/components/form-status-alert";
import { SubmitButton } from "@/components/submit-button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { FamilyOption } from "@/lib/data/families";

export function FamilyAllowlistForm({ ownedFamilies }: { ownedFamilies: FamilyOption[] }) {
  const router = useRouter();
  const [state, setState] = useState<FamilyActionState>({ status: "idle", message: null });
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") {
      formRef.current?.reset();
    }
  }, [state.status]);

  if (ownedFamilies.length === 0) {
    return null;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    try {
      const formData = new FormData(event.currentTarget);
      const familyId = String(formData.get("familyId") ?? "");
      const email = String(formData.get("email") ?? "");
      const result = await addAllowedFamilyEmailFn({ data: { familyId, email } });
      setState(result);
      if (result.status === "success") await router.invalidate();
    } catch {
      setState({ status: "error", message: "이메일 초대 중 오류가 발생했습니다." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>이메일로 가족 초대</CardTitle>
          <CardDescription>
            미리 등록한 Google 이메일로 로그인하면 초대 코드 없이 자동으로 가족에 연결돼요.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="allowlist-family">가족 선택</FieldLabel>
              <NativeSelect
                id="allowlist-family"
                name="familyId"
                className="w-full"
                defaultValue={ownedFamilies[0]?.id ?? ""}
                required
              >
                {ownedFamilies.map((family) => (
                  <NativeSelectOption key={family.id} value={family.id}>
                    {family.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="allowlist-email">가족 이메일</FieldLabel>
              <Input
                id="allowlist-email"
                name="email"
                type="email"
                placeholder="example@gmail.com"
                required
              />
            </Field>
            <FormStatusAlert status={state.status} message={state.message} />
          </FieldGroup>
        </CardContent>
        <CardFooter>
          <SubmitButton idleLabel="이메일 등록" pendingLabel="등록 중..." pending={pending} />
        </CardFooter>
      </Card>
    </form>
  );
}
