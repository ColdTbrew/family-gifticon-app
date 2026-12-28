import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { createFamilyFn, type FamilyActionState } from "@/server/families";
import { FormStatusAlert } from "@/components/form-status-alert";
import { SubmitButton } from "@/components/submit-button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function FamilySetupForm() {
  const router = useRouter();
  const [state, setState] = useState<FamilyActionState>({ status: "idle", message: null });
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") {
      formRef.current?.reset();
    }
  }, [state.status]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    try {
      const formData = new FormData(event.currentTarget);
      const familyName = String(formData.get("familyName") ?? "");
      const result = await createFamilyFn({ data: { familyName } });
      setState(result);
      if (result.status === "success") await router.invalidate();
    } catch {
      setState({ status: "error", message: "가족 생성 중 오류가 발생했습니다." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>새 가족 만들기</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="family-name">가족 이름</FieldLabel>
              <Input id="family-name" name="familyName" placeholder="예: 우리 가족" required />
              <FieldDescription>가족을 만들면 자동으로 대표 멤버로 연결됩니다.</FieldDescription>
            </Field>
            <FormStatusAlert status={state.status} message={state.message} />
          </FieldGroup>
        </CardContent>
        <CardFooter>
          <SubmitButton idleLabel="가족 만들기" pendingLabel="생성 중..." pending={pending} />
        </CardFooter>
      </Card>
    </form>
  );
}
