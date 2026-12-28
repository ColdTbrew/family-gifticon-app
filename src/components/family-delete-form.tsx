import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { deleteFamilyFn, type FamilyActionState } from "@/server/families";
import { FormStatusAlert } from "@/components/form-status-alert";
import { SubmitButton } from "@/components/submit-button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { FamilyOption } from "@/lib/data/families";

export function FamilyDeleteForm({ ownedFamilies }: { ownedFamilies: FamilyOption[] }) {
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
      const confirmation = String(formData.get("confirmation") ?? "");
      const result = await deleteFamilyFn({ data: { familyId, confirmation } });
      setState(result);
      if (result.status === "success") await router.invalidate();
    } catch {
      setState({ status: "error", message: "가족 삭제 중 오류가 발생했습니다." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>가족 삭제</CardTitle>
          <CardDescription>
            가족 그룹과 등록된 기프티콘·이미지가 모두 삭제되며 되돌릴 수 없어요.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="delete-family">삭제할 가족</FieldLabel>
              <NativeSelect
                id="delete-family"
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
              <FieldLabel htmlFor="delete-family-confirmation">확인 문구</FieldLabel>
              <Input
                id="delete-family-confirmation"
                name="confirmation"
                placeholder='정말 삭제하려면 "삭제"를 입력하세요'
                required
              />
            </Field>
            <FormStatusAlert status={state.status} message={state.message} />
          </FieldGroup>
        </CardContent>
        <CardFooter>
          <SubmitButton
            idleLabel="가족 삭제"
            pendingLabel="삭제 중..."
            pending={pending}
            variant="destructive"
          />
        </CardFooter>
      </Card>
    </form>
  );
}
