import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { createInviteCodeFn, type FamilyActionState } from "@/server/families";
import { FormStatusAlert } from "@/components/form-status-alert";
import { SubmitButton } from "@/components/submit-button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { FamilyOption } from "@/lib/data/families";

export function FamilyInviteForm({ ownedFamilies }: { ownedFamilies: FamilyOption[] }) {
  const router = useRouter();
  const [state, setState] = useState<FamilyActionState>({ status: "idle", message: null });
  const [pending, setPending] = useState(false);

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
      const result = await createInviteCodeFn({ data: { familyId } });
      setState(result);
      if (result.status === "success") await router.invalidate();
    } catch {
      setState({ status: "error", message: "초대 코드 생성 중 오류가 발생했습니다." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>초대 코드 만들기</CardTitle>
          <CardDescription>72시간 동안 유효한 가족 초대 코드를 생성합니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="invite-family">가족 선택</FieldLabel>
              <NativeSelect
                id="invite-family"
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
            <FormStatusAlert status={state.status} message={state.message} />
          </FieldGroup>
        </CardContent>
        <CardFooter>
          <SubmitButton idleLabel="초대 코드 생성" pendingLabel="생성 중..." pending={pending} />
        </CardFooter>
      </Card>
    </form>
  );
}
